import { cn } from '@uipath/apollo-wind';
import type * as React from 'react';
import type { SubagentGuardrailDetailsLabels } from '../i18n';
import { useSubagentGuardrailDetailsLabels } from '../i18n';
import { GuardrailStatusChip } from './guardrail-status-chip';

export interface SubagentGuardrailOriginChipProps
  extends Omit<React.ComponentPropsWithoutRef<'span'>, 'children'> {
  /** Where the guardrail is set: one of the agent's tools, or the main agent. */
  origin: 'agent' | 'tool';
  labels?: Partial<SubagentGuardrailDetailsLabels>;
}

/** "Tool guardrail" or "Main agent": where a guardrail running in a subagent is set. */
export function SubagentGuardrailOriginChip({
  origin,
  labels: labelOverrides,
  className,
  ...props
}: SubagentGuardrailOriginChipProps) {
  const labels = useSubagentGuardrailDetailsLabels(labelOverrides);
  return (
    <GuardrailStatusChip tone="neutral" className={cn('shrink-0', className)} {...props}>
      {origin === 'tool' ? labels.originTool : labels.originAgent}
    </GuardrailStatusChip>
  );
}
