import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import { Fragment } from 'react';
import { type ConditionGroup, conditionGroupsOf } from './conditionGroups';
import { EMPTY_VALUE_DASH } from './constants';
import type { DiffLabels, StruckValue, TokenDiff } from './decisionTextDiff';
import { EnteredCondition } from './EnteredCondition';
import { LineLead, type LineLeadLabels } from './LineLead';
import type { RowMark } from './marks';
import { RemoveConditionButton, type RemoveConditionButtonProps } from './RemoveConditionButton';
import { boundedParts, partsText, SENTENCE_LINE_VALUE_LIMIT } from './sentenceParts';
import {
  CLAMPED_LINE_CLASS,
  CONDITION_CLASS,
  CONDITION_MATCHED_CLASS,
  HEADING_TEXT_CLASS,
  LINE_TEXT_CLASS,
  MORE_VALUES_CLASS,
  MUTED_TEXT_CLASS,
  SELECTED_CHIP_CLASS,
  STRUCK_VALUE_CLASS,
} from './sentenceStyles';
import type { SentencePart, SentenceToken } from './sentenceTypes';
import { type CellStop, type DecisionLink, TokenChip } from './TokenChip';

/** The column a clamped run's values belong to. */
const runColumnId = (hidden: readonly SentencePart[]): string | undefined => {
  const [first] = hidden;
  return typeof first === 'string' ? undefined : first?.columnId;
};

/** The first values of the hidden run, an ellipsis if any remain, then the parts after the run. */
const hiddenTitle = (hidden: readonly SentencePart[], after: readonly SentencePart[]): string => {
  const { shown, clamped } = boundedParts(hidden, SENTENCE_LINE_VALUE_LIMIT);
  return `${partsText(shown)}${clamped.length > 0 ? '…' : ''}${partsText(after)}`;
};

/** A line that tests an input mutes its connecting words, as the condition's operator. */
const testsInput = (parts: readonly SentencePart[]): boolean =>
  parts.some((part) => typeof part !== 'string' && part.kind === 'input');

/** Keeps a line from breaking between a verdict glyph and the condition it marks. */
const WORD_JOINER = '\u2060';
export interface LineTextLabels
  extends LineLeadLabels,
    Pick<DiffLabels, 'changeStatus' | 'previousValue' | 'currentValue'> {
  /** The count a clamped run of values shows in place of the rest, e.g. "+9,980 more". */
  moreValues: (count: number) => string;
  /** An output's empty value as its heading shows it, e.g. "Set a value". */
  unsetOutput: string;
}

export interface LineTextProps {
  heading?: boolean;
  /** Reads out each worded condition's run verdict before its input, for a line without a lead of its own. */
  verdicts?: boolean;
  parts: readonly SentencePart[];
  cells: RowMark['cells'];
  selectedColumnId: string | null | undefined;
  stopOf: (token: SentenceToken) => CellStop | undefined;
  linkOf: (token: SentenceToken) => DecisionLink | undefined;
  /** A value token's change in a diff. */
  diffOf: (token: SentenceToken) => TokenDiff | undefined;
  /** The columns whose values their rule's problem is about. */
  badColumnIds?: ReadonlySet<string>;
  removalOf?: (columnId: string) => RemoveConditionButtonProps | null;
  /** The condition whose editor is drawn in the line in place of its words. */
  enteredColumnId?: string;
  labels: LineTextLabels;
}

interface StruckTextProps {
  struck: StruckValue;
  className: string;
  labels: LineTextLabels;
}

/** A value's old text, struck, read out as what it was or as removed. */
const StruckText: React.FC<StruckTextProps> = ({ struck, className, labels }) => (
  <del className={cn(STRUCK_VALUE_CLASS, className)} data-change={struck.change}>
    <span className="sr-only">
      {struck.change === 'update' ? labels.previousValue : labels.changeStatus('delete')}{' '}
    </span>
    {struck.text || EMPTY_VALUE_DASH}
  </del>
);

/** What a changed value's own text is read out as: what it is now after its old text, else its change. */
const changeText = (diff: TokenDiff | undefined, labels: LineTextLabels): string | undefined => {
  if (!diff?.change) return undefined;
  return diff.before.some((struck) => struck.change === 'update')
    ? labels.currentValue
    : labels.changeStatus(diff.change);
};

/** One line, each column's run of values cut to its first ones and followed by a count of the rest. */
export const LineText: React.FC<LineTextProps> = ({
  heading = false,
  verdicts = false,
  parts,
  cells,
  selectedColumnId,
  stopOf,
  linkOf,
  diffOf,
  badColumnIds,
  removalOf,
  enteredColumnId,
  labels,
}) => {
  // The entered condition's editor already lists all its values.
  const { shown, clamped } = boundedParts(
    parts,
    SENTENCE_LINE_VALUE_LIMIT,
    (part) => diffOf(part) !== undefined,
    enteredColumnId
  );
  const textClass = cn(heading ? HEADING_TEXT_CLASS : LINE_TEXT_CLASS, 'flex-1');
  const wordClass = testsInput(parts) ? MUTED_TEXT_CLASS : undefined;
  const token = (part: SentenceToken, key: number) => {
    const diff = diffOf(part);
    const status = changeText(diff, labels);
    return (
      <Fragment key={key}>
        {diff?.before.map((struck, index) => (
          <StruckText key={index} struck={struck} className="me-1" labels={labels} />
        ))}
        {status && <span className="sr-only">{status} </span>}
        <TokenChip
          token={part}
          mark={part.kind === 'value' ? cells?.[part.columnId] : undefined}
          output={heading}
          emptyText={labels.unsetOutput}
          selected={
            (part.kind === 'value' || stopOf(part) !== undefined) &&
            part.columnId === selectedColumnId
          }
          inSelectedRule={selectedColumnId !== undefined}
          stop={stopOf(part)}
          link={linkOf(part)}
          change={diff?.change}
          bad={part.kind === 'value' && badColumnIds?.has(part.columnId)}
        />
        {diff?.after.map((struck, index) => (
          <StruckText key={index} struck={struck} className="ms-1" labels={labels} />
        ))}
      </Fragment>
    );
  };
  const piece = (part: SentencePart, key: number) =>
    typeof part === 'string' ? (
      <span key={key} className={wordClass}>
        {part}
      </span>
    ) : (
      token(part, key)
    );
  const matchedOf = (columnId: string | undefined) =>
    verdicts && columnId !== undefined ? cells?.[columnId]?.matched : undefined;
  const condition = (group: ConditionGroup, key: number) => {
    if (group.columnId === enteredColumnId) return <EnteredCondition key={key} />;
    const removal = removalOf?.(group.columnId);
    const matched = matchedOf(group.columnId);
    return (
      <Fragment key={key}>
        {matched !== undefined && (
          <>
            <span className="me-1 inline-flex h-[var(--sentence-line)] items-center align-top [&_svg]:mt-0">
              <LineLead matched={matched} labels={labels} />
            </span>
            {WORD_JOINER}
          </>
        )}
        <span
          className={cn(CONDITION_CLASS, matched !== undefined && CONDITION_MATCHED_CLASS)}
          data-condition={group.columnId}
          data-matched={matched}
        >
          {group.parts.map((part, offset) => piece(part, key + offset))}
          {removal && (
            <RemoveConditionButton
              {...removal}
              shown={group.columnId === selectedColumnId}
              tabbable={selectedColumnId !== undefined}
            />
          )}
        </span>
      </Fragment>
    );
  };
  const text = (from: number, to = shown.length) => {
    const slice = shown.slice(from, to);
    let key = from;
    return (heading ? slice : conditionGroupsOf(slice)).map((part) => {
      const at = key;
      key += typeof part === 'object' && part.kind === 'condition' ? part.parts.length : 1;
      return typeof part === 'object' && part.kind === 'condition'
        ? condition(part, at)
        : piece(part, at);
    });
  };
  if (clamped.length === 0) {
    return <span className={textClass}>{text(0)}</span>;
  }
  const cuts = clamped.map(({ after }) => shown.length - after.length);
  const tail = cuts.at(-1) ?? shown.length;
  return (
    <span className={cn(textClass, CLAMPED_LINE_CLASS)}>
      {clamped.map(({ hidden, after, hiddenValues }, index) => (
        <Fragment key={index}>
          <span className={LINE_TEXT_CLASS}>{text(cuts[index - 1] ?? 0, cuts[index])}</span>
          <span
            className={cn(
              MORE_VALUES_CLASS,
              SELECTED_CHIP_CLASS,
              matchedOf(runColumnId(hidden)) !== undefined && CONDITION_MATCHED_CLASS
            )}
            data-matched={matchedOf(runColumnId(hidden))}
            data-selected={runColumnId(hidden) === selectedColumnId || undefined}
            data-more-values={hiddenValues}
            data-column-id={runColumnId(hidden)}
            title={hiddenTitle(hidden, after)}
          >
            {labels.moreValues(hiddenValues)}
          </span>
        </Fragment>
      ))}
      {tail < shown.length && <span className={LINE_TEXT_CLASS}>{text(tail)}</span>}
    </span>
  );
};
