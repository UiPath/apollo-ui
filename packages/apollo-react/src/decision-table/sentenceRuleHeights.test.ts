import { MULTI_SENTENCE_RULES } from './__fixtures__/sentences.fixtures';
import {
  SENTENCE_LIST_STYLE,
  SENTENCE_MIN_RULE_HEIGHT_PX,
  SENTENCE_RULE_GAP_PX,
  sentenceRuleOffsets,
} from './sentenceRuleHeights';
import type { SentenceRule } from './sentenceTypes';

const bareRule = MULTI_SENTENCE_RULES[2] as SentenceRule;

const ruleWith = (overrides: Partial<SentenceRule>, lineCount = 0): SentenceRule => ({
  ...bareRule,
  lines: Array.from({ length: lineCount }, () => ({ columnId: 'age', parts: ['x'] })),
  ...overrides,
});

const heightOf = (rule: SentenceRule): number => {
  const offsets = sentenceRuleOffsets([rule]);
  return (offsets[1] ?? 0) - (offsets[0] ?? 0);
};

describe('sentenceRuleOffsets', () => {
  it('sums the heights in order', () => {
    expect(sentenceRuleOffsets(MULTI_SENTENCE_RULES)).toEqual([0, 176, 304, 358, 412, 466]);
  });

  it('adds a line for a named rule and none for a blank name', () => {
    const names = ['Prime', ' '];
    const rules = MULTI_SENTENCE_RULES.slice(0, 2).map((rule, index) => ({
      ...rule,
      name: names[index],
    }));
    expect(sentenceRuleOffsets(rules)).toEqual([0, 200, 328]);
  });

  it('returns only the start for no rules', () => {
    expect(sentenceRuleOffsets([])).toEqual([0]);
  });

  it('gives a rule with no name and no condition lines the minimum height of 54 px', () => {
    expect(sentenceRuleOffsets([ruleWith({})])).toEqual([0, 54]);
    expect(SENTENCE_MIN_RULE_HEIGHT_PX).toBe(54);
  });

  it.each([
    [1, 80],
    [2, 104],
    [5, 176],
  ])('adds the lines gap and one line height for each condition line (%i lines)', (lineCount, height) => {
    expect(heightOf(ruleWith({}, lineCount))).toBe(height);
  });

  it.each([
    [0, 78],
    [3, 152],
  ])('adds one line for a name at any line count (%i lines)', (lineCount, height) => {
    expect(heightOf(ruleWith({ name: 'Prime' }, lineCount))).toBe(height);
  });

  it('treats a whitespace name as no name', () => {
    expect(heightOf(ruleWith({ name: '   ' }))).toBe(54);
  });

  it('takes a measured height over the estimate by row id', () => {
    const rules = [ruleWith({ rowId: 'a' }), ruleWith({ rowId: 'b' })];
    expect(sentenceRuleOffsets(rules, new Map([['a', 300]]))).toEqual([0, 300, 354]);
  });

  it('keeps the estimate of a rule the measured map does not hold', () => {
    const rules = [ruleWith({ rowId: 'a' }), ruleWith({ rowId: 'b' }, 2)];
    expect(sentenceRuleOffsets(rules, new Map([['unknown', 300]]))).toEqual(
      sentenceRuleOffsets(rules)
    );
  });
});

describe('SENTENCE_LIST_STYLE', () => {
  it('gives the CSS the numbers the estimate uses', () => {
    const variable = (name: string): string =>
      String(SENTENCE_LIST_STYLE[name as '--sentence-line']);
    const names = [
      '--sentence-line',
      '--sentence-row-border',
      '--sentence-row-padding',
      '--sentence-lines-gap',
      '--sentence-row-gap',
    ];
    for (const name of names) expect(variable(name)).toMatch(/^\d+(\.\d+)?px$/);
    const line = Number.parseFloat(variable('--sentence-line'));
    const border = Number.parseFloat(variable('--sentence-row-border'));
    const padding = Number.parseFloat(variable('--sentence-row-padding'));
    const linesGap = Number.parseFloat(variable('--sentence-lines-gap'));
    const rowGap = Number.parseFloat(variable('--sentence-row-gap'));

    expect(2 * border + 2 * padding + rowGap + line).toBe(SENTENCE_MIN_RULE_HEIGHT_PX);
    expect(rowGap).toBe(SENTENCE_RULE_GAP_PX);
    expect(heightOf(ruleWith({}, 1))).toBe(SENTENCE_MIN_RULE_HEIGHT_PX + linesGap + line);
    expect(heightOf(ruleWith({ name: 'Prime' }))).toBe(SENTENCE_MIN_RULE_HEIGHT_PX + line);
  });
});
