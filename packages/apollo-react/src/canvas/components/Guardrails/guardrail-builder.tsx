import {
  Alert,
  AlertDescription,
  cn,
  FormField,
  Input,
  Label,
  Separator,
} from '@uipath/apollo-wind';
import { Info } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  GUARDRAIL_BYO_VALIDATOR_TYPE,
  GUARDRAIL_MAX_FAILED_ATTEMPTS,
  type GuardrailAction,
  type GuardrailAppPickerContext,
  type GuardrailBuilderErrors,
  type GuardrailBuilderValue,
  type GuardrailDefinition,
  type GuardrailRecipientSearchContext,
  type GuardrailScope,
  type GuardrailSelector,
  type GuardrailStaticRecipientContext,
} from './builder-types';
import {
  createDefaultGuardrailAction,
  type GuardrailBuilderFormData,
  generateGuardrailId,
  getGuardrailActionErrorFields,
  getGuardrailSelectorErrorFields,
  initGuardrailBuilderFormData,
  isGuardrailScopeSupported,
  withSupportedScopes,
} from './builder-utils';
import {
  CLASSIFIER_PARAMETER_IDS,
  CLASSIFIER_VALIDATOR,
  hasClassifierQuestionOnUser,
} from './classifier-utils';
import { ActionScopesBanner } from './components/action-scopes-banner';
import { GuardrailActionSection } from './components/guardrail-action-section';
import { GuardrailEvalsToggle } from './components/guardrail-evals-toggle';
import { GuardrailFileSupportIndicator } from './components/guardrail-file-support-indicator';
import { GuardrailNameFields } from './components/guardrail-name-fields';
import { GuardrailScopeSelector } from './components/guardrail-scope-selector';
import { GuardrailStatusBanner } from './components/guardrail-status-banner';
import { MixedScopesBanner } from './components/mixed-scopes-banner';
import { nonBlankPolicyName, PolicyNameText } from './components/policy-name-text';
import { isPolicyDisabledGuardrailDefinition } from './definitions-enrich';
import { GuardrailFormLayout } from './guardrail-form-layout';
import { GuardrailValidatorForm } from './guardrail-validator-form';
import {
  formatGuardrailFormMessage,
  type GuardrailBuilderLabels,
  useGuardrailBuilderLabels,
} from './i18n';
import type { GuardrailValidatorFormProps } from './types';
import { type GuardrailErrorMerges, useGuardrailFormErrors } from './use-guardrail-form-errors';
import { useSwallowEnter } from './use-swallow-enter';
import {
  dropEmptyOptionalParameters,
  GUARDRAIL_DETECTION_SCOPE_PARAMETER_ID,
  getGuardrailDetectionScope,
  getOutOfRangeParameterIds,
  getRequiredEmptyParameterIds,
  type SyncMapEnumParametersOptions,
  syncMapEnumParameters,
} from './utils';

const EMPTY_PARAM_IDS: ReadonlySet<string> = new Set();

const ALL_SCOPES: readonly GuardrailScope[] = ['Agent', 'Llm', 'Tool'];

// What these detect may come from the user, who must not be the one to let it through.
const NO_USER_CONFIRMATION_VALIDATORS: ReadonlySet<string> = new Set([
  'harmful_content',
  'prompt_injection',
  'user_prompt_attacks',
]);

// Host parameter errors merge over the internal ones per parameter id.
const BUILDER_ERROR_MERGES: GuardrailErrorMerges<GuardrailBuilderErrors> = {
  parameters: { merge: (internal, host) => ({ ...internal, ...host }) },
};

export interface GuardrailBuilderProps {
  /**
   * Drives the Dialog in modal mode only. Form state initializes from
   * `definition`/`guardrail`/`defaultName` at mount — remount (with a new `key`) to reset.
   */
  open: boolean;
  definition: GuardrailDefinition;
  /** Where the screen was opened from. The scope selector renders only when 'Agent'. */
  scope: GuardrailScope;
  /** Edit mode: initial value, copied verbatim into form state. */
  guardrail?: GuardrailBuilderValue;
  /** Default name for new guardrails (host-generated unique name). */
  defaultName?: string;
  /** Other guardrail names, for case-insensitive duplicate validation. */
  existingNames?: string[];
  /** Current tool node name — pre-selected as matchNames when creating at Tool scope. */
  toolName?: string;
  /** Tool names available for targeting (shown when Tool scope is selected). */
  availableToolNames?: string[];
  /** Lock the scope selector when the definition allows a single scope (Agents' rule). */
  lockSingleScope?: boolean;
  onSave: (guardrail: GuardrailBuilderValue) => void;
  onCancel: () => void;
  /**
   * Presence renders the "Save as new" secondary action (same validation gate as Save). The
   * copy gets a fresh id, so it never shares one with the original.
   *
   * The copy carries the **original guardrail's selector verbatim**, including scopes the
   * current screen does not show: opened from a Tool, the scope selector is hidden, so a
   * mixed-scope guardrail duplicated there still targets the Agent and any other tools it
   * already covered. That is deliberate — "save as new" duplicates a guardrail rather than
   * re-scoping it, and silently narrowing coverage would be the more dangerous default for a
   * safety control. A host that wants the copy scoped to the current tool owns that
   * transformation: narrow `guardrail.selector` before persisting what this callback hands you.
   */
  onSaveAsNew?: (guardrail: GuardrailBuilderValue) => void;
  /** Pre-localized labels; renders the mixed-scopes banner when non-null. */
  otherAppliedScopes?: { scopes: string[]; tools: string[] } | null;
  inline?: boolean;
  hideHeader?: boolean;
  dialogMaxWidth?: number;
  /** Overrides the computed "Add/Edit {{name}} guardrail" title. */
  title?: ReactNode;
  /**
   * Name a bring-your-own definition by its configuration (`byoValidatorName`) in the computed
   * title, as both products' legacy builders do.
   */
  byoDisplay?: boolean;
  /**
   * Render a read-only Provider field (the definition's `byoConnectorName`) above the name, as
   * Flow's legacy builder does. Only a definition with a connector has one.
   */
  providerField?: boolean;
  /**
   * Name of the AI Trust Layer policy, for the banner on a definition that policy disabled
   * (`disabledReason: 'Policy'`). The host already has it for `CentralizedGuardrailsSection`.
   * Blank or absent, the banner says "your organization's AI Trust Layer policy" instead.
   */
  policyName?: string;
  /**
   * Where the enable-for-evaluations switch renders. Default 'form'. With 'none' it renders
   * nowhere, and the saved value keeps `enabledForEvals` as it was seeded.
   */
  evalsTogglePlacement?: 'form' | 'footer' | 'none';
  /**
   * Hide the action section, for a host that only needs the validator and its parameters. The
   * action then no longer gates Save; the saved value still carries it, the default
   * `{ $actionType: 'log', severityLevel: 'Info' }` for a new guardrail (or the first of
   * `allowedActionTypes`) and the stored one for an edited guardrail. Host `errors` on action
   * fields still gate Save.
   */
  hideAction?: boolean;
  /**
   * The action types to offer (e.g. log and block only, for a host with no escalation). A new
   * guardrail starts on the first of them when log is not among them. Filter is not one: this
   * builder has no field picker to edit it (`CustomGuardrailBuilder` does). Mask is offered only
   * with `showMask`, fail & retry with `showFailAndRetry` and user confirmation with
   * `showUserConfirmation`.
   */
  allowedActionTypes?: ReadonlyArray<Exclude<GuardrailAction['$actionType'], 'filter'>>;
  /**
   * Offer the mask action (PII masking), for a host whose backend supports it. Never offered
   * when opened from an LLM call (`scope="Llm"`). While mask is selected the LLM calls scope is
   * dropped from the value and its chip disabled: LLM calls can be masked through the AI Trust Layer
   * policy instead. While mask is selected a detection scope other than Text blocks Save.
   */
  showMask?: boolean;
  /**
   * Offer the fail & retry action, for a host whose runtime supports it. Offered only where a tool
   * can be targeted. While it is selected the other scopes are left out of the value and their
   * chips disabled, with a warning when the edited guardrail covered them; another action brings
   * them back.
   */
  showFailAndRetry?: boolean;
  /**
   * Offer the user confirmation action, for an agent that chats with a user and a runtime that can
   * ask them. It targets tools as fail & retry does. Never offered for harmful content, prompt
   * injection or user prompt attacks.
   */
  showUserConfirmation?: boolean;
  /**
   * Hide the severity level select for a log action, for a host whose log action has no
   * severity. A new guardrail still saves the default `'Info'` and an edited one its stored
   * `severityLevel`; the host overwrites it on save if it needs another.
   */
  hideLogSeverity?: boolean;
  renderRecipientSearch?: (ctx: GuardrailRecipientSearchContext) => ReactNode;
  /**
   * Replace the editor for static/asset recipients (types 3/4/5/6). Return `undefined` to
   * fall through to the built-in plain input.
   */
  renderStaticRecipient?: (ctx: GuardrailStaticRecipientContext) => ReactNode | undefined;
  renderAppPicker?: (ctx: GuardrailAppPickerContext) => ReactNode;
  /** Rendered under the escalation grid (e.g. a marketplace help line). */
  escalateHelp?: ReactNode;
  /** Lock the escalation recipient-type select at its current value. */
  recipientTypeDisabled?: boolean;
  /**
   * Host-supplied validation errors, merged over internal validation (host wins per field).
   * Host errors display immediately and gate Save like internal ones.
   */
  errors?: Partial<GuardrailBuilderErrors>;
  /**
   * Forwarded to the internal `GuardrailValidatorForm`: replace the editor for individual
   * validator parameters (e.g. mounting a product model picker for a judge-model parameter).
   */
  renderParameter?: GuardrailValidatorFormProps['renderParameter'];
  /**
   * Forwarded to the internal `GuardrailValidatorForm`: the parameter ids `renderParameter`
   * claims. Declaring them avoids the deprecated probe, which calls your renderer once per
   * definition on every render — see `GuardrailValidatorFormProps.overrideParameterIds`.
   * A declared `map-enum` is saved without filled-in keys (`SyncMapEnumParametersOptions`).
   */
  overrideParameterIds?: GuardrailValidatorFormProps['overrideParameterIds'];
  /**
   * Extra host-owned Save gate, OR'd with the builder's own (e.g. while an async resolution
   * a slot started is still in flight).
   */
  saveDisabled?: boolean;
  labels?: Partial<GuardrailBuilderLabels>;
  className?: string;
}

/**
 * The complete Add/Edit screen for an OOTB guardrail validator: status banners, usage note,
 * type display (edit mode), name, description, validator parameters, scope selector, action
 * (incl. escalation via host slots), evaluations toggle, mixed-scopes banner, and the
 * Save/Cancel/Save-as-new footer.
 *
 * Owns its form state (initialized at mount — remount via `key` to reset) and its validation
 * (gating Save); hosts can override any message via `labels` or any field via `errors`.
 * Requires an ancestor `TooltipProvider`.
 */
export function GuardrailBuilder({
  open,
  definition,
  scope,
  guardrail,
  defaultName,
  existingNames,
  toolName,
  availableToolNames,
  lockSingleScope,
  onSave,
  onCancel,
  onSaveAsNew,
  otherAppliedScopes = null,
  inline = false,
  hideHeader = false,
  dialogMaxWidth,
  title,
  byoDisplay = false,
  providerField = false,
  policyName,
  evalsTogglePlacement = 'form',
  hideAction = false,
  allowedActionTypes,
  showMask = false,
  showFailAndRetry = false,
  showUserConfirmation = false,
  hideLogSeverity,
  renderRecipientSearch,
  renderStaticRecipient,
  renderAppPicker,
  escalateHelp,
  recipientTypeDisabled,
  errors: hostErrors,
  renderParameter,
  overrideParameterIds,
  saveDisabled: hostSaveDisabled = false,
  labels: labelOverrides,
  className,
}: GuardrailBuilderProps) {
  const labels = useGuardrailBuilderLabels(labelOverrides);

  // Control ids are namespaced per instance: the public API supports inline panels, so two
  // builders can share a document. Constant ids would duplicate, and `htmlFor` would bind a
  // label to whichever instance rendered first.
  const uid = useId();

  const offersMask = showMask && isGuardrailScopeSupported('mask', scope);
  const canTargetTools =
    definition.allowedScopes.includes('Tool') &&
    (scope === 'Tool' || (scope === 'Agent' && Boolean(availableToolNames?.length)));
  const offersFailAndRetry = showFailAndRetry && canTargetTools;
  const canOfferUserConfirmation =
    showUserConfirmation &&
    canTargetTools &&
    !NO_USER_CONFIRMATION_VALIDATORS.has(definition.validator);

  const [formData, setFormData] = useState<GuardrailBuilderFormData>(() => {
    const data = initGuardrailBuilderFormData(definition, scope, guardrail, toolName);
    if (!guardrail && defaultName) data.name = defaultName;
    const optIns: Partial<Record<GuardrailAction['$actionType'], boolean>> = {
      mask: offersMask,
      failAndRetry: offersFailAndRetry,
      userConfirmation: canOfferUserConfirmation,
    };
    const [firstAllowed] = allowedActionTypes?.filter((type) => optIns[type] !== false) ?? [];
    const isDefaultAllowed = allowedActionTypes?.some((type) => type === data.action.$actionType);
    if (!guardrail && firstAllowed && !isDefaultAllowed) {
      data.action = createDefaultGuardrailAction(firstAllowed);
    }
    if (data.action.$actionType === 'mask') {
      data.selector = withSupportedScopes(data.selector, 'mask');
    }
    return data;
  });

  // The same rule for the questions of a classifier, which can change after the action was picked.
  const hasQuestionOnUser =
    definition.validator === CLASSIFIER_VALIDATOR &&
    hasClassifierQuestionOnUser(formData.validatorParameters);
  const offersUserConfirmation = canOfferUserConfirmation && !hasQuestionOnUser;

  // Parameter ids the user has edited since the host last published `errors`. A host error is
  // a verdict on a value; once that value changes the verdict is stale, and without this it
  // kept displaying and kept Save gated until the host happened to republish. Reset whenever
  // the host hands us a new errors object, so a fresh verdict on the same field shows again.
  const [editedParamIds, setEditedParamIds] = useState<ReadonlySet<string>>(EMPTY_PARAM_IDS);
  // biome-ignore lint/correctness/useExhaustiveDependencies: identity of the host's errors
  // object is the signal — a new object means a new verdict, regardless of its contents.
  useEffect(() => {
    setEditedParamIds(EMPTY_PARAM_IDS);
  }, [hostErrors]);

  const rootRef = useRef<HTMLDivElement>(null);
  useSwallowEnter(rootRef);

  const showScopeSelector = scope === 'Agent';

  const updateField = useCallback(
    <K extends keyof GuardrailBuilderFormData>(field: K, value: GuardrailBuilderFormData[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  // Scopes the action leaves out are not in `next`, so they are carried over.
  const handleSelectorChange = useCallback((next: GuardrailSelector) => {
    setFormData((prev) => {
      const leftOut = prev.selector.scopes.filter(
        (s) => !isGuardrailScopeSupported(prev.action.$actionType, s)
      );
      return { ...prev, selector: { ...next, scopes: [...leftOut, ...next.scopes] } };
    });
  }, []);

  // Switching to mask drops LLM calls in the same update; switching away leaves them unticked.
  const handleActionChange = useCallback((action: GuardrailAction) => {
    setFormData((prev) => ({
      ...prev,
      action,
      selector:
        action.$actionType === 'mask' ? withSupportedScopes(prev.selector, 'mask') : prev.selector,
    }));
  }, []);

  const actionType = formData.action.$actionType;
  // A tool-only action leaves Agent and LLM calls out here and keeps them in the form data, so
  // another action brings them back: opened from a tool, no chip would show that they were gone.
  const selector = useMemo(
    () => withSupportedScopes(formData.selector, actionType),
    [formData.selector, actionType]
  );
  const disabledScopesHint: Partial<Record<typeof actionType, string>> = {
    mask: labels.scopeLlmMaskDisabledHint,
    failAndRetry: labels.failAndRetryScopesHint,
    userConfirmation: labels.userConfirmationScopesHint,
  };

  // Keyed by content, so a host's inline array does not recompute the result every render.
  const overrideIdsKey = (overrideParameterIds ?? []).join('\u0000');
  const syncOptions = useMemo<SyncMapEnumParametersOptions>(
    () => ({ leaveUnsetIds: overrideIdsKey === '' ? [] : overrideIdsKey.split('\u0000') }),
    [overrideIdsKey]
  );

  const guardrailResult = useMemo<GuardrailBuilderValue>(() => {
    // Reconcile map-enum values with their source enum-list selection, then drop empty /
    // whitespace-only text-list entries — otherwise reopening the guardrail surfaces phantom
    // rows the author never filled in. Finally drop optional params left empty: runtimes
    // require persisted values to be non-empty.
    // Trim only text-lists this definition actually declares, and guard the runtime value.
    // Dispatching on the wire discriminator alone reached host sidecars too — parameters written
    // through `onParametersChange` that have no definition here — so a sidecar carrying
    // `$parameterType: 'text-list'` with a malformed value crashed this memo during render.
    // Sidecars are the host's shape to own, so they pass through untouched.
    const textListIds = new Set(
      definition.parameters.filter((p) => p.type === 'text-list').map((p) => p.id)
    );
    const trimmed = syncMapEnumParameters(
      formData.validatorParameters,
      definition.parameters,
      syncOptions
    ).map((param) =>
      param.$parameterType === 'text-list' &&
      textListIds.has(param.id) &&
      Array.isArray(param.value)
        ? {
            ...param,
            value: param.value.filter(
              (entry) => typeof entry === 'string' && entry.trim().length > 0
            ),
          }
        : param
    );
    const validatorParameters = dropEmptyOptionalParameters(trimmed, definition.parameters);
    const isByo = definition.byoValidatorName !== undefined;
    return {
      id: formData.id,
      $guardrailType: 'builtInValidator',
      name: formData.name,
      description: formData.description || undefined,
      selector,
      action: formData.action,
      enabledForEvals: formData.enabledForEvals,
      validatorType: isByo ? GUARDRAIL_BYO_VALIDATOR_TYPE : definition.validator,
      validatorParameters,
      ...(isByo ? { byoValidatorName: definition.byoValidatorName } : {}),
    };
  }, [formData, selector, definition, syncOptions]);

  const internalErrors = useMemo<GuardrailBuilderErrors>(() => {
    const e: GuardrailBuilderErrors = {};
    if (!formData.name.trim()) {
      e.name = labels.nameRequiredError;
    } else if (existingNames?.some((n) => n.toLowerCase() === formData.name.trim().toLowerCase())) {
      e.name = labels.nameDuplicateError;
    }

    if (showScopeSelector) {
      for (const field of getGuardrailSelectorErrorFields(selector)) {
        e[field] = field === 'scopes' ? labels.scopesRequiredError : labels.toolsRequiredError;
      }
    }

    // Both host-side predicates gate Save. Range matters because `min`/`max` reach the input
    // only as DOM attributes, which browsers enforce on native submission — and this form has
    // none, so without this a typed out-of-range threshold saved silently.
    //
    // Validate what will actually be persisted, not what the editor is holding: MapEnumField
    // deliberately keeps rows for deselected keys, while the save path prunes them through
    // `syncMapEnumParameters`. Reading the raw values let a required map look filled by a
    // stale key and then save as `{}`, and let a deselected out-of-range threshold block Save
    // over a value that was never going to be written.
    const reconciledParameters = syncMapEnumParameters(
      formData.validatorParameters,
      definition.parameters,
      syncOptions
    );

    const parameterErrors: Record<string, string> = {};
    for (const id of getRequiredEmptyParameterIds(definition.parameters, reconciledParameters)) {
      parameterErrors[id] = labels.parameterRequiredError;
    }
    for (const id of getOutOfRangeParameterIds(definition.parameters, reconciledParameters)) {
      // Required wins: an empty field is the more actionable message of the two.
      parameterErrors[id] ??= labels.parameterOutOfRangeError;
    }
    // Masking reads text only; the backend rejects a mask guardrail that also reads files.
    if (
      formData.action.$actionType === 'mask' &&
      (getGuardrailDetectionScope(definition.parameters, reconciledParameters) ?? 'Text') !== 'Text'
    ) {
      parameterErrors[GUARDRAIL_DETECTION_SCOPE_PARAMETER_ID] ??=
        labels.maskDetectionScopeTextOnlyError;
    }
    if (formData.action.$actionType === 'userConfirmation' && hasQuestionOnUser) {
      parameterErrors[CLASSIFIER_PARAMETER_IDS.selectedQuestions] ??=
        labels.userConfirmationQuestionsError;
    }
    if (Object.keys(parameterErrors).length > 0) {
      e.parameters = parameterErrors;
    }

    // A hidden action cannot be fixed, so it must not block Save.
    const actionErrorFields = hideAction ? [] : getGuardrailActionErrorFields(formData.action);
    for (const field of actionErrorFields) {
      e[field] = {
        blockReason: labels.blockReasonRequiredError,
        maxFailedAttempts: formatGuardrailFormMessage(
          labels.maxFailedAttemptsError,
          GUARDRAIL_MAX_FAILED_ATTEMPTS
        ),
        filterFields: labels.filterFieldsRequiredError,
        recipient: labels.recipientRequiredError,
        actionApp: labels.actionAppRequiredError,
      }[field];
    }
    return e;
  }, [
    formData,
    hasQuestionOnUser,
    selector,
    showScopeSelector,
    hideAction,
    definition.parameters,
    existingNames,
    labels,
    syncOptions,
  ]);

  // Host parameter errors minus the ones the user has already edited past.
  const liveHostParameterErrors = useMemo<Record<string, string>>(() => {
    const fromHost = hostErrors?.parameters;
    if (!fromHost) return {};
    return Object.fromEntries(Object.entries(fromHost).filter(([id]) => !editedParamIds.has(id)));
  }, [hostErrors, editedParamIds]);

  // `parameters` is the one host error the user can invalidate by typing; every other key stays
  // until the host withdraws it.
  const liveHostErrors = useMemo(
    () =>
      hostErrors?.parameters === undefined
        ? hostErrors
        : { ...hostErrors, parameters: liveHostParameterErrors },
    [hostErrors, liveHostParameterErrors]
  );

  // Host errors display immediately and win per field; internal errors display after a
  // failed save attempt. Both gate Save.
  const { displayErrors, isValid, showErrors, revealErrors } = useGuardrailFormErrors(
    internalErrors,
    liveHostErrors,
    BUILDER_ERROR_MERGES
  );
  const isDefinitionAvailable = definition.status === 'Available';

  const handleSave = useCallback(() => {
    if (!isDefinitionAvailable) return;
    if (!isValid) {
      revealErrors();
      return;
    }
    onSave(guardrailResult);
  }, [guardrailResult, onSave, isValid, isDefinitionAvailable, revealErrors]);

  // Hands the host `guardrailResult` under a fresh id, selector unchanged. See `onSaveAsNew` for
  // why the copy is not re-scoped here even when the scope selector is hidden.
  const handleSaveAsNew = useCallback(() => {
    if (!onSaveAsNew) return;
    if (!isDefinitionAvailable) return;
    if (!isValid) {
      revealErrors();
      return;
    }
    onSaveAsNew({ ...guardrailResult, id: generateGuardrailId() });
  }, [guardrailResult, onSaveAsNew, isValid, isDefinitionAvailable, revealErrors]);

  const isByoConfigurationDisabled =
    definition.byoValidatorName !== undefined && definition.status === 'Disabled';

  const titleName = (byoDisplay && definition.byoValidatorName) || definition.displayName;
  const computedTitle = formatGuardrailFormMessage(guardrail ? labels.editTitle : labels.addTitle, {
    name: titleName,
  });

  // The policy banner is a warning, not an error: the run goes ahead and skips the guardrail,
  // and only an administrator can change that.
  const namedPolicy = nonBlankPolicyName(policyName);
  const statusBanner = isByoConfigurationDisabled ? (
    <GuardrailStatusBanner tone="error" message={labels.byoDisabledMessage} />
  ) : isPolicyDisabledGuardrailDefinition(definition) ? (
    <GuardrailStatusBanner
      tone="warning"
      message={
        namedPolicy === undefined ? (
          labels.policyDisabledMessage
        ) : (
          <PolicyNameText template={labels.policyDisabledNamedMessage} policyName={namedPolicy} />
        )
      }
    />
  ) : definition.status === 'Unauthorised' ? (
    <GuardrailStatusBanner tone="warning" message={labels.unauthorizedMessage} />
  ) : definition.status === 'FeatureDisabled' ? (
    <GuardrailStatusBanner tone="warning" message={labels.featureDisabledMessage} />
  ) : null;

  const usageNote = definition.usageNote ? (
    <Alert variant="info" data-slot="guardrail-usage-note">
      <Info />
      <AlertDescription>{definition.usageNote}</AlertDescription>
    </Alert>
  ) : null;

  const evalsToggle = (
    <GuardrailEvalsToggle
      idPrefix={`${uid}-ootb`}
      checked={formData.enabledForEvals}
      onCheckedChange={(checked) => updateField('enabledForEvals', checked)}
      labels={labels}
    />
  );

  const validatorFormErrors = displayErrors.parameters;

  const fileSupportIndicator = (
    <GuardrailFileSupportIndicator fileSupport={definition.fileSupport} />
  );
  const detectionScope = getGuardrailDetectionScope(
    definition.parameters,
    formData.validatorParameters
  );
  // Supported, it describes the Detection scope choice, so it sits under that field while the field
  // reads files. Otherwise it stays above the parameters, which may be none at all.
  const fileSupportUnderDetectionScope =
    definition.fileSupport?.supported === true && detectionScope !== undefined;

  const formBody = (
    <div ref={rootRef} data-slot="guardrail-builder" className={cn('space-y-4 py-4', className)}>
      {statusBanner}
      {usageNote}

      {/* Guardrail type (read-only in edit mode — matches the type selector in the create flow) */}
      {guardrail && (
        <FormField>
          <Label htmlFor={`${uid}-ootb-type`}>{labels.typeLabel}</Label>
          <Input id={`${uid}-ootb-type`} value={definition.displayName} disabled readOnly />
        </FormField>
      )}

      {providerField && definition.byoConnectorName !== undefined && (
        <FormField>
          <Label htmlFor={`${uid}-ootb-provider`}>{labels.providerLabel}</Label>
          <Input
            id={`${uid}-ootb-provider`}
            value={definition.byoConnectorName}
            disabled
            readOnly
          />
        </FormField>
      )}

      <GuardrailNameFields
        idPrefix={`${uid}-ootb`}
        name={formData.name}
        description={formData.description}
        onNameChange={(name) => updateField('name', name)}
        onDescriptionChange={(description) => updateField('description', description)}
        nameError={displayErrors.name}
        labels={labels}
      />

      {!fileSupportUnderDetectionScope && fileSupportIndicator}

      {/* Validator parameters */}
      {definition.parameters.length > 0 && (
        <div className="space-y-3">
          <GuardrailValidatorForm
            parameterDefinitions={definition.parameters}
            parameters={formData.validatorParameters}
            onChange={(params) => updateField('validatorParameters', params)}
            errors={validatorFormErrors}
            // Same gate as every other field in this dialog: quiet until a Save attempt fails.
            validateLive={showErrors}
            onClearError={(paramId) =>
              setEditedParamIds((prev) => {
                if (prev.has(paramId)) return prev;
                const next = new Set(prev);
                next.add(paramId);
                return next;
              })
            }
            renderParameter={renderParameter}
            overrideParameterIds={overrideParameterIds}
            parameterFooters={
              fileSupportUnderDetectionScope && detectionScope !== 'Text'
                ? { [GUARDRAIL_DETECTION_SCOPE_PARAMETER_ID]: fileSupportIndicator }
                : undefined
            }
          />
        </div>
      )}

      {/* Scope selector (when opened from an agent node) */}
      {showScopeSelector && (
        <GuardrailScopeSelector
          selector={selector}
          onChange={handleSelectorChange}
          availableToolNames={availableToolNames}
          allowedScopes={definition.allowedScopes}
          lockSingleScope={lockSingleScope}
          disabledScopes={ALL_SCOPES.filter((s) => !isGuardrailScopeSupported(actionType, s))}
          disabledScopesHint={disabledScopesHint[actionType]}
          errors={{ scopes: displayErrors.scopes, toolNames: displayErrors.toolNames }}
          labels={labels}
        />
      )}

      {/* Action section */}
      {!hideAction && (
        <>
          <Separator />
          <div className="space-y-3">
            <GuardrailActionSection
              action={formData.action}
              onActionChange={handleActionChange}
              showMask={offersMask}
              showFailAndRetry={offersFailAndRetry}
              showUserConfirmation={offersUserConfirmation}
              allowedActionTypes={allowedActionTypes}
              hideLogSeverity={hideLogSeverity}
              errors={{
                blockReason: displayErrors.blockReason,
                maxFailedAttempts: displayErrors.maxFailedAttempts,
                filterFields: displayErrors.filterFields,
                recipient: displayErrors.recipient,
                actionApp: displayErrors.actionApp,
              }}
              labels={labels}
              renderRecipientSearch={renderRecipientSearch}
              renderStaticRecipient={renderStaticRecipient}
              renderAppPicker={renderAppPicker}
              escalateHelp={escalateHelp}
              recipientTypeDisabled={recipientTypeDisabled}
            />
            <ActionScopesBanner
              action={formData.action}
              savedSelector={guardrail?.selector}
              labels={labels}
            />
          </div>
        </>
      )}

      {/* Enable for evaluations */}
      {evalsTogglePlacement === 'form' && evalsToggle}

      {/* Mixed scopes info banner */}
      <MixedScopesBanner otherAppliedScopes={otherAppliedScopes} labels={labels} />
    </div>
  );

  const secondaryAction = onSaveAsNew
    ? {
        label: labels.saveAsNew,
        onClick: handleSaveAsNew,
        // `saveDisabled` gates saving, not one button: leaving it off the secondary action let
        // a host that reported "saving disabled" still have `onSaveAsNew` fired.
        disabled: !isDefinitionAvailable || hostSaveDisabled,
      }
    : undefined;

  return (
    <GuardrailFormLayout
      open={open}
      title={title ?? computedTitle}
      onSave={handleSave}
      onCancel={onCancel}
      inline={inline}
      hideHeader={hideHeader}
      dialogMaxWidth={dialogMaxWidth}
      secondaryAction={secondaryAction}
      saveDisabled={!isDefinitionAvailable || hostSaveDisabled}
      footerStart={evalsTogglePlacement === 'footer' ? evalsToggle : undefined}
      labels={{ cancel: labels.cancel, save: labels.save }}
    >
      {formBody}
    </GuardrailFormLayout>
  );
}
GuardrailBuilder.displayName = 'GuardrailBuilder';
