import { describe, expect, it } from 'vitest';
import { conditionGroupsOf } from './conditionGroups';
import type { SentenceToken } from './sentenceTypes';

const input = (columnId: string): SentenceToken => ({ kind: 'input', columnId, text: columnId });
const value = (columnId: string, index: number): SentenceToken => ({
  kind: 'value',
  columnId,
  index,
  text: `${columnId}${index}`,
});

describe('conditionGroupsOf', () => {
  it('groups each condition of a lead and leaves the words between them out', () => {
    const age = [input('age'), ' is between ', value('age', 0), ' and ', value('age', 1)];
    const income = [input('income'), ' is ', value('income', 0)];
    expect(conditionGroupsOf(['when ', ...age, ' and ', ...income])).toEqual([
      'when ',
      { kind: 'condition', columnId: 'age', parts: age },
      ' and ',
      { kind: 'condition', columnId: 'income', parts: income },
    ]);
  });

  it('makes a group of one token of an input with no value', () => {
    const age = input('age');
    expect(conditionGroupsOf(['when ', age])).toEqual([
      'when ',
      { kind: 'condition', columnId: 'age', parts: [age] },
    ]);
  });

  it('takes the words right after an input with no value as its operator, leaving the next joiner out', () => {
    const age = [input('age'), ' is empty'];
    expect(conditionGroupsOf(['when ', ...age, ' and ', input('income')])).toEqual([
      'when ',
      { kind: 'condition', columnId: 'age', parts: age },
      ' and ',
      { kind: 'condition', columnId: 'income', parts: [input('income')] },
    ]);
  });

  it('keeps the joiners of a value list inside the group and the words after it outside', () => {
    const channel = [
      input('channel'),
      ' is one of ',
      value('channel', 0),
      ', ',
      value('channel', 1),
    ];
    expect(conditionGroupsOf([...channel, ' and ', input('age')])).toEqual([
      { kind: 'condition', columnId: 'channel', parts: channel },
      ' and ',
      { kind: 'condition', columnId: 'age', parts: [input('age')] },
    ]);
  });

  it('gives no group to a heading', () => {
    const heading = [
      { kind: 'output', columnId: 'risk', text: 'risk' } as const,
      ' is ',
      value('risk', 0),
    ];
    expect(conditionGroupsOf(heading)).toEqual(heading);
  });

  it('leaves the words between an input with no value and the next input out of its group', () => {
    const age = input('age');
    const income = [input('income'), ' is ', value('income', 0)];
    expect(conditionGroupsOf(['when ', age, ' and ', ...income])).toEqual([
      'when ',
      { kind: 'condition', columnId: 'age', parts: [age] },
      ' and ',
      { kind: 'condition', columnId: 'income', parts: income },
    ]);
  });
});
