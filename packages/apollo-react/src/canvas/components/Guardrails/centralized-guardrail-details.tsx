import { Alert, AlertDescription, cn } from '@uipath/apollo-wind';
import { Info } from 'lucide-react';
import type * as React from 'react';
import type { GuardrailScope } from './builder-types';
import {
  findCentralizedBuiltInDefinition,
  findCentralizedByoDefinition,
  formatCentralizedAction,
  formatCentralizedExecutionStage,
  formatCentralizedScope,
  getCentralizedGuardrailDisplay,
  isCentralizedGuardrailConfigMissing,
  resolveCentralizedGuardrailParameters,
} from './centralized-guardrail-utils';
import type {
  CentralizedGuardrail,
  CentralizedGuardrailActionType,
  CentralizedGuardrailDefinition,
} from './centralized-types';
import { CentralizedDetailField } from './components/centralized-detail-field';
import { CentralizedGuardrailOriginChip } from './components/centralized-guardrail-origin-chip';
import { CentralizedGuardrailParameters } from './components/centralized-guardrail-parameters';
import { GuardrailStatusBanner } from './components/guardrail-status-banner';
import { useGuardrailDefinitionCopy } from './definitions-copy';
import type { CentralizedGuardrailsLabels } from './i18n';
import { useCentralizedGuardrailsLabels } from './i18n';

/** A field a host adds to the details, rendered right after the guardrail type. */
export interface GuardrailDetailsExtraField {
  /** Stable key for the field. */
  id: string;
  label: string;
  content: React.ReactNode;
}

export interface CentralizedGuardrailDetailsProps<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
> {
  guardrail: CentralizedGuardrail;
  /**
   * Name of the AI Trust Layer policy enforcing it. Leave it out for a guardrail no policy
   * enforces, e.g. one an agent configures: the policy field is then not shown.
   */
  policyName?: string;
  /** The same array the section receives; `undefined` while the catalog is loading. */
  definitions?: TDefinition[];
  /** Replace the localized scope names. Defaults to the family's own scope labels. */
  formatScope?: (scope: GuardrailScope) => string;
  /** Replace the localized action name. Defaults to the family's own action labels. */
  formatAction?: (action: CentralizedGuardrailActionType) => string;
  labels?: Partial<CentralizedGuardrailsLabels>;
  className?: string;

  /** Replaces the text of the notice at the top. Default: the AI Trust Layer policy message. */
  notice?: React.ReactNode;
  /** A control at the end of the notice, e.g. a link to where the guardrail is edited. */
  noticeAction?: React.ReactNode;
  /** Replaces the origin chip after the guardrail type. Pass `null` to show none. */
  originChip?: React.ReactNode;
  /**
   * Overrides the guardrail type name resolved from the definitions, for a guardrail with no
   * definition to resolve, such as a custom rule.
   */
  typeName?: string;
  /** Overrides the description resolved from the definitions. */
  description?: string;
  /** Fields rendered right after the guardrail type, e.g. why the guardrail applies here. */
  extraFields?: GuardrailDetailsExtraField[];
}

/** Read-only details of one centralized guardrail: content only, the host owns the shell. */
export function CentralizedGuardrailDetails<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
>({
  guardrail,
  policyName,
  definitions,
  formatScope,
  formatAction,
  labels: labelOverrides,
  className,
  notice,
  noticeAction,
  originChip,
  typeName,
  description: descriptionOverride,
  extraFields,
}: CentralizedGuardrailDetailsProps<TDefinition>) {
  const labels = useCentralizedGuardrailsLabels(labelOverrides);
  const copy = useGuardrailDefinitionCopy();

  const byoDefinition = findCentralizedByoDefinition(guardrail, definitions);
  const definition = guardrail.isByo
    ? byoDefinition
    : findCentralizedBuiltInDefinition(guardrail, definitions);
  const resolved = getCentralizedGuardrailDisplay(guardrail, {
    definition: byoDefinition,
    copy,
  });
  const name = typeName ?? resolved.name;
  const description = descriptionOverride ?? resolved.description;
  const isConfigMissing = isCentralizedGuardrailConfigMissing(guardrail, definitions);
  const isConfigDisabled = byoDefinition?.status === 'Disabled';

  const parameterRows = resolveCentralizedGuardrailParameters(guardrail, {
    definition,
    copy,
    labels: {
      enabled: labels.parameterEnabled,
      disabled: labels.parameterDisabled,
      entities: labels.entitiesFallback,
      thresholds: labels.thresholdsFallback,
      detectionScope: {
        label: labels.detectionScopeFallback,
        options: {
          Text: labels.detectionScopeText,
          Files: labels.detectionScopeFiles,
          Both: labels.detectionScopeBoth,
        },
      },
      previewOption: labels.previewOptionLabel,
    },
  });

  return (
    <div data-slot="centralized-guardrail-details" className={cn('space-y-4', className)}>
      {/* `note`, not `alert`: nothing just happened. `mt-0` as in `GuardrailStatusBanner`. */}
      <Alert role="note">
        <Info />
        <AlertDescription className="mt-0">
          {noticeAction === undefined ? (
            (notice ?? labels.managedMessage)
          ) : (
            <span className="flex items-start justify-between gap-4">
              <span>{notice ?? labels.managedMessage}</span>
              <span className="shrink-0" data-slot="centralized-guardrail-notice-action">
                {noticeAction}
              </span>
            </span>
          )}
        </AlertDescription>
      </Alert>

      {isConfigMissing && (
        <GuardrailStatusBanner tone="error" message={labels.missingConfigMessage} />
      )}
      {isConfigDisabled && (
        <GuardrailStatusBanner tone="error" message={labels.disabledConfigMessage} />
      )}

      <dl className="space-y-3">
        <CentralizedDetailField label={labels.guardrailType}>
          <span className="flex items-center gap-1.5">
            <span className="min-w-0 truncate text-foreground">{name}</span>
            {originChip === undefined ? (
              <CentralizedGuardrailOriginChip isByo={guardrail.isByo} labels={labels} />
            ) : (
              originChip
            )}
          </span>
        </CentralizedDetailField>
        {extraFields?.map((field) => (
          <CentralizedDetailField key={field.id} label={field.label}>
            {field.content}
          </CentralizedDetailField>
        ))}
        {policyName !== undefined && (
          <CentralizedDetailField label={labels.policyField}>{policyName}</CentralizedDetailField>
        )}
        {byoDefinition?.byoConnectorName !== undefined && (
          <CentralizedDetailField label={labels.provider}>
            {byoDefinition.byoConnectorName}
          </CentralizedDetailField>
        )}
        <CentralizedDetailField label={labels.description}>
          {description ?? labels.noDescription}
        </CentralizedDetailField>
        {/* A policy always sets the stage; a guardrail configured elsewhere may not record one. */}
        {guardrail.executionStage !== '' && (
          <CentralizedDetailField label={labels.executionStage}>
            {formatCentralizedExecutionStage(guardrail.executionStage, labels)}
          </CentralizedDetailField>
        )}
        <CentralizedDetailField label={labels.scopes}>
          {guardrail.scopes
            .map((scope) => formatScope?.(scope) ?? formatCentralizedScope(scope, labels))
            .join(', ')}
        </CentralizedDetailField>
        <CentralizedDetailField label={labels.action}>
          {formatAction?.(guardrail.action) ?? formatCentralizedAction(guardrail.action, labels)}
        </CentralizedDetailField>
      </dl>

      <CentralizedGuardrailParameters rows={parameterRows} heading={labels.configuration} />
    </div>
  );
}
