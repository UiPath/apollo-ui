import { render, screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
import type { GuardrailDetailsGuardrail } from './centralized-types';
import { GuardrailDetails } from './guardrail-details';

const agentGuardrail: GuardrailDetailsGuardrail = {
  validator: 'pii_detection',
  scopes: ['Llm'],
  action: 'log',
};

/** The value rendered under a `<dt>`, as a screen reader would pair them. */
const valueFor = (label: string) =>
  screen.getByText(label).parentElement?.querySelector('dd')?.textContent;

describe('GuardrailDetails', () => {
  it('shows no notice, chip, policy or stage of its own', () => {
    render(<GuardrailDetails guardrail={agentGuardrail} />);

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(screen.queryByText('UiPath managed')).not.toBeInTheDocument();
    expect(screen.queryByText('AI Trust Layer policy')).not.toBeInTheDocument();
    expect(screen.queryByText('Execution stage')).not.toBeInTheDocument();
    expect(valueFor('Scopes')).toBe('LLM calls');
    expect(valueFor('Action')).toBe('Log');
  });

  it('shows the stage when the guardrail records one', () => {
    render(<GuardrailDetails guardrail={{ ...agentGuardrail, executionStage: 'Post' }} />);

    expect(valueFor('Execution stage')).toBe('Post-execution');
  });

  it.each([
    ['mask', 'Mask'],
    ['failAndRetry', 'Fail & retry'],
    ['userConfirmation', 'User confirmation'],
  ] as const)('names a builder guardrail’s %s action', (action, name) => {
    render(<GuardrailDetails guardrail={{ ...agentGuardrail, action }} />);

    expect(valueFor('Action')).toBe(name);
  });

  it('takes the caller’s notice, its action, chip, names and fields', () => {
    render(
      <GuardrailDetails
        guardrail={agentGuardrail}
        notice="This guardrail is set on Create File."
        noticeAction={<button type="button">Edit on Create File</button>}
        originChip={<span>Tool guardrail</span>}
        typeName="Custom rule"
        description="Logs every file Create File saves"
        fields={[
          { id: 'why', label: 'Why it applies to reviewer', content: 'Create File is enabled' },
        ]}
      />
    );

    const notice = screen.getByRole('note');
    expect(notice).toHaveTextContent('This guardrail is set on Create File.');
    expect(within(notice).getByRole('button', { name: 'Edit on Create File' })).toBeInTheDocument();
    expect(valueFor('Guardrail type')).toBe('Custom ruleTool guardrail');
    expect(valueFor('Why it applies to reviewer')).toBe('Create File is enabled');
    expect(valueFor('Guardrail description')).toBe('Logs every file Create File saves');
  });

  it('lists the fields right after the guardrail type', () => {
    render(
      <GuardrailDetails
        guardrail={agentGuardrail}
        fields={[{ id: 'why', label: 'Why it applies', content: 'LLM scope' }]}
      />
    );

    const labels = screen.getAllByRole('term').map((term) => term.textContent);
    expect(labels.slice(0, 2)).toEqual(['Guardrail type', 'Why it applies']);
  });

  it('shows a built-in’s configuration', () => {
    render(
      <GuardrailDetails
        guardrail={{ ...agentGuardrail, entities: ['Email'], entityThresholds: { Email: 0.8 } }}
      />
    );

    expect(screen.getByText('Configuration')).toBeInTheDocument();
    const thresholds = screen.getByText('Detection thresholds').parentElement as HTMLElement;
    expect(
      within(thresholds)
        .getAllByRole('listitem')
        .map((row) => row.textContent)
    ).toEqual(['Email0.8']);
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <GuardrailDetails
        guardrail={agentGuardrail}
        notice="This guardrail is set on the main agent."
        noticeAction={<button type="button">Edit on the agent</button>}
        fields={[{ id: 'why', label: 'Why it applies', content: 'LLM scope' }]}
      />
    );

    expect(await axe(container)).toHaveNoViolations();
  });
});
