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
  CentralizedGuardrailActionType,
  CentralizedGuardrailDefinition,
  GuardrailDetailsGuardrail,
} from './centralized-types';
import { CentralizedDetailField } from './components/centralized-detail-field';
import { CentralizedGuardrailParameters } from './components/centralized-guardrail-parameters';
import { GuardrailStatusBanner } from './components/guardrail-status-banner';
import { useGuardrailDefinitionCopy } from './definitions-copy';
import type { CentralizedGuardrailsLabels } from './i18n';
import { useCentralizedGuardrailsLabels } from './i18n';

/** A labelled field a caller adds to the details, rendered right after the guardrail type. */
export interface GuardrailDetailsField {
  /** Stable key for the field. */
  id: string;
  label: string;
  content: React.ReactNode;
}

export interface GuardrailDetailsProps<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
> {
  guardrail: GuardrailDetailsGuardrail;
  /** The guardrail definitions; `undefined` while the catalog is loading. */
  definitions?: TDefinition[];
  /** Replace the localized scope names. Defaults to the family's own scope labels. */
  formatScope?: (scope: GuardrailScope) => string;
  /** Replace the localized action name. Defaults to the family's own action labels. */
  formatAction?: (action: CentralizedGuardrailActionType) => string;
  labels?: Partial<CentralizedGuardrailsLabels>;
  className?: string;
  /** The notice at the top, e.g. who manages the guardrail. None when left out. */
  notice?: React.ReactNode;
  /** A control at the end of the notice, e.g. a link to where the guardrail is edited. */
  noticeAction?: React.ReactNode;
  /** A chip after the guardrail type, e.g. where the guardrail comes from. None when left out. */
  originChip?: React.ReactNode;
  /** Overrides the type name resolved from the definitions, e.g. for a custom rule. */
  typeName?: string;
  /** Overrides the description resolved from the definitions. */
  description?: string;
  /** Fields rendered right after the guardrail type. */
  fields?: GuardrailDetailsField[];
}

/**
 * Read-only details of one guardrail, whoever enforces it: content only, the host owns the
 * shell. `CentralizedGuardrailDetails` and `SubagentGuardrailDetails` fill in its notice, chip
 * and fields for their case.
 */
export function GuardrailDetails<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
>(props: GuardrailDetailsProps<TDefinition>) {
  return <GuardrailDetailsView {...props} slot="guardrail-details" />;
}

/** `GuardrailDetails` under the wrapper's own `data-slot`, so each keeps a stable root. */
export function GuardrailDetailsView<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
>({
  guardrail,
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
  fields,
  slot,
}: GuardrailDetailsProps<TDefinition> & { slot: string }) {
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
    <div data-slot={slot} className={cn('space-y-4', className)}>
      {notice !== undefined && (
        // `note`, not `alert`: nothing just happened. `mt-0` as in `GuardrailStatusBanner`.
        <Alert role="note">
          <Info />
          <AlertDescription className="mt-0">
            {noticeAction === undefined ? (
              notice
            ) : (
              <span className="flex items-start justify-between gap-4">
                <span>{notice}</span>
                <span className="shrink-0" data-slot="guardrail-details-notice-action">
                  {noticeAction}
                </span>
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}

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
            {originChip}
          </span>
        </CentralizedDetailField>
        {fields?.map((field) => (
          <CentralizedDetailField key={field.id} label={field.label}>
            {field.content}
          </CentralizedDetailField>
        ))}
        {byoDefinition?.byoConnectorName !== undefined && (
          <CentralizedDetailField label={labels.provider}>
            {byoDefinition.byoConnectorName}
          </CentralizedDetailField>
        )}
        <CentralizedDetailField label={labels.description}>
          {description ?? labels.noDescription}
        </CentralizedDetailField>
        {guardrail.executionStage && (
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
