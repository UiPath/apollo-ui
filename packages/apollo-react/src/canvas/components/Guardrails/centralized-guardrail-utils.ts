import type { GuardrailScope } from './builder-types';
import type {
  CentralizedGuardrail,
  CentralizedGuardrailDefinition,
  CentralizedGuardrailParameter,
  CentralizedGuardrailParameterDefinition,
  CentralizedGuardrailParameterRow,
  GuardrailDetailsActionType,
  GuardrailDetailsGuardrail,
} from './centralized-types';
import type { GuardrailCopyTable, GuardrailValidatorCopy } from './definitions-copy';
import type { CentralizedGuardrailsLabels } from './i18n';
import { CENTRALIZED_GUARDRAILS_EN_LABELS, formatGuardrailFormMessage } from './i18n';
import type { GuardrailDetectionScope } from './types';
import { GUARDRAIL_DETECTION_SCOPE_PARAMETER_ID } from './utils';

/** The identity fields the display and matching helpers read. */
export type CentralizedGuardrailIdentity = Pick<
  CentralizedGuardrail,
  'validator' | 'name' | 'isByo'
>;

export type CentralizedGuardrailTarget =
  | { target?: 'agent'; isConversational?: boolean }
  | { target: 'genai'; isConversational?: never };

/** The guardrails a policy applies to the given target. */
export function getApplicableCentralizedGuardrails<T extends CentralizedGuardrail>(
  guardrails: readonly T[],
  options: CentralizedGuardrailTarget
): T[] {
  if (options.target === 'genai') {
    return guardrails.filter((guardrail) => guardrail.appliesToGenAiActivities === true);
  }
  return guardrails.filter((guardrail) =>
    options.isConversational
      ? guardrail.appliesToConversationalAgents
      : guardrail.appliesToAutonomousAgents
  );
}

/** Row key: `validator` alone repeats across execution stages and BYO configurations. */
export function getCentralizedGuardrailItemId(guardrail: CentralizedGuardrail): string {
  // A tuple, not a joined string: free wire text in any field could run into the next.
  return JSON.stringify([
    guardrail.validator,
    guardrail.executionStage,
    guardrail.isByo ? (guardrail.name ?? null) : false,
  ]);
}

/** Matched on name and validator, so a same-named configuration of another validator misses. */
export function findCentralizedByoDefinition<T extends CentralizedGuardrailDefinition>(
  guardrail: CentralizedGuardrailIdentity,
  definitions: readonly T[] | undefined
): T | undefined {
  if (!guardrail.isByo || guardrail.name == null) return undefined;
  return definitions?.find(
    (definition) =>
      definition.byoValidatorName === guardrail.name && definition.validator === guardrail.validator
  );
}

/** A built-in's definition, to label its configuration rows and gate its detection scope. */
export function findCentralizedBuiltInDefinition<
  T extends Pick<CentralizedGuardrailDefinition, 'validator' | 'byoValidatorName'>,
>(guardrail: CentralizedGuardrailIdentity, definitions: readonly T[] | undefined): T | undefined {
  if (guardrail.isByo) return undefined;
  return definitions?.find(
    (definition) =>
      definition.validator === guardrail.validator && definition.byoValidatorName === undefined
  );
}

/** The definition fields `getCentralizedGuardrailDetection` reads, so any host's shape fits. */
export type CentralizedDetectionDefinition = Pick<
  CentralizedGuardrailDefinition,
  'validator' | 'byoValidatorName'
> & { parameters?: readonly { id: string }[] };

/**
 * What a built-in reads, for its row. Agents stamps the policy's detection scope on every
 * centralized built-in, so it shows only while the built-in's definition still offers the
 * parameter: hosts strip it where file support is off, and then no file is read. Absent, blank
 * or unknown is Text, as the gateway reads the policy.
 */
export function getCentralizedGuardrailDetection(
  guardrail: CentralizedGuardrailIdentity & Pick<CentralizedGuardrail, 'parameters'>,
  definitions: readonly CentralizedDetectionDefinition[] | undefined
): GuardrailDetectionScope | undefined {
  const definition = findCentralizedBuiltInDefinition(guardrail, definitions);
  const offered = definition?.parameters?.some(
    (parameter) => parameter.id === GUARDRAIL_DETECTION_SCOPE_PARAMETER_ID
  );
  if (!offered) return undefined;
  const value = guardrail.parameters?.find(
    (parameter) => parameter.id === GUARDRAIL_DETECTION_SCOPE_PARAMETER_ID
  )?.value;
  switch (typeof value === 'string' ? value.trim().toLowerCase() : '') {
    case 'files':
      return 'Files';
    case 'both':
      return 'Both';
    default:
      return 'Text';
  }
}

/** Whether a BYO configuration is gone. `undefined` definitions (still loading) report `false`. */
export function isCentralizedGuardrailConfigMissing(
  guardrail: CentralizedGuardrailIdentity,
  definitions: readonly CentralizedGuardrailDefinition[] | undefined
): boolean {
  if (!guardrail.isByo || definitions === undefined) return false;
  return findCentralizedByoDefinition(guardrail, definitions) === undefined;
}

/**
 * A BYO guardrail never borrows curated copy, since its connector may reuse a built-in's
 * validator id; a built-in's comes from the curated table, as the tenant may have no definition.
 */
export function getCentralizedGuardrailDisplay(
  guardrail: CentralizedGuardrailIdentity,
  {
    definition,
    copy,
  }: { definition?: CentralizedGuardrailDefinition; copy?: GuardrailCopyTable } = {}
): { name: string; description?: string } {
  const curated = guardrail.isByo ? undefined : copy?.[guardrail.validator];
  const description = guardrail.isByo ? definition?.description : curated?.description;
  return {
    name: guardrail.name ?? curated?.displayName ?? guardrail.validator,
    description: description === undefined || description === '' ? undefined : description,
  };
}

/** Labels the parameter resolver needs when neither a definition nor the value supplies one. */
export interface CentralizedParameterFallbackLabels {
  enabled: string;
  disabled: string;
  entities: string;
  thresholds: string;
  /**
   * A built-in's detection scope and its options when no definition carries it; absent, it
   * renders raw.
   */
  detectionScope?: { label: string; options: Record<GuardrailDetectionScope, string> };
  /** Wraps an option its definition lists in `previewOptions`; `{{label}}` is its own label. */
  previewOption?: string;
}

/**
 * Threshold keys a built-in validator matches on the label alone, so a stored threshold has no
 * effect and shows as unset. Azure returns sentiment's `Mixed` with no confidence score.
 */
const UNSCORED_THRESHOLD_KEYS: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['sentiment', new Set(['Mixed'])],
]);

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const asStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const asNumberRecord = (value: unknown): Record<string, number> =>
  isPlainObject(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          (entry): entry is [string, number] => typeof entry[1] === 'number'
        )
      )
    : {};

const ownEntry = <T>(table: Record<string, T> | undefined, key: string): T | undefined =>
  table !== undefined && Object.hasOwn(table, key) ? table[key] : undefined;

/**
 * Describes a built-in parameter its definition does not declare; with no copy for it, the row
 * keeps its raw id. Agents adds the detection scope to every centralized built-in even when the
 * file-support flags drop it from the definitions (every environment but alpha, and Automation
 * Suite); the curated copy also covers a host that has no definition for the validator.
 */
function describeUndeclaredParameter(
  parameter: CentralizedGuardrailParameter,
  curated: GuardrailValidatorCopy | undefined,
  labels: CentralizedParameterFallbackLabels
): CentralizedGuardrailParameterDefinition | undefined {
  const curatedLabel = ownEntry(curated?.paramLabels, parameter.id);
  const curatedOptions = ownEntry(curated?.optionLabels, parameter.id);
  const shared =
    parameter.id === GUARDRAIL_DETECTION_SCOPE_PARAMETER_ID ? labels.detectionScope : undefined;

  const label = typeof curatedLabel === 'string' ? curatedLabel : shared?.label;
  const optionLabels = isPlainObject(curatedOptions)
    ? (curatedOptions as Record<string, string>)
    : shared?.options;
  if (label === undefined && optionLabels === undefined) return undefined;

  const described: CentralizedGuardrailParameterDefinition = {
    id: parameter.id,
    type: parameter.parameterType ?? 'text',
  };
  if (label !== undefined) described.label = label;
  if (optionLabels !== undefined) described.optionLabels = optionLabels;
  return described;
}

/**
 * Lifts a built-in's `entities` / `entityThresholds` onto the parameter shape, followed by its
 * own `parameters` (settings the entity fields cannot hold, such as sentiment's languages or
 * the detection scope), in the order they arrive.
 */
function liftBuiltInConfiguration(
  guardrail: GuardrailDetailsGuardrail,
  definition: CentralizedGuardrailDefinition | undefined,
  labels: CentralizedParameterFallbackLabels
): {
  parameters: CentralizedGuardrailParameter[];
  definitions: CentralizedGuardrailParameterDefinition[];
} {
  const declared = definition?.parameters ?? [];
  const thresholdsDefinition = declared.find((parameter) => parameter.type === 'map-enum');
  const entitiesDefinition = thresholdsDefinition?.keySource
    ? declared.find((parameter) => parameter.id === thresholdsDefinition.keySource)
    : declared.find((parameter) => parameter.type === 'enum-list');

  const entitiesId = entitiesDefinition?.id ?? 'entities';
  const thresholdsId = thresholdsDefinition?.id ?? 'entityThresholds';

  const parameters: CentralizedGuardrailParameter[] = [];
  if (guardrail.entities != null) {
    parameters.push({ id: entitiesId, value: guardrail.entities });
  }
  if (guardrail.entityThresholds != null) {
    parameters.push({ id: thresholdsId, value: guardrail.entityThresholds });
  }
  // A lifted entity field wins over a parameter repeating its id.
  const liftedIds = new Set(parameters.map((parameter) => parameter.id));
  for (const parameter of guardrail.parameters ?? []) {
    if (!liftedIds.has(parameter.id)) parameters.push(parameter);
  }

  const definitions: CentralizedGuardrailParameterDefinition[] =
    declared.length > 0
      ? declared
      : [
          { id: entitiesId, type: 'enum-list', label: labels.entities },
          { id: thresholdsId, type: 'map-enum', label: labels.thresholds, keySource: entitiesId },
        ];

  return { parameters, definitions };
}

/**
 * A centralized guardrail's configuration as display rows, for either origin. A plain object is
 * a threshold table and anything else a value, whatever the unvalidated `parameterType` says.
 * `copy` labels a built-in's parameters its definition does not declare; BYO never reads it.
 */
export function resolveCentralizedGuardrailParameters(
  guardrail: GuardrailDetailsGuardrail,
  {
    definition,
    labels,
    copy,
  }: {
    definition?: CentralizedGuardrailDefinition;
    labels: CentralizedParameterFallbackLabels;
    copy?: GuardrailCopyTable;
  }
): CentralizedGuardrailParameterRow[] {
  const { parameters, definitions } = guardrail.isByo
    ? { parameters: guardrail.parameters ?? [], definitions: definition?.parameters ?? [] }
    : liftBuiltInConfiguration(guardrail, definition, labels);

  const valuesById = new Map(parameters.map((parameter) => [parameter.id, parameter.value]));
  const definitionsById = new Map(
    definitions.map((parameterDefinition) => [parameterDefinition.id, parameterDefinition])
  );
  // Described by id only, so an undeclared parameter keeps its place in the policy's order.
  if (!guardrail.isByo) {
    const curated = ownEntry(copy, guardrail.validator);
    for (const parameter of parameters) {
      if (definitionsById.has(parameter.id)) continue;
      const described = describeUndeclaredParameter(parameter, curated, labels);
      if (described !== undefined) definitionsById.set(parameter.id, described);
    }
  }

  const rendersAsThresholds = (id: string): boolean => isPlainObject(valuesById.get(id));
  const unscoredKeys = guardrail.isByo
    ? undefined
    : UNSCORED_THRESHOLD_KEYS.get(guardrail.validator);

  // Own properties only, as in `definitions-enrich.ts`: `option` is wire data, and a bare
  // lookup of `constructor` or `__proto__` returns something React cannot render.
  const optionLabel = (
    parameterDefinition: CentralizedGuardrailParameterDefinition | undefined,
    option: string
  ): string => {
    const optionLabels = parameterDefinition?.optionLabels;
    const ownLabel =
      optionLabels !== undefined && Object.hasOwn(optionLabels, option)
        ? optionLabels[option]
        : undefined;
    const label = typeof ownLabel === 'string' ? ownLabel : option;
    return labels.previewOption !== undefined &&
      parameterDefinition?.previewOptions?.includes(option)
      ? formatGuardrailFormMessage(labels.previewOption, { label })
      : label;
  };

  const formatValue = (
    parameterDefinition: CentralizedGuardrailParameterDefinition | undefined,
    value: unknown
  ): string => {
    if (typeof value === 'boolean') return value ? labels.enabled : labels.disabled;
    if (Array.isArray(value)) {
      const items = asStringArray(value);
      if (items.length !== value.length) return JSON.stringify(value);
      return items.map((item) => optionLabel(parameterDefinition, item)).join(', ');
    }
    if (value === null || value === undefined) return '';
    return typeof value === 'string' ? optionLabel(parameterDefinition, value) : String(value);
  };

  // A threshold map absorbs its `keySource` list, but only when it has a value to render.
  const consumedIds = new Set<string>();
  for (const parameterDefinition of definitions) {
    if (
      parameterDefinition.keySource !== undefined &&
      rendersAsThresholds(parameterDefinition.id)
    ) {
      consumedIds.add(parameterDefinition.keySource);
    }
  }

  const toThresholdRow = (
    id: string,
    parameterDefinition: CentralizedGuardrailParameterDefinition | undefined
  ): CentralizedGuardrailParameterRow | undefined => {
    const thresholds = asNumberRecord(valuesById.get(id));
    const keySourceDefinition =
      parameterDefinition?.keySource !== undefined
        ? definitionsById.get(parameterDefinition.keySource)
        : undefined;
    const keySourceList =
      keySourceDefinition?.type === 'enum-list' ? keySourceDefinition : undefined;
    const selectedKeys = keySourceList ? asStringArray(valuesById.get(keySourceList.id)) : [];
    const keys = Array.from(new Set([...Object.keys(thresholds), ...selectedKeys]));
    if (keys.length === 0) return undefined;

    return {
      id,
      kind: 'thresholds',
      label: parameterDefinition?.label ?? labels.thresholds,
      thresholds: keys.map((key) => ({
        key,
        label: optionLabel(keySourceList, key),
        value:
          Object.hasOwn(thresholds, key) && !unscoredKeys?.has(key) ? thresholds[key] : undefined,
      })),
    };
  };

  const toValueRow = (
    id: string,
    parameterDefinition: CentralizedGuardrailParameterDefinition | undefined
  ): CentralizedGuardrailParameterRow | undefined => {
    const value = formatValue(parameterDefinition, valuesById.get(id));
    if (value === '') return undefined;
    return { id, kind: 'value', label: parameterDefinition?.label ?? id, value };
  };

  // Declared order first, then the rest as they arrive, so nothing persisted is hidden.
  const orderedIds = Array.from(
    new Set([
      ...definitions.map((parameterDefinition) => parameterDefinition.id),
      ...parameters.map((parameter) => parameter.id),
    ])
  );

  return orderedIds
    .filter((id) => !consumedIds.has(id) && valuesById.has(id))
    .map((id) => {
      const parameterDefinition = definitionsById.get(id);
      return rendersAsThresholds(id)
        ? toThresholdRow(id, parameterDefinition)
        : toValueRow(id, parameterDefinition);
    })
    .filter((row): row is CentralizedGuardrailParameterRow => row !== undefined);
}

/** Localized execution-stage label; an unknown stage renders raw. */
export function formatCentralizedExecutionStage(
  executionStage: string,
  labels: CentralizedGuardrailsLabels
): string {
  switch (executionStage) {
    case 'Pre':
      return labels.stagePre;
    case 'Post':
      return labels.stagePost;
    case 'Both':
      return labels.stageBoth;
    default:
      return executionStage;
  }
}

/** Localized scope label. */
export function formatCentralizedScope(
  scope: GuardrailScope,
  labels: CentralizedGuardrailsLabels
): string {
  switch (scope) {
    case 'Agent':
      return labels.scopeAgent;
    case 'Llm':
      return labels.scopeLlm;
    case 'Tool':
      return labels.scopeTool;
    default:
      return scope;
  }
}

/** Localized action label. */
export function formatCentralizedAction(
  action: GuardrailDetailsActionType,
  labels: CentralizedGuardrailsLabels
): string {
  switch (action) {
    case 'block':
      return labels.actionBlock;
    case 'escalate':
      return labels.actionEscalate;
    case 'filter':
      return labels.actionFilter;
    case 'log':
      return labels.actionLog;
    case 'mask':
      return labels.actionMask ?? CENTRALIZED_GUARDRAILS_EN_LABELS.actionMask;
    case 'failAndRetry':
      return labels.actionFailAndRetry ?? CENTRALIZED_GUARDRAILS_EN_LABELS.actionFailAndRetry;
    case 'userConfirmation':
      return (
        labels.actionUserConfirmation ?? CENTRALIZED_GUARDRAILS_EN_LABELS.actionUserConfirmation
      );
    default:
      return action;
  }
}
