import { renderHook } from '@testing-library/react';
import { GRID_SENTENCE_RULES } from './__fixtures__/sentences.fixtures';
import type { RowMark } from './marks';
import { type CardMode, type RuleCardBase, ruleCardModel } from './ruleCardModel';
import type { SentenceRule } from './sentenceTypes';
import { useDecisionTextLabels } from './useDecisionTextStrings';

const rule = GRID_SENTENCE_RULES[1] as SentenceRule;

const modelOf = (overrides: Partial<RuleCardBase> = {}, mode: CardMode = { kind: 'read' }) => {
  const { result } = renderHook(() => useDecisionTextLabels());
  return ruleCardModel({
    rule,
    position: 2,
    numbered: true,
    mark: undefined,
    selectable: true,
    decisionLinks: false,
    idPrefix: 'p',
    hint: undefined,
    labels: result.current,
    ...overrides,
    ...mode,
  });
};

const warning: RowMark = {
  tone: 'warning',
  title: 'Overlaps rule 1',
  glyph: true,
  cells: { age: { tone: 'warning', title: 'Overlaps', glyph: true }, income: { matched: true } },
};

describe('ruleCardModel', () => {
  it('has no message, no bad column and no description for an unmarked rule', () => {
    const model = modelOf();
    expect(model.message).toBeNull();
    expect(model.badColumnIds.size).toBe(0);
    expect(model.describedBy).toBeUndefined();
  });

  it("takes the row's own mark out of the heading badge and into a message", () => {
    const model = modelOf({ mark: { ...warning, cells: undefined } });
    expect(model.message).toEqual({
      tone: 'warning',
      text: 'Overlaps rule 1',
      status: 'Warning: Overlaps rule 1',
    });
    expect(model.badges.heading).toBeNull();
    expect(model.title).toBeUndefined();
  });

  it('keeps the glyph of a cell mark on its line', () => {
    const model = modelOf({ mark: warning });
    expect(model.badges.lead?.marks).toEqual([{ tone: 'warning', title: 'Overlaps' }]);
  });

  it('names the message and the hint in its description, after the badges', () => {
    const model = modelOf({
      mark: warning,
      hint: { kind: 'hint', text: 'Add a condition' },
    });
    expect(model.describedBy?.split(' ').slice(-2)).toEqual(['p-2-message', 'p-2-hint']);
    expect(modelOf({ hint: { kind: 'info', text: 'Changed' } }).describedBy).toBe('p-2-hint');
  });

  it('leaves the message out of its description when a badge already says it', () => {
    const model = modelOf({
      mark: {
        ...warning,
        cells: { age: { tone: 'warning', title: 'Overlaps rule 1', glyph: true } },
      },
    });
    expect(model.describedBy?.split(' ')).not.toContain('p-2-message');
    expect(model.describedBy).toBeDefined();
  });

  it('leaves the message out of its description when an untitled badge says the same untitled tone', () => {
    const model = modelOf({
      mark: { tone: 'error', glyph: true, cells: { age: { tone: 'error', glyph: true } } },
    });
    expect(model.message?.text).toBe('');
    expect(model.describedBy?.split(' ')).not.toContain('p-2-message');
    expect(model.describedBy).toBeDefined();
  });

  it('marks the columns whose cell mark has the message tone as bad', () => {
    expect([...modelOf({ mark: warning }).badColumnIds]).toEqual(['age']);
    expect(
      modelOf({
        mark: { ...warning, tone: 'error', cells: { age: { tone: 'warning' } } },
      }).badColumnIds.size
    ).toBe(0);
  });

  it('shows no message in a diff, which paints changes and not problems', () => {
    const diff = {
      change: 'add' as const,
      number: 2,
      tokens: new Map(),
      removedLines: [],
      removedOutcomes: [],
    };
    const model = modelOf({ mark: warning }, { kind: 'diff', diff });
    expect(model.message).toBeNull();
    expect(model.badges.heading?.marks).toEqual([{ tone: 'warning', title: 'Overlaps rule 1' }]);
  });
});
