import { describe, expect, it } from 'vitest';
import { nameMenuEntriesOf, operatorMenuEntriesOf } from './conditionMenus';

const LABELS = {
  changeInputTo: 'Change to',
  removeThisCondition: 'Remove this condition',
  editExpression: 'Edit expression',
};

const UNUSED = [
  { id: 'income', name: 'income' },
  { id: 'region', name: 'region' },
];

describe('nameMenuEntriesOf', () => {
  it('offers the unused inputs, then Remove this condition, when the host can change the input', () => {
    expect(nameMenuEntriesOf({ unused: UNUSED, canChange: true, labels: LABELS })).toEqual([
      { kind: 'label', text: 'Change to' },
      { kind: 'input', columnId: 'income', name: 'income' },
      { kind: 'input', columnId: 'region', name: 'region' },
      { kind: 'separator' },
      { kind: 'remove', text: 'Remove this condition' },
    ]);
  });

  it('offers only Remove this condition when the host cannot change the input', () => {
    expect(nameMenuEntriesOf({ unused: UNUSED, canChange: false, labels: LABELS })).toEqual([
      { kind: 'remove', text: 'Remove this condition' },
    ]);
  });

  it('offers only Remove this condition when the rule has a condition on every input', () => {
    expect(nameMenuEntriesOf({ unused: [], canChange: true, labels: LABELS })).toEqual([
      { kind: 'remove', text: 'Remove this condition' },
    ]);
  });

  it('puts the producing decision first', () => {
    const entries = nameMenuEntriesOf({
      unused: [],
      canChange: true,
      producer: { label: 'Open Risk decision' },
      labels: LABELS,
    });
    expect(entries.slice(0, 2)).toEqual([
      { kind: 'decision', text: 'Open Risk decision' },
      { kind: 'separator' },
    ]);
  });
});

describe('operatorMenuEntriesOf', () => {
  it('checks the current operator and ends with Edit expression', () => {
    const operators = [
      { id: '0', place: 0, label: 'is', shape: 'single' as const },
      { id: '1', place: 1, label: 'is between', shape: 'range' as const },
    ];
    expect(operatorMenuEntriesOf({ operators, current: 1, labels: LABELS })).toEqual([
      { kind: 'operator', place: 0, label: 'is', checked: false },
      { kind: 'operator', place: 1, label: 'is between', checked: true },
      { kind: 'separator' },
      { kind: 'expression', text: 'Edit expression' },
    ]);
  });
});
