import type { CitationLabels } from './CitationButton';
import type { DiffLabels, RuleDiff } from './decisionTextDiff';
import type { LineTextLabels, LineTextProps } from './LineText';
import type { MarkBadgeLabels, MarkBadgeProps } from './MarkBadge';
import { markIds } from './MarkBadge';
import type { MarkTone, RowMark } from './marks';
import type { RemoveConditionButtonProps } from './RemoveConditionButton';
import {
  isLineMark,
  type LineMarks,
  lineMarksOf,
  type MarkFields,
  unplacedColumnIds,
} from './sentenceMarks';
import {
  boundedParts,
  columnNameOf,
  isOutcome,
  partsText,
  ruleTitleOf,
  SENTENCE_LINE_VALUE_LIMIT,
  stopTokensOf,
} from './sentenceParts';
import type { SentencePart, SentenceRule, SentenceRuleHint, SentenceToken } from './sentenceTypes';
import type { CellStop } from './TokenChip';

export interface RuleCardLabels
  extends MarkBadgeLabels,
    LineTextLabels,
    CitationLabels,
    Pick<DiffLabels, 'movedFrom'> {
  /** A cell's name as a keyboard stop, e.g. "age 25 and 60, rule 2": its column, its values as shown and its row's 1-based position. */
  cell: (column: string, values: string, position: number) => string;
  /** An empty value as read aloud in a cell's name, e.g. "empty", where the line shows a dash. */
  emptyValue: string;
  /** An input's link to the decision that produces it, e.g. "Open income's decision". */
  openDecision: (input: string) => string;
  /** A host's line under a rule as read aloud, its kind first since its icon is hidden, e.g. "Hint: Check the age band"; with no text, its kind's word. */
  hintStatus: (kind: SentenceRuleHint['kind'], text: string) => string;
}

/** A card's remove and clear buttons' strings. */
export interface RuleRemovalLabels {
  /** A condition's remove action, e.g. "Remove age from rule 2". */
  removeCondition: (column: string, position: number) => string;
}

/** The `RowMark` fields a card paints; a field added to `RowMark` fails to compile here until the card decides on it. */
const cardMark = (mark: RowMark | undefined) =>
  ({
    tone: mark?.tone,
    dim: mark?.dim,
    title: mark?.title,
    glyph: mark?.glyph,
    cells: mark?.cells,
    // The grid's review marks; the text view words a diff from its own `DiffRows` instead.
    rowReview: undefined,
  }) satisfies MarkFields<RowMark>;

/** A cell's stop token and the parts of its line. */
interface FirstValue {
  token: SentenceToken;
  parts: readonly SentencePart[];
}

/** Each cell's stop token and the parts of its line, in reading order. */
export const firstValuesOf = (rule: SentenceRule) => {
  const stops = new Set(stopTokensOf(rule));
  const first = new Map<string, FirstValue>();
  for (const parts of [rule.heading, rule.lead, ...rule.lines.map((line) => line.parts)]) {
    for (const part of parts) {
      if (typeof part !== 'string' && stops.has(part) && !first.has(part.columnId)) {
        first.set(part.columnId, { token: part, parts });
      }
    }
  }
  return first;
};

/** A condition's run verdict as its line reads it out, or nothing for an outcome or a cell the run did not judge. */
const verdictOf = (
  rule: SentenceRule,
  columnId: string,
  cells: RowMark['cells'],
  labels: RuleCardLabels
): string => {
  const matched = isOutcome(rule, columnId) ? undefined : cells?.[columnId]?.matched;
  return matched === undefined ? '' : labels.conditionVerdict(matched);
};

/** A cell's values as its line shows them, first to last, then the count of those it clamps. */
const shownValuesOf = (
  parts: readonly SentencePart[],
  columnId: string,
  labels: RuleCardLabels,
  changed: (token: SentenceToken) => boolean,
  emptyText: string
): string => {
  const { shown, clamped } = boundedParts(parts, SENTENCE_LINE_VALUE_LIMIT, changed);
  const isCell = (part: SentencePart): boolean =>
    typeof part !== 'string' && part.kind === 'value' && part.columnId === columnId;
  const indexes = shown.flatMap((part, index) => (isCell(part) ? [index] : []));
  if (indexes.length === 0) return '';
  const text = partsText(shown.slice(indexes[0], (indexes.at(-1) ?? 0) + 1), emptyText);
  const hidden = clamped.reduce(
    (count, run) => (run.hidden.some(isCell) ? count + run.hiddenValues : count),
    0
  );
  return hidden > 0 ? `${text} ${labels.moreValues(hidden)}` : text;
};

/** A line's text as it shows, each clamped run read as its count. */
const shownLineText = (
  parts: readonly SentencePart[],
  labels: RuleCardLabels,
  changed: (token: SentenceToken) => boolean
): string => {
  const { shown, clamped } = boundedParts(parts, SENTENCE_LINE_VALUE_LIMIT, changed);
  const cuts = clamped.map(({ after }) => shown.length - after.length);
  return [
    ...clamped.map(
      ({ hiddenValues }, index) =>
        `${partsText(shown.slice(cuts[index - 1] ?? 0, cuts[index]))} ${labels.moreValues(hiddenValues)}`
    ),
    partsText(shown.slice(cuts.at(-1) ?? 0)),
  ].join('');
};

/** The glyph badges a card's lines end with, or null where a line has none. */
interface RuleBadges {
  heading: MarkBadgeProps | null;
  lead: MarkBadgeProps | null;
  lines: (MarkBadgeProps | null)[];
}

/** The clear actions of a card's heading, per outcome with a value, and the remove actions of its lead, per input it words, and of each condition line. */
interface RuleRemovals {
  lead: RemoveConditionButtonProps[];
  lines: (RemoveConditionButtonProps | null)[];
}

/** How a card is shown: read, editable with its removal strings, or painted with its change in a diff. */
export type CardMode =
  | { kind: 'read' }
  | { kind: 'edit'; editLabels: RuleRemovalLabels }
  | { kind: 'diff'; diff: RuleDiff };

export interface RuleCardBase {
  rule: SentenceRule;
  /** 1-based, as announced and as numbered. */
  position: number;
  numbered: boolean;
  mark: RowMark | undefined;
  selectable: boolean;
  /** Whether an input another decision produces links to that decision. */
  decisionLinks: boolean;
  idPrefix: string;
  /** The host's hint on the rule, shown under its sentence. */
  hint: SentenceRuleHint | undefined;
  labels: RuleCardLabels;
}

export type RuleCardModelParams = RuleCardBase & CardMode;

/** What a rule card renders, derived from its rule, its mark and its strings. */
interface RuleCardModel
  extends Pick<RowMark, 'tone' | 'dim' | 'title' | 'cells'>,
    Pick<LineTextProps, 'stopOf' | 'linkOf' | 'diffOf'> {
  ariaLabel: string;
  /** The number the card shows, or null for none. */
  number: number | null;
  /** The diff's change as read aloud, or empty. */
  changeStatus: string;
  describedBy: string | undefined;
  messageId: string;
  hintId: string;
  /** The rule's own problem: its tone, its text, and both as read aloud, e.g. "Warning: Unreachable". */
  message: { tone: MarkTone; text: string; status: string } | null;
  /** The columns whose values the message is about: those with a cell mark of its tone. */
  badColumnIds: ReadonlySet<string>;
  stops: CellStop[];
  badges: RuleBadges;
  removals: RuleRemovals;
}

const inputColumnIds = (parts: readonly SentencePart[]): string[] => [
  ...new Set(
    parts.flatMap((part) =>
      typeof part !== 'string' && part.kind === 'input' ? [part.columnId] : []
    )
  ),
];

/** A rule card's mark, name and description, cell stops and decision links, glyph badges and remove actions. */
export const ruleCardModel = ({
  rule,
  position,
  numbered,
  mark,
  selectable,
  decisionLinks,
  idPrefix,
  hint,
  labels,
  ...mode
}: RuleCardModelParams): RuleCardModel => {
  const diff = mode.kind === 'diff' ? mode.diff : undefined;
  const editLabels = mode.kind === 'edit' ? mode.editLabels : undefined;
  const id = `${idPrefix}-${position}`;
  const number = diff ? diff.number : position;
  const changed = (token: SentenceToken) => diff?.tokens.has(token) === true;
  const changeStatus = [
    diff?.change && labels.changeStatus(diff.change),
    diff?.change === 'update' && diff.movedFrom !== undefined && labels.movedFrom(diff.movedFrom),
  ]
    .filter(Boolean)
    .join(', ');
  const { tone, dim, title, cells } = cardMark(mark);
  const stops: CellStop[] = selectable
    ? [...firstValuesOf(rule)].map(([columnId, { token, parts }], index) => ({
        token,
        labelId: `${id}-cell-${index}`,
        label: [
          labels.cell(
            columnNameOf(rule, columnId),
            shownValuesOf(
              parts,
              columnId,
              labels,
              changed,
              parts === rule.heading ? labels.unsetOutput : labels.emptyValue
            ),
            position
          ),
          verdictOf(rule, columnId, cells, labels),
        ]
          .filter(Boolean)
          .join(' '),
        editable: editLabels !== undefined,
      }))
    : [];
  const stopByToken = new Map(stops.map((stop) => [stop.token, stop]));
  const badgeFor = (key: string, marks: LineMarks | null) =>
    marks ? { id: `${id}-mark-${key}`, marks, labels } : null;
  const unplaced = unplacedColumnIds(
    [rule.heading, rule.lead, ...rule.lines.map((line) => line.parts)],
    cells
  );
  const message =
    !diff && isLineMark(mark)
      ? {
          tone: mark.tone,
          text: mark.title ?? '',
          status: labels.markStatus(mark.tone, mark.title),
        }
      : null;
  const badges: RuleBadges = {
    heading: badgeFor(
      'heading',
      lineMarksOf(rule.heading, cells, message ? undefined : mark, unplaced)
    ),
    lead: badgeFor('lead', lineMarksOf(rule.lead, cells)),
    lines: rule.lines.map((line, index) =>
      badgeFor(`line-${index}`, lineMarksOf(line.parts, cells))
    ),
  };
  const removalOf = (columnId: string): RemoveConditionButtonProps | null =>
    editLabels
      ? { columnId, label: editLabels.removeCondition(columnNameOf(rule, columnId), position) }
      : null;
  const badColumnIds = new Set(
    message
      ? Object.entries(cells ?? {}).flatMap(([columnId, cell]) =>
          cell.tone === message.tone ? [columnId] : []
        )
      : []
  );
  const shownBadges = [badges.heading, badges.lead, ...badges.lines].filter(
    (badge): badge is MarkBadgeProps => badge !== null
  );
  // A badge that already says the message would make a screen reader read it twice.
  const saysMessage =
    message !== null &&
    shownBadges.some((badge) =>
      badge.marks.some(
        (badgeMark) => badgeMark.tone === message.tone && (badgeMark.title ?? '') === message.text
      )
    );
  return {
    tone,
    dim,
    message,
    badColumnIds,
    title: isLineMark(mark) ? undefined : title,
    cells,
    number: numbered ? number : null,
    changeStatus,
    ariaLabel: [
      ruleTitleOf(rule) ?? '',
      changeStatus,
      numbered && number !== null ? String(number) : '',
      shownLineText(rule.heading, labels, changed),
      shownLineText(rule.lead, labels, changed),
    ]
      .filter(Boolean)
      .join(' '),
    describedBy:
      [
        ...shownBadges.flatMap((badge) => markIds(badge.id, badge.marks)),
        ...(message && !saysMessage ? [`${id}-message`] : []),
        ...(hint ? [`${id}-hint`] : []),
      ].join(' ') || undefined,
    messageId: `${id}-message`,
    hintId: `${id}-hint`,
    stops,
    stopOf: (token) => stopByToken.get(token),
    diffOf: (token) => diff?.tokens.get(token),
    linkOf: (token) =>
      decisionLinks && token.kind === 'input' && token.producedBy !== undefined
        ? {
            decisionId: token.producedBy,
            label: labels.openDecision(token.text),
            tabbable: !selectable,
          }
        : undefined,
    badges,
    removals: {
      lead: inputColumnIds(rule.lead).flatMap((columnId) => removalOf(columnId) ?? []),
      lines: rule.lines.map((line) => removalOf(line.columnId)),
    },
  };
};
