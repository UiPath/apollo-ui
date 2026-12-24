import {
  cn,
  FormField,
  FormFieldDescription,
  FormFieldError,
  Input,
  Label,
  RequiredIndicator,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@uipath/apollo-wind';
import { type ReactNode, useId } from 'react';
import {
  GUARDRAIL_MAX_FAILED_ATTEMPTS,
  type GuardrailAction,
  type GuardrailActionErrors,
  type GuardrailAppPickerContext,
  type GuardrailRecipientSearchContext,
  type GuardrailStaticRecipientContext,
} from '../builder-types';
import { createDefaultGuardrailAction } from '../builder-utils';
import { type GuardrailActionLabels, useGuardrailActionLabels } from '../i18n';
import { EscalateActionFields } from './escalate-action-fields';

type GuardrailActionType = GuardrailAction['$actionType'];

const ACTION_TYPES: readonly GuardrailActionType[] = [
  'log',
  'block',
  'failAndRetry',
  'userConfirmation',
  'filter',
  'escalate',
  'mask',
];

export interface GuardrailActionSectionProps {
  action: GuardrailAction;
  /** Receives the whole next action; switching the type resets the payload. */
  onActionChange: (action: GuardrailAction) => void;
  /** Whether to include 'filter' as an option (custom guardrails only) */
  showFilter?: boolean;
  /**
   * Whether to include 'mask' as an option (PII masking, for a host that supports it). A stored
   * mask action stays listed without it.
   */
  showMask?: boolean;
  /**
   * Whether to include 'failAndRetry' as an option, for a guardrail on a tool and a host whose
   * runtime supports it. A stored action stays listed without it.
   */
  showFailAndRetry?: boolean;
  /**
   * Whether to include 'userConfirmation' as an option, for a guardrail on a tool of an agent that
   * chats with a user. A stored action stays listed without it.
   */
  showUserConfirmation?: boolean;
  /**
   * The action types to offer (e.g. log and block only, for a host with no escalation). Default:
   * all of them, filter, mask, fail & retry and user confirmation still gated on their own props.
   * The current type stays listed, so a stored action outside the list never blanks the select.
   */
  allowedActionTypes?: readonly GuardrailActionType[];
  /**
   * Hide the severity level select for a log action, for a host whose log action has no
   * severity. The action's `severityLevel` is left as it is, for the host to set.
   */
  hideLogSeverity?: boolean;
  /** Content rendered as the second grid column when $actionType === 'filter' */
  filterContent?: ReactNode;
  /** Validation messages; each renders as soon as it is present. */
  errors?: GuardrailActionErrors;
  /** Lock the escalation recipient-type select at its current value. */
  recipientTypeDisabled?: boolean;
  /** Per-string overrides; anything omitted resolves from the canvas lingui catalog. */
  labels?: Partial<GuardrailActionLabels>;
  renderRecipientSearch?: (ctx: GuardrailRecipientSearchContext) => ReactNode;
  /**
   * Replace the editor for static/asset recipients (types 3/4/5/6). Return `undefined` to
   * fall through to the built-in plain input.
   */
  renderStaticRecipient?: (ctx: GuardrailStaticRecipientContext) => ReactNode | undefined;
  renderAppPicker?: (ctx: GuardrailAppPickerContext) => ReactNode;
  /** Rendered under the escalation grid (e.g. a marketplace help line). */
  escalateHelp?: ReactNode;
  className?: string;
}

/**
 * Action section of the guardrail builder: a 2-column grid of action-type select + the
 * type-dependent secondary field. Switching the type resets the action payload. Escalate
 * expands into the full escalation layout (`EscalateActionFields`).
 *
 * Rendered inside `GuardrailBuilder`, and usable on its own with `action` and `onActionChange`
 * alone: labels come from the catalog and every slot has a fallback.
 */
export function GuardrailActionSection({
  action,
  onActionChange,
  showFilter = false,
  showMask = false,
  showFailAndRetry = false,
  showUserConfirmation = false,
  allowedActionTypes,
  hideLogSeverity = false,
  filterContent,
  errors,
  recipientTypeDisabled,
  labels: labelOverrides,
  renderRecipientSearch,
  renderStaticRecipient,
  renderAppPicker,
  escalateHelp,
  className,
}: GuardrailActionSectionProps) {
  const labels = useGuardrailActionLabels(labelOverrides);
  // Namespaced per instance — two builders can share a document (inline panels).
  const uid = useId();

  const actionTypeLabels: Record<GuardrailActionType, string> = {
    log: labels.actionLogLabel,
    block: labels.actionBlockLabel,
    failAndRetry: labels.actionFailAndRetryLabel,
    userConfirmation: labels.actionUserConfirmationLabel,
    filter: labels.actionFilterLabel,
    escalate: labels.actionEscalateLabel,
    mask: labels.actionMaskLabel,
  };
  const optIns: Partial<Record<GuardrailActionType, boolean>> = {
    filter: showFilter,
    mask: showMask,
    failAndRetry: showFailAndRetry,
    userConfirmation: showUserConfirmation,
  };
  // The current type is always kept, except that `showFilter` alone still drops a stored filter
  // action from the list, as it always has.
  const offeredActionTypes = ACTION_TYPES.filter((type) => {
    if (type === action.$actionType && (allowedActionTypes !== undefined || type !== 'filter')) {
      return true;
    }
    return optIns[type] !== false && (allowedActionTypes?.includes(type) ?? true);
  });
  const outputHints: Partial<Record<GuardrailActionType, string>> = {
    failAndRetry: labels.failAndRetryOutputHint,
    userConfirmation: labels.userConfirmationOutputHint,
  };
  const outputHint = outputHints[action.$actionType];
  // The input sits inside its label. A translation that drops the token puts it at the end.
  const [attemptsBefore, attemptsAfter] = labels.maxFailedAttemptsLabel.split('{{count}}');

  const actionTypeSelect = (
    <FormField>
      <Label htmlFor={`${uid}-action-type`}>
        {labels.actionTypeLabel}
        <RequiredIndicator />
      </Label>
      <Select
        value={action.$actionType}
        onValueChange={(type) =>
          onActionChange(createDefaultGuardrailAction(type as GuardrailActionType))
        }
      >
        <SelectTrigger
          id={`${uid}-action-type`}
          aria-describedby={outputHint === undefined ? undefined : `${uid}-output-hint`}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {offeredActionTypes.map((type) => (
            <SelectItem key={type} value={type}>
              {actionTypeLabels[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {outputHint !== undefined && (
        <FormFieldDescription id={`${uid}-output-hint`}>{outputHint}</FormFieldDescription>
      )}
    </FormField>
  );

  if (action.$actionType === 'escalate') {
    return (
      <div data-slot="guardrail-action-section" className={cn('@container', className)}>
        <EscalateActionFields
          action={action}
          onChange={onActionChange}
          actionTypeSelect={actionTypeSelect}
          errors={errors}
          recipientTypeDisabled={recipientTypeDisabled}
          labels={labels}
          renderRecipientSearch={renderRecipientSearch}
          renderStaticRecipient={renderStaticRecipient}
          renderAppPicker={renderAppPicker}
          escalateHelp={escalateHelp}
        />
      </div>
    );
  }

  return (
    <div data-slot="guardrail-action-section" className={cn('@container', className)}>
      <div className="grid grid-cols-1 @sm:grid-cols-2 gap-3 items-start">
        {actionTypeSelect}

        {action.$actionType === 'log' && !hideLogSeverity && (
          <FormField>
            <Label htmlFor={`${uid}-severity-level`}>
              {labels.severityLabel}
              <RequiredIndicator />
            </Label>
            <Select
              value={action.severityLevel}
              onValueChange={(v) =>
                onActionChange({ ...action, severityLevel: v } as GuardrailAction)
              }
            >
              <SelectTrigger id={`${uid}-severity-level`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Info">{labels.severityInfoLabel}</SelectItem>
                <SelectItem value="Warning">{labels.severityWarningLabel}</SelectItem>
                <SelectItem value="Error">{labels.severityErrorLabel}</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
        )}

        {action.$actionType === 'block' && (
          <FormField>
            <Label htmlFor={`${uid}-block-reason`}>
              {labels.blockReasonLabel}
              <RequiredIndicator />
            </Label>
            <Input
              id={`${uid}-block-reason`}
              value={action.reason}
              onChange={(e) =>
                onActionChange({ ...action, reason: e.target.value } as GuardrailAction)
              }
              placeholder={labels.blockReasonPlaceholder}
              error={errors?.blockReason}
            />
          </FormField>
        )}

        {action.$actionType === 'failAndRetry' && (
          // Side by side, the top margin is the height of the select's label.
          <FormField className="@sm:mt-5.5">
            <Label className="flex flex-wrap items-center gap-2">
              {attemptsBefore}
              <Input
                type="number"
                min={GUARDRAIL_MAX_FAILED_ATTEMPTS.min}
                max={GUARDRAIL_MAX_FAILED_ATTEMPTS.max}
                step={1}
                value={Number.isFinite(action.maxFailedAttempts) ? action.maxFailedAttempts : ''}
                onChange={(e) =>
                  onActionChange({
                    ...action,
                    maxFailedAttempts: Number.parseFloat(e.target.value),
                  })
                }
                aria-invalid={errors?.maxFailedAttempts ? true : undefined}
                aria-describedby={
                  errors?.maxFailedAttempts
                    ? `${uid}-attempts-hint ${uid}-attempts-error`
                    : `${uid}-attempts-hint`
                }
                className="w-16"
              />
              <span>
                {attemptsAfter}
                <RequiredIndicator />
              </span>
            </Label>
            <FormFieldDescription id={`${uid}-attempts-hint`}>
              {labels.maxFailedAttemptsHint}
            </FormFieldDescription>
            <FormFieldError id={`${uid}-attempts-error`}>
              {errors?.maxFailedAttempts}
            </FormFieldError>
          </FormField>
        )}

        {action.$actionType === 'filter' && (
          <FormField>
            {filterContent}
            <FormFieldError>{errors?.filterFields}</FormFieldError>
          </FormField>
        )}
      </div>
    </div>
  );
}
