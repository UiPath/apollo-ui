import { describe, expect, it } from 'vitest';
import { readersOf } from './columnReaders';
import type { SentenceRule } from './sentenceTypes';

const input = (columnId: string) => ({ kind: 'input' as const, columnId, text: columnId });

describe('readersOf', () => {
  it('counts the rules with an input token in the heading, the lead or a line, each rule once', () => {
    const rules: SentenceRule[] = [
      {
        rowId: 'r1',
        heading: [{ kind: 'output', columnId: 'risk', text: 'risk' }],
        lead: ['when ', input('age'), ' and ', input('age')],
        lines: [{ columnId: 'income', parts: [input('income')] }],
      },
      { rowId: 'r2', heading: [], lead: ['when ', input('age')], lines: [] },
      { rowId: 'r3', heading: [], lead: ['in every case'], lines: [] },
    ];
    expect(readersOf(rules)).toEqual(
      new Map([
        ['age', 2],
        ['income', 1],
      ])
    );
  });

  it('has no entry for an input no rule reads', () => {
    expect(
      readersOf([{ rowId: 'r1', heading: [], lead: ['in every case'], lines: [] }]).get('age')
    ).toBeUndefined();
  });

  it('counts a condition line by its column even when its words name no input', () => {
    const rules: SentenceRule[] = [
      {
        rowId: 'r1',
        heading: [],
        lead: ['when'],
        lines: [{ columnId: 'age', parts: ['is over 18'] }],
      },
    ];
    expect(readersOf(rules).get('age')).toBe(1);
  });
});
