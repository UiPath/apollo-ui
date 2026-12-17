import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { rangeEndAfter, useShapeDraft } from './useShapeDraft';
import type { HeldValues, ValueFieldData } from './valueTypes';

const condition = (held: HeldValues<number>): ValueFieldData<number> => ({
  kind: 'condition',
  allowedValues: [],
  expression: '',
  operators: [{ operator: held.operator, label: 'is', shape: held.shape }],
  held,
});

const SHAPED: ValueFieldData<number> = {
  kind: 'condition',
  allowedValues: [],
  expression: '',
  operators: [
    { operator: 0, label: 'is', shape: 'single' },
    { operator: 1, label: 'is between', shape: 'range' },
  ],
  held: { shape: 'single', operator: 0, value: '18' },
};

const draftOf = (held: HeldValues<number>, token: string, adds = false) =>
  renderHook(() => useShapeDraft(condition(held), token, adds)).result.current;

describe('useShapeDraft', () => {
  it.each([
    ['a new condition whose token is empty', 'true', '', true],
    ['a held literal its token words differently', '1000', '1,000', false],
  ])('opens a single value from the held value for %s', (_, value, token, adds) => {
    const draft = draftOf({ shape: 'single', operator: 0, value }, token, adds);
    expect(draft.text).toBe(value);
    expect(draft.current).toEqual({ kind: 'single', operator: 0, value });
    expect(draft.problem).toBeNull();
  });

  it('opens a valueless condition with no values', () => {
    const draft = draftOf({ shape: 'valueless', operator: 0 }, 'is empty');
    expect(draft.values).toEqual([]);
  });

  it('previews an operator change before the state updates', () => {
    const { result } = renderHook(() => useShapeDraft(SHAPED, '18', false));
    expect(result.current.withOperator(1).commit).toMatchObject({
      kind: 'range',
      operator: 1,
      low: '18',
    });
    expect(result.current.current).toEqual({ kind: 'single', operator: 0, value: '18' });
  });

  it('previews a typed value before the state updates', () => {
    const { result } = renderHook(() => useShapeDraft(SHAPED, '18', false));
    expect(result.current.withText('21')).toEqual({
      commit: { kind: 'single', operator: 0, value: '21' },
      problem: null,
    });
    expect(result.current.text).toBe('18');
  });

  it('names the last checked value of a list of allowed values', () => {
    const list = (values: readonly string[]): ValueFieldData<number> => ({
      kind: 'condition',
      allowedValues: ['"web"', '"app"'],
      expression: '',
      operators: [{ operator: 0, label: 'is one of', shape: 'list' }],
      held: { shape: 'list', operator: 0, values },
    });
    const lastOf = (values: readonly string[]) =>
      renderHook(() => useShapeDraft(list(values), '', false)).result.current.lastChecked;
    expect(lastOf(['"web"'])).toBe('"web"');
    expect(lastOf(['"web"', '"app"'])).toBeUndefined();
  });
});

describe('rangeEndAfter', () => {
  it.each([
    ['twice a positive number', '25', '50'],
    ['zero plus 100', '0', '100'],
    ['a negative number plus 100', '-20', '80'],
    ['a text as it is', '"high"', '"high"'],
    ['an empty From as it is', '', ''],
  ])('takes %s', (_, low, high) => {
    expect(rangeEndAfter(low)).toBe(high);
  });
});
