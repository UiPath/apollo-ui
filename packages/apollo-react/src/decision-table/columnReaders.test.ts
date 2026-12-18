import { describe, expect, it } from 'vitest';
import { readersOf, settersOf } from './columnReaders';
import type { SentencePart, SentenceRule } from './sentenceTypes';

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

const outcome = (columnId: string, text: string): SentencePart[] => [
  { kind: 'output', columnId, text: columnId },
  ' is ',
  { kind: 'value', columnId, index: 0, text },
];

describe('settersOf', () => {
  it('counts the rules whose heading words a value for each output', () => {
    const rules: SentenceRule[] = [
      {
        rowId: 'r1',
        heading: [...outcome('risk', '"high"'), ' · ', ...outcome('limit', '5000')],
        lead: ['when ', input('age')],
        lines: [],
      },
      { rowId: 'r2', heading: outcome('risk', '"low"'), lead: ['in every case'], lines: [] },
    ];
    expect(settersOf(rules)).toEqual(
      new Map([
        ['risk', 2],
        ['limit', 1],
      ])
    );
  });

  it('does not count a rule whose outcome for the output is empty or blank, but counts a quoted blank string', () => {
    const rules: SentenceRule[] = [
      { rowId: 'r1', heading: outcome('risk', '"high"'), lead: ['in every case'], lines: [] },
      { rowId: 'r2', heading: outcome('risk', ''), lead: ['in every case'], lines: [] },
      { rowId: 'r3', heading: outcome('risk', '  '), lead: ['in every case'], lines: [] },
      { rowId: 'r4', heading: outcome('risk', '" "'), lead: ['in every case'], lines: [] },
    ];
    expect(settersOf(rules).get('risk')).toBe(2);
  });

  it('counts a rule once for an output however many values its outcome has', () => {
    const rules: SentenceRule[] = [
      {
        rowId: 'r1',
        heading: [
          ...outcome('risk', '"high"'),
          ', ',
          { kind: 'value', columnId: 'risk', index: 1, text: '"low"' },
        ],
        lead: ['in every case'],
        lines: [],
      },
    ];
    expect(settersOf(rules).get('risk')).toBe(1);
  });

  it('has no entry for an output no rule sets, and none for a table with no rules', () => {
    expect(
      settersOf([
        { rowId: 'r1', heading: outcome('risk', ''), lead: ['in every case'], lines: [] },
      ]).get('risk')
    ).toBeUndefined();
    expect(settersOf([]).size).toBe(0);
  });

  it('does not count a value the rule words for an input', () => {
    const rules: SentenceRule[] = [
      {
        rowId: 'r1',
        heading: outcome('risk', '"high"'),
        lead: [
          'when ',
          input('age'),
          ' is ',
          { kind: 'value', columnId: 'age', index: 0, text: '25' },
        ],
        lines: [],
      },
    ];
    expect(settersOf(rules).get('age')).toBeUndefined();
  });
});
