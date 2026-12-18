import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ColumnCard, type ColumnCardLabels, type ColumnCardProps } from './ColumnCard';
import { EDITABLE_TABLE } from './__fixtures__/editableSentences.fixtures';
import { storyTableOf, storyTableProps } from './__fixtures__/storyTableHost';

afterEach(cleanup);

const labels: ColumnCardLabels = {
  columnCardType: 'Type',
  columnCardValues: 'Values',
  columnCardValuesAny: 'Any',
  columnCardReadBy: 'Read by',
  columnCardSetBy: 'Set by',
  columnCardRuleCount: (count) => (count === 1 ? '1 rule' : `${count} rules`),
  columnCardEdit: 'Edit',
  columnCardRemoveInput: 'Remove input',
  columnCardRemoveOutput: 'Remove output',
};

const TYPES = [{ type: 'number', label: 'Number', icon: null, example: '1, 2' }];

const renderCard = (overrides: Partial<ColumnCardProps<string>> = {}) => {
  const props: ColumnCardProps<string> = {
    column: { id: 'age', name: 'age', icon: null },
    field: { kind: 'input', label: 'age', expression: 'Member.age', type: 'number' },
    types: TYPES,
    ruleCount: 3,
    title: 'Input · age',
    onRename: vi.fn(),
    onRemove: vi.fn(),
    labels,
    dataTestId: 'card',
    ...overrides,
  };
  render(<ColumnCard {...props} />);
  return props;
};

describe('ColumnCard', () => {
  it("shows an input's title, type, values and readers", () => {
    renderCard();
    expect(screen.getByText('Input · age')).toBeInTheDocument();
    const terms = screen.getAllByRole('term').map((term) => term.textContent);
    const definitions = screen
      .getAllByRole('definition')
      .map((definition) => definition.textContent);
    expect(terms).toEqual(['Type', 'Values', 'Read by']);
    expect(definitions).toEqual(['Number', 'Any', '3 rules']);
    expect(screen.getByRole('button', { name: 'Remove input' })).toHaveClass(
      'text-error-text',
      'future:text-error-text'
    );
  });

  it("shows an input's allowed values when the host gives them", () => {
    renderCard({
      field: {
        kind: 'input',
        label: 'age',
        expression: 'Member.age',
        type: 'number',
        allowedValues: '1, 2',
      },
    });
    expect(screen.getAllByRole('definition')[1]).toHaveTextContent('1, 2');
  });

  it("shows an output's allowed values and how many rules set it, not how many read it", () => {
    renderCard({
      ruleCount: 2,
      field: {
        kind: 'output',
        label: 'risk',
        name: 'risk',
        nameRequired: false,
        type: 'number',
        allowedValues: '"high", "low"',
      },
    });
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Type',
      'Values',
      'Set by',
    ]);
    expect(screen.getAllByRole('definition').map((definition) => definition.textContent)).toEqual([
      'Number',
      '"high", "low"',
      '2 rules',
    ]);
    expect(screen.queryByText('Read by')).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove output' })).toBeInTheDocument();
  });

  it("shows no 'Set by' on an input's card", () => {
    renderCard();
    expect(screen.queryByText('Set by')).toBeNull();
  });

  it('calls onRename from Rename', () => {
    const { onRename } = renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(onRename).toHaveBeenCalledTimes(1);
  });

  it('calls onRemove from Remove, and offers none without it', () => {
    const { onRemove } = renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Remove input' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    cleanup();
    renderCard({ onRemove: undefined });
    expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Edit' })).toHaveAttribute('data-last-action');
  });

  it("shows the story host's allowed values of a constrained input", () => {
    const { edit } = storyTableProps({
      state: storyTableOf(EDITABLE_TABLE),
      onChange: vi.fn(),
      onSelect: vi.fn(),
      onMoreProperties: vi.fn(),
    });
    renderCard({
      column: { id: 'channel', name: 'channel', icon: null },
      field: edit.column?.field('channel'),
    });
    expect(screen.getByText('"web", "app", "branch"')).toBeInTheDocument();
  });
});
