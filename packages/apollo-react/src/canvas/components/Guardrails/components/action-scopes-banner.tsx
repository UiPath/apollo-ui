import type { GuardrailAction, GuardrailSelector } from '../builder-types';
import { isGuardrailScopeSupported } from '../builder-utils';
import {
  formatGuardrailFormMessage,
  type GuardrailBuilderLabels,
  useGuardrailBuilderLabels,
} from '../i18n';
import { GuardrailStatusBanner } from './guardrail-status-banner';

export interface ActionScopesBannerProps {
  action: GuardrailAction;
  /** The selector of the guardrail being edited, as it was opened. */
  savedSelector?: GuardrailSelector;
  labels?: Partial<GuardrailBuilderLabels>;
}

/** Warns that a tool-only action takes the guardrail off the other scopes it covers today. */
export function ActionScopesBanner({
  action,
  savedSelector,
  labels: labelOverrides,
}: ActionScopesBannerProps) {
  const labels = useGuardrailBuilderLabels(labelOverrides);
  const warnings: Partial<Record<GuardrailAction['$actionType'], string>> = {
    failAndRetry: labels.failAndRetryScopesWarning,
    userConfirmation: labels.userConfirmationScopesWarning,
  };
  const warning = warnings[action.$actionType];
  if (warning === undefined) return null;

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
      message={formatGuardrailFormMessage(warning, { scopes: lostScopes.join(', ') })}
    />
  );
}
