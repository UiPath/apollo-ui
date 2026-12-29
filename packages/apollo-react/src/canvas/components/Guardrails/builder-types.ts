import type * as React from 'react';
import type { GuardrailParameterDefinition, GuardrailValidatorParameter } from './types';

/**
 * Structural mirrors of the guardrail wire shapes both consuming products persist. Hosts
 * pass their own equivalent types without mapping; mutual assignability is asserted on the
 * host side (see the Flow adapter's type-assertion file).
 */

export type GuardrailScope = 'Agent' | 'Llm' | 'Tool';

export interface GuardrailSelector {
  scopes: GuardrailScope[];
  matchNames?: string[];
}

/** The scope selector's slice of `GuardrailBuilderErrors`; every message is host-owned. */
export type GuardrailScopeSelectorErrors = Pick<GuardrailBuilderErrors, 'scopes' | 'toolNames'>;

export type GuardrailSeverityLevel = 'Info' | 'Warning' | 'Error';

/** Recipient type discriminators (numeric on the wire). */
export const GuardrailRecipientType = {
  User: 1,
  Group: 2,
  StaticEmail: 3,
  AssetEmail: 4,
  StaticGroupName: 5,
  AssetGroupName: 6,
} as const;
export type GuardrailRecipientTypeValue =
  (typeof GuardrailRecipientType)[keyof typeof GuardrailRecipientType];

/**
 * Escalation recipient union. The editor offers User/Group/StaticEmail/StaticGroupName;
 * the asset variants (4/6) exist so values using them round-trip through the form unedited.
 * A type outside 1-6 (Agents' argument and assignment-criteria recipients, 7-11) is not
 * modelled here: a host passes it in with a cast, and the form carries it through unchanged
 * until the user edits the recipient.
 */
export type GuardrailEscalateRecipient =
  | { type: 1; value: string; displayName: string }
  | { type: 2; value: string; displayName: string }
  | { type: 3; value: string }
  | { type: 4; folderPath?: string; assetName: string }
  | { type: 5; value: string }
  | { type: 6; folderPath?: string; assetName: string };

export interface GuardrailEscalateApp {
  id: string;
  version: string;
  name: string;
  folderId?: string;
  folderName?: string;
  appProcessKey?: string;
  runtime?: string;
}

export type GuardrailAction =
  | { $actionType: 'log'; severityLevel: GuardrailSeverityLevel }
  | { $actionType: 'block'; reason: string }
  // Fails the tool call so the agent can try again, until `maxFailedAttempts` failures end the
  // run. Tool scope only. An emptied field holds `NaN`, which never saves.
  | { $actionType: 'failAndRetry'; maxFailedAttempts: number }
  // Asks the chat's user to confirm the tool call. Tool scope only, on the tool's input: a blocked
  // output ends the run.
  | { $actionType: 'userConfirmation' }
  // Field references are product-shaped; the OOTB builder never edits them (pass-through
  // only, the filter option is custom-guardrail territory), so they stay opaque here.
  | { $actionType: 'filter'; fields: unknown[] }
  | { $actionType: 'escalate'; app: GuardrailEscalateApp; recipient: GuardrailEscalateRecipient }
  // Replaces the detected values with placeholders before the call and restores them in the
  // output. Agent and Tool scopes only: LLM calls can be masked through the AI Trust Layer policy.
  | { $actionType: 'mask' };

/** Bounds and default of a fail & retry action's `maxFailedAttempts`. */
export const GUARDRAIL_MAX_FAILED_ATTEMPTS = { min: 2, max: 10, default: 3 } as const;

/** The escalate arm of `GuardrailAction`, for hosts holding one in their own state. */
export type GuardrailEscalateAction = Extract<GuardrailAction, { $actionType: 'escalate' }>;

export type GuardrailDefinitionStatus =
  | 'Available'
  | 'FeatureDisabled'
  | 'Unauthorised'
  | 'Disabled';

/** The file kinds a validator reads. Coarse on purpose: a card says "PDF", not "application/pdf". */
export type GuardrailFileFormat = 'Text' | 'Pdf' | 'Image' | 'Office' | 'Html';

/** Why a validator reads no files. */
export type GuardrailFileSupportUnavailableReason = 'NotEnabled' | 'AutomationSuite';

/**
 * What a validator reads out of the files attached to a run, for the indicator on its
 * configuration card. The host computes it — from its feature flags and its deployment — and
 * stamps it onto the definition; the indicator is a pure function of this, with no per-validator
 * branching of its own.
 *
 * Absent means *unknown*, not "reads none": a host that has not adopted it, or a BYO definition,
 * says nothing, and the card then shows nothing rather than claiming either way.
 */
export interface GuardrailFileSupport {
  supported: boolean;
  /** Empty whenever `supported` is false. */
  formats: GuardrailFileFormat[];
  unavailableReason?: GuardrailFileSupportUnavailableReason;
  /**
   * Host-supplied: kinds a run may carry that this validator passes without checking. Never
   * derived from `formats`. Ignored when `supported` is false.
   */
  uninspectedFormats?: GuardrailFileFormat[];
  /**
   * Host-supplied: kinds read only when the selected model accepts images. Ignored when
   * `supported` is false.
   */
  visionModelFormats?: GuardrailFileFormat[];
}

/**
 * The display-ready definition of an OOTB guardrail validator. `displayName` and `usageNote`
 * arrive pre-resolved - either from the host's own table or from
 * `enrichGuardrailDefinitions`, which resolves the built-in validators from the shared canvas
 * catalog; the builder renders what it is handed either way. `parameters` reuses the
 * validator-form definition type.
 */
export interface GuardrailDefinition {
  validator: string;
  displayName: string;
  allowedScopes: GuardrailScope[];
  parameters: GuardrailParameterDefinition[];
  status: GuardrailDefinitionStatus;
  /**
   * Why a `Disabled` definition is disabled, verbatim from the wire. `'Policy'`: the AI Trust
   * Layer policy switched a built-in validator off, and runs skip it. Absent for a disabled BYO
   * configuration. Open-ended, so a reason added later still parses; unknown values show nothing.
   */
  disabledReason?: string;
  /**
   * Whether the products mark this definition with the lifecycle `Preview` chip, as the
   * backend's `PreviewGuardrailTypes` flag decides. Absent reads as preview, which is what
   * every built-in validator showed before the backend sent it; only `false` drops the chip.
   */
  isPreview?: boolean;
  /** Pre-resolved informational note rendered above the form. */
  usageNote?: React.ReactNode;
  /** What this validator reads out of attached files. Absent means the host said nothing. */
  fileSupport?: GuardrailFileSupport;
  /** Present for bring-your-own guardrail definitions; stamped onto saved values. */
  byoValidatorName?: string;
  /** The connector behind a bring-your-own configuration, shown as its provider. */
  byoConnectorName?: string;
}

/** `validatorType` persisted for bring-your-own guardrail definitions. */
export const GUARDRAIL_BYO_VALIDATOR_TYPE = 'byo';

/** The builder's in/out value — mirrors the persisted built-in-validator guardrail shape. */
export interface GuardrailBuilderValue {
  id: string;
  $guardrailType: 'builtInValidator';
  name: string;
  description?: string;
  selector: GuardrailSelector;
  action: GuardrailAction;
  enabledForEvals: boolean;
  validatorType: string;
  validatorParameters: GuardrailValidatorParameter[];
  byoValidatorName?: string;
}

/**
 * Host-supplied validation errors, merged over the builder's internal validation (the host
 * message wins per field). Any present error gates Save.
 */
export interface GuardrailBuilderErrors {
  name?: string;
  blockReason?: string;
  maxFailedAttempts?: string;
  filterFields?: string;
  recipient?: string;
  actionApp?: string;
  scopes?: string;
  toolNames?: string;
  /** Per-parameter messages keyed by parameter id. */
  parameters?: Record<string, string>;
}

/** The action section's slice of `GuardrailBuilderErrors`; every message is host-owned. */
export type GuardrailActionErrors = Pick<
  GuardrailBuilderErrors,
  'blockReason' | 'maxFailedAttempts' | 'filterFields' | 'recipient' | 'actionApp'
>;

/** The two of those the escalation fields can show. */
export type GuardrailEscalateActionErrors = Pick<GuardrailActionErrors, 'recipient' | 'actionApp'>;

/** Context handed to the `renderRecipientSearch` slot (user/group directory autosuggest). */
export interface GuardrailRecipientSearchContext {
  kind: 'user' | 'group';
  /** Current display value (displayName, falling back to the raw value). */
  displayValue: string;
  /** Localized placeholder for the current kind. */
  placeholder: string;
  /**
   * Id of the field's `<label>` element. Name the control with `aria-labelledby={ctx.labelId}`:
   * the label points at the built-in input only, so without it a slot's control is unnamed.
   */
  labelId: string;
  /** Whether the recipient currently fails validation (style the input accordingly). */
  invalid: boolean;
  /**
   * The validation message, when there is one. A slot that renders it **owns** it — the form
   * renders no message of its own for a claimed field, matching `renderAppPicker`. Ignore it and
   * the user sees only the invalid styling.
   */
  error?: string;
  onSelect: (selection: { value: string; displayName: string }) => void;
  onClear: () => void;
}

/** Context handed to the `renderAppPicker` slot (escalation action app). */
export interface GuardrailAppPickerContext {
  /** The selected app, or null when unset. */
  app: GuardrailEscalateApp | null;
  onChange: (app: GuardrailEscalateApp | null) => void;
  /** Localized field label. */
  label: string;
  /** Validation message to surface, if any. */
  error?: string;
}

/**
 * Context handed to the `renderStaticRecipient` slot (StaticEmail/AssetEmail/StaticGroupName/
 * AssetGroupName recipients).
 */
export interface GuardrailStaticRecipientContext {
  /** Which recipient family the type select currently shows. */
  kind: 'email' | 'groupName';
  /** The current recipient — the static or asset variant of the kind. */
  recipient: GuardrailEscalateRecipient;
  /** Localized field label for the kind. */
  label: string;
  /** Id of the field's `<label>` element; name the control with `aria-labelledby`. */
  labelId: string;
  /** Whether the recipient currently fails validation (style the control accordingly). */
  invalid: boolean;
  /** Validation message to surface, if any. */
  error?: string;
  /**
   * Replace the recipient wholesale — lets hosts toggle between the static and asset
   * variants of the same kind (StaticEmail 3 ↔ AssetEmail 4, StaticGroupName 5 ↔
   * AssetGroupName 6).
   */
  onChange: (recipient: GuardrailEscalateRecipient) => void;
}

export interface GuardrailBuilderSlots {
  /** Replace the recipient autosuggest for User/Group recipients. Fallback: a plain input. */
  renderRecipientSearch?: (ctx: GuardrailRecipientSearchContext) => React.ReactNode;
  /**
   * Replace the editor for static/asset recipients (types 3/4/5/6). Return `undefined` to
   * fall through to the built-in plain input (which edits `value` for static recipients and
   * `assetName` for asset ones).
   */
  renderStaticRecipient?: (ctx: GuardrailStaticRecipientContext) => React.ReactNode | undefined;
  /** Render the escalation app picker. Fallback: a localized "picker unavailable" note. */
  renderAppPicker?: (ctx: GuardrailAppPickerContext) => React.ReactNode;
  /** Rendered under the escalation grid (e.g. a marketplace help line). */
  escalateHelp?: React.ReactNode;
}
