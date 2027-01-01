import type { GuardrailAction, GuardrailSelector } from '../builder-types';
import { isGuardrailScopeSupported } from '../builder-utils';
import {
  formatGuardrailFormMessage,
  type GuardrailBuilderLabels,
  useGuardrailBuilderLabels,
} from '../i18n';
import { GuardrailStatusBanner } from './guardrail-status-banner';

export interface FailAndRetryScopesBannerProps {
  action: GuardrailAction;
  /** The selector of the guardrail being edited, as it was opened. */
  savedSelector?: GuardrailSelector;
  labels?: Partial<GuardrailBuilderLabels>;
}

/** Warns that fail & retry takes the guardrail off the other scopes it covers today. */
export function FailAndRetryScopesBanner({
  action,
  savedSelector,
  labels: labelOverrides,
}: FailAndRetryScopesBannerProps) {
  const labels = useGuardrailBuilderLabels(labelOverrides);
  if (action.$actionType !== 'failAndRetry') return null;

  const scopeLabels = {
    Agent: labels.scopeAgentLabel,
    Llm: labels.scopeLlmLabel,
    Tool: labels.scopeToolLabel,
  };
  const lostScopes = (savedSelector?.scopes ?? [])
    .filter((scope) => !isGuardrailScopeSupported(action.$actionType, scope))
    .map((scope) => scopeLabels[scope]);
  if (lostScopes.length === 0) return null;

  return (
    <GuardrailStatusBanner
      tone="warning"
      message={formatGuardrailFormMessage(labels.failAndRetryScopesWarning, {
        scopes: lostScopes.join(', '),
      })}
    />
  );
}
