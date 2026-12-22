import { cleanup, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach } from 'vitest';
import {
  type FixtureOperator,
  type FixturePolicy,
  type FixtureRefusal,
  type FixtureTotal,
  type FixtureType,
  GRID_SENTENCE_POLICY,
  MULTI_SENTENCE_RULES,
  manySentenceRules,
  offerOf,
} from './__fixtures__/sentences.fixtures';
import { DecisionText } from './DecisionText';
import type { FixtureTextProps } from './__fixtures__/textMode';
import { textPropsOf } from './__fixtures__/textMode';
import {
  READ_RULE_ROWS,
  SENTENCE_LIST_STYLE,
  SENTENCE_MIN_RULE_HEIGHT_PX,
  SENTENCE_RULE_GAP_PX,
  sentenceRuleOffsets,
} from './sentenceRuleHeights';
import { RULE_CARD_CLASS } from './sentenceStyles';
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
    expect(sentenceRuleOffsets(MULTI_SENTENCE_RULES)).toEqual([0, 163, 278, 319, 360, 401]);
  });

  it('adds a line for a named rule and none for a blank name', () => {
    const names = ['Prime', ' '];
    const rules = MULTI_SENTENCE_RULES.slice(0, 2).map((rule, index) => ({
      ...rule,
      name: names[index],
    }));
    expect(sentenceRuleOffsets(rules)).toEqual([0, 187, 302]);
  });

  it('returns only the start for no rules', () => {
    expect(sentenceRuleOffsets([])).toEqual([0]);
  });

  it('gives a rule with no name and no condition lines the minimum height of 41 px', () => {
    expect(sentenceRuleOffsets([ruleWith({})])).toEqual([0, 41]);
    expect(SENTENCE_MIN_RULE_HEIGHT_PX).toBe(41);
  });

  it.each([
    [1, 67],
    [2, 91],
    [5, 163],
  ])('adds the lines gap and one line height for each condition line (%i lines)', (lineCount, height) => {
    expect(heightOf(ruleWith({}, lineCount))).toBe(height);
  });

  it.each([
    [0, 65],
    [3, 139],
  ])('adds one line for a name at any line count (%i lines)', (lineCount, height) => {
    expect(heightOf(ruleWith({ name: 'Prime' }, lineCount))).toBe(height);
  });

  it("adds a line for each condition a diff strikes out under a rule's own lines", () => {
    const rule = ruleWith({ rowId: 'a' });
    const plain = sentenceRuleOffsets([rule]);
    const struck = sentenceRuleOffsets([rule], undefined, {
      ...READ_RULE_ROWS,
      removedLines: () => 2,
    });
    expect((struck[1] ?? 0) - (plain[1] ?? 0)).toBe(rule.lines.length === 0 ? 2 + 48 : 48);
  });

  it("sizes a diff's fold row as its button and separator, whatever the rule under it holds", () => {
    const rule = ruleWith({ rowId: 'a', name: 'Prime' });
    const folded = { ...READ_RULE_ROWS, folded: () => true };
    expect(sentenceRuleOffsets([rule], undefined, folded)).toEqual([0, 37]);
  });

  it('adds a name row only to the unnamed rule that shows its name field', () => {
    const rows = { ...READ_RULE_ROWS, nameRowFor: 'a' };
    const rules = [ruleWith({ rowId: 'a' }), ruleWith({ rowId: 'b' })];
    expect(sentenceRuleOffsets(rules, undefined, rows)).toEqual([0, 65, 106]);
    expect(sentenceRuleOffsets([ruleWith({ rowId: 'b', name: 'Prime' })], undefined, rows)).toEqual(
      [0, 65]
    );
  });

  it('adds the actions row to the one rule that shows it', () => {
    const rules = [ruleWith({ rowId: 'a' }), ruleWith({ rowId: 'b' })];
    const rows = { ...READ_RULE_ROWS, actionsRowFor: 'b' };
    expect(sentenceRuleOffsets(rules, undefined, rows)).toEqual([0, 41, 41 + 41 + 26]);
  });

  it('adds a gap and a line for each citation', () => {
    const rows = { ...READ_RULE_ROWS, citationLines: () => 2 };
    expect(sentenceRuleOffsets([ruleWith({})], undefined, rows)).toEqual([0, 41 + 2 + 2 * 24]);
    expect(
      sentenceRuleOffsets([ruleWith({}), ruleWith({})], undefined, {
        ...READ_RULE_ROWS,
        citationLines: (rule) => (rule === undefined ? 0 : 1),
      })
    ).toEqual([0, 67, 134]);
  });

  it('adds a gap and a line for a problem, and another gap and line for a note', () => {
    const lines = (count: number) => ({ ...READ_RULE_ROWS, messageLines: () => count });
    expect(sentenceRuleOffsets([ruleWith({})], undefined, lines(1))).toEqual([0, 41 + 2 + 24]);
    expect(sentenceRuleOffsets([ruleWith({})], undefined, lines(2))).toEqual([0, 41 + 4 + 48]);
  });

  it('treats a whitespace name as no name', () => {
    expect(heightOf(ruleWith({ name: '   ' }))).toBe(41);
  });

  it('takes a measured height over the estimate by row id', () => {
    const rules = [ruleWith({ rowId: 'a' }), ruleWith({ rowId: 'b' })];
    expect(sentenceRuleOffsets(rules, new Map([['a', 300]]))).toEqual([0, 300, 341]);
  });

  it('keeps the estimate of a rule the measured map does not hold', () => {
    const rules = [ruleWith({ rowId: 'a' }), ruleWith({ rowId: 'b' }, 2)];
    expect(sentenceRuleOffsets(rules, new Map([['unknown', 300]]))).toEqual(
      sentenceRuleOffsets(rules)
    );
  });
});

describe('SENTENCE_LIST_STYLE', () => {
  it('keeps the row border the estimate counts on the last row too, hiding only its line', () => {
    const classes = RULE_CARD_CLASS.split(' ');
    expect(classes).toContain('border-b-[length:var(--sentence-row-border)]');
    expect(classes).not.toContain('last:border-b-0');
    expect(classes).toContain('last:after:hidden');
  });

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

    expect(border + 2 * padding + rowGap + line).toBe(SENTENCE_MIN_RULE_HEIGHT_PX);
    expect(rowGap).toBe(SENTENCE_RULE_GAP_PX);
    expect(heightOf(ruleWith({}, 1))).toBe(SENTENCE_MIN_RULE_HEIGHT_PX + linesGap + line);
    expect(heightOf(ruleWith({ name: 'Prime' }))).toBe(SENTENCE_MIN_RULE_HEIGHT_PX + line);
  });
});

describe('the row estimate with an entered cell', () => {
  afterEach(cleanup);

  const spacerHeights = (editing: boolean): string[] => {
    const rules = manySentenceRules(300);
    const first = rules[0]?.rowId ?? '';
    const props: FixtureTextProps = textPropsOf({
      rules,
      inputs: [],
      outputs: [],
      hitPolicy: GRID_SENTENCE_POLICY,
      scroll: 'self',
      ariaLabel: 'Rules',
      dataTestId: 'nl',
      edit: {
        editing: editing ? { rowId: first, columnId: 'score', index: 0 } : null,
        onStartEdit: () => {},
        onCancel: () => {},
        onCommit: () => {},
        onClearCell: () => {},
        onDeleteRule: () => {},
        wordRefusal: () => '',
        valueField: () => ({
          kind: 'condition',
          allowedValues: [],
          expression: '< 600',
          operators: [offerOf('<', 'single')],
          held: { shape: 'single', operator: '<', value: '600' },
        }),
      },
    });
    const { unmount } = render(
      createElement(
        DecisionText<FixtureOperator, FixturePolicy, FixtureTotal, FixtureType, FixtureRefusal>,
        { name: 'Discount', ...props }
      )
    );
    expect(document.querySelector('[data-condition-editor]') !== null).toBe(editing);
    const heights = screen
      .queryAllByTestId('nl-row-spacer')
      .map((spacer) => (spacer as HTMLElement).style.height);
    unmount();
    return heights;
  };

  it('the row estimate is the same with an entered cell', () => {
    const unentered = spacerHeights(false);
    expect(unentered.length).toBeGreaterThan(0);
    expect(spacerHeights(true)).toEqual(unentered);
  });
});
