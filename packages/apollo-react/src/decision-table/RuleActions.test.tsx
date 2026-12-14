import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RuleActions } from './RuleActions';

vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

afterEach(cleanup);

const labels = {
  addCondition: (position: number) => `Add condition to rule ${position}`,
  conditionButton: 'Condition',
  ruleActions: (position: number) => `Rule ${position} actions`,
};

describe('RuleActions', () => {
  it('offers only add condition and the rule menu', () => {
    render(<RuleActions position={2} selected labels={labels} openMenu={undefined} />);
    expect(
      screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'))
    ).toEqual(['Add condition to rule 2', 'Rule 2 actions']);
  });

  it('shows "Condition" as text and keeps "Add condition to rule N" as the name', () => {
    render(<RuleActions position={2} selected labels={labels} openMenu={undefined} />);
    const button = screen.getByRole('button', { name: 'Add condition to rule 2' });
    expect(button).toHaveTextContent('Condition');
    expect(button).toHaveAttribute('data-rule-action', 'conditions');
    const menu = screen.getByRole('button', { name: 'Rule 2 actions' });
    expect(menu).toHaveTextContent('');
  });

  it.each([
    'Add condition to rule 2',
    'Rule 2 actions',
  ])('names %s in a tooltip on hover', async (name) => {
    render(<RuleActions position={2} selected labels={labels} openMenu={undefined} />);
    await userEvent.hover(screen.getByRole('button', { name }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent(name);
  });
});
