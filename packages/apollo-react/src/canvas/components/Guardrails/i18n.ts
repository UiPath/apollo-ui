import { useMemo } from 'react';
import { useSafeLingui } from '../../../i18n';

/**
 * The component's own chrome strings. Domain strings (parameter labels, tooltips, option
 * labels) are NOT localized here — they arrive pre-resolved on `GuardrailParameterDefinition`.
 * Not localized *here* rather than not localized at all: the definitions layer
 * (`definitions-copy.ts`) carries the built-in validators' own copy, in this same catalog. The
 * split is by ownership - chrome belongs to the component, validator copy to its definition.
 *
 * Values may contain `{{placeholder}}` tokens; interpolate with `formatGuardrailFormMessage`.
 *
 * This includes the resolver's own messages (`requiredError`, `minError`, `maxError`). The
 * schema declares those constraints from the parameter definitions, so the messages ship with
 * the component and translate with the rest of its chrome. Domain validation and its messages
 * remain host-owned and arrive through the `errors` prop.
 */
export interface GuardrailValidatorFormLabels {
  /** Aria label of the per-parameter info-tooltip trigger. */
  moreInformation: string;
  /** Placeholder of the single-select (enum) trigger. */
  enumPlaceholder: string;
  /** Placeholder of the multi-select (enum-list) popover trigger. */
  enumListPlaceholder: string;
  /**
   * Chip on a threshold row whose key the source definition lists in `previewOptions`.
   * Optional so a complete label object written before it existed still compiles; it always
   * resolves.
   */
  previewOption?: string;
  /**
   * Label template of an option the definition lists in `previewOptions`, in the option list
   * and the chip editor: `{{label}}` is the option's own label. Optional like `previewOption`.
   */
  previewOptionLabel?: string;
  /** Label of the text-list "Add" button. */
  addItem: string;
  /** Aria-label template of a text-list row's remove button: `{{label}}`, `{{position}}`. */
  removeItem: string;
  /**
   * Resolver messages for the constraints `buildGuardrailFormSchema` declares. Without these,
   * apollo-wind falls back to its own hardcoded English, which would be the only untranslated
   * string in an otherwise fully localized family.
   */
  requiredError: string;
  /** Range message below the minimum; `{{min}}` is the declared bound. */
  minError: string;
  /** Range message above the maximum; `{{max}}` is the declared bound. */
  maxError: string;
}

export const GUARDRAIL_FORM_EN_LABELS: Required<GuardrailValidatorFormLabels> = {
  moreInformation: 'More information',
  enumPlaceholder: 'Select...',
  enumListPlaceholder: 'Select options...',
  previewOption: 'Preview',
  previewOptionLabel: '{{label}} (Preview)',
  addItem: 'Add',
  removeItem: 'Remove {{label}} {{position}}',
  requiredError: 'Value is required',
  minError: 'Must be at least {{min}}',
  maxError: 'Must be at most {{max}}',
};

/**
 * Chrome strings of the guardrail builder screen (labels, placeholders, buttons, banners,
 * and the builder's own validation messages — it gates its own Save, so the messages ship
 * with it; hosts override per string via `labels` or per field via `errors`). Domain strings
 * (`definition.displayName`, `usageNote`, `otherAppliedScopes` labels) stay pre-resolved,
 * whether the host resolved them or `enrichGuardrailDefinitions` did.
 */
export interface GuardrailBuilderLabels {
  /** Dialog/header title templates; `{{name}}` is the definition display name. */
  editTitle: string;
  addTitle: string;
  typeLabel: string;
  nameLabel: string;
  namePlaceholder: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  evalsLabel: string;
  evalsInfoAriaLabel: string;
  evalsTooltip: string;
  saveAsNew: string;
  cancel: string;
  save: string;
  // Status banners
  byoDisabledMessage: string;
  /**
   * A built-in validator the AI Trust Layer policy switched off (`disabledReason: 'Policy'`).
   * Optional so a complete label object written before it existed still compiles; it always
   * resolves.
   */
  policyDisabledMessage?: string;
  /**
   * The same banner when the host passes `policyName`: `{{policyName}}` is the policy's name,
   * emphasized. Optional like `policyDisabledMessage`.
   */
  policyDisabledNamedMessage?: string;
  unauthorizedMessage: string;
  featureDisabledMessage: string;
  // Scope selector
  scopesLabel: string;
  toolsLabel: string;
  scopeAgentLabel: string;
  scopeLlmLabel: string;
  scopeToolLabel: string;
  /**
   * Shown under the scope chips while the action is mask, which leaves LLM calls unavailable.
   * Optional so a complete label object written before it existed still compiles; it always
   * resolves.
   */
  scopeLlmMaskDisabledHint?: string;
  /**
   * Shown under the scope chips while the action is fail & retry. Optional like
   * `scopeLlmMaskDisabledHint`, as is the rest of its copy.
   */
  failAndRetryScopesHint?: string;
  /** Warns that the edited guardrail loses the scopes in `{{scopes}}`. */
  failAndRetryScopesWarning?: string;
  /** The same two for user confirmation, optional too, as is the rest of its copy. */
  userConfirmationScopesHint?: string;
  userConfirmationScopesWarning?: string;
  /** Under a classifier's questions, when one of them rules user confirmation out. */
  userConfirmationQuestionsError?: string;
  // Action section
  actionTypeLabel: string;
  actionLogLabel: string;
  actionBlockLabel: string;
  actionFilterLabel: string;
  actionEscalateLabel: string;
  /** Optional like `scopeLlmMaskDisabledHint`. */
  actionMaskLabel?: string;
  actionFailAndRetryLabel?: string;
  /** Under the action type while it is fail & retry. */
  failAndRetryOutputHint?: string;
  actionUserConfirmationLabel?: string;
  /** Under the action type while it is user confirmation. */
  userConfirmationOutputHint?: string;
  /** `{{count}}` is where the number input goes. */
  maxFailedAttemptsLabel?: string;
  maxFailedAttemptsHint?: string;
  severityLabel: string;
  severityInfoLabel: string;
  severityWarningLabel: string;
  severityErrorLabel: string;
  blockReasonLabel: string;
  blockReasonPlaceholder: string;
  /**
   * Read-only BYO connector field, rendered only with `providerField`. Optional so a complete
   * label object written before it existed still compiles; it always resolves.
   */
  providerLabel?: string;
  // Escalation
  assignToLabel: string;
  recipientUserLabel: string;
  recipientGroupLabel: string;
  recipientEmailLabel: string;
  recipientGroupNameLabel: string;
  recipientFallbackLabel: string;
  userSearchPlaceholder: string;
  groupSearchPlaceholder: string;
  emailPlaceholder: string;
  groupNamePlaceholder: string;
  actionAppLabel: string;
  appPickerUnavailable: string;
  // Mixed scopes banner
  mixedScopesAlsoApplied: string;
  mixedScopesSaveAsNewHint: string;
  // Validation messages
  nameRequiredError: string;
  nameDuplicateError: string;
  parameterRequiredError: string;
  /** Shown on a parameter whose value falls outside its declared `min`/`max`. */
  parameterOutOfRangeError: string;
  scopesRequiredError: string;
  toolsRequiredError: string;
  /**
   * Shown on the detection scope while a mask action has it reading files. Optional like
   * `scopeLlmMaskDisabledHint`.
   */
  maskDetectionScopeTextOnlyError?: string;
  blockReasonRequiredError: string;
  /** `{{min}}` and `{{max}}` are the bounds in `GUARDRAIL_MAX_FAILED_ATTEMPTS`. */
  maxFailedAttemptsError?: string;
  filterFieldsRequiredError: string;
  recipientRequiredError: string;
  actionAppRequiredError: string;
}

export const GUARDRAIL_BUILDER_EN_LABELS: Required<GuardrailBuilderLabels> = {
  editTitle: 'Edit {{name}} guardrail',
  addTitle: 'Add {{name}} guardrail',
  typeLabel: 'Guardrail type',
  nameLabel: 'Guardrail name',
  namePlaceholder: 'Enter guardrail name',
  descriptionLabel: 'Guardrail description',
  descriptionPlaceholder: 'Enter guardrail description',
  evalsLabel: 'Enable guardrail for evaluations',
  evalsInfoAriaLabel: 'More information',
  evalsTooltip: 'When enabled, this guardrail will be applied during evaluation runs.',
  saveAsNew: 'Save as new',
  cancel: 'Cancel',
  save: 'Save',
  byoDisabledMessage:
    "This guardrail's configuration has been disabled and can no longer be used. Contact your administrator to re-enable the configuration or replace this guardrail before running the agent.",
  policyDisabledMessage:
    "This guardrail is disabled by your organization's AI Trust Layer policy and is skipped when the agent runs.",
  policyDisabledNamedMessage:
    'Disabled by AI Trust Layer policy: {{policyName}}. This guardrail is skipped when the agent runs.',
  unauthorizedMessage:
    'You are not entitled to use guardrails. You can access the configuration settings, but modifications cannot be saved.',
  featureDisabledMessage:
    'This guardrail feature is disabled. You can access the configuration settings, but modifications cannot be saved. It is best to remove this guardrail as long as the feature is disabled.',
  scopesLabel: 'Scopes',
  toolsLabel: 'Tools',
  scopeAgentLabel: 'Agent',
  scopeLlmLabel: 'LLM calls',
  scopeToolLabel: 'Tools',
  scopeLlmMaskDisabledHint:
    'LLM calls can be masked through the AI Trust Layer policy, not agent-level guardrails.',
  failAndRetryScopesHint: 'Fail & retry works only on tools.',
  failAndRetryScopesWarning:
    "Fail & retry works only on tools. Saving removes this guardrail's protection from: {{scopes}}.",
  userConfirmationScopesHint: 'User confirmation works only on tools.',
  userConfirmationScopesWarning:
    "User confirmation works only on tools. Saving removes this guardrail's protection from: {{scopes}}.",
  userConfirmationQuestionsError:
    "User confirmation can't be used with prompt injection or harmful content questions. Clear them or pick another action.",
  actionTypeLabel: 'Action type',
  actionLogLabel: 'Log',
  actionBlockLabel: 'Block',
  actionFilterLabel: 'Filter',
  actionEscalateLabel: 'Escalate',
  actionMaskLabel: 'Mask',
  actionFailAndRetryLabel: 'Fail & retry',
  failAndRetryOutputHint: "If the tool's output is blocked, the run ends.",
  actionUserConfirmationLabel: 'User confirmation',
  userConfirmationOutputHint:
    "The user is asked before the tool runs. If the tool's output is blocked, the run ends.",
  maxFailedAttemptsLabel: 'Block after {{count}} failed attempts',
  maxFailedAttemptsHint:
    "Counted per tool within one run. A number above the agent's maximum number of model calls is never reached.",
  severityLabel: 'Severity level',
  severityInfoLabel: 'Info',
  severityWarningLabel: 'Warning',
  severityErrorLabel: 'Error',
  blockReasonLabel: 'Blocking reason',
  blockReasonPlaceholder: 'Enter reason for blocking',
  providerLabel: 'Provider',
  assignToLabel: 'Assign to',
  recipientUserLabel: 'User',
  recipientGroupLabel: 'Group',
  recipientEmailLabel: 'Email address',
  recipientGroupNameLabel: 'Group name',
  recipientFallbackLabel: 'Recipient',
  userSearchPlaceholder: 'Search for a user...',
  groupSearchPlaceholder: 'Search for a group...',
  emailPlaceholder: 'Enter email address',
  groupNamePlaceholder: 'Enter group name',
  actionAppLabel: 'Action App',
  appPickerUnavailable: 'App picker unavailable — requires Studio Web host.',
  mixedScopesAlsoApplied: 'This guardrail is also applied to:',
  mixedScopesSaveAsNewHint: 'Use "Save as new" to create a separate copy for this tool only.',
  nameRequiredError: 'Guardrail name is required',
  nameDuplicateError: 'A guardrail with this name already exists',
  parameterRequiredError: 'Value is required',
  parameterOutOfRangeError: 'Value is out of range',
  scopesRequiredError: 'At least one scope is required',
  toolsRequiredError: 'At least one tool is required',
  maskDetectionScopeTextOnlyError: 'Masking checks text only. Set the detection scope to Text.',
  blockReasonRequiredError: 'Block reason is required',
  maxFailedAttemptsError: 'Enter a whole number from {{min}} to {{max}}',
  filterFieldsRequiredError: 'Fields selection is required',
  recipientRequiredError: 'Recipient is required',
  actionAppRequiredError: 'Action app is required',
};

// One merge for every label set: English defaults, then the catalog, then the host's
// overrides, skipping `undefined` so a partial source never blanks a string.
function mergeLabels<T extends object>(
  defaults: T,
  catalog?: Partial<T>,
  overrides?: Partial<T>
): T {
  const merged: T = { ...defaults };
  for (const source of [catalog, overrides]) {
    if (!source) continue;
    for (const key of Object.keys(merged) as Array<keyof T>) {
      const value = source[key];
      // `Partial<T>[keyof T]` is `T[keyof T] | undefined`; TS cannot follow the narrowing
      // through a generic index, hence the assertion.
      if (value !== undefined) merged[key] = value as T[keyof T];
    }
  }
  return merged;
}

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailBuilderLabels(
  catalog?: Partial<GuardrailBuilderLabels>,
  overrides?: Partial<GuardrailBuilderLabels>
): Required<GuardrailBuilderLabels> {
  return mergeLabels<Required<GuardrailBuilderLabels>>(
    GUARDRAIL_BUILDER_EN_LABELS,
    catalog,
    overrides
  );
}

/** Narrow a builder label set to the keys one of the builder's parts reads. */
function pickGuardrailBuilderLabels<
  S extends GuardrailBuilderLabels,
  K extends keyof GuardrailBuilderLabels,
>(source: S, keys: ReadonlyArray<K>): Pick<S, K> {
  const picked = {} as Pick<S, K>;
  for (const key of keys) picked[key] = source[key];
  return picked;
}

/**
 * The chrome strings `GuardrailActionSection` and `EscalateActionFields` read, for hosts that
 * mount either on its own rather than through `GuardrailBuilder`.
 *
 * A `Pick` over the builder's own keys, resolved from the same `guardrails.builder.*` ids, so
 * the two paths cannot word the same string differently. `GuardrailBuilderLabels` is therefore
 * accepted wherever these are.
 */
export const GUARDRAIL_ACTION_LABEL_KEYS = [
  // Action section
  'actionTypeLabel',
  'actionLogLabel',
  'actionBlockLabel',
  'actionFilterLabel',
  'actionEscalateLabel',
  'actionMaskLabel',
  'actionFailAndRetryLabel',
  'failAndRetryOutputHint',
  'actionUserConfirmationLabel',
  'userConfirmationOutputHint',
  'maxFailedAttemptsLabel',
  'maxFailedAttemptsHint',
  'severityLabel',
  'severityInfoLabel',
  'severityWarningLabel',
  'severityErrorLabel',
  'blockReasonLabel',
  'blockReasonPlaceholder',
  // Escalation
  'assignToLabel',
  'recipientUserLabel',
  'recipientGroupLabel',
  'recipientEmailLabel',
  'recipientGroupNameLabel',
  'recipientFallbackLabel',
  'userSearchPlaceholder',
  'groupSearchPlaceholder',
  'emailPlaceholder',
  'groupNamePlaceholder',
  'actionAppLabel',
  'appPickerUnavailable',
] as const satisfies ReadonlyArray<keyof GuardrailBuilderLabels>;

export type GuardrailActionLabelKey = (typeof GUARDRAIL_ACTION_LABEL_KEYS)[number];

export type GuardrailActionLabels = Pick<GuardrailBuilderLabels, GuardrailActionLabelKey>;

export const GUARDRAIL_ACTION_EN_LABELS: Required<GuardrailActionLabels> =
  pickGuardrailBuilderLabels(GUARDRAIL_BUILDER_EN_LABELS, GUARDRAIL_ACTION_LABEL_KEYS);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailActionLabels(
  catalog?: Partial<GuardrailActionLabels>,
  overrides?: Partial<GuardrailActionLabels>
): Required<GuardrailActionLabels> {
  return mergeLabels<Required<GuardrailActionLabels>>(
    GUARDRAIL_ACTION_EN_LABELS,
    catalog,
    overrides
  );
}

/** Interpolate `{{token}}` placeholders in a catalog message. Unknown tokens are left as-is. */
export function formatGuardrailFormMessage(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, token: string) =>
    token in vars ? String(vars[token]) : match
  );
}

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailFormLabels(
  catalog?: Partial<GuardrailValidatorFormLabels>,
  overrides?: Partial<GuardrailValidatorFormLabels>
): Required<GuardrailValidatorFormLabels> {
  return mergeLabels<Required<GuardrailValidatorFormLabels>>(
    GUARDRAIL_FORM_EN_LABELS,
    catalog,
    overrides
  );
}

// Reifies each ICU placeholder back into the `{{token}}` template convention: the
// localized strings cross into plain-string template APIs (`formatGuardrailFormMessage`,
// wind's `formatTemplate`) as data, while translators work with standard ICU placeholders.
// Every token any message here interpolates must be listed: lingui substitutes an absent one
// with the empty string, so a missing entry does not fail — it silently drops the value out of
// the translated message ("Must be at most 1" renders as "Must be at most ").
const TEMPLATE_TOKENS = {
  name: '{{name}}',
  label: '{{label}}',
  position: '{{position}}',
  min: '{{min}}',
  max: '{{max}}',
  toolName: '{{toolName}}',
  policyName: '{{policyName}}',
  count: '{{count}}',
  docsLink: '{{docsLink}}',
  formats: '{{formats}}',
  category: '{{category}}',
  subagentName: '{{subagentName}}',
  tools: '{{tools}}',
  scopes: '{{scopes}}',
};

/** Localized chrome strings of the validator form; per-string `overrides` always win. */
export function useGuardrailFormLabels(
  overrides?: Partial<GuardrailValidatorFormLabels>
): Required<GuardrailValidatorFormLabels> {
  const { _ } = useSafeLingui();
  return useMemo(
    () =>
      resolveGuardrailFormLabels(
        {
          moreInformation: _({
            id: 'guardrails.form.more-information',
            message: 'More information',
          }),
          enumPlaceholder: _({ id: 'guardrails.form.enum-placeholder', message: 'Select...' }),
          enumListPlaceholder: _({
            id: 'guardrails.form.enum-list-placeholder',
            message: 'Select options...',
          }),
          previewOption: _({ id: 'guardrails.form.preview-option', message: 'Preview' }),
          previewOptionLabel: _({
            id: 'guardrails.form.preview-option-label',
            message: '{label} (Preview)',
            values: TEMPLATE_TOKENS,
          }),
          addItem: _({ id: 'guardrails.form.add-item', message: 'Add' }),
          removeItem: _({
            id: 'guardrails.form.remove-item',
            message: 'Remove {label} {position}',
            values: TEMPLATE_TOKENS,
          }),
          requiredError: _({
            id: 'guardrails.form.required-error',
            message: 'Value is required',
          }),
          minError: _({
            id: 'guardrails.form.min-error',
            message: 'Must be at least {min}',
            values: TEMPLATE_TOKENS,
          }),
          maxError: _({
            id: 'guardrails.form.max-error',
            message: 'Must be at most {max}',
            values: TEMPLATE_TOKENS,
          }),
        },
        overrides
      ),
    [_, overrides]
  );
}

/**
 * Chrome strings of the file-support indicator.
 *
 * Every string here describes a *capability*, never a validator: which validator reads which
 * file kinds is the host's answer, and baking any of it into copy would go stale with the
 * next release. `formats` is keyed by the wire value so a newly shipped kind needs one entry
 * here and nothing else.
 */
export interface GuardrailFileSupportLabels {
  /** Shown when files are read but the host named no kinds. */
  supported: string;
  /** Shown when files are read; `{{formats}}` is the joined list of kind names. */
  supportedFormats: string;
  /** Joins the kind names. Its own string because not every locale separates with a comma. */
  formatSeparator: string;
  /** Shown when this validator reads no files. */
  notSupported: string;
  /** Shown when the deployment, not the validator, is why no files are read. */
  unavailableOnAutomationSuite: string;
  /** Warning naming the kinds a run may carry that pass unchecked; `{{formats}}` is the list. */
  uninspectedFormats: string;
  /** Warning naming the kinds read only by an image-capable model; `{{formats}}` is the list. */
  visionModelFormats: string;
  /** Display names of the file kinds, keyed by the wire value. */
  formats: {
    Text: string;
    Pdf: string;
    Image: string;
    Office: string;
    Html: string;
  };
}

/**
 * What a host may pass as `labels`.
 *
 * Its own type rather than `Partial<GuardrailFileSupportLabels>`, which every other member of
 * this family uses: `formats` is a nested record, and a flat `Partial` would force a host
 * renaming one file kind to restate the other four. The resolver already merges it one level
 * deep; this is the type saying so.
 */
export type GuardrailFileSupportLabelOverrides = Partial<
  Omit<GuardrailFileSupportLabels, 'formats'>
> & {
  formats?: Partial<GuardrailFileSupportLabels['formats']>;
};

/** The subset of `useSafeLingui`'s translator the file-support labels need. */
type FileSupportTranslate = (descriptor: {
  id: string;
  message: string;
  values?: Record<string, string>;
}) => string;

// One builder holds every `_({ id, message })` call, so the English defaults, the flat record
// the catalog test diffs and the runtime lingui path cannot drift.
function buildGuardrailFileSupportLabels(_: FileSupportTranslate): GuardrailFileSupportLabels {
  return {
    supported: _({ id: 'guardrails.file-support.supported', message: 'Reads file contents' }),
    supportedFormats: _({
      id: 'guardrails.file-support.supported-formats',
      message: 'Reads file contents ({formats})',
      values: TEMPLATE_TOKENS,
    }),
    formatSeparator: _({ id: 'guardrails.file-support.format-separator', message: ', ' }),
    notSupported: _({ id: 'guardrails.file-support.not-supported', message: 'Text prompts only' }),
    unavailableOnAutomationSuite: _({
      id: 'guardrails.file-support.unavailable-automation-suite',
      message: 'Text prompts only (files are not available in this environment)',
    }),
    uninspectedFormats: _({
      id: 'guardrails.file-support.uninspected-formats',
      message:
        'Not inspected yet: {formats}. Files of these kinds attached to a run pass this guardrail without being checked.',
      values: TEMPLATE_TOKENS,
    }),
    visionModelFormats: _({
      id: 'guardrails.file-support.vision-model-formats',
      message: 'Read only when the selected model supports images: {formats}.',
      values: TEMPLATE_TOKENS,
    }),
    formats: {
      Text: _({ id: 'guardrails.file-support.format.Text', message: 'text' }),
      Pdf: _({ id: 'guardrails.file-support.format.Pdf', message: 'PDF' }),
      Image: _({ id: 'guardrails.file-support.format.Image', message: 'images' }),
      Office: _({ id: 'guardrails.file-support.format.Office', message: 'Office documents' }),
      Html: _({ id: 'guardrails.file-support.format.Html', message: 'HTML' }),
    },
  };
}

// Resolves a descriptor the way lingui does with `values: TEMPLATE_TOKENS`, so the English
// defaults carry the same `{{token}}` convention as a translated catalog entry.
const englishFileSupportTranslate: FileSupportTranslate = ({ message, values }) =>
  values
    ? message.replace(/\{(\w+)\}/g, (match, token: string) => values[token] ?? match)
    : message;

/** The English chrome strings, resolved without a lingui provider. */
export const GUARDRAIL_FILE_SUPPORT_EN_LABELS: GuardrailFileSupportLabels =
  buildGuardrailFileSupportLabels(englishFileSupportTranslate);

/**
 * The same strings flattened to message id to the **ICU source message**, which is the form
 * the catalogs store: the parity test compares these against `locales/en.json` verbatim.
 */
export const GUARDRAIL_FILE_SUPPORT_EN_MESSAGES: Readonly<Record<string, string>> = Object.freeze(
  (() => {
    const messages: Record<string, string> = {};
    buildGuardrailFileSupportLabels((descriptor) => {
      messages[descriptor.id] = descriptor.message;
      return descriptor.message;
    });
    return messages;
  })()
);

/**
 * Merge English defaults, a loaded catalog, and per-string overrides.
 *
 * Its own resolver rather than `mergeLabels`: `formats` is a nested record, and a shallow
 * merge would let a host that renames one kind drop the other four.
 */
export function resolveGuardrailFileSupportLabels(
  catalog?: GuardrailFileSupportLabelOverrides,
  overrides?: GuardrailFileSupportLabelOverrides
): GuardrailFileSupportLabels {
  // `formats` is split out because `mergeLabels` is flat: it would copy a partial record over
  // the complete default. The nested merge below is what lets a host rename one kind alone.
  const { formats: catalogFormats, ...catalogRest } = catalog ?? {};
  const { formats: overrideFormats, ...overrideRest } = overrides ?? {};
  const merged = mergeLabels(GUARDRAIL_FILE_SUPPORT_EN_LABELS, catalogRest, overrideRest);
  return {
    ...merged,
    formats: {
      ...GUARDRAIL_FILE_SUPPORT_EN_LABELS.formats,
      ...catalogFormats,
      ...overrideFormats,
    },
  };
}

/** Localized chrome strings of the file-support indicator; per-string `overrides` always win. */
export function useGuardrailFileSupportLabels(
  overrides?: GuardrailFileSupportLabelOverrides
): GuardrailFileSupportLabels {
  const { _ } = useSafeLingui();
  return useMemo(
    () => resolveGuardrailFileSupportLabels(buildGuardrailFileSupportLabels(_), overrides),
    [_, overrides]
  );
}

/** Localized chrome strings of the builder screen; per-string `overrides` always win. */
export function useGuardrailBuilderLabels(
  overrides?: Partial<GuardrailBuilderLabels>
): Required<GuardrailBuilderLabels> {
  const { _ } = useSafeLingui();
  return useMemo(
    () =>
      resolveGuardrailBuilderLabels(
        {
          editTitle: _({
            id: 'guardrails.builder.edit-title',
            message: 'Edit {name} guardrail',
            values: TEMPLATE_TOKENS,
          }),
          addTitle: _({
            id: 'guardrails.builder.add-title',
            message: 'Add {name} guardrail',
            values: TEMPLATE_TOKENS,
          }),
          typeLabel: _({ id: 'guardrails.builder.type-label', message: 'Guardrail type' }),
          nameLabel: _({ id: 'guardrails.builder.name-label', message: 'Guardrail name' }),
          namePlaceholder: _({
            id: 'guardrails.builder.name-placeholder',
            message: 'Enter guardrail name',
          }),
          descriptionLabel: _({
            id: 'guardrails.builder.description-label',
            message: 'Guardrail description',
          }),
          descriptionPlaceholder: _({
            id: 'guardrails.builder.description-placeholder',
            message: 'Enter guardrail description',
          }),
          evalsLabel: _({
            id: 'guardrails.builder.evals-label',
            message: 'Enable guardrail for evaluations',
          }),
          evalsInfoAriaLabel: _({
            id: 'guardrails.builder.evals-info-aria-label',
            message: 'More information',
          }),
          evalsTooltip: _({
            id: 'guardrails.builder.evals-tooltip',
            message: 'When enabled, this guardrail will be applied during evaluation runs.',
          }),
          saveAsNew: _({ id: 'guardrails.builder.save-as-new', message: 'Save as new' }),
          cancel: _({ id: 'guardrails.builder.cancel', message: 'Cancel' }),
          save: _({ id: 'guardrails.builder.save', message: 'Save' }),
          byoDisabledMessage: _({
            id: 'guardrails.builder.byo-disabled-message',
            message:
              "This guardrail's configuration has been disabled and can no longer be used. Contact your administrator to re-enable the configuration or replace this guardrail before running the agent.",
          }),
          policyDisabledMessage: _({
            id: 'guardrails.builder.policy-disabled-message',
            message:
              "This guardrail is disabled by your organization's AI Trust Layer policy and is skipped when the agent runs.",
          }),
          policyDisabledNamedMessage: _({
            id: 'guardrails.builder.policy-disabled-named-message',
            message:
              'Disabled by AI Trust Layer policy: {policyName}. This guardrail is skipped when the agent runs.',
            values: TEMPLATE_TOKENS,
          }),
          unauthorizedMessage: _({
            id: 'guardrails.builder.unauthorized-message',
            message:
              'You are not entitled to use guardrails. You can access the configuration settings, but modifications cannot be saved.',
          }),
          featureDisabledMessage: _({
            id: 'guardrails.builder.feature-disabled-message',
            message:
              'This guardrail feature is disabled. You can access the configuration settings, but modifications cannot be saved. It is best to remove this guardrail as long as the feature is disabled.',
          }),
          scopesLabel: _({ id: 'guardrails.builder.scopes-label', message: 'Scopes' }),
          toolsLabel: _({ id: 'guardrails.builder.tools-label', message: 'Tools' }),
          scopeAgentLabel: _({ id: 'guardrails.builder.scope-agent-label', message: 'Agent' }),
          scopeLlmLabel: _({ id: 'guardrails.builder.scope-llm-label', message: 'LLM calls' }),
          scopeToolLabel: _({ id: 'guardrails.builder.scope-tool-label', message: 'Tools' }),
          scopeLlmMaskDisabledHint: _({
            id: 'guardrails.builder.scope-llm-mask-disabled-hint',
            message:
              'LLM calls can be masked through the AI Trust Layer policy, not agent-level guardrails.',
          }),
          failAndRetryScopesHint: _({
            id: 'guardrails.builder.fail-and-retry-scopes-hint',
            message: 'Fail & retry works only on tools.',
          }),
          failAndRetryScopesWarning: _({
            id: 'guardrails.builder.fail-and-retry-scopes-warning',
            message:
              "Fail & retry works only on tools. Saving removes this guardrail's protection from: {scopes}.",
            values: TEMPLATE_TOKENS,
          }),
          userConfirmationScopesHint: _({
            id: 'guardrails.builder.user-confirmation-scopes-hint',
            message: 'User confirmation works only on tools.',
          }),
          userConfirmationScopesWarning: _({
            id: 'guardrails.builder.user-confirmation-scopes-warning',
            message:
              "User confirmation works only on tools. Saving removes this guardrail's protection from: {scopes}.",
            values: TEMPLATE_TOKENS,
          }),
          userConfirmationQuestionsError: _({
            id: 'guardrails.builder.user-confirmation-questions-error',
            message:
              "User confirmation can't be used with prompt injection or harmful content questions. Clear them or pick another action.",
          }),
          actionTypeLabel: _({
            id: 'guardrails.builder.action-type-label',
            message: 'Action type',
          }),
          actionLogLabel: _({ id: 'guardrails.builder.action-log-label', message: 'Log' }),
          actionBlockLabel: _({ id: 'guardrails.builder.action-block-label', message: 'Block' }),
          actionFilterLabel: _({ id: 'guardrails.builder.action-filter-label', message: 'Filter' }),
          actionEscalateLabel: _({
            id: 'guardrails.builder.action-escalate-label',
            message: 'Escalate',
          }),
          actionMaskLabel: _({ id: 'guardrails.builder.action-mask-label', message: 'Mask' }),
          actionFailAndRetryLabel: _({
            id: 'guardrails.builder.action-fail-and-retry-label',
            message: 'Fail & retry',
          }),
          failAndRetryOutputHint: _({
            id: 'guardrails.builder.fail-and-retry-output-hint',
            message: "If the tool's output is blocked, the run ends.",
          }),
          actionUserConfirmationLabel: _({
            id: 'guardrails.builder.action-user-confirmation-label',
            message: 'User confirmation',
          }),
          userConfirmationOutputHint: _({
            id: 'guardrails.builder.user-confirmation-output-hint',
            message:
              "The user is asked before the tool runs. If the tool's output is blocked, the run ends.",
          }),
          maxFailedAttemptsLabel: _({
            id: 'guardrails.builder.max-failed-attempts-label',
            message: 'Block after {count} failed attempts',
            values: TEMPLATE_TOKENS,
          }),
          maxFailedAttemptsHint: _({
            id: 'guardrails.builder.max-failed-attempts-hint',
            message:
              "Counted per tool within one run. A number above the agent's maximum number of model calls is never reached.",
          }),
          severityLabel: _({ id: 'guardrails.builder.severity-label', message: 'Severity level' }),
          severityInfoLabel: _({ id: 'guardrails.builder.severity-info-label', message: 'Info' }),
          severityWarningLabel: _({
            id: 'guardrails.builder.severity-warning-label',
            message: 'Warning',
          }),
          severityErrorLabel: _({
            id: 'guardrails.builder.severity-error-label',
            message: 'Error',
          }),
          blockReasonLabel: _({
            id: 'guardrails.builder.block-reason-label',
            message: 'Blocking reason',
          }),
          providerLabel: _({ id: 'guardrails.list.provider', message: 'Provider' }),
          blockReasonPlaceholder: _({
            id: 'guardrails.builder.block-reason-placeholder',
            message: 'Enter reason for blocking',
          }),
          assignToLabel: _({ id: 'guardrails.builder.assign-to-label', message: 'Assign to' }),
          recipientUserLabel: _({ id: 'guardrails.builder.recipient-user-label', message: 'User' }),
          recipientGroupLabel: _({
            id: 'guardrails.builder.recipient-group-label',
            message: 'Group',
          }),
          recipientEmailLabel: _({
            id: 'guardrails.builder.recipient-email-label',
            message: 'Email address',
          }),
          recipientGroupNameLabel: _({
            id: 'guardrails.builder.recipient-group-name-label',
            message: 'Group name',
          }),
          recipientFallbackLabel: _({
            id: 'guardrails.builder.recipient-fallback-label',
            message: 'Recipient',
          }),
          userSearchPlaceholder: _({
            id: 'guardrails.builder.user-search-placeholder',
            message: 'Search for a user...',
          }),
          groupSearchPlaceholder: _({
            id: 'guardrails.builder.group-search-placeholder',
            message: 'Search for a group...',
          }),
          emailPlaceholder: _({
            id: 'guardrails.builder.email-placeholder',
            message: 'Enter email address',
          }),
          groupNamePlaceholder: _({
            id: 'guardrails.builder.group-name-placeholder',
            message: 'Enter group name',
          }),
          actionAppLabel: _({ id: 'guardrails.builder.action-app-label', message: 'Action App' }),
          appPickerUnavailable: _({
            id: 'guardrails.builder.app-picker-unavailable',
            message: 'App picker unavailable — requires Studio Web host.',
          }),
          mixedScopesAlsoApplied: _({
            id: 'guardrails.builder.mixed-scopes-also-applied',
            message: 'This guardrail is also applied to:',
          }),
          mixedScopesSaveAsNewHint: _({
            id: 'guardrails.builder.mixed-scopes-save-as-new-hint',
            message: 'Use "Save as new" to create a separate copy for this tool only.',
          }),
          nameRequiredError: _({
            id: 'guardrails.builder.name-required-error',
            message: 'Guardrail name is required',
          }),
          nameDuplicateError: _({
            id: 'guardrails.builder.name-duplicate-error',
            message: 'A guardrail with this name already exists',
          }),
          parameterRequiredError: _({
            id: 'guardrails.builder.parameter-required-error',
            message: 'Value is required',
          }),
          parameterOutOfRangeError: _({
            id: 'guardrails.builder.parameter-out-of-range-error',
            message: 'Value is out of range',
          }),
          scopesRequiredError: _({
            id: 'guardrails.builder.scopes-required-error',
            message: 'At least one scope is required',
          }),
          toolsRequiredError: _({
            id: 'guardrails.builder.tools-required-error',
            message: 'At least one tool is required',
          }),
          maskDetectionScopeTextOnlyError: _({
            id: 'guardrails.builder.mask-detection-scope-text-only-error',
            message: 'Masking checks text only. Set the detection scope to Text.',
          }),
          blockReasonRequiredError: _({
            id: 'guardrails.builder.block-reason-required-error',
            message: 'Block reason is required',
          }),
          maxFailedAttemptsError: _({
            id: 'guardrails.builder.max-failed-attempts-error',
            message: 'Enter a whole number from {min} to {max}',
            values: TEMPLATE_TOKENS,
          }),
          filterFieldsRequiredError: _({
            id: 'guardrails.builder.filter-fields-required-error',
            message: 'Fields selection is required',
          }),
          recipientRequiredError: _({
            id: 'guardrails.builder.recipient-required-error',
            message: 'Recipient is required',
          }),
          actionAppRequiredError: _({
            id: 'guardrails.builder.action-app-required-error',
            message: 'Action app is required',
          }),
        },
        overrides
      ),
    [_, overrides]
  );
}

/** Localized chrome strings of the action section and its escalation fields; `overrides` win. */
export function useGuardrailActionLabels(
  overrides?: Partial<GuardrailActionLabels>
): Required<GuardrailActionLabels> {
  const catalog = useGuardrailBuilderLabels();
  return useMemo(
    () =>
      resolveGuardrailActionLabels(
        pickGuardrailBuilderLabels(catalog, GUARDRAIL_ACTION_LABEL_KEYS),
        overrides
      ),
    [catalog, overrides]
  );
}

/**
 * Chrome strings of the guardrail list section (header, add affordance, row actions, status
 * chips, BYO notices). Domain copy stays out: scope and action wording arrive through
 * `formatScopes` / `formatAction`, and the guardrail's own name and description are data.
 *
 * Values may contain `{{placeholder}}` tokens; interpolate with `formatGuardrailFormMessage`.
 */
export interface GuardrailListLabels {
  /** Section header title. */
  title: string;
  /** Header add-button label. */
  add: string;
  /** Line shown instead of the rows when the list is empty. */
  empty: string;
  /** Aria-label template of a row's drag handle: `{{name}}`. */
  reorderItem: string;
  /** Aria-label of a row's edit button, and the fallback for a row with no name. */
  editItem: string;
  /**
   * Aria-label template of a row's edit button, and of the row body when `rowActivatesEdit`
   * is set: `{{name}}`. Naming the row is what tells a screen reader which of a dozen
   * identical buttons it is on.
   */
  editRow: string;
  /** Aria-label of a row's remove button, and the fallback for a row with no name. */
  removeItem: string;
  /** Aria-label template of a row's remove button: `{{name}}`. */
  removeRow: string;
  /** Lifecycle badge on built-in-validator rows (rendered only with `previewChip`). */
  preview: string;
  /** Provenance badge on BYO rows (rendered only with `byoChip`). */
  byo: string;
  /** Prefix of the BYO connector line, rendered as `{provider}: {connector}`. */
  provider: string;
  /** Action badge text for a row whose action is missing or unrecognized. */
  actionUnknown: string;
  /** Row notice: the BYO configuration this guardrail points at was disabled. */
  byoDisabledNotice: string;
  /** Row notice: the BYO configuration this guardrail points at is gone. */
  byoUnavailableNotice: string;
  /**
   * Row notice: the AI Trust Layer policy switched this built-in validator off. Optional so a
   * complete label object written before it existed still compiles; it always resolves.
   */
  policyDisabledNotice?: string;
  /**
   * The same notice when the host passes `policyName`: `{{policyName}}` is the policy's name,
   * emphasized. Optional like `policyDisabledNotice`.
   */
  policyDisabledNamedNotice?: string;
  /** Status chip: the validator's feature flag is off tenant-wide. */
  statusFeatureDisabled: string;
  /** Status chip: the tenant is not entitled to the validator. */
  statusUnauthorized: string;
  /** Status chip: the (BYO) configuration is disabled. */
  statusDisabled: string;
  /** Status chip: no definition resolves for this row any more. */
  statusUnavailable: string;
  /** Administration chip on rows a governance policy owns. */
  administrationGovernance: string;
  /**
   * Screen-reader prefix of a row that opens details (`onSelect`): `{{name}}`. The row's own text
   * follows it. Optional so a complete label object written before it existed still compiles.
   */
  viewDetailsRow?: string;
}

/** The subset of `useSafeLingui`'s translator the list labels need. */
type ListTranslate = (descriptor: {
  id: string;
  message: string;
  values?: Record<string, string>;
}) => string;

// One builder holds every `_({ id, message })` call, so the English defaults, the flat record
// the catalog test diffs and the runtime lingui path cannot drift, and `lingui extract` still
// sees static calls. Same shape as `definitions-copy.ts`.
function buildGuardrailListLabels(_: ListTranslate): Required<GuardrailListLabels> {
  return {
    title: _({ id: 'guardrails.list.title', message: 'Guardrails' }),
    add: _({ id: 'guardrails.list.add', message: 'Add' }),
    empty: _({ id: 'guardrails.list.empty', message: 'No guardrails configured' }),
    reorderItem: _({
      id: 'guardrails.list.reorder-item',
      message: 'Reorder guardrail {name}',
      values: TEMPLATE_TOKENS,
    }),
    editItem: _({ id: 'guardrails.list.edit-item', message: 'Edit guardrail' }),
    editRow: _({
      id: 'guardrails.list.edit-row',
      message: 'Edit {name}',
      values: TEMPLATE_TOKENS,
    }),
    removeItem: _({ id: 'guardrails.list.remove-item', message: 'Remove guardrail' }),
    removeRow: _({
      id: 'guardrails.list.remove-row',
      message: 'Remove {name}',
      values: TEMPLATE_TOKENS,
    }),
    preview: _({ id: 'guardrails.list.preview', message: 'Preview' }),
    byo: _({ id: 'guardrails.list.byo', message: 'BYO' }),
    provider: _({ id: 'guardrails.list.provider', message: 'Provider' }),
    actionUnknown: _({ id: 'guardrails.list.action-unknown', message: 'Unknown' }),
    byoDisabledNotice: _({
      id: 'guardrails.list.byo-disabled-notice',
      message:
        "This guardrail's configuration has been disabled and can no longer be used. Contact your administrator to re-enable the configuration or replace this guardrail before running the agent.",
    }),
    byoUnavailableNotice: _({
      id: 'guardrails.list.byo-unavailable-notice',
      message:
        "This guardrail's configuration is no longer available. Replace it before running the agent.",
    }),
    policyDisabledNotice: _({
      id: 'guardrails.list.policy-disabled-notice',
      message:
        "This guardrail is disabled by your organization's AI Trust Layer policy and is skipped when the agent runs.",
    }),
    policyDisabledNamedNotice: _({
      id: 'guardrails.list.policy-disabled-named-notice',
      message:
        'Disabled by AI Trust Layer policy: {policyName}. This guardrail is skipped when the agent runs.',
      values: TEMPLATE_TOKENS,
    }),
    statusFeatureDisabled: _({
      id: 'guardrails.list.status-feature-disabled',
      message: 'Feature disabled',
    }),
    statusUnauthorized: _({
      id: 'guardrails.list.status-unauthorized',
      message: 'Unauthorized',
    }),
    statusDisabled: _({ id: 'guardrails.list.status-disabled', message: 'Disabled' }),
    statusUnavailable: _({ id: 'guardrails.list.status-unavailable', message: 'Unavailable' }),
    administrationGovernance: _({
      id: 'guardrails.list.administration-governance',
      message: 'Governance managed',
    }),
    // The centralized rows' string, already translated: the same action on the same kind of row.
    viewDetailsRow: _({
      id: 'guardrails.centralized.view-details',
      message: 'View details for {name}',
      values: TEMPLATE_TOKENS,
    }),
  };
}

// Resolves a descriptor the way lingui does with `values: TEMPLATE_TOKENS`, so the English
// defaults carry the same `{{token}}` convention as a translated catalog entry.
const englishListTranslate: ListTranslate = ({ message, values }) =>
  values
    ? message.replace(/\{(\w+)\}/g, (match, token: string) => values[token] ?? match)
    : message;

/** The English chrome strings, resolved without a lingui provider. */
export const GUARDRAIL_LIST_EN_LABELS: Required<GuardrailListLabels> =
  buildGuardrailListLabels(englishListTranslate);

/**
 * The same strings flattened to message id to the **ICU source message**, which is the form
 * the catalogs store: the parity test compares these against `locales/en.json` verbatim.
 */
export const GUARDRAIL_LIST_EN_MESSAGES: Readonly<Record<string, string>> = Object.freeze(
  (() => {
    const messages: Record<string, string> = {};
    buildGuardrailListLabels((descriptor) => {
      messages[descriptor.id] = descriptor.message;
      return descriptor.message;
    });
    return messages;
  })()
);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailListLabels(
  catalog?: Partial<GuardrailListLabels>,
  overrides?: Partial<GuardrailListLabels>
): Required<GuardrailListLabels> {
  return mergeLabels<Required<GuardrailListLabels>>(GUARDRAIL_LIST_EN_LABELS, catalog, overrides);
}

/** Localized chrome strings of the list section; per-string `overrides` always win. */
export function useGuardrailListLabels(
  overrides?: Partial<GuardrailListLabels>
): Required<GuardrailListLabels> {
  const { _ } = useSafeLingui();
  return useMemo(
    () => resolveGuardrailListLabels(buildGuardrailListLabels(_), overrides),
    [_, overrides]
  );
}

/**
 * Chrome strings of the add-guardrail palette. Definition copy (display names, descriptions,
 * connector and folder names) is not localized here: it arrives resolved on the definitions,
 * from the canonical copy table or the wire.
 */
export interface GuardrailPaletteLabels {
  /** Accessible name of the palette region. */
  listAriaLabel: string;
  /** Create-custom entry, rendered only when the host wires `onCreateCustom`. */
  createCustom: string;
  createCustomDescription: string;
  /** Line shown instead of the entries when there is nothing to pick. */
  empty: string;
  /** Line shown while the definitions are in flight. */
  loading: string;
  /** Banner message when the definitions failed to load. */
  loadError: string;
  /** Heading of the trailing group of UiPath validators, shown only alongside BYO groups. */
  uipathGroup: string;
  /** Lifecycle chip on definition entries (rendered only with `previewChip`). */
  preview: string;
  /** Status chip on an entry the tenant is not entitled to. */
  statusUnauthorized: string;
  /**
   * Provenance chip on BYO entries (rendered only with `byoDisplay`). This and `provider` are
   * optional so a complete label object written before them still compiles; both always resolve.
   */
  byo?: string;
  /** Prefix of a BYO entry's connector caption, rendered as `{provider}: {connector}`. */
  provider?: string;
  /**
   * Placeholder and accessible name of the search field (rendered only with `searchable`). The
   * search and source-filter keys are optional for the same reason as `byo`.
   */
  search?: string;
  /** Accessible name of the button that clears the search. */
  clearSearch?: string;
  /** Line shown instead of the entries when the search or the source filter leaves none. */
  noMatches?: string;
  /** Accessible name of the source filter (rendered only with `sourceFilter`). */
  sourceFilter?: string;
  /** Source filter option showing every entry; the BYO option reuses `byo`. */
  sourceAll?: string;
  /** Source filter option showing only the UiPath validators. */
  sourceUipath?: string;
}

/** The subset of `useSafeLingui`'s translator the palette labels need. */
type PaletteTranslate = (descriptor: { id: string; message: string }) => string;

// One builder holds every `_({ id, message })` call, so the English defaults, the flat record
// the catalog test diffs and the runtime lingui path cannot drift, and `lingui extract` still
// sees static calls. Same shape as `definitions-copy.ts`.
function buildGuardrailPaletteLabels(_: PaletteTranslate): Required<GuardrailPaletteLabels> {
  return {
    listAriaLabel: _({
      id: 'guardrails.palette.list-aria-label',
      message: 'Available guardrails',
    }),
    createCustom: _({ id: 'guardrails.palette.create-custom', message: 'Custom guardrail' }),
    createCustomDescription: _({
      id: 'guardrails.palette.create-custom-description',
      message: 'Create a guardrail with custom rules',
    }),
    empty: _({ id: 'guardrails.palette.empty', message: 'No guardrails available' }),
    loading: _({ id: 'guardrails.palette.loading', message: 'Loading...' }),
    loadError: _({
      id: 'guardrails.palette.load-error',
      message: 'Failed to load built-in validators',
    }),
    uipathGroup: _({ id: 'guardrails.palette.uipath-group', message: 'UiPath guardrails' }),
    preview: _({ id: 'guardrails.palette.preview', message: 'Preview' }),
    statusUnauthorized: _({
      id: 'guardrails.palette.status-unauthorized',
      message: 'Unauthorized',
    }),
    byo: _({ id: 'guardrails.list.byo', message: 'BYO' }),
    provider: _({ id: 'guardrails.list.provider', message: 'Provider' }),
    search: _({ id: 'guardrails.palette.search', message: 'Search guardrails' }),
    clearSearch: _({ id: 'guardrails.palette.clear-search', message: 'Clear search' }),
    noMatches: _({ id: 'guardrails.palette.no-matches', message: 'No matching guardrails' }),
    sourceFilter: _({ id: 'guardrails.palette.source-filter', message: 'Guardrail source' }),
    sourceAll: _({ id: 'guardrails.palette.source-all', message: 'All' }),
    sourceUipath: _({ id: 'guardrails.palette.source-uipath', message: 'UiPath' }),
  };
}

/** The English chrome strings, resolved without a lingui provider. */
export const GUARDRAIL_PALETTE_EN_LABELS: Required<GuardrailPaletteLabels> =
  buildGuardrailPaletteLabels(({ message }) => message);

/**
 * The same strings flattened to message id to the **ICU source message**, which is the form
 * the catalogs store: the parity test compares these against `locales/en.json` verbatim.
 */
export const GUARDRAIL_PALETTE_EN_MESSAGES: Readonly<Record<string, string>> = Object.freeze(
  (() => {
    const messages: Record<string, string> = {};
    buildGuardrailPaletteLabels((descriptor) => {
      messages[descriptor.id] = descriptor.message;
      return descriptor.message;
    });
    return messages;
  })()
);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailPaletteLabels(
  catalog?: Partial<GuardrailPaletteLabels>,
  overrides?: Partial<GuardrailPaletteLabels>
): Required<GuardrailPaletteLabels> {
  return mergeLabels<Required<GuardrailPaletteLabels>>(
    GUARDRAIL_PALETTE_EN_LABELS,
    catalog,
    overrides
  );
}

/** Localized chrome strings of the palette; per-string `overrides` always win. */
export function useGuardrailPaletteLabels(
  overrides?: Partial<GuardrailPaletteLabels>
): Required<GuardrailPaletteLabels> {
  const { _ } = useSafeLingui();
  return useMemo(
    () => resolveGuardrailPaletteLabels(buildGuardrailPaletteLabels(_), overrides),
    [_, overrides]
  );
}

/**
 * Chrome strings of the remove-guardrail confirmation dialog. Domain values stay out: the
 * guardrail and tool names are user data, and scopes arrive raw for the host's `formatScope`.
 *
 * Values may contain `{{placeholder}}` tokens; interpolate with `formatGuardrailFormMessage`.
 */
export interface GuardrailRemoveDialogLabels {
  title: string;
  /** The question itself; `{{name}}` is the guardrail name. */
  confirmPrompt: string;
  /** Heading above what a full removal also takes the guardrail off. */
  alsoApplicable: string;
  /** Scoped-removal line; `{{toolName}}` is the tool being detached. */
  removedForTool: string;
  /** Heading above what survives a scoped removal. */
  stillApplicable: string;
  /** Aria-label of the corner close button. */
  close: string;
  cancel: string;
  remove: string;
}

/** The subset of `useSafeLingui`'s translator the remove-dialog labels need. */
type RemoveDialogTranslate = (descriptor: {
  id: string;
  message: string;
  values?: Record<string, string>;
}) => string;

// One builder holds every `_({ id, message })` call, so the English defaults, the flat record
// the catalog test diffs and the runtime lingui path cannot drift, and `lingui extract` still
// sees static calls. Same shape as `definitions-copy.ts`.
function buildGuardrailRemoveDialogLabels(_: RemoveDialogTranslate): GuardrailRemoveDialogLabels {
  return {
    title: _({ id: 'guardrails.remove-dialog.title', message: 'Remove guardrail' }),
    confirmPrompt: _({
      id: 'guardrails.remove-dialog.confirm-prompt',
      message: 'Please, confirm you’d like to remove "{name}" guardrail',
      values: TEMPLATE_TOKENS,
    }),
    alsoApplicable: _({
      id: 'guardrails.remove-dialog.also-applicable',
      message: 'This guardrail is also applicable to:',
    }),
    removedForTool: _({
      id: 'guardrails.remove-dialog.removed-for-tool',
      message: 'The guardrail will be removed for tool "{toolName}".',
      values: TEMPLATE_TOKENS,
    }),
    stillApplicable: _({
      id: 'guardrails.remove-dialog.still-applicable',
      message: 'It will still be applicable to:',
    }),
    close: _({ id: 'guardrails.remove-dialog.close', message: 'Close' }),
    cancel: _({ id: 'guardrails.remove-dialog.cancel', message: 'Cancel' }),
    remove: _({ id: 'guardrails.remove-dialog.remove', message: 'Remove' }),
  };
}

// Resolves a descriptor the way lingui does with `values: TEMPLATE_TOKENS`, so the English
// defaults carry the same `{{token}}` convention as a translated catalog entry.
const englishRemoveDialogTranslate: RemoveDialogTranslate = ({ message, values }) =>
  values
    ? message.replace(/\{(\w+)\}/g, (match, token: string) => values[token] ?? match)
    : message;

/** The English chrome strings, resolved without a lingui provider. */
export const GUARDRAIL_REMOVE_DIALOG_EN_LABELS: GuardrailRemoveDialogLabels =
  buildGuardrailRemoveDialogLabels(englishRemoveDialogTranslate);

/**
 * The same strings flattened to message id to the **ICU source message**, which is the form
 * the catalogs store: the parity test compares these against `locales/en.json` verbatim.
 */
export const GUARDRAIL_REMOVE_DIALOG_EN_MESSAGES: Readonly<Record<string, string>> = Object.freeze(
  (() => {
    const messages: Record<string, string> = {};
    buildGuardrailRemoveDialogLabels((descriptor) => {
      messages[descriptor.id] = descriptor.message;
      return descriptor.message;
    });
    return messages;
  })()
);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailRemoveDialogLabels(
  catalog?: Partial<GuardrailRemoveDialogLabels>,
  overrides?: Partial<GuardrailRemoveDialogLabels>
): GuardrailRemoveDialogLabels {
  return mergeLabels(GUARDRAIL_REMOVE_DIALOG_EN_LABELS, catalog, overrides);
}

/** Localized chrome strings of the remove dialog; per-string `overrides` always win. */
export function useGuardrailRemoveDialogLabels(
  overrides?: Partial<GuardrailRemoveDialogLabels>
): GuardrailRemoveDialogLabels {
  const { _ } = useSafeLingui();
  return useMemo(
    () => resolveGuardrailRemoveDialogLabels(buildGuardrailRemoveDialogLabels(_), overrides),
    [_, overrides]
  );
}

/**
 * Chrome strings of the custom-guardrail rules section, its field picker, and the filter
 * action's field selector. Field names are data: they arrive as titles on the host's fields.
 *
 * Values may contain `{{placeholder}}` tokens; interpolate with `formatGuardrailFormMessage`.
 */
export interface GuardrailRulesLabels {
  alwaysEnforceLabel: string;
  /** First paragraph of the always-enforce tooltip. */
  alwaysEnforceEnabledHint: string;
  /** Second paragraph of the always-enforce tooltip. */
  alwaysEnforceDisabledHint: string;
  /** Aria-label of an info-tooltip trigger. */
  moreInformation: string;
  applyToLabel: string;
  applyToInput: string;
  applyToOutput: string;
  applyToInputAndOutput: string;
  /** Title of a rule card: `{{position}}`, counted from 1. */
  ruleTitle: string;
  /** Aria-label of a rule card's delete button: `{{position}}`. */
  deleteRule: string;
  addRule: string;
  ruleTypeLabel: string;
  ruleTypeWord: string;
  ruleTypeNumber: string;
  ruleTypeBoolean: string;
  fieldsLabel: string;
  operatorLabel: string;
  operatorContains: string;
  operatorDoesNotContain: string;
  operatorEquals: string;
  operatorDoesNotEqual: string;
  operatorStartsWith: string;
  operatorDoesNotStartWith: string;
  operatorEndsWith: string;
  operatorDoesNotEndWith: string;
  operatorIsEmpty: string;
  operatorIsNotEmpty: string;
  operatorMatchesRegex: string;
  operatorGreaterThan: string;
  operatorGreaterThanOrEqual: string;
  operatorLessThan: string;
  operatorLessThanOrEqual: string;
  valueLabel: string;
  valuePlaceholder: string;
  valueTrue: string;
  valueFalse: string;
  // Field picker
  allFields: string;
  /** Picker trigger with nothing selected. */
  selectFields: string;
  /** Picker trigger with two or more fields selected: `{{count}}`. */
  fieldsSelected: string;
  searchFields: string;
  noFieldsFound: string;
  inputGroup: string;
  outputGroup: string;
  /** Aria-label of a selection chip's remove button: `{{name}}`. */
  removeField: string;
  // Filter action
  filterFieldsLabel: string;
  filterFieldsTooltip: string;
  /** Shown instead of the picker when the tool has no schema. */
  filterNoSchema: string;
}

/** The subset of `useSafeLingui`'s translator the rules labels need. */
type RulesTranslate = (descriptor: {
  id: string;
  message: string;
  values?: Record<string, string>;
}) => string;

// One builder holds every `_({ id, message })` call, so the English defaults, the flat record
// the catalog test diffs and the runtime lingui path cannot drift. Same shape as
// `definitions-copy.ts`.
function buildGuardrailRulesLabels(_: RulesTranslate): GuardrailRulesLabels {
  return {
    alwaysEnforceLabel: _({
      id: 'guardrails.rules.always-enforce-label',
      message: 'Always enforce the guardrail',
    }),
    alwaysEnforceEnabledHint: _({
      id: 'guardrails.rules.always-enforce-enabled-hint',
      message: 'When enabled, the action will be applied during the selected tool execution stage.',
    }),
    alwaysEnforceDisabledHint: _({
      id: 'guardrails.rules.always-enforce-disabled-hint',
      message: 'Otherwise, action will be applied only when all of the defined rules are met.',
    }),
    moreInformation: _({ id: 'guardrails.form.more-information', message: 'More information' }),
    applyToLabel: _({
      id: 'guardrails.rules.apply-to-label',
      message: 'Enforce guardrail action during',
    }),
    applyToInput: _({ id: 'guardrails.rules.apply-to-input', message: 'Pre-execution (input)' }),
    applyToOutput: _({
      id: 'guardrails.rules.apply-to-output',
      message: 'Post-execution (output)',
    }),
    applyToInputAndOutput: _({
      id: 'guardrails.rules.apply-to-input-and-output',
      message: 'Pre-execution and post-execution',
    }),
    ruleTitle: _({
      id: 'guardrails.rules.rule-title',
      message: 'Rule {position}',
      values: TEMPLATE_TOKENS,
    }),
    deleteRule: _({
      id: 'guardrails.rules.delete-rule',
      message: 'Delete rule {position}',
      values: TEMPLATE_TOKENS,
    }),
    addRule: _({ id: 'guardrails.rules.add-rule', message: 'Add rule' }),
    ruleTypeLabel: _({ id: 'guardrails.rules.rule-type-label', message: 'Rule type' }),
    ruleTypeWord: _({ id: 'guardrails.rules.rule-type-word', message: 'String' }),
    ruleTypeNumber: _({ id: 'guardrails.rules.rule-type-number', message: 'Number' }),
    ruleTypeBoolean: _({ id: 'guardrails.rules.rule-type-boolean', message: 'Boolean' }),
    fieldsLabel: _({ id: 'guardrails.rules.fields-label', message: 'Apply to fields' }),
    operatorLabel: _({ id: 'guardrails.rules.operator-label', message: 'Operator' }),
    operatorContains: _({ id: 'guardrails.rules.operator-contains', message: 'Contains' }),
    operatorDoesNotContain: _({
      id: 'guardrails.rules.operator-does-not-contain',
      message: 'Does not contain',
    }),
    operatorEquals: _({ id: 'guardrails.rules.operator-equals', message: 'Equals' }),
    operatorDoesNotEqual: _({
      id: 'guardrails.rules.operator-does-not-equal',
      message: 'Does not equal',
    }),
    operatorStartsWith: _({ id: 'guardrails.rules.operator-starts-with', message: 'Starts with' }),
    operatorDoesNotStartWith: _({
      id: 'guardrails.rules.operator-does-not-start-with',
      message: 'Does not start with',
    }),
    operatorEndsWith: _({ id: 'guardrails.rules.operator-ends-with', message: 'Ends with' }),
    operatorDoesNotEndWith: _({
      id: 'guardrails.rules.operator-does-not-end-with',
      message: 'Does not end with',
    }),
    operatorIsEmpty: _({ id: 'guardrails.rules.operator-is-empty', message: 'Is empty' }),
    operatorIsNotEmpty: _({
      id: 'guardrails.rules.operator-is-not-empty',
      message: 'Is not empty',
    }),
    operatorMatchesRegex: _({
      id: 'guardrails.rules.operator-matches-regex',
      message: 'Matches regex',
    }),
    operatorGreaterThan: _({
      id: 'guardrails.rules.operator-greater-than',
      message: 'Greater than',
    }),
    operatorGreaterThanOrEqual: _({
      id: 'guardrails.rules.operator-greater-than-or-equal',
      message: 'Greater than or equal',
    }),
    operatorLessThan: _({ id: 'guardrails.rules.operator-less-than', message: 'Less than' }),
    operatorLessThanOrEqual: _({
      id: 'guardrails.rules.operator-less-than-or-equal',
      message: 'Less than or equal',
    }),
    valueLabel: _({ id: 'guardrails.rules.value-label', message: 'Value' }),
    valuePlaceholder: _({ id: 'guardrails.rules.value-placeholder', message: 'Enter value' }),
    valueTrue: _({ id: 'guardrails.rules.value-true', message: 'True' }),
    valueFalse: _({ id: 'guardrails.rules.value-false', message: 'False' }),
    allFields: _({ id: 'guardrails.rules.all-fields', message: 'All fields' }),
    selectFields: _({ id: 'guardrails.rules.select-fields', message: 'Select fields' }),
    fieldsSelected: _({
      id: 'guardrails.rules.fields-selected',
      message: '{count} fields selected',
      values: TEMPLATE_TOKENS,
    }),
    searchFields: _({ id: 'guardrails.rules.search-fields', message: 'Search fields...' }),
    noFieldsFound: _({ id: 'guardrails.rules.no-fields-found', message: 'No fields found' }),
    inputGroup: _({ id: 'guardrails.rules.input-group', message: 'Input' }),
    outputGroup: _({ id: 'guardrails.rules.output-group', message: 'Output' }),
    removeField: _({
      id: 'guardrails.rules.remove-field',
      message: 'Remove field {name}',
      values: TEMPLATE_TOKENS,
    }),
    filterFieldsLabel: _({
      id: 'guardrails.rules.filter-fields-label',
      message: 'Fields to filter',
    }),
    filterFieldsTooltip: _({
      id: 'guardrails.rules.filter-fields-tooltip',
      message: 'Selected fields will be excluded from the input/output of the tool',
    }),
    filterNoSchema: _({
      id: 'guardrails.rules.filter-no-schema',
      message: 'No schema available to show fields',
    }),
  };
}

// Resolves a descriptor the way lingui does with `values: TEMPLATE_TOKENS`, so the English
// defaults carry the same `{{token}}` convention as a translated catalog entry.
const englishRulesTranslate: RulesTranslate = ({ message, values }) =>
  values
    ? message.replace(/\{(\w+)\}/g, (match, token: string) => values[token] ?? match)
    : message;

/** The English chrome strings, resolved without a lingui provider. */
export const GUARDRAIL_RULES_EN_LABELS: GuardrailRulesLabels =
  buildGuardrailRulesLabels(englishRulesTranslate);

/**
 * The same strings flattened to message id to ICU source message, the form the catalogs store:
 * the i18n test compares these against `locales/en.json` verbatim.
 */
export const GUARDRAIL_RULES_EN_MESSAGES: Readonly<Record<string, string>> = Object.freeze(
  (() => {
    const messages: Record<string, string> = {};
    buildGuardrailRulesLabels((descriptor) => {
      messages[descriptor.id] = descriptor.message;
      return descriptor.message;
    });
    return messages;
  })()
);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailRulesLabels(
  catalog?: Partial<GuardrailRulesLabels>,
  overrides?: Partial<GuardrailRulesLabels>
): GuardrailRulesLabels {
  return mergeLabels(GUARDRAIL_RULES_EN_LABELS, catalog, overrides);
}

/** Localized chrome strings of the rules section; per-string `overrides` always win. */
export function useGuardrailRulesLabels(
  overrides?: Partial<GuardrailRulesLabels>
): GuardrailRulesLabels {
  const { _ } = useSafeLingui();
  return useMemo(
    () => resolveGuardrailRulesLabels(buildGuardrailRulesLabels(_), overrides),
    [_, overrides]
  );
}

/**
 * The strings `GuardrailFilterFieldSelector` reads: a `Pick` of the rules block, so the filter
 * and rule pickers cannot word the same string differently, and a full `GuardrailRulesLabels`
 * is accepted wherever these are.
 */
export const GUARDRAIL_FILTER_FIELD_SELECTOR_LABEL_KEYS = [
  'filterFieldsLabel',
  'filterFieldsTooltip',
  'filterNoSchema',
  'moreInformation',
  'selectFields',
  'fieldsSelected',
  'searchFields',
  'noFieldsFound',
  'inputGroup',
  'outputGroup',
  'removeField',
] as const satisfies ReadonlyArray<keyof GuardrailRulesLabels>;

export type GuardrailFilterFieldSelectorLabelKey =
  (typeof GUARDRAIL_FILTER_FIELD_SELECTOR_LABEL_KEYS)[number];

export type GuardrailFilterFieldSelectorLabels = Pick<
  GuardrailRulesLabels,
  GuardrailFilterFieldSelectorLabelKey
>;

function pickGuardrailFilterFieldSelectorLabels(
  source: GuardrailRulesLabels
): GuardrailFilterFieldSelectorLabels {
  const picked = {} as GuardrailFilterFieldSelectorLabels;
  for (const key of GUARDRAIL_FILTER_FIELD_SELECTOR_LABEL_KEYS) picked[key] = source[key];
  return picked;
}

export const GUARDRAIL_FILTER_FIELD_SELECTOR_EN_LABELS: GuardrailFilterFieldSelectorLabels =
  pickGuardrailFilterFieldSelectorLabels(GUARDRAIL_RULES_EN_LABELS);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailFilterFieldSelectorLabels(
  catalog?: Partial<GuardrailFilterFieldSelectorLabels>,
  overrides?: Partial<GuardrailFilterFieldSelectorLabels>
): GuardrailFilterFieldSelectorLabels {
  return mergeLabels(GUARDRAIL_FILTER_FIELD_SELECTOR_EN_LABELS, catalog, overrides);
}

/** Localized chrome strings of the filter field selector; per-string `overrides` always win. */
export function useGuardrailFilterFieldSelectorLabels(
  overrides?: Partial<GuardrailFilterFieldSelectorLabels>
): GuardrailFilterFieldSelectorLabels {
  const catalog = useGuardrailRulesLabels();
  return useMemo(
    () =>
      resolveGuardrailFilterFieldSelectorLabels(
        pickGuardrailFilterFieldSelectorLabels(catalog),
        overrides
      ),
    [catalog, overrides]
  );
}

/**
 * Chrome strings of the centralized section and its details. Validator names and descriptions
 * come from `definitions-copy.ts` or the connector.
 */
export interface CentralizedGuardrailsLabels {
  /** Section heading. */
  title: string;
  /** Body of the section's info popover. */
  info: string;
  /** Link text inside the info popover; rendered only when the host passes `docsHref`. */
  docsLink: string;
  /** Caption under the heading; `{{policyName}}` is emphasized where it lands. */
  policyCaption: string;
  /** Accessible name of a row; `{{name}}` is the guardrail's display name. */
  viewDetails: string;
  // Row and detail fields
  guardrailType: string;
  policyField: string;
  provider: string;
  description: string;
  noDescription: string;
  executionStage: string;
  scopes: string;
  action: string;
  configuration: string;
  /** Advisory shown above the read-only details. */
  managedMessage: string;
  // Origin chips
  originByo: string;
  originUiPath: string;
  // Configuration problems
  statusUnavailable: string;
  statusDisabled: string;
  missingConfigMessage: string;
  disabledConfigMessage: string;
  // Scopes and actions
  scopeAgent: string;
  scopeLlm: string;
  scopeTool: string;
  actionBlock: string;
  actionEscalate: string;
  actionFilter: string;
  actionLog: string;
  /** Optional: tables written before the details took a builder guardrail lack them. */
  actionMask?: string;
  actionFailAndRetry?: string;
  actionUserConfirmation?: string;
  // Execution stages
  stagePre: string;
  stagePost: string;
  stageBoth: string;
  // Configuration values
  parameterEnabled: string;
  parameterDisabled: string;
  /** Fallback label for the entity list when no definition names it. */
  entitiesFallback: string;
  /** Fallback label for the threshold map when no definition names it. */
  thresholdsFallback: string;
  /** Fallback label and options for a built-in's detection scope when no definition names it. */
  detectionScopeFallback?: string;
  detectionScopeText?: string;
  detectionScopeFiles?: string;
  detectionScopeBoth?: string;
  /** An option its definition lists in `previewOptions`: `{{label}}` is the option's own label. */
  previewOptionLabel?: string;
  /** The row's summary line, worded as on the hosts' own guardrail rows; Both reads "Text, Files". */
  scope?: string;
  detection?: string;
  detectionText?: string;
  detectionFiles?: string;
}

/** The subset of `useSafeLingui`'s translator the centralized labels need. */
type CentralizedTranslate = (descriptor: {
  id: string;
  message: string;
  values?: Record<string, string>;
}) => string;

// One builder holds every `_({ id, message })` call, so the English defaults, the flat record
// the catalog test diffs and the runtime lingui path cannot drift. Same shape as
// `definitions-copy.ts`.
// Labels the builder or the list already declare reuse their ids, so the two cannot drift.
function buildCentralizedGuardrailsLabels(
  _: CentralizedTranslate
): Required<CentralizedGuardrailsLabels> {
  return {
    title: _({ id: 'guardrails.centralized.title', message: 'Centralized guardrails' }),
    info: _({
      id: 'guardrails.centralized.info',
      message:
        "Your organization's AI Trust Layer governance policy enforces these guardrails. You cannot edit them here.",
    }),
    docsLink: _({
      id: 'guardrails.centralized.docs-link',
      message: 'View centralized guardrails documentation',
    }),
    policyCaption: _({
      id: 'guardrails.centralized.policy-caption',
      message: 'Enforced by AI Trust Layer policy: {policyName}',
      values: TEMPLATE_TOKENS,
    }),
    viewDetails: _({
      id: 'guardrails.centralized.view-details',
      message: 'View details for {name}',
      values: TEMPLATE_TOKENS,
    }),
    guardrailType: _({ id: 'guardrails.builder.type-label', message: 'Guardrail type' }),
    policyField: _({
      id: 'guardrails.centralized.policy-field',
      message: 'AI Trust Layer policy',
    }),
    provider: _({ id: 'guardrails.list.provider', message: 'Provider' }),
    description: _({
      id: 'guardrails.builder.description-label',
      message: 'Guardrail description',
    }),
    noDescription: _({
      id: 'guardrails.centralized.no-description',
      message: 'No description available.',
    }),
    executionStage: _({
      id: 'guardrails.centralized.execution-stage',
      message: 'Execution stage',
    }),
    scopes: _({ id: 'guardrails.builder.scopes-label', message: 'Scopes' }),
    action: _({ id: 'guardrails.centralized.action', message: 'Action' }),
    configuration: _({ id: 'guardrails.centralized.configuration', message: 'Configuration' }),
    managedMessage: _({
      id: 'guardrails.centralized.managed-message',
      message:
        "Your organization's AI Trust Layer governance policy manages this configuration. You cannot edit it here.",
    }),
    originByo: _({ id: 'guardrails.list.byo', message: 'BYO' }),
    originUiPath: _({ id: 'guardrails.centralized.origin-uipath', message: 'UiPath managed' }),
    statusUnavailable: _({ id: 'guardrails.list.status-unavailable', message: 'Unavailable' }),
    statusDisabled: _({ id: 'guardrails.list.status-disabled', message: 'Disabled' }),
    missingConfigMessage: _({
      id: 'guardrails.centralized.missing-config-message',
      message:
        "This guardrail's configuration could not be found — it may have been deleted. Contact your administrator to fix the AI Trust Layer policy.",
    }),
    disabledConfigMessage: _({
      id: 'guardrails.centralized.disabled-config-message',
      message:
        "This guardrail's configuration has been disabled. Contact your administrator to re-enable it.",
    }),
    scopeAgent: _({ id: 'guardrails.builder.scope-agent-label', message: 'Agent' }),
    scopeLlm: _({ id: 'guardrails.builder.scope-llm-label', message: 'LLM calls' }),
    scopeTool: _({ id: 'guardrails.builder.scope-tool-label', message: 'Tools' }),
    actionBlock: _({ id: 'guardrails.builder.action-block-label', message: 'Block' }),
    actionEscalate: _({ id: 'guardrails.builder.action-escalate-label', message: 'Escalate' }),
    actionFilter: _({ id: 'guardrails.builder.action-filter-label', message: 'Filter' }),
    actionLog: _({ id: 'guardrails.builder.action-log-label', message: 'Log' }),
    actionMask: _({ id: 'guardrails.builder.action-mask-label', message: 'Mask' }),
    actionFailAndRetry: _({
      id: 'guardrails.builder.action-fail-and-retry-label',
      message: 'Fail & retry',
    }),
    actionUserConfirmation: _({
      id: 'guardrails.builder.action-user-confirmation-label',
      message: 'User confirmation',
    }),
    stagePre: _({ id: 'guardrails.centralized.stage-pre', message: 'Pre-execution' }),
    stagePost: _({ id: 'guardrails.centralized.stage-post', message: 'Post-execution' }),
    stageBoth: _({ id: 'guardrails.centralized.stage-both', message: 'Pre & post-execution' }),
    parameterEnabled: _({ id: 'guardrails.centralized.parameter-enabled', message: 'Enabled' }),
    parameterDisabled: _({ id: 'guardrails.centralized.parameter-disabled', message: 'Disabled' }),
    entitiesFallback: _({
      id: 'guardrails.centralized.entities-fallback',
      message: 'Entities to detect',
    }),
    thresholdsFallback: _({
      id: 'guardrails.centralized.thresholds-fallback',
      message: 'Detection thresholds',
    }),
    detectionScopeFallback: _({
      id: 'guardrails.centralized.detection-scope-fallback',
      message: 'Detection scope',
    }),
    detectionScopeText: _({
      id: 'guardrails.centralized.detection-scope-text',
      message: 'Text only',
    }),
    detectionScopeFiles: _({
      id: 'guardrails.centralized.detection-scope-files',
      message: 'Files only',
    }),
    detectionScopeBoth: _({
      id: 'guardrails.centralized.detection-scope-both',
      message: 'Text and files',
    }),
    // The form's string, so the catalogs carry one translation of it.
    previewOptionLabel: _({
      id: 'guardrails.form.preview-option-label',
      message: '{label} (Preview)',
      values: TEMPLATE_TOKENS,
    }),
    scope: _({ id: 'guardrails.centralized.scope', message: 'Scope' }),
    detection: _({ id: 'guardrails.centralized.detection', message: 'Detection' }),
    detectionText: _({ id: 'guardrails.centralized.detection-text', message: 'Text' }),
    detectionFiles: _({ id: 'guardrails.centralized.detection-files', message: 'Files' }),
  };
}

// Resolves a descriptor the way lingui does with `values: TEMPLATE_TOKENS`, so the English
// defaults carry the same `{{token}}` convention as a translated catalog entry.
const englishCentralizedTranslate: CentralizedTranslate = ({ message, values }) =>
  values
    ? message.replace(/\{(\w+)\}/g, (match, token: string) => values[token] ?? match)
    : message;

/** The English chrome strings, resolved without a lingui provider. */
export const CENTRALIZED_GUARDRAILS_EN_LABELS: Required<CentralizedGuardrailsLabels> =
  buildCentralizedGuardrailsLabels(englishCentralizedTranslate);

/**
 * The same strings flattened to message id to ICU source message, the form the catalogs store:
 * the i18n test compares these against `locales/en.json` verbatim.
 */
export const CENTRALIZED_GUARDRAILS_EN_MESSAGES: Readonly<Record<string, string>> = Object.freeze(
  (() => {
    const messages: Record<string, string> = {};
    buildCentralizedGuardrailsLabels((descriptor) => {
      messages[descriptor.id] = descriptor.message;
      return descriptor.message;
    });
    return messages;
  })()
);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveCentralizedGuardrailsLabels(
  catalog?: Partial<CentralizedGuardrailsLabels>,
  overrides?: Partial<CentralizedGuardrailsLabels>
): Required<CentralizedGuardrailsLabels> {
  return mergeLabels<Required<CentralizedGuardrailsLabels>>(
    CENTRALIZED_GUARDRAILS_EN_LABELS,
    catalog,
    overrides
  );
}

/** Localized chrome strings of the centralized section; per-string `overrides` always win. */
export function useCentralizedGuardrailsLabels(
  overrides?: Partial<CentralizedGuardrailsLabels>
): Required<CentralizedGuardrailsLabels> {
  const { _ } = useSafeLingui();
  return useMemo(
    () => resolveCentralizedGuardrailsLabels(buildCentralizedGuardrailsLabels(_), overrides),
    [_, overrides]
  );
}

/** Strings of `SubagentGuardrailDetails` and its origin chip. */
export interface SubagentGuardrailDetailsLabels {
  /** Origin chip of a guardrail set on one of the agent's tools. */
  originTool: string;
  /** Origin chip of a guardrail set on the main agent. */
  originAgent: string;
  /** Notices; `{{toolName}}` is the tool the guardrail is set on. */
  noticeTool: string;
  noticeToolNotApplied: string;
  noticeAgent: string;
  noticeAgentNotApplied: string;
  /** Link to the guardrail's editor; `{{toolName}}` is the tool it opens on. */
  editOnTool: string;
  editOnAgent: string;
  /** Label of the reasons field; `{{subagentName}}` is the subagent's name. */
  whyApplies: string;
  whyNotApplies: string;
  /** Reasons; `{{tools}}` lists the tools that decide it. */
  reasonLlm: string;
  reasonTool: string;
  reasonToolNotApplied: string;
  reasonAgent: string;
}

function buildSubagentGuardrailDetailsLabels(
  _: CentralizedTranslate
): SubagentGuardrailDetailsLabels {
  return {
    originTool: _({ id: 'guardrails.subagent.origin-tool', message: 'Tool guardrail' }),
    originAgent: _({ id: 'guardrails.subagent.origin-agent', message: 'Main agent' }),
    noticeTool: _({
      id: 'guardrails.subagent.notice-tool',
      message:
        'This guardrail is set on {toolName} and applies to this subagent. You cannot edit it here.',
      values: TEMPLATE_TOKENS,
    }),
    noticeToolNotApplied: _({
      id: 'guardrails.subagent.notice-tool-not-applied',
      message:
        "This guardrail is set on {toolName} but doesn't apply to this subagent. You cannot edit it here.",
      values: TEMPLATE_TOKENS,
    }),
    noticeAgent: _({
      id: 'guardrails.subagent.notice-agent',
      message:
        'This guardrail is configured on the main agent and applies to this subagent. You cannot edit it here.',
    }),
    noticeAgentNotApplied: _({
      id: 'guardrails.subagent.notice-agent-not-applied',
      message:
        "This guardrail is configured on the main agent but doesn't apply to this subagent. You cannot edit it here.",
    }),
    editOnTool: _({
      id: 'guardrails.subagent.edit-on-tool',
      message: 'Edit on {toolName}',
      values: TEMPLATE_TOKENS,
    }),
    editOnAgent: _({ id: 'guardrails.subagent.edit-on-agent', message: 'Edit on the agent' }),
    whyApplies: _({
      id: 'guardrails.subagent.why-applies',
      message: 'Why it applies to {subagentName}',
      values: TEMPLATE_TOKENS,
    }),
    whyNotApplies: _({
      id: 'guardrails.subagent.why-not-applies',
      message: "Why it doesn't apply to {subagentName}",
      values: TEMPLATE_TOKENS,
    }),
    reasonLlm: _({
      id: 'guardrails.subagent.reason-llm',
      message: "LLM scope, so it checks every model call, including the subagent's",
    }),
    reasonTool: _({
      id: 'guardrails.subagent.reason-tool',
      message: 'Tool scope. Tools enabled for this subagent: {tools}',
      values: TEMPLATE_TOKENS,
    }),
    reasonToolNotApplied: _({
      id: 'guardrails.subagent.reason-tool-not-applied',
      message:
        'Tool scope. Tools not enabled for this subagent: {tools}. Enable one in Tools to apply this guardrail.',
      values: TEMPLATE_TOKENS,
    }),
    reasonAgent: _({
      id: 'guardrails.subagent.reason-agent',
      message: 'Agent scope, which runs on the main agent only',
    }),
  };
}

/** The English subagent strings, resolved without a lingui provider. */
export const SUBAGENT_GUARDRAIL_DETAILS_EN_LABELS: SubagentGuardrailDetailsLabels =
  buildSubagentGuardrailDetailsLabels(englishCentralizedTranslate);

/** The same strings as message id to ICU source message, compared against `locales/en.json`. */
export const SUBAGENT_GUARDRAIL_DETAILS_EN_MESSAGES: Readonly<Record<string, string>> =
  Object.freeze(
    (() => {
      const messages: Record<string, string> = {};
      buildSubagentGuardrailDetailsLabels((descriptor) => {
        messages[descriptor.id] = descriptor.message;
        return descriptor.message;
      });
      return messages;
    })()
  );

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveSubagentGuardrailDetailsLabels(
  catalog?: Partial<SubagentGuardrailDetailsLabels>,
  overrides?: Partial<SubagentGuardrailDetailsLabels>
): SubagentGuardrailDetailsLabels {
  return mergeLabels(SUBAGENT_GUARDRAIL_DETAILS_EN_LABELS, catalog, overrides);
}

/** Localized strings of `SubagentGuardrailDetails`; per-string `overrides` always win. */
export function useSubagentGuardrailDetailsLabels(
  overrides?: Partial<SubagentGuardrailDetailsLabels>
): SubagentGuardrailDetailsLabels {
  const { _ } = useSafeLingui();
  return useMemo(
    () => resolveSubagentGuardrailDetailsLabels(buildSubagentGuardrailDetailsLabels(_), overrides),
    [_, overrides]
  );
}

/**
 * The chrome strings `GuardrailScopeSelector` reads, for hosts that mount it on its own rather
 * than through `GuardrailBuilder`.
 *
 * A `Pick` over the builder's own keys, resolved from the same `guardrails.builder.*` ids, so
 * the two paths cannot word the same string differently. `GuardrailBuilderLabels` is therefore
 * accepted wherever these are.
 */
export const GUARDRAIL_SCOPE_SELECTOR_LABEL_KEYS = [
  'scopesLabel',
  'toolsLabel',
  'scopeAgentLabel',
  'scopeLlmLabel',
  'scopeToolLabel',
] as const satisfies ReadonlyArray<keyof GuardrailBuilderLabels>;

export type GuardrailScopeSelectorLabelKey = (typeof GUARDRAIL_SCOPE_SELECTOR_LABEL_KEYS)[number];

export type GuardrailScopeSelectorLabels = Pick<
  GuardrailBuilderLabels,
  GuardrailScopeSelectorLabelKey
>;

export const GUARDRAIL_SCOPE_SELECTOR_EN_LABELS: GuardrailScopeSelectorLabels =
  pickGuardrailBuilderLabels(GUARDRAIL_BUILDER_EN_LABELS, GUARDRAIL_SCOPE_SELECTOR_LABEL_KEYS);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailScopeSelectorLabels(
  catalog?: Partial<GuardrailScopeSelectorLabels>,
  overrides?: Partial<GuardrailScopeSelectorLabels>
): GuardrailScopeSelectorLabels {
  return mergeLabels(GUARDRAIL_SCOPE_SELECTOR_EN_LABELS, catalog, overrides);
}

/** Localized chrome strings of the scope selector; per-string `overrides` always win. */
export function useGuardrailScopeSelectorLabels(
  overrides?: Partial<GuardrailScopeSelectorLabels>
): GuardrailScopeSelectorLabels {
  const catalog = useGuardrailBuilderLabels();
  return useMemo(
    () =>
      resolveGuardrailScopeSelectorLabels(
        pickGuardrailBuilderLabels(catalog, GUARDRAIL_SCOPE_SELECTOR_LABEL_KEYS),
        overrides
      ),
    [catalog, overrides]
  );
}

/**
 * The builder chrome `CustomGuardrailBuilder` shares with `GuardrailBuilder`, resolved from the
 * same `guardrails.builder.*` ids so the two screens cannot word the same string differently.
 */
export const CUSTOM_GUARDRAIL_BUILDER_REUSED_LABEL_KEYS = [
  'nameLabel',
  'namePlaceholder',
  'descriptionLabel',
  'descriptionPlaceholder',
  'evalsLabel',
  'evalsInfoAriaLabel',
  'evalsTooltip',
  'saveAsNew',
  'cancel',
  'save',
  'mixedScopesAlsoApplied',
  'mixedScopesSaveAsNewHint',
  'nameRequiredError',
  'nameDuplicateError',
  'blockReasonRequiredError',
  'maxFailedAttemptsError',
  'filterFieldsRequiredError',
  'recipientRequiredError',
  'actionAppRequiredError',
] as const satisfies ReadonlyArray<keyof GuardrailBuilderLabels>;

export type CustomGuardrailBuilderReusedLabelKey =
  (typeof CUSTOM_GUARDRAIL_BUILDER_REUSED_LABEL_KEYS)[number];

/**
 * Chrome strings of the custom guardrail builder: its own titles, help line and rules messages,
 * plus the builder chrome it shares with `GuardrailBuilder`. The sections it composes resolve
 * their own strings.
 *
 * Values may contain `{{placeholder}}` tokens; interpolate with `formatGuardrailFormMessage`.
 */
export interface CustomGuardrailBuilderLabels
  extends Pick<GuardrailBuilderLabels, CustomGuardrailBuilderReusedLabelKey> {
  addTitle: string;
  editTitle: string;
  /** First sentence of the help line. */
  helpText: string;
  /** Second sentence of the help line, rendered only with `docsHref`: `{{docsLink}}`. */
  helpDocs: string;
  /** Text of the documentation link. */
  docsLink: string;
  rulesRequiredError: string;
  rulesInvalidError: string;
  /** An always rule next to other rules. */
  rulesAlwaysCombinedError: string;
  /**
   * User confirmation with a rule that reads the tool's output. Optional so a complete label object
   * written before it existed still compiles; it always resolves.
   */
  rulesInputOnlyError?: string;
  /** A rule whose specific field selection holds no fields. */
  ruleFieldsRequiredError: string;
  ruleValueRequiredError: string;
}

type CustomGuardrailBuilderOwnLabels = Omit<
  CustomGuardrailBuilderLabels,
  CustomGuardrailBuilderReusedLabelKey
>;

/** The subset of `useSafeLingui`'s translator the custom builder labels need. */
type CustomGuardrailBuilderTranslate = (descriptor: {
  id: string;
  message: string;
  values?: Record<string, string>;
}) => string;

// One builder holds every `_({ id, message })` call, so the English defaults, the flat record
// the catalog test diffs and the runtime lingui path cannot drift. Same shape as
// `definitions-copy.ts`.
function buildCustomGuardrailBuilderLabels(
  _: CustomGuardrailBuilderTranslate
): Required<CustomGuardrailBuilderOwnLabels> {
  return {
    addTitle: _({ id: 'guardrails.custom-builder.add-title', message: 'Add custom guardrail' }),
    editTitle: _({ id: 'guardrails.custom-builder.edit-title', message: 'Edit custom guardrail' }),
    helpText: _({
      id: 'guardrails.custom-builder.help-text',
      message:
        'Guardrail is a collection of rules and action that should happen when all of the rules are met.',
    }),
    helpDocs: _({
      id: 'guardrails.custom-builder.help-docs',
      message: 'Learn more about Guardrail rules and actions {docsLink}',
      values: TEMPLATE_TOKENS,
    }),
    docsLink: _({ id: 'guardrails.custom-builder.docs-link', message: 'here' }),
    rulesRequiredError: _({
      id: 'guardrails.custom-builder.rules-required-error',
      message: 'At least one rule is required',
    }),
    rulesInvalidError: _({
      id: 'guardrails.custom-builder.rules-invalid-error',
      message: 'One or more rules are invalid',
    }),
    rulesAlwaysCombinedError: _({
      id: 'guardrails.custom-builder.rules-always-combined-error',
      message: "You cannot combine an 'Always enforce guardrail' with any other rule type",
    }),
    rulesInputOnlyError: _({
      id: 'guardrails.custom-builder.rules-input-only-error',
      message: 'User confirmation needs rules that check only input fields or run pre-execution',
    }),
    ruleFieldsRequiredError: _({
      id: 'guardrails.custom-builder.rule-fields-required-error',
      message: 'Fields selection is required',
    }),
    ruleValueRequiredError: _({
      id: 'guardrails.custom-builder.rule-value-required-error',
      message: 'Value is required',
    }),
  };
}

// Resolves a descriptor the way lingui does with `values: TEMPLATE_TOKENS`, so the English
// defaults carry the same `{{token}}` convention as a translated catalog entry.
const englishCustomGuardrailBuilderTranslate: CustomGuardrailBuilderTranslate = ({
  message,
  values,
}) =>
  values
    ? message.replace(/\{(\w+)\}/g, (match, token: string) => values[token] ?? match)
    : message;

/** The English chrome strings, resolved without a lingui provider. */
export const CUSTOM_GUARDRAIL_BUILDER_EN_LABELS: Required<CustomGuardrailBuilderLabels> = {
  ...pickGuardrailBuilderLabels(
    GUARDRAIL_BUILDER_EN_LABELS,
    CUSTOM_GUARDRAIL_BUILDER_REUSED_LABEL_KEYS
  ),
  ...buildCustomGuardrailBuilderLabels(englishCustomGuardrailBuilderTranslate),
};

/**
 * The builder's own strings flattened to message id to ICU source message, the form the
 * catalogs store: the i18n test compares these against `locales/en.json` verbatim. The shared
 * builder chrome is the builder block's, and is not repeated here.
 */
export const CUSTOM_GUARDRAIL_BUILDER_EN_MESSAGES: Readonly<Record<string, string>> = Object.freeze(
  (() => {
    const messages: Record<string, string> = {};
    buildCustomGuardrailBuilderLabels((descriptor) => {
      messages[descriptor.id] = descriptor.message;
      return descriptor.message;
    });
    return messages;
  })()
);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveCustomGuardrailBuilderLabels(
  catalog?: Partial<CustomGuardrailBuilderLabels>,
  overrides?: Partial<CustomGuardrailBuilderLabels>
): Required<CustomGuardrailBuilderLabels> {
  return mergeLabels<Required<CustomGuardrailBuilderLabels>>(
    CUSTOM_GUARDRAIL_BUILDER_EN_LABELS,
    catalog,
    overrides
  );
}

/** Localized chrome strings of the custom guardrail builder; per-string `overrides` always win. */
export function useCustomGuardrailBuilderLabels(
  overrides?: Partial<CustomGuardrailBuilderLabels>
): Required<CustomGuardrailBuilderLabels> {
  const { _ } = useSafeLingui();
  const builder = useGuardrailBuilderLabels();
  return useMemo(
    () =>
      resolveCustomGuardrailBuilderLabels(
        {
          ...pickGuardrailBuilderLabels(builder, CUSTOM_GUARDRAIL_BUILDER_REUSED_LABEL_KEYS),
          ...buildCustomGuardrailBuilderLabels(_),
        },
        overrides
      ),
    [_, builder, overrides]
  );
}

/**
 * Chrome of the classifier editors and of `useClassifierGuardrailParameters`, in Agents' English
 * (UiPath/Agents#6449). The parameters' own labels come from the definition.
 */
export interface GuardrailClassifierLabels {
  moreInformation: string;
  /** `{{count}}` questions selected. */
  pickerSummary: string;
  searchPlaceholder: string;
  searchLabel: string;
  noMatches: string;
  /** `{{category}}`. */
  selectAllInCategory: string;
  /** `{{name}}`, the question's id; also `severityCutoff` and `questionStrictness`. */
  questionDetails: string;
  criteriaYes: string;
  criteriaNo: string;
  levelsIntro: string;
  severityCutoffLabel: string;
  severityCutoff: string;
  severityLow: string;
  severityModerate: string;
  severityHigh: string;
  severityCritical: string;
  strictnessLabel: string;
  questionStrictness: string;
  thresholdStrict: string;
  thresholdBalanced: string;
  thresholdLenient: string;
  addQuestion: string;
  questionPlaceholder: string;
  /** A custom question's card title: `{{position}}`. */
  customQuestionTitle: string;
  /** `{{label}}` (the parameter's) and `{{position}}`; also the two below. */
  customQuestion: string;
  removeCustomQuestion: string;
  customQuestionStrictness: string;
  criteriaTrueLabel: string;
  criteriaTruePlaceholder: string;
  criteriaFalseLabel: string;
  criteriaFalsePlaceholder: string;
  /** On the picker when Save finds no question. */
  questionsRequired: string;
  /** Under the model when it was saved without a vendor. */
  modelVendorMissing: string;
}

type ClassifierTranslate = (descriptor: {
  id: string;
  message: string;
  values?: Record<string, string>;
}) => string;

function buildGuardrailClassifierLabels(_: ClassifierTranslate): GuardrailClassifierLabels {
  return {
    moreInformation: _({ id: 'guardrails.form.more-information', message: 'More information' }),
    pickerSummary: _({
      id: 'guardrails.classifier.picker-summary',
      message: '{count} selected — pick any across categories, or add your own below.',
      values: TEMPLATE_TOKENS,
    }),
    searchPlaceholder: _({
      id: 'guardrails.classifier.search-placeholder',
      message: 'Search questions',
    }),
    searchLabel: _({
      id: 'guardrails.classifier.search-label',
      message: 'Search classifier questions',
    }),
    noMatches: _({
      id: 'guardrails.classifier.no-matches',
      message: 'No predefined questions match your search.',
    }),
    selectAllInCategory: _({
      id: 'guardrails.classifier.select-all-in-category',
      message: 'Select all in {category}',
      values: TEMPLATE_TOKENS,
    }),
    questionDetails: _({
      id: 'guardrails.classifier.question-details',
      message: 'Question details for {name}',
      values: TEMPLATE_TOKENS,
    }),
    criteriaYes: _({ id: 'guardrails.classifier.criteria-yes', message: 'Counts as yes (flag):' }),
    criteriaNo: _({ id: 'guardrails.classifier.criteria-no', message: 'Counts as no:' }),
    levelsIntro: _({
      id: 'guardrails.classifier.levels-intro',
      message:
        'Severity levels, lowest to highest; flags when the graded severity reaches the threshold:',
    }),
    severityCutoffLabel: _({
      id: 'guardrails.classifier.severity-cutoff-label',
      message: 'Flag when severity reaches',
    }),
    severityCutoff: _({
      id: 'guardrails.classifier.severity-cutoff',
      message: 'Severity cutoff for {name}',
      values: TEMPLATE_TOKENS,
    }),
    severityLow: _({ id: 'guardrails.classifier.severity-low', message: 'Low' }),
    severityModerate: _({ id: 'guardrails.classifier.severity-moderate', message: 'Moderate' }),
    severityHigh: _({ id: 'guardrails.classifier.severity-high', message: 'High' }),
    severityCritical: _({ id: 'guardrails.classifier.severity-critical', message: 'Critical' }),
    strictnessLabel: _({ id: 'guardrails.classifier.strictness-label', message: 'Strictness' }),
    questionStrictness: _({
      id: 'guardrails.classifier.question-strictness',
      message: 'Flag threshold for {name}',
      values: TEMPLATE_TOKENS,
    }),
    thresholdStrict: _({ id: 'guardrails.classifier.threshold-strict', message: 'Strict' }),
    thresholdBalanced: _({ id: 'guardrails.classifier.threshold-balanced', message: 'Balanced' }),
    thresholdLenient: _({ id: 'guardrails.classifier.threshold-lenient', message: 'Lenient' }),
    addQuestion: _({ id: 'guardrails.classifier.add-question', message: 'Add' }),
    questionPlaceholder: _({
      id: 'guardrails.classifier.question-placeholder',
      message: 'A yes/no question about the payload, where yes means it gets flagged.',
    }),
    customQuestionTitle: _({
      id: 'guardrails.classifier.custom-question-title',
      message: 'Question {position}',
      values: TEMPLATE_TOKENS,
    }),
    customQuestion: _({
      id: 'guardrails.classifier.custom-question',
      message: '{label} {position}',
      values: TEMPLATE_TOKENS,
    }),
    removeCustomQuestion: _({
      id: 'guardrails.classifier.remove-custom-question',
      message: 'Remove {label} {position}',
      values: TEMPLATE_TOKENS,
    }),
    customQuestionStrictness: _({
      id: 'guardrails.classifier.custom-question-strictness',
      message: 'Flag threshold for {label} {position}',
      values: TEMPLATE_TOKENS,
    }),
    criteriaTrueLabel: _({
      id: 'guardrails.classifier.criteria-true-label',
      message: 'Counts as yes (flags) — optional',
    }),
    criteriaTruePlaceholder: _({
      id: 'guardrails.classifier.criteria-true-placeholder',
      message: "What makes the answer yes, e.g. 'The content commits to a refund.'",
    }),
    criteriaFalseLabel: _({
      id: 'guardrails.classifier.criteria-false-label',
      message: 'Counts as no — optional',
    }),
    criteriaFalsePlaceholder: _({
      id: 'guardrails.classifier.criteria-false-placeholder',
      message: "What makes the answer no, e.g. 'Only the refund policy is explained.'",
    }),
    questionsRequired: _({
      id: 'guardrails.classifier.questions-required',
      message: 'Pick at least one question or add your own.',
    }),
    modelVendorMissing: _({
      id: 'guardrails.classifier.model-vendor-missing',
      message: 'This model has no vendor. Pick the model again.',
    }),
  };
}

const englishClassifierTranslate: ClassifierTranslate = ({ message, values }) =>
  values
    ? message.replace(/\{(\w+)\}/g, (match, token: string) => values[token] ?? match)
    : message;

/** The English chrome strings, resolved without a lingui provider. */
export const GUARDRAIL_CLASSIFIER_EN_LABELS: GuardrailClassifierLabels =
  buildGuardrailClassifierLabels(englishClassifierTranslate);

/** Message id to ICU source, as `locales/en.json` stores them. */
export const GUARDRAIL_CLASSIFIER_EN_MESSAGES: Readonly<Record<string, string>> = Object.freeze(
  (() => {
    const messages: Record<string, string> = {};
    buildGuardrailClassifierLabels((descriptor) => {
      messages[descriptor.id] = descriptor.message;
      return descriptor.message;
    });
    return messages;
  })()
);

/** Merge English defaults, a loaded catalog, and per-string overrides (undefined skipped). */
export function resolveGuardrailClassifierLabels(
  catalog?: Partial<GuardrailClassifierLabels>,
  overrides?: Partial<GuardrailClassifierLabels>
): GuardrailClassifierLabels {
  return mergeLabels(GUARDRAIL_CLASSIFIER_EN_LABELS, catalog, overrides);
}

/** Localized chrome strings of the classifier editors; per-string `overrides` always win. */
export function useGuardrailClassifierLabels(
  overrides?: Partial<GuardrailClassifierLabels>
): GuardrailClassifierLabels {
  const { _ } = useSafeLingui();
  return useMemo(
    () => resolveGuardrailClassifierLabels(buildGuardrailClassifierLabels(_), overrides),
    [_, overrides]
  );
}
