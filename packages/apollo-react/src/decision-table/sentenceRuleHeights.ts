import type React from 'react';
import { ruleNotesOf, ruleTitleOf } from './sentenceParts';
import type { SentenceRule } from './sentenceTypes';

/** One unwrapped sentence line's height; only a measured card counts the lines a wrap adds. */
const SENTENCE_LINE_HEIGHT_PX = 24;
const SENTENCE_RULE_BORDER_PX = 1;
const SENTENCE_RULE_PADDING_PX = 10;
const SENTENCE_LINES_GAP_PX = 2;
export const SENTENCE_RULE_GAP_PX = 8;
/** A rule with no condition lines: its heading and its lead on one line. */
export const SENTENCE_MIN_RULE_HEIGHT_PX =
  2 * SENTENCE_RULE_BORDER_PX +
  2 * SENTENCE_RULE_PADDING_PX +
  SENTENCE_RULE_GAP_PX +
  SENTENCE_LINE_HEIGHT_PX;

const linesHeight = (count: number): number =>
  count === 0 ? 0 : SENTENCE_LINES_GAP_PX + SENTENCE_LINE_HEIGHT_PX * count;

/** A rule's height before its card is measured: one line for its title, one for its heading and lead, one for every condition line and one for every note it shows. */
const sentenceRuleHeight = (rule: SentenceRule, editNotes: boolean): number =>
  (ruleTitleOf(rule) === null ? 0 : SENTENCE_LINE_HEIGHT_PX) +
  SENTENCE_MIN_RULE_HEIGHT_PX +
  linesHeight(rule.lines.length) +
  linesHeight((editNotes ? (rule.notes ?? []) : ruleNotesOf(rule)).length);

/** Prefix sums of the rules' heights, for `useVirtualizedAxis`: a rule's `measured` height by row id, else its estimate. With `editNotes`, a blank note shows as a field and counts. */
export const sentenceRuleOffsets = (
  rules: readonly SentenceRule[],
  measured?: ReadonlyMap<string, number>,
  editNotes = false
): number[] => {
  let total = 0;
  const offsets = [total];
  for (const rule of rules) {
    total += measured?.get(rule.rowId) ?? sentenceRuleHeight(rule, editNotes);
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
