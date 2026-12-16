import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import type { GuardrailDetailsGuardrail } from './centralized-types';
import { SubagentGuardrailDetails } from './subagent-guardrail-details';

const llmGuardrail: GuardrailDetailsGuardrail = {
  validator: 'pii_detection',
  scopes: ['Llm'],
  action: 'log',
};
const toolGuardrail: GuardrailDetailsGuardrail = {
  validator: 'pii_detection',
  scopes: ['Tool'],
  action: 'block',
};

/** The value rendered under a `<dt>`, as a screen reader would pair them. */
const valueFor = (label: string) =>
  screen.getByText(label).parentElement?.querySelector('dd')?.textContent;

describe('SubagentGuardrailDetails', () => {
  it('says a main agent guardrail applies, and why', () => {
    render(
      <SubagentGuardrailDetails
        guardrail={llmGuardrail}
        subagentName="reviewer"
        source={{ kind: 'agent' }}
        applies
      />
    );

    expect(screen.getByRole('note')).toHaveTextContent(
      'This guardrail is configured on the main agent and applies to this subagent. You cannot edit it here.'
    );
    expect(valueFor('Guardrail type')).toContain('Main agent');
    expect(valueFor('Why it applies to reviewer')).toBe(
      "LLM scope, so it checks every model call, including the subagent's"
    );
    expect(screen.queryByText('UiPath managed')).not.toBeInTheDocument();
    expect(screen.queryByText('AI Trust Layer policy')).not.toBeInTheDocument();
  });

  it('names the tools of a tool guardrail that applies, in the scope and the reasons', () => {
    render(
      <SubagentGuardrailDetails
        guardrail={toolGuardrail}
        subagentName="reviewer"
        source={{ kind: 'tool', toolName: 'Create File' }}
        applies
        toolNames={['Create File']}
      />
    );

    expect(screen.getByRole('note')).toHaveTextContent(
      'This guardrail is set on Create File and applies to this subagent. You cannot edit it here.'
    );
    expect(valueFor('Guardrail type')).toContain('Tool guardrail');
    expect(valueFor('Scopes')).toBe('Tools · Create File');
    expect(valueFor('Why it applies to reviewer')).toBe(
      'Tool scope. Tools enabled for this subagent: Create File'
    );
  });

  it('explains why a tool guardrail does not apply', () => {
    render(
      <SubagentGuardrailDetails
        guardrail={toolGuardrail}
        subagentName="reviewer"
        source={{ kind: 'tool', toolName: 'Create File' }}
        applies={false}
        toolNames={['Create File', 'Send Email']}
      />
    );

    expect(screen.getByRole('note')).toHaveTextContent(
      "This guardrail is set on Create File but doesn't apply to this subagent."
    );
    expect(valueFor("Why it doesn't apply to reviewer")).toBe(
      'Tool scope. Tools not enabled for this subagent: Create File, Send Email. Enable one in Tools to apply this guardrail.'
    );
  });

  it('explains that an Agent-scope guardrail runs on the main agent only', () => {
    render(
      <SubagentGuardrailDetails
        guardrail={{ ...llmGuardrail, scopes: ['Agent'] }}
        subagentName="reviewer"
        source={{ kind: 'agent' }}
        applies={false}
      />
    );

    expect(valueFor("Why it doesn't apply to reviewer")).toBe(
      'Agent scope, which runs on the main agent only'
    );
  });

  it('gives no reasons field when nothing explains why it applies', () => {
    render(
      <SubagentGuardrailDetails
        guardrail={{ ...llmGuardrail, scopes: ['Agent'] }}
        subagentName="reviewer"
        source={{ kind: 'agent' }}
        applies
      />
    );

    expect(screen.queryByText('Why it applies to reviewer')).not.toBeInTheDocument();
  });

  it('joins the reasons when both scopes make it apply', () => {
    render(
      <SubagentGuardrailDetails
        guardrail={{ ...toolGuardrail, scopes: ['Llm', 'Tool'] }}
        subagentName="reviewer"
        source={{ kind: 'agent' }}
        applies
        toolNames={['Create File']}
      />
    );

    expect(valueFor('Why it applies to reviewer')).toBe(
      "LLM scope, so it checks every model call, including the subagent's; Tool scope. Tools enabled for this subagent: Create File"
    );
  });

  it('offers the edit link in the notice and calls back', async () => {
    const onEdit = vi.fn();
    render(
      <SubagentGuardrailDetails
        guardrail={toolGuardrail}
        subagentName="reviewer"
        source={{ kind: 'tool', toolName: 'Create File' }}
        applies
        toolNames={['Create File']}
        editTarget={{ kind: 'tool', toolName: 'Create File' }}
        onEdit={onEdit}
      />
    );

    await userEvent.click(
      within(screen.getByRole('note')).getByRole('button', { name: 'Edit on Create File' })
    );

    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('names the agent as the edit target, and offers no link without one', () => {
    const { rerender } = render(
      <SubagentGuardrailDetails
        guardrail={llmGuardrail}
        subagentName="reviewer"
        source={{ kind: 'agent' }}
        applies
        editTarget={{ kind: 'agent' }}
        onEdit={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: 'Edit on the agent' })).toBeInTheDocument();

    rerender(
      <SubagentGuardrailDetails
        guardrail={llmGuardrail}
        subagentName="reviewer"
        source={{ kind: 'agent' }}
        applies
        onEdit={vi.fn()}
      />
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('takes a custom rule’s own name and description', () => {
    render(
      <SubagentGuardrailDetails
        guardrail={{ validator: '', scopes: ['Tool'], action: 'log', executionStage: 'Post' }}
        subagentName="reviewer"
        source={{ kind: 'tool', toolName: 'Create File' }}
        applies
        toolNames={['Create File']}
        typeName="Custom rule"
        description="Logs every file Create File returns"
      />
    );

    expect(valueFor('Guardrail type')).toBe('Custom ruleTool guardrail');
    expect(valueFor('Guardrail description')).toBe('Logs every file Create File returns');
    expect(valueFor('Execution stage')).toBe('Post-execution');
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <SubagentGuardrailDetails
        guardrail={toolGuardrail}
        subagentName="reviewer"
        source={{ kind: 'tool', toolName: 'Create File' }}
        applies
        toolNames={['Create File']}
        editTarget={{ kind: 'tool', toolName: 'Create File' }}
        onEdit={vi.fn()}
      />
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
