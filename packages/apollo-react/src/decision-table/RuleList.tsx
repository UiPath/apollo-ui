import { forwardRef } from 'react';
import { DiffFoldRow, type DiffFoldRowProps } from './DiffFoldRow';
import { DropIndicator } from './DropIndicator';
import type { DiffRow, RuleDiff } from './decisionTextDiff';
import type { TableMarks } from './marks';
import { RuleCard, type RuleCardMode, type RuleCardProps } from './RuleCard';
import type { SentenceListStyle } from './sentenceRuleHeights';
import { RULE_LIST_CLASS } from './sentenceStyles';
import type { RuleMenuKind } from './sentenceTargets';
import type {
  SentenceCellId,
  SentenceRule,
  SentenceRuleHint,
  SentenceValueId,
} from './sentenceTypes';
import type { RuleDrag } from './useRuleDrag';
import type { AxisSegment } from './useVirtualizedAxis';

/** Which card menu is open, and for which rule. */
export interface OpenRuleMenu {
  menu: RuleMenuKind;
  rowId: string;
}

export interface RuleListProps {
  rules: readonly SentenceRule[];
  segments: readonly AxisSegment[];
  numbered: boolean;
  marks: TableMarks['rows'];
  /** The host's hints by row id; a diff shows none. */
  hints: ReadonlyMap<string, SentenceRuleHint>;
  /** The row ids of the rules the host calls changed; a diff shows none. */
  changedRules: ReadonlySet<string>;
  selectedRow: number | null;
  /** The rule to make the view's one Tab stop while none is selected: the first one in view. The first mounted rule stands in while it is not mounted. */
  entryRow: number | null;
  /** The selected row's cell, or null for its rule. */
  selectedColumnId: string | null;
  selectable: boolean;
  decisionLinks: boolean;
  citations: RuleCardProps['citations'];
  /** Read cards; editable ones with the open menu and the condition the open editor adds; or a diff's, with each shown row's change or fold. */
  mode:
    | { kind: 'read' }
    | {
        kind: 'edit';
        editLabels: Extract<RuleCardMode, { kind: 'edit' }>['editLabels'];
        onRenameRule: Extract<RuleCardMode, { kind: 'edit' }>['onRenameRule'];
        /** The live drag while rules reorder by dragging; null when they do not. */
        reorder: { drag: RuleDrag | null } | null;
        openMenu: OpenRuleMenu | null;
        pending: SentenceValueId | null;
        /** The condition whose editor is drawn in its sentence, or null. */
        entered: SentenceCellId | null;
      }
    | {
        kind: 'diff';
        diffRows: ReadonlyMap<string, DiffRow>;
        onExpandFold: DiffFoldRowProps['onExpand'];
      };
  style: SentenceListStyle;
  idPrefix: string;
  dataTestId: string;
  labels: RuleCardProps['labels'] & DiffFoldRowProps['labels'];
}

/** The windowed rules: a rule card for each mounted rule, a spacer for each run left out. */
export const RuleList = forwardRef<HTMLUListElement, RuleListProps>(
  (
    {
      rules,
      segments,
      numbered,
      marks,
      hints,
      changedRules,
      selectedRow,
      entryRow,
      selectedColumnId,
      selectable,
      decisionLinks,
      citations,
      mode,
      style,
      idPrefix,
      dataTestId,
      labels,
    },
    ref
  ) => {
    let nextRuleIndex = 0;
    const mountedRows = segments.flatMap((segment) =>
      segment.type === 'items'
        ? Array.from(
            { length: segment.to - segment.from },
            (_slot, offset) => segment.from + offset
          )
        : []
    );
    const entryIndex =
      !selectable || selectedRow !== null
        ? null
        : entryRow !== null && mountedRows.includes(entryRow)
          ? entryRow
          : (mountedRows[0] ?? null);
    const drag = mode.kind === 'edit' ? mode.reorder?.drag : null;
    const cardModeOf = (rowId: string, ruleDiff: RuleDiff | undefined): RuleCardMode => {
      if (ruleDiff) return { kind: 'diff', diff: ruleDiff };
      if (mode.kind !== 'edit') return { kind: 'read' };
      return {
        kind: 'edit',
        editLabels: mode.editLabels,
        onRenameRule: mode.onRenameRule,
        draggable: mode.reorder !== null,
        openMenu: mode.openMenu?.rowId === rowId ? mode.openMenu.menu : undefined,
        pendingColumnId: mode.pending?.rowId === rowId ? mode.pending.columnId : undefined,
        enteredColumnId: mode.entered?.rowId === rowId ? mode.entered.columnId : undefined,
      };
    };
    return (
      <ul ref={ref} className={RULE_LIST_CLASS} style={style}>
        {/* First, so the last rule stays `:last-child` and hides its separator. */}
        {drag && <DropIndicator topPx={drag.gapTopPx} />}
        {segments.flatMap((segment) => {
          if (segment.type === 'spacer') {
            return (
              <li
                key={`spacer-${nextRuleIndex}`}
                aria-hidden
                data-testid={`${dataTestId}-row-spacer`}
                style={{ height: segment.sizePx }}
              />
            );
          }
          nextRuleIndex = segment.to;
          return rules.slice(segment.from, segment.to).map((rule, offset) => {
            const row = mode.kind === 'diff' ? mode.diffRows.get(rule.rowId) : undefined;
            if (mode.kind === 'diff' && row?.kind === 'fold') {
              return (
                <DiffFoldRow
                  key={rule.rowId}
                  rowId={rule.rowId}
                  fold={row.fold}
                  position={segment.from + offset + 1}
                  setSize={rules.length}
                  onExpand={mode.onExpandFold}
                  dataTestId={dataTestId}
                  labels={labels}
                />
              );
            }
            return (
              <RuleCard
                key={rule.rowId}
                entry={segment.from + offset === entryIndex}
                rule={rule}
                position={segment.from + offset + 1}
                setSize={rules.length}
                numbered={numbered}
                mark={marks.get(rule.rowId)}
                hint={mode.kind === 'diff' ? undefined : hints.get(rule.rowId)}
                changed={mode.kind !== 'diff' && changedRules.has(rule.rowId)}
                selectedColumnId={
                  segment.from + offset === selectedRow ? selectedColumnId : undefined
                }
                selectable={selectable}
                decisionLinks={decisionLinks}
                citations={citations}
                {...cardModeOf(rule.rowId, row?.kind === 'rule' ? row.diff : undefined)}
                idPrefix={idPrefix}
                dataTestId={dataTestId}
                labels={labels}
              />
            );
          });
        })}
      </ul>
    );
  }
);

RuleList.displayName = 'RuleList';
