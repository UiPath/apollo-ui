import type React from 'react';
import { ruleTitleOf } from './sentenceParts';
import type { SentenceRule } from './sentenceTypes';

/** One unwrapped sentence line's height; only a measured card counts the lines a wrap adds. */
const SENTENCE_LINE_HEIGHT_PX = 24;
const SENTENCE_RULE_BORDER_PX = 1;
const SENTENCE_RULE_PADDING_PX = 8;
const SENTENCE_LINES_GAP_PX = 2;
export const SENTENCE_RULE_GAP_PX = 0;
/** A diff's fold row: its small dashed button and the separator under it. */
const SENTENCE_FOLD_ROW_HEIGHT_PX = 36 + SENTENCE_RULE_BORDER_PX;
/** A rule with no condition lines: its heading and its lead on one line. */
export const SENTENCE_MIN_RULE_HEIGHT_PX =
  SENTENCE_RULE_BORDER_PX +
  2 * SENTENCE_RULE_PADDING_PX +
  SENTENCE_RULE_GAP_PX +
  SENTENCE_LINE_HEIGHT_PX;

/** Which rows a rule draws besides its sentence, by mode. */
export interface RuleRows {
  /** The row id of the rule that shows its name field even with no name: the selected one in edit mode with a rename callback. */
  nameRowFor: string | undefined;
  /** How many citation lines a rule shows under its sentence: its citations while it is selected or the view is read-only, else none. */
  citationLines: (rule: SentenceRule) => number;
  /** How many lines of problem and note a rule shows under its sentence: 0, 1 or 2. */
  messageLines: (rule: SentenceRule) => number;
  /** The row id of the rule that shows the row of its actions: the selected one in edit mode. */
  actionsRowFor: string | undefined;
  /** How many struck-out condition lines a diff shows under a rule's own lines. */
  removedLines: (rule: SentenceRule) => number;
  /** Whether a diff draws the rule as the fold row of the unchanged rules it starts. */
  folded: (rule: SentenceRule) => boolean;
}

export const READ_RULE_ROWS: RuleRows = {
  nameRowFor: undefined,
  citationLines: () => 0,
  messageLines: () => 0,
  actionsRowFor: undefined,
  removedLines: () => 0,
  folded: () => false,
};

/** A rule's height before its card is measured: one line for its title, one for its heading and lead, one for every condition line, a diff's removed ones included, one for every citation line, one for each line of problem and note, each line with its own gap, and one for the actions row. */
export const sentenceRuleHeight = (rule: SentenceRule, rows: RuleRows): number => {
  if (rows.folded(rule)) return SENTENCE_FOLD_ROW_HEIGHT_PX;
  const cited = rows.citationLines(rule);
  const messages = rows.messageLines(rule);
  const lines = rule.lines.length + rows.removedLines(rule);
  return (
    (ruleTitleOf(rule) === null && rows.nameRowFor !== rule.rowId ? 0 : SENTENCE_LINE_HEIGHT_PX) +
    (cited === 0 ? 0 : SENTENCE_LINES_GAP_PX + SENTENCE_LINE_HEIGHT_PX * cited) +
    (SENTENCE_LINES_GAP_PX + SENTENCE_LINE_HEIGHT_PX) * messages +
    (rows.actionsRowFor === rule.rowId ? SENTENCE_LINES_GAP_PX + SENTENCE_LINE_HEIGHT_PX : 0) +
    (lines === 0
      ? SENTENCE_MIN_RULE_HEIGHT_PX
      : SENTENCE_MIN_RULE_HEIGHT_PX + SENTENCE_LINES_GAP_PX + SENTENCE_LINE_HEIGHT_PX * lines)
  );
};

/** Prefix sums of the rules' heights, for `useVirtualizedAxis`: a rule's `measured` height by row id, else its estimate. */
export const sentenceRuleOffsets = (
  rules: readonly SentenceRule[],
  measured?: ReadonlyMap<string, number>,
  rows: RuleRows = READ_RULE_ROWS
): number[] => {
  let total = 0;
  const offsets = [total];
  for (const rule of rules) {
    total += measured?.get(rule.rowId) ?? sentenceRuleHeight(rule, rows);
    offsets.push(total);
  }
  return offsets;
};

/** The list's inline style: its geometry as CSS variables, which the bands share. */
export type SentenceListStyle = React.CSSProperties &
  Record<`--sentence-${string}`, string | number>;

export const SENTENCE_LIST_STYLE: SentenceListStyle = {
  '--sentence-line': `${SENTENCE_LINE_HEIGHT_PX}px`,
  '--sentence-row-border': `${SENTENCE_RULE_BORDER_PX}px`,
  '--sentence-row-padding': `${SENTENCE_RULE_PADDING_PX}px`,
  '--sentence-lines-gap': `${SENTENCE_LINES_GAP_PX}px`,
  '--sentence-row-gap': `${SENTENCE_RULE_GAP_PX}px`,
};

/** The list's style with the width of its number slot, which the separator under each row also starts after: wide enough for the most digits a number has. */
export const sentenceListStyleFor = (ruleCount: number): SentenceListStyle => {
  const digits = String(ruleCount).length;
  return digits <= 2
    ? SENTENCE_LIST_STYLE
    : { ...SENTENCE_LIST_STYLE, '--sentence-number-slot': `${digits * 0.5 + 0.5}rem` };
};
