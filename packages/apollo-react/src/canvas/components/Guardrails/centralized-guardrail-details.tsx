import type { GuardrailScope } from './builder-types';
import type {
  CentralizedGuardrail,
  CentralizedGuardrailActionType,
  CentralizedGuardrailDefinition,
} from './centralized-types';
import { CentralizedGuardrailOriginChip } from './components/centralized-guardrail-origin-chip';
import { GuardrailDetailsView } from './guardrail-details';
import type { CentralizedGuardrailsLabels } from './i18n';
import { useCentralizedGuardrailsLabels } from './i18n';

export interface CentralizedGuardrailDetailsProps<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
> {
  guardrail: CentralizedGuardrail;
  /** Name of the AI Trust Layer policy enforcing it. */
  policyName: string;
  /** The same array the section receives; `undefined` while the catalog is loading. */
  definitions?: TDefinition[];
  /** Replace the localized scope names. Defaults to the family's own scope labels. */
  formatScope?: (scope: GuardrailScope) => string;
  /** Replace the localized action name. Defaults to the family's own action labels. */
  formatAction?: (action: CentralizedGuardrailActionType) => string;
  labels?: Partial<CentralizedGuardrailsLabels>;
  className?: string;
}

/**
 * Read-only details of one centralized guardrail: content only, the host owns the shell.
 * `GuardrailDetails` with the AI Trust Layer notice, the BYO or UiPath managed chip and the
 * policy field.
 */
export function CentralizedGuardrailDetails<
  TDefinition extends CentralizedGuardrailDefinition = CentralizedGuardrailDefinition,
>({
  guardrail,
  policyName,
  formatAction,
  labels: labelOverrides,
  ...rest
}: CentralizedGuardrailDetailsProps<TDefinition>) {
  const labels = useCentralizedGuardrailsLabels(labelOverrides);
  return (
    <GuardrailDetailsView
      {...rest}
      slot="centralized-guardrail-details"
      guardrail={guardrail}
      labels={labels}
      formatAction={formatAction && (() => formatAction(guardrail.action))}
      notice={labels.managedMessage}
      originChip={<CentralizedGuardrailOriginChip isByo={guardrail.isByo} labels={labels} />}
      fields={[{ id: 'policy', label: labels.policyField, content: policyName }]}
    />
  );
}
