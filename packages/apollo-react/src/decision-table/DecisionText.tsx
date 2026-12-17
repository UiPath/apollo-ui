import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import { useCallback, useId, useMemo, useRef, useState } from 'react';
import { AddRuleFooter } from './AddRuleFooter';
import { bandsOf } from './bandColumns';
import type { InputSuggestions } from './BandList';
import { ColumnEditorOverlay } from './ColumnEditorOverlay';
import { readersOf, settersOf } from './columnReaders';
import { type ColumnTypeOption, glyphOf } from './columnTypes';
import { DecisionTextHeader, type DecisionTextHeaderProps } from './DecisionTextHeader';
import { type DecisionTextDiff, diffColumnsOf, diffRowsOf } from './decisionTextDiff';
import type { DecisionTextEdit } from './decisionTextTypes';
import { EmptyRules } from './EmptyRules';
import { EnteredConditionContext } from './EnteredCondition';
import { GridContextMenu } from './GridMenu';
import {
  type HitPolicyCatalog,
  type HitPolicyLabels,
  type HitPolicyPick,
  policyHeaderOf,
  policyMenuOf,
} from './hitPolicyMenu';
import { MarkTooltip } from './MarkTooltip';
import { EMPTY_MARKS, type TableMarks } from './marks';
import { RuleList } from './RuleList';
import { SentenceBands } from './SentenceBands';
import { isLineMark, tableMarks } from './sentenceMarks';
import { type RuleRows, SENTENCE_LIST_STYLE, sentenceListStyleFor } from './sentenceRuleHeights';
import {
  DECISION_TEXT_FRAME_CLASS,
  DECISION_TEXT_INLINE_FRAME_CLASS,
  POPOVER_SURFACE_CLASS,
  RULE_DRAG_PREVIEW_CLASS,
  RULE_LIST_END_CLASS,
  TEXT_COLUMN_CLASS,
} from './sentenceStyles';
import type {
  DecisionTextCitations,
  DecisionTextTable,
  SentenceBand,
  SentenceNameToken,
  SentenceRuleHint,
  SentenceSelection,
} from './sentenceTypes';
import { useAddRule } from './useAddRule';
import { useCellHover } from './useCellHover';
import { useColumnEditing } from './useColumnEditing';
import {
  type CitedRow,
  type ContainerHandlersParams,
  type DecisionTextContainerProps,
  type TextHistory,
  useContainerHandlers,
} from './useContainerHandlers';
import { useDecisionGraphLabels } from './useDecisionGraphStrings';
import {
  type DecisionTextDecisionActions,
  useDecisionTextHeaderActions,
} from './useDecisionTextHeaderActions';
import { useDecisionTextEditLabels, useDecisionTextLabels } from './useDecisionTextStrings';
import { useHostValueEdit } from './useHostValueEdit';
import { useOutsideDeselect } from './useOutsideDeselect';
import { usePendingCondition } from './usePendingCondition';
import { useRuleDrag } from './useRuleDrag';
import { useRuleMenus } from './useRuleMenus';
import { type DecisionTextScroll, useRuleWindow } from './useRuleWindow';
import { type SentenceNavigationSource, useSentenceNavigation } from './useSentenceNavigation';
import { useTextAnnouncements } from './useTextAnnouncements';
import { useUndoChanges } from './useUndoChanges';
import { useValueEditing } from './useValueEditing';
import { ValueEditorOverlay } from './ValueEditorOverlay';

/** A click or key asks for this selection, or null on Escape. */
type SelectHandler = NonNullable<SentenceNavigationSource['onSelect']>;

const NO_CITATIONS: DecisionTextCitations = { kind: 'none' };
const NO_NOTES: ReadonlyMap<string, SentenceRuleHint> = new Map();
const NO_CHANGED_RULES: ReadonlySet<string> = new Set();

/** The host's own value for an attribute, with the view's hint after it. */
const withHint = (host: string | undefined, hint: string | false): string | undefined =>
  [host, hint].filter(Boolean).join(' ') || undefined;

/** The hit policy chip's content for a table in a mode: the picker while editing, its change in a diff, else its label; `fallback` stands in for a pick the catalog lacks. */
export const policyTitleOf = <Op, Policy, Total, Type, Refusal>(
  hitPolicies: HitPolicyCatalog<Policy, Total>,
  pick: HitPolicyPick<Policy, Total>,
  mode: DecisionTextMode<Op, Policy, Total, Type, Refusal>,
  labels: HitPolicyLabels,
  fallback: string
): DecisionTextHeaderProps['title'] => {
  const shown = (picked: HitPolicyPick<Policy, Total>) => {
    const { code, label, summary } = policyHeaderOf(hitPolicies, picked);
    return { code, label: label || fallback, summary: summary || fallback };
  };
  if (mode.kind === 'edit') {
    const policy = policyMenuOf(hitPolicies, pick, mode.onPolicyChange, labels);
    return policy.value === ''
      ? {
          kind: 'picker',
          policy: {
            ...policy,
            value: fallback,
            label: labels.policyName(fallback),
          },
        }
      : { kind: 'picker', policy };
  }
  if (mode.kind === 'diff' && mode.diff.hitPolicy) {
    return {
      kind: 'change',
      before: shown(mode.diff.hitPolicy.before),
      after: shown(mode.diff.hitPolicy.after),
    };
  }
  return { kind: 'label', ...shown(pick) };
};

/** How the view is used: read, select rules and cells the host keeps, edit them in the host's operators, hit policies, column types and refusals, or read what changed. */
export type DecisionTextMode<Op, Policy, Total, Type, Refusal> =
  | { kind: 'read'; selected: SentenceSelection | null }
  | {
      kind: 'select';
      selected: SentenceSelection | null;
      onSelect: SelectHandler;
    }
  | (TextHistory & {
      kind: 'edit';
      selected: SentenceSelection | null;
      onSelect: SelectHandler;
      edit: DecisionTextEdit<Op, Type, Refusal>;
      onPolicyChange: (picked: HitPolicyPick<Policy, Total>) => void;
      /** Adds a rule. The view selects and focuses the new rule only when the host adds it to `rules` in the same update; a rule added later, or a second add before the first lands, may not get focus. */
      onAddRule: () => void;
      /** Undoes the decision's changes in one host history step. The header shows "Undo changes" only while this is given. */
      onUndoChanges?: () => void;
      /** Adds an input or output column; no add button on the bands when omitted. */
      onAddColumn?: (kind: SentenceNameToken['kind']) => void;
      /** The inputs the "+" of the Inputs band suggests, as the host's variable picker lists them; picking one adds an input column with that variable as its expression. Without it the "+" adds an empty input. */
      inputSuggestions?: InputSuggestions;
      /** The header menu's Rename and Delete, each offered only when given, and the words of their refusals; neither when omitted. */
      decisionActions?: DecisionTextDecisionActions<Refusal>;
    })
  | {
      kind: 'diff';
      /** What changed, painted on the table's after-state rules; a new diff closes every fold, so memoize it. */
      diff: DecisionTextDiff<Policy, Total, Type>;
    };

export interface DecisionTextProps<Op, Policy, Total, Type, Refusal> {
  table: DecisionTextTable<Policy, Total, Type>;
  mode: DecisionTextMode<Op, Policy, Total, Type, Refusal>;
  /** The host's hit policies, grouped and worded, which the header and its picker show. */
  hitPolicies: HitPolicyCatalog<Policy, Total>;
  /** The host's column types, worded and each told apart by `===`, which the band glyphs and the column popover's select show. */
  columnTypes: readonly ColumnTypeOption<Type>[];
  /** Where the decision and its rules were read from, each opened by the host; none when omitted. */
  citations?: DecisionTextCitations;
  /** Shows each rule's 1-based position before its heading. */
  numbered?: boolean;
  /** The grid's own marks object: rows by row id, cells and columns by column id. */
  marks?: TableMarks;
  /** A hint under each rule's sentence by row id, after its problem: a hint for the next step, or information. Hosts add and drop them; a diff shows none. */
  ruleHints?: ReadonlyMap<string, SentenceRuleHint>;
  /** The row ids of the rules the host calls changed, each marked with a pencil; a diff shows none. */
  changedRules?: ReadonlySet<string>;
  /** The cell whose value chip is under the pointer, or null once it is left or gone. */
  onCellHover?: Parameters<typeof useCellHover>[0];
  /** The decision's own mark, on the header line. */
  headerMark?: DecisionTextHeaderProps['mark'];
  /** Opens the decision a linked input names, from a click on it or Alt+Enter on its cell; without it inputs stay plain. */
  onOpenDecision?: ContainerHandlersParams['onOpenDecision'];
  /** `{ container }` sizes the view to its rules and windows them against `container`, the page's scrolling element when it is null or omitted, whose `scroll-padding-top` covers what sticks over it; `self` by default. */
  scroll?: DecisionTextScroll;
  /** The decision's name, before the hit policy. */
  name: string;
  /** Accessible name of the scroll region. */
  ariaLabel: string;
  /** Spread onto the scroll container: its handlers run after the view's and its className is added to the view's; a `data-testid` here overrides `dataTestId`. */
  containerProps?: DecisionTextContainerProps;
  /** Container testid; derived ids: `-header`, `-toggle`, `-name`, `-bands`, `-empty`, `-live`, `-row-{rowId}`, `-row-spacer`, `-value-editor`, `-mark-tooltip`, `-editor` (and its `-operator`, `-low`, `-high`, `-add`, `-expression`, `-clear`, `-cancel`, `-apply`), `-column-editor`, `-column` (and its `-label`, `-binding`, `-type`, `-allowed-values`, `-more`, `-cancel`, `-apply`), `-context-menu`. */
  dataTestId: string;
  /** Overlays rendered inside the scroll container (menus, notes, dialogs). */
  children?: React.ReactNode;
}

const NO_FOLDS: ReadonlySet<string> = new Set();

/** Each band column's name token by id, for a removed condition's line. */
const nameTokensOf = (bands: readonly SentenceBand[]) => {
  const names = new Map<string, SentenceNameToken>(
    bands.flatMap(({ id, columns }) =>
      columns.map((column): [string, SentenceNameToken] => [
        column.id,
        {
          kind: id === 'outputs' ? 'output' : 'input',
          columnId: column.id,
          text: column.name,
        },
      ])
    )
  );
  return (columnId: string): SentenceNameToken =>
    names.get(columnId) ?? { kind: 'input', columnId, text: columnId };
};

/** The view with its own header line, or without it inside a graph card that shows the policy. */
export const DecisionTextView = <Op, Policy, Total, Type, Refusal>({
  table,
  mode,
  hitPolicies,
  columnTypes,
  citations = NO_CITATIONS,
  numbered = false,
  marks = EMPTY_MARKS,
  ruleHints = NO_NOTES,
  changedRules = NO_CHANGED_RULES,
  onCellHover,
  headerMark,
  onOpenDecision,
  scroll = 'self',
  header,
  ariaLabel,
  containerProps,
  dataTestId,
  children,
}: Omit<DecisionTextProps<Op, Policy, Total, Type, Refusal>, 'name'> & {
  header: { kind: 'own'; name: string } | { kind: 'card' };
}): React.JSX.Element => {
  const { rules, inputs, outputs } = table;
  const selected = mode.kind === 'diff' ? null : mode.selected;
  const onSelect = mode.kind === 'select' || mode.kind === 'edit' ? mode.onSelect : undefined;
  const diff = mode.kind === 'diff' ? mode.diff : undefined;
  const idPrefix = useId();
  const labels = useDecisionTextLabels();
  const graphLabels = useDecisionGraphLabels();
  const announcements = useTextAnnouncements(labels, dataTestId);
  const { edit, refusal } = useHostValueEdit(
    mode.kind === 'edit' ? mode.edit : undefined,
    [...inputs, ...outputs],
    useDecisionTextEditLabels(mode.kind === 'edit' ? mode.edit.ruleNameLabel : undefined),
    announcements
  );
  const addRule =
    mode.kind === 'edit' ? { label: labels.addRule, onAdd: mode.onAddRule } : undefined;
  const policyHeader = policyHeaderOf(hitPolicies, table.hitPolicy);
  const title = policyTitleOf(hitPolicies, table.hitPolicy, mode, labels, '');
  const addColumn = mode.kind === 'edit' ? mode.onAddColumn : undefined;
  const addsColumns = addColumn !== undefined;
  const headerActions = useDecisionTextHeaderActions({
    name: header.kind === 'own' ? header.name : '',
    host: {
      onAddColumn: addColumn,
      decision: mode.kind === 'edit' ? (mode.decisionActions ?? null) : null,
    },
    announce: announcements.announce,
    labels,
    graphLabels,
    toggle: () =>
      ruleWindow.headerRef.current?.querySelector<HTMLElement>('[data-text-toggle] > button') ??
      null,
    dataTestId,
  });
  const undoChanges = useUndoChanges({
    onUndoChanges: header.kind === 'own' && mode.kind === 'edit' ? mode.onUndoChanges : undefined,
    name: header.kind === 'own' ? header.name : '',
    labels,
    announce: announcements.announce,
    container: () => ruleWindow.container(),
  });
  const columns = useMemo(
    () => diff && diffColumnsOf(inputs, outputs, diff),
    [inputs, outputs, diff]
  );
  const bands = useMemo(
    () =>
      bandsOf(
        columns?.inputs ?? inputs,
        columns?.outputs ?? outputs,
        (type) => glyphOf(columnTypes, type),
        labels,
        addsColumns
      ),
    [columns, inputs, outputs, columnTypes, labels, addsColumns]
  );
  const [folds, setFolds] = useState({ diff, expanded: NO_FOLDS });
  const expanded = folds.diff === diff ? folds.expanded : NO_FOLDS;
  const diffRows = useMemo(
    () => diff && diffRowsOf(rules, diff, nameTokensOf(bands), expanded),
    [rules, diff, bands, expanded]
  );
  const { rows: rowMarks, columns: bandMarks } = tableMarks(marks);
  const hoverTo = useCellHover(onCellHover);
  const shown = usePendingCondition({ edit, rules, bands });
  const listed = diffRows?.rules ?? shown.rules;
  const [focusedRowId, setFocusedRowId] = useState<string | undefined>(undefined);
  const retainedRowId = edit?.editing?.rowId ?? selected?.rowId;
  const listedRowIds = useMemo(() => listed.map((rule) => rule.rowId), [listed]);
  const ruleDrag = useRuleDrag(listedRowIds, edit?.onMoveRule);
  const draggedRowId = ruleDrag.drag?.rowId;
  const retainedRowIds = useMemo(
    () => [retainedRowId, focusedRowId, draggedRowId],
    [retainedRowId, focusedRowId, draggedRowId]
  );
  const dragPreviewRef = useRef<HTMLDivElement | null>(null);
  const attachDragPreview = useCallback((node: HTMLDivElement | null) => {
    node?.setAttribute('inert', '');
    dragPreviewRef.current = node;
  }, []);
  const renamable = edit?.onRenameRule !== undefined;
  /** Nobody can select a rule to show its citations, so every rule shows them. */
  const reading = onSelect === undefined;
  const editing = edit !== undefined;
  const selectedRowId = selected?.rowId;
  const ruleRows = useMemo(
    (): RuleRows => ({
      nameRowFor: renamable ? selectedRowId : undefined,
      actionsRowFor: editing ? selectedRowId : undefined,
      citationLines: (rule) =>
        citations.kind === 'cited' && (reading || rule.rowId === selectedRowId)
          ? (citations.rules.get(rule.rowId)?.length ?? 0)
          : 0,
      messageLines: (rule) =>
        diff ? 0 : Number(isLineMark(rowMarks.get(rule.rowId))) + Number(ruleHints.has(rule.rowId)),
      removedLines: (rule) => {
        const row = diffRows?.rows.get(rule.rowId);
        return row?.kind === 'rule' ? row.diff.removedLines.length : 0;
      },
      folded: (rule) => diffRows?.rows.get(rule.rowId)?.kind === 'fold',
    }),
    [renamable, editing, reading, citations, selectedRowId, diff, rowMarks, ruleHints, diffRows]
  );
  const ruleWindow = useRuleWindow(listed, selected?.rowId, retainedRowIds, scroll, ruleRows);
  const listStyle = useMemo(
    () => sentenceListStyleFor(Math.max(rules.length, listed.length)),
    [rules.length, listed.length]
  );
  useOutsideDeselect({
    container: ruleWindow.container,
    inCard: header.kind === 'card',
    selected,
    onSelect,
  });
  const citedRows = useMemo(
    (): CitedRow[] =>
      citations.kind === 'cited'
        ? listed.flatMap((rule, index) => {
            const count = citations.rules.get(rule.rowId)?.length ?? 0;
            return count > 0 ? [{ rowId: rule.rowId, index, count }] : [];
          })
        : [],
    [citations, listed]
  );
  const selectable = onSelect !== undefined;
  const navigation = useSentenceNavigation({
    ...ruleWindow,
    rules,
    selected,
    onSelect,
  });
  const addRuleAction = useAddRule({
    ...ruleWindow,
    addRule,
    rules,
    selected,
    select: navigation.select,
    refocus: navigation.refocus,
  });
  const valueEditing = useValueEditing({
    edit,
    rules,
    bands,
    selected,
    onSelect,
    navigation,
    labels,
    onOpenDecision,
    container: ruleWindow.container,
  });
  const ruleMenus = useRuleMenus({
    edit,
    rules,
    bands,
    selectedRowId: selected?.rowId,
    refocus: navigation.refocus,
    deleteRule: valueEditing.deleteRule,
    container: ruleWindow.container,
  });
  const sectionProps = useContainerHandlers({
    containerProps,
    hoverTo,
    navigation,
    valueEditing,
    ruleMenus,
    onOpenDecision,
    container: ruleWindow.container,
    stopTabbable: selectable && ruleWindow.selectedRow !== null,
    entryTabbable: selectable && ruleWindow.selectedRow === null && listed.length > 0,
    lastRowId: listed.at(-1)?.rowId,
    focusRow: setFocusedRowId,
    history: mode.kind === 'edit' ? { onUndo: mode.onUndo, onRedo: mode.onRedo } : null,
    citationKeys: !selectable,
    citedRows,
    revealRow: ruleWindow.scrollRowIntoView,
    revealStop: ruleWindow.scrollStopIntoView,
    startRuleDrag: (rowId, event) =>
      !diffRows &&
      ruleDrag.start(rowId, event, {
        container: ruleWindow.container,
        scroller: ruleWindow.scroller,
        stickyTopPx: () => ruleWindow.headerRef.current?.offsetHeight ?? 0,
        previewRef: dragPreviewRef,
      }),
  });
  const citationKeysHinted = !selectable && citedRows.length > 0;
  const readers = useMemo(() => readersOf(rules), [rules]);
  const setters = useMemo(() => settersOf(rules), [rules]);
  const columnEditing = useColumnEditing({
    column: mode.kind === 'edit' ? mode.edit.column : undefined,
    bands,
    container: ruleWindow.container,
    readers,
    setters,
  });
  const columnEditorId = `${idPrefix}-column-editor`;
  const onExpandFold = useCallback(
    (firstRowId: string) =>
      setFolds((current) => ({
        diff,
        expanded: new Set(current.diff === diff ? current.expanded : NO_FOLDS).add(firstRowId),
      })),
    [diff]
  );

  return (
    <section
      ref={ruleWindow.attachSection}
      data-testid={dataTestId}
      {...sectionProps}
      aria-label={ariaLabel}
      aria-keyshortcuts={withHint(sectionProps['aria-keyshortcuts'], citationKeysHinted && 'Enter')}
      aria-description={withHint(
        sectionProps['aria-description'],
        citationKeysHinted && labels.pressEnterForSources
      )}
      className={cn(
        scroll === 'self' ? DECISION_TEXT_FRAME_CLASS : DECISION_TEXT_INLINE_FRAME_CLASS,
        sectionProps.className
      )}
    >
      <div
        className={cn(
          TEXT_COLUMN_CLASS,
          header.kind === 'own'
            ? 'my-4 rounded-[10px] border border-border-de-emp bg-background'
            : '[--sentence-gutter:0px]',
          header.kind === 'own' && headerMark?.tone === 'error' && 'border-error-icon'
        )}
        data-testid={`${dataTestId}-column`}
        data-decision-card
      >
        {header.kind === 'own' && (
          <DecisionTextHeader
            ref={ruleWindow.headerRef}
            name={header.name}
            title={title}
            hint={policyHeader.hint}
            mark={headerMark}
            citations={
              citations.kind === 'cited' && citations.decision.length > 0
                ? {
                    citations: citations.decision,
                    onOpen: citations.onOpenCitation,
                  }
                : null
            }
            undoChanges={undoChanges}
            ruleCount={graphLabels.ruleCount(rules.length)}
            actions={headerActions.actions}
            labels={labels}
            sticky={scroll === 'self'}
            dataTestId={dataTestId}
          />
        )}
        {bands.length > 0 && (
          <SentenceBands
            bands={bands}
            marks={bandMarks}
            style={SENTENCE_LIST_STYLE}
            idPrefix={idPrefix}
            dataTestId={dataTestId}
            labels={labels}
            onAddColumn={mode.kind === 'edit' ? (mode.onAddColumn ?? null) : null}
            inputSuggestions={mode.kind === 'edit' ? mode.inputSuggestions : undefined}
            mode={
              columns
                ? { kind: 'diff', changes: columns.changes }
                : columnEditing.kind === 'edit'
                  ? {
                      kind: 'edit',
                      ...columnEditing.pills,
                      editorId: columnEditorId,
                    }
                  : { kind: 'read' }
            }
          />
        )}
        {listed.length === 0 ? (
          <EmptyRules
            title={labels.emptyRules}
            addRule={addRuleAction}
            addFirstRule={labels.addFirstRule}
            dataTestId={dataTestId}
          />
        ) : (
          <EnteredConditionContext.Provider
            value={
              valueEditing.entered && edit
                ? {
                    entered: valueEditing.entered,
                    labels: edit.labels,
                    refusal,
                    container: ruleWindow.container,
                    dataTestId,
                  }
                : null
            }
          >
            <RuleList
              ref={ruleWindow.attachList}
              rules={listed}
              mode={
                diffRows
                  ? { kind: 'diff', diffRows: diffRows.rows, onExpandFold }
                  : edit
                    ? {
                        kind: 'edit',
                        editLabels: edit.labels,
                        onRenameRule: edit.onRenameRule,
                        reorder: edit.onMoveRule ? { drag: ruleDrag.drag } : null,
                        openMenu: ruleMenus.state,
                        pending: shown.pending,
                        entered: valueEditing.entered?.target ?? null,
                      }
                    : { kind: 'read' }
              }
              segments={ruleWindow.segments}
              numbered={numbered}
              marks={rowMarks}
              hints={ruleHints}
              changedRules={changedRules}
              selectedRow={ruleWindow.selectedRow}
              entryRow={ruleWindow.selectedRow === null ? ruleWindow.firstVisibleRow() : null}
              selectedColumnId={navigation.selectedColumnId}
              selectable={selectable}
              decisionLinks={onOpenDecision !== undefined}
              citations={citations}
              style={listStyle}
              idPrefix={idPrefix}
              dataTestId={dataTestId}
              labels={labels}
            />
          </EnteredConditionContext.Provider>
        )}
        {addRuleAction && rules.length > 0 && (
          <AddRuleFooter
            addRule={addRuleAction}
            style={SENTENCE_LIST_STYLE}
            inCard={header.kind === 'card'}
          />
        )}
        {!addRuleAction && rules.length > 0 && header.kind === 'own' && (
          <div aria-hidden className={RULE_LIST_END_CLASS} data-rule-list-end />
        )}
      </div>
      {valueEditing.editor && edit && (
        <ValueEditorOverlay
          key={valueEditing.editorKey}
          editor={valueEditing.editor}
          renderEditor={edit.renderEditor}
          labels={edit.labels}
          refusal={refusal}
          container={ruleWindow.container}
          dataTestId={dataTestId}
        />
      )}
      {columnEditing.kind === 'edit' && columnEditing.editor && edit && (
        <ColumnEditorOverlay
          key={columnEditing.editor.column.id}
          editor={columnEditing.editor}
          types={columnTypes}
          labels={edit.labels}
          container={ruleWindow.container}
          id={columnEditorId}
          dataTestId={dataTestId}
        />
      )}
      <div
        ref={attachDragPreview}
        aria-hidden
        className={RULE_DRAG_PREVIEW_CLASS}
        style={listStyle}
      />
      <MarkTooltip container={ruleWindow.container} dataTestId={dataTestId} />
      <GridContextMenu
        label={ruleMenus.label}
        dataTestId={dataTestId}
        state={ruleMenus.state}
        entries={ruleMenus.entries}
        heading={ruleMenus.heading}
        onClose={ruleMenus.onClose}
        className={POPOVER_SURFACE_CLASS}
      />
      {headerActions.dialog}
      {announcements.region}
      {children}
    </section>
  );
};

/** A decision table read as sentences: one rule card per rule, windowed, painted by the grid's marks, in the host's operators, hit policies, column types and refusals. */
export const DecisionText = <Op, Policy, Total, Type, Refusal>({
  name,
  ...props
}: DecisionTextProps<Op, Policy, Total, Type, Refusal>): React.ReactElement => (
  <DecisionTextView {...props} header={{ kind: 'own', name }} />
);
