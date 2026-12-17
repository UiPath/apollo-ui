import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  type FixtureOperator,
  type FixtureRefusal,
  offerOf,
  wordRefusal,
} from './__fixtures__/sentences.fixtures';
import type { DecisionTextEdit, DecisionTextEditLabels } from './decisionTextTypes';
import type { SentenceValueId } from './sentenceTypes';
import { useHostValueEdit } from './useHostValueEdit';
import type { ValueFieldData } from './valueTypes';

const AGE: SentenceValueId = { rowId: 'r3', columnId: 'age', index: 0 };
const INCOME = { rowId: 'r3', columnId: 'income' };
const COLUMNS = [
  { id: 'age', name: 'age' },
  { id: 'income', name: 'income' },
];
const REFUSED = 'Not saved: 70 is not a value income can take.';
const LABELS = {
  operatorNotOffered: (column: string) => `${column} does not offer this operator`,
} as DecisionTextEditLabels;

/** Age offers `<` then `>`, income only `>`: place 0 names a different operator in each. */
const fieldOf = ({ columnId }: { columnId: string }): ValueFieldData<FixtureOperator> =>
  columnId === 'age'
    ? {
        kind: 'condition',
        allowedValues: [],
        expression: '< 60',
        operators: [offerOf('<', 'single'), offerOf('>', 'single')],
        held: { shape: 'single', operator: '<', value: '60' },
      }
    : {
        kind: 'condition',
        allowedValues: [],
        expression: '> 60',
        operators: [offerOf('>', 'single')],
        held: { shape: 'single', operator: '>', value: '60' },
      };

const renderEdit = (
  onChangeInput: DecisionTextEdit<FixtureOperator, string, FixtureRefusal>['onChangeInput']
) => {
  const edit: DecisionTextEdit<FixtureOperator, string, FixtureRefusal> = {
    onCommit: () => undefined,
    onChangeInput,
    onClearCell: () => undefined,
    onDeleteRule: () => undefined,
    valueField: fieldOf,
    wordRefusal,
  };
  return renderHook(() =>
    useHostValueEdit(edit, COLUMNS, LABELS, {
      announce: vi.fn(),
      announceMove: vi.fn(),
    })
  );
};

describe('useHostValueEdit valueField', () => {
  it("keeps the open cell's field for that cell only", () => {
    const { result } = renderEdit(undefined);
    act(() => result.current.edit?.onStartEdit(AGE));
    act(() => {
      result.current.edit?.valueField(AGE);
    });
    expect(result.current.edit?.valueField(INCOME)).toMatchObject({
      kind: 'condition',
      expression: '> 60',
      operators: [{ operator: 0 }],
    });
    expect(result.current.edit?.valueField(AGE)).toMatchObject({
      kind: 'condition',
      expression: '< 60',
      operators: [{ operator: 0 }, { operator: 1 }],
    });
  });
});

describe('useHostValueEdit onChangeInput', () => {
  it('refuses, without calling the host, an operator the new input does not offer', () => {
    const onChangeInput = vi.fn();
    const { result } = renderEdit(onChangeInput);
    const refusal = result.current.edit?.onChangeInput?.(AGE, INCOME, {
      kind: 'single',
      operator: 1,
      value: '70',
    });
    expect(refusal).toBe('income does not offer this operator');
    expect(onChangeInput).not.toHaveBeenCalled();
  });

  it("names the operator by the new input's offers and keeps each refusal until the host takes it", () => {
    const onChangeInput = vi.fn((): FixtureRefusal | undefined => ({ reason: 'not-a-value' }));
    const { result } = renderEdit(onChangeInput);
    const commit = { kind: 'single' as const, operator: 0, value: '70' };
    act(() => result.current.edit?.onStartEdit(AGE));
    for (const attempt of [1, 2]) {
      act(() => {
        expect(result.current.edit?.onChangeInput?.(AGE, INCOME, commit)).toBe(REFUSED);
      });
      expect(result.current.edit?.editing).toEqual(AGE);
      expect(result.current.refusal).toMatchObject({ message: REFUSED, attempt });
    }
    expect(onChangeInput).toHaveBeenLastCalledWith(AGE, INCOME, {
      kind: 'single',
      operator: '>',
      value: '70',
    });

    onChangeInput.mockReturnValue(undefined);
    act(() => {
      expect(result.current.edit?.onChangeInput?.(AGE, INCOME, commit)).toBeUndefined();
    });
    expect(result.current.edit?.editing).toBeNull();
    expect(result.current.refusal).toBeNull();
  });

  it('is left out when the host gives no onChangeInput', () => {
    const { result } = renderEdit(undefined);
    expect(result.current.edit?.onChangeInput).toBeUndefined();
  });
});
