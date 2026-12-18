import { cn } from '@uipath/apollo-wind';
import { ArrowUpDown, GripVertical, Pencil } from 'lucide-react';
import type React from 'react';
import { memo } from 'react';
import { CitationLines } from './CitationButton';
import { ConditionLine } from './ConditionLine';
import { type DiffChange, type RuleDiff, removedLineKey } from './decisionTextDiff';
import { LineEnd } from './LineEnd';
import { RuleActions, type RuleActionsLabels } from './RuleActions';
import { RuleHintLine } from './RuleHintLine';
import { RuleLine } from './RuleLine';
import { RuleMessageLine } from './RuleMessageLine';
import { type RenameRule, RuleName, type RuleNameLabels } from './RuleName';
import {
  type CardMode,
  type RuleCardBase,
  type RuleRemovalLabels,
  ruleCardModel,
} from './ruleCardModel';
import { StopLabels } from './StopLabels';
import { ruleTitleOf } from './sentenceParts';
import {
  CHANGE_SIGN_CLASS,
  CLAUSE_CLASS,
  CLAUSE_TEXT_CLASS,
  INLINE_LINE_CLASS,
  LINES_CLASS,
  MOVED_ICON_CLASS,
  ROW_BODY_CLASS,
  ROW_CHANGE_CLASS,
  ROW_CHANGED_BADGE_CLASS,
  ROW_CHANGED_ICON_CLASS,
  ROW_NUMBER_CHANGE_CLASS,
  ROW_NUMBER_CLASS,
  ROW_NUMBER_TEXT_CLASS,
  ROW_SURFACE_CLASS,
  RULE_CARD_CLASS,
  RULE_DRAG_HANDLE_CLASS,
  RULE_TITLE_CLASS,
  SENTENCE_CLASS,
} from './sentenceStyles';
import type { RuleMenuKind } from './sentenceTargets';
import type { DecisionTextCitations } from './sentenceTypes';

/** A diff's sign for each change, as the Business Rules table diff marks them. */
const CHANGE_SIGNS = { add: '+', update: '~', delete: '−' } satisfies Record<DiffChange, string>;

/** A changed rule's sign, or arrows when it moved. */
const ChangeSign: React.FC<{ diff: RuleDiff }> = ({ diff }) => {
  const { change } = diff;
  if (diff.change === 'update' && diff.movedFrom !== undefined) {
    return <ArrowUpDown aria-hidden className={MOVED_ICON_CLASS} strokeWidth={2.5} />;
  }
  return change ? (
    <span aria-hidden className={CHANGE_SIGN_CLASS}>
      {CHANGE_SIGNS[change]}
    </span>
  ) : null;
};

/** A card's editing strings: its actions', and its remove and clear buttons'. */
export interface RuleCardEditLabels extends RuleActionsLabels, RuleRemovalLabels, RuleNameLabels {}

/** A card's mode: read, editable with its strings, open menu and pending line, or a diff's. */
export type RuleCardMode =
  | Exclude<CardMode, { kind: 'edit' }>
  | {
      kind: 'edit';
      editLabels: RuleCardEditLabels;
      /** The card's menu that is open, if any. */
      openMenu: RuleMenuKind | undefined;
      /** The line of the condition the open editor adds, if any. */
      pendingColumnId: string | undefined;
      /** The line of the condition whose editor is drawn in its sentence, if any. */
      enteredColumnId?: string;
      /** Renames the rule from its name field; without it the name is read-only. */
      onRenameRule: RenameRule | undefined;
      /** Whether its number pill holds a drag handle. */
      draggable: boolean;
    };

export type RuleCardProps = RuleCardBase &
  RuleCardMode & {
    setSize: number;
    /** The selected cell, null when the rule is selected, undefined when the row is not. */
    selectedColumnId: string | null | undefined;
    /** The table's citations; this card shows its rule's. */
    citations: DecisionTextCitations;
    /** The view's one Tab stop while no rule is selected. */
    entry?: boolean;
    dataTestId: string;
  };

/** One rule as a sentence: its heading, its lead and its condition lines. */
export const RuleCard = memo<RuleCardProps>(
  ({
    rule,
    position,
    setSize,
    numbered,
    mark,
    selectedColumnId,
    selectable,
    decisionLinks,
    citations,
    entry = false,
    idPrefix,
    dataTestId,
    labels,
    hint,
    changed = false,
    ...mode
  }) => {
    const diff = mode.kind === 'diff' ? mode.diff : undefined;
    const edit = mode.kind === 'edit' ? mode : undefined;
    const pendingColumnId = edit?.pendingColumnId;
    const enteredColumnId = edit?.enteredColumnId;
    const card = ruleCardModel({
      rule,
      position,
      numbered,
      mark,
      selectable,
      decisionLinks,
      idPrefix,
      hint,
      changed,
      labels,
      ...mode,
    });
    const rowSelected = selectedColumnId !== undefined;
    const lineProps = {
      cells: card.cells,
      selectedColumnId,
      stopOf: card.stopOf,
      linkOf: card.linkOf,
      diffOf: card.diffOf,
      badColumnIds: card.badColumnIds,
      removalOf: (columnId: string) =>
        !rowSelected || columnId === pendingColumnId ? null : card.removalOf(columnId),
      enteredColumnId,
      labels,
    };
    const removedLines = diff?.removedLines ?? [];
    const hasNumberSlot =
      card.number !== null || card.changeStatus !== '' || edit?.draggable === true;
    const ruleSelected = selectedColumnId === null;
    const cited = citations.kind === 'cited' ? (citations.rules.get(rule.rowId) ?? []) : [];
    const lined = rule.lines.length + removedLines.length > 0;
    const title = ruleTitleOf(rule);
    const citationOwner = { kind: 'rule', position: diff?.number ?? position } as const;
    const citationLines =
      citations.kind === 'cited' && cited.length > 0 && (rowSelected || !selectable);

    const titleRow = title !== null || (edit?.onRenameRule !== undefined && rowSelected);
    const firstLineBadges = [card.badges.heading, card.badges.lead].filter(
      (badge) => badge !== null
    );
    const actions =
      edit && rowSelected ? (
        <RuleActions position={position} labels={edit.editLabels} openMenu={edit.openMenu} />
      ) : null;

    return (
      <li
        tabIndex={selectable ? (ruleSelected || entry ? 0 : -1) : undefined}
        aria-posinset={position}
        aria-setsize={setSize}
        aria-label={card.ariaLabel}
        aria-describedby={card.describedBy}
        aria-current={ruleSelected || undefined}
        className={RULE_CARD_CLASS}
        data-number-slot={hasNumberSlot ? undefined : 'none'}
        data-row-id={rule.rowId}
        data-tone={card.tone}
        data-change={diff?.change}
        data-dim={card.dim}
        data-editable={edit !== undefined || undefined}
        data-testid={`${dataTestId}-row-${rule.rowId}`}
      >
        <div
          className={cn(ROW_SURFACE_CLASS, diff && ROW_CHANGE_CLASS)}
          data-selected={ruleSelected || undefined}
          data-row-selected={rowSelected || undefined}
        >
          {hasNumberSlot && (
            <span
              className={cn(ROW_NUMBER_CLASS, diff && ROW_NUMBER_CHANGE_CLASS)}
              data-numbered={card.number !== null || undefined}
            >
              {diff && <ChangeSign diff={diff} />}
              {edit?.draggable ? (
                <span className={ROW_NUMBER_TEXT_CLASS}>{card.number}</span>
              ) : (
                card.number
              )}
              {card.changeStatus && <span className="sr-only">{card.changeStatus}</span>}
              {changed && !diff && (
                <span
                  className={ROW_CHANGED_BADGE_CLASS}
                  title={labels.changeStatus('update')}
                  data-changed-badge
                >
                  <Pencil aria-hidden className={ROW_CHANGED_ICON_CLASS} />
                </span>
              )}
              {edit?.draggable && (
                <GripVertical
                  aria-hidden
                  className={RULE_DRAG_HANDLE_CLASS}
                  data-rule-action="drag"
                />
              )}
            </span>
          )}
          <div className={ROW_BODY_CLASS}>
            {titleRow ? (
              <div className={RULE_TITLE_CLASS} data-rule-title>
                {edit?.onRenameRule ? (
                  <RuleName
                    rowId={rule.rowId}
                    name={title ?? ''}
                    selected={rowSelected}
                    labels={edit.editLabels}
                    onRename={edit.onRenameRule}
                  />
                ) : (
                  <span className={CLAUSE_TEXT_CLASS}>{title}</span>
                )}
              </div>
            ) : null}
            <div className={SENTENCE_CLASS} data-sentence>
              <div className={CLAUSE_CLASS}>
                <div className={CLAUSE_TEXT_CLASS}>
                  <RuleLine
                    heading
                    parts={rule.heading}
                    title={card.title}
                    unworded={diff?.removedOutcomes}
                    className={INLINE_LINE_CLASS}
                    {...lineProps}
                  />{' '}
                  <RuleLine
                    verdicts
                    className={INLINE_LINE_CLASS}
                    parts={rule.lead}
                    {...lineProps}
                  />
                </div>
                <LineEnd badges={firstLineBadges} selected={rowSelected} />
              </div>
            </div>
            {lined && (
              <ul className={LINES_CLASS}>
                {rule.lines.map((line, index) => (
                  <ConditionLine
                    key={line.columnId}
                    line={line}
                    state={line.columnId === pendingColumnId ? 'pending' : 'held'}
                    badge={card.badges.lines[index] ?? null}
                    {...lineProps}
                  />
                ))}
                {removedLines.map((line) => (
                  <ConditionLine
                    key={removedLineKey(line)}
                    line={line}
                    state={line.change}
                    badge={null}
                    {...lineProps}
                    removalOf={undefined}
                  />
                ))}
              </ul>
            )}
            {card.message && (
              <RuleMessageLine
                id={card.messageId}
                tone={card.message.tone}
                text={card.message.text}
                status={card.message.status}
              />
            )}
            {hint && (
              <RuleHintLine
                id={card.hintId}
                hint={hint}
                status={labels.hintStatus(hint.kind, hint.text)}
              />
            )}
            {citations.kind === 'cited' && citationLines && (
              <CitationLines
                data-rule-citations
                citations={cited}
                owner={citationOwner}
                onOpen={citations.onOpenCitation}
                tabIndex={selectable ? 0 : -1}
                labels={labels}
                dataTestId={`${dataTestId}-citation-${rule.rowId}`}
              />
            )}
            {actions}
          </div>
        </div>
        {card.stops.length > 0 && <StopLabels stops={card.stops} />}
      </li>
    );
  }
);
