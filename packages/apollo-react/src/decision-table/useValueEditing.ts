import type React from 'react';
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { ViewEdit } from './decisionTextTypes';
import { activeElementOf, focusStays, hasLostFocus, onNextGesture } from './gridEvents';
import type { CellCommitMove } from './gridTypes';
import { isNode } from './renderedTree';
import type { RuleCardLabels } from './ruleCardModel';
import {
  bandColumnNameOf,
  bandColumnOf,
  cellTextOf,
  columnNameOf,
  hasStop,
  isOutcome,
  tokenText,
  valueTokenOf,
} from './sentenceParts';
import { cellSelection, ruleSelection, selectedColumnOf } from './sentenceSelection';
import {
  addConditionOf,
  clickedAction,
  clickedDecision,
  clickedValue,
  type RuleAction,
  rowIdOf,
} from './sentenceTargets';
import type {
  SentenceBand,
  SentenceCellId,
  SentenceRule,
  SentenceSelection,
  SentenceValueId,
} from './sentenceTypes';
import type { RuleWindow } from './useRuleWindow';
import {
  isIgnoredKey,
  type SentenceNavigation,
  type SentenceNavigationSource,
} from './useSentenceNavigation';
import type { OpenValueEditor } from './ValueEditorOverlay';

export interface ValueEditingParams {
  edit: ViewEdit | undefined;
  rules: readonly SentenceRule[];
  bands: readonly SentenceBand[];
  selected: SentenceSelection | null | undefined;
  onSelect: SentenceNavigationSource['onSelect'];
  navigation: SentenceNavigation;
  labels: Pick<RuleCardLabels, 'cell' | 'emptyValue' | 'openDecision'>;
  onOpenDecision: ((decisionId: string, byKey: boolean) => void) | undefined;
  container: RuleWindow['container'];
}

/** How the open editor was last settled, resolved once the host closes it. */
interface PendingSettle {
  from: SentenceValueId;
  move: CellCommitMove | 'cancel';
  /** The rules as they were when it settled, before the host applied the edit. */
  rules: readonly SentenceRule[];
  /** Whether focus was in the editor, so settling in place returns it to the value. */
  refocus: boolean;
  /** Where focus was when it settled, so a close that finds focus moved elsewhere leaves it there. */
  focused: Element | null;
}

/** A cleared cell or deleted rule, its text when asked, and whether to scroll, so focus returns to the selected stop once the host applies it. */
interface PendingRefocus {
  cell: SentenceSelection;
  text: string | undefined;
  scroll: boolean;
}

export interface ValueEditing {
  /** The open value's editor, or null when no value is being edited. */
  editor: OpenValueEditor | null;
  /** Identifies the edited value, so each value mounts its own editor. */
  editorKey: string | undefined;
  /** Handles an editing or clearing key on a stop, and returns whether it did. */
  onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => boolean;
  /** Starts editing a clicked value or clears a clicked condition, and returns whether it did. */
  onClick: (event: React.MouseEvent<HTMLElement>) => boolean;
  /** Forgets a cleared cell's or deleted rule's pending refocus, so focus stays where a press puts it. */
  onPointerDown: () => void;
  /** Deletes a rule from its menu: the host removes it, its edit is cancelled, and focus follows the host's selection. */
  deleteRule: (rowId: string) => void;
}

const isStartKey = (event: React.KeyboardEvent): boolean =>
  event.key === 'Enter' ||
  event.key === 'F2' ||
  (event.key === ' ' && clickedDecision(event.target) === undefined);

const isClearKey = (event: React.KeyboardEvent): boolean =>
  event.key === 'Delete' || event.key === 'Backspace';

export const valueKey = ({ rowId, columnId, index }: SentenceValueId): string =>
  JSON.stringify([rowId, columnId, index]);

/** A cell's text, or an empty one for a rule, as the rules hold it; undefined once its rule is gone. */
const textIn = (rules: readonly SentenceRule[], cell: SentenceSelection): string | undefined => {
  const rule = rules.find((candidate) => candidate.rowId === cell.rowId);
  return rule && (cell.kind === 'rule' ? '' : cellTextOf(rule, cell.columnId));
};

const producerOf = (
  rule: SentenceRule,
  columnId: string
): { text: string; decisionId: string } | undefined => {
  for (const parts of [rule.lead, ...rule.lines.map((line) => line.parts)]) {
    for (const part of parts) {
      if (typeof part !== 'string' && part.kind === 'input' && part.columnId === columnId) {
        if (part.producedBy !== undefined) return { text: part.text, decisionId: part.producedBy };
      }
    }
  }
  return undefined;
};

/** The view's value editing: starting an edit, the editor's context, and where a commit or cancel moves. */
/** Whether a click ends a drag that selected text over its target, to copy it, rather than asks to edit. */
const endsTextSelection = (target: EventTarget | null): boolean => {
  if (!isNode(target)) return false;
  const selection = target.ownerDocument?.getSelection();
  return !!selection && !selection.isCollapsed && selection.containsNode(target, true);
};

export const useValueEditing = ({
  edit,
  rules,
  bands,
  selected,
  onSelect,
  navigation,
  labels,
  onOpenDecision,
  container,
}: ValueEditingParams): ValueEditing => {
  const pendingRef = useRef<PendingSettle | null>(null);
  const stopAwaitingRef = useRef<(() => void) | null>(null);
  const refocusRef = useRef<PendingRefocus | null>(null);
  const goneRef = useRef<string | null>(null);
  const target = edit?.editing ?? null;
  const openedRef = useRef(target ? valueKey(target) : undefined);
  const row = target ? rules.findIndex((rule) => rule.rowId === target.rowId) : -1;
  const listed =
    target !== null &&
    (hasStop(rules[row], target.columnId) ||
      bands.some((band) => band.columns.some((column) => column.id === target.columnId)));
  const rule = listed ? rules[row] : undefined;

  const awaitHost = (pending: Omit<PendingSettle, 'focused'> | null) => {
    stopAwaitingRef.current?.();
    const view = container();
    pendingRef.current = pending && { ...pending, focused: view && activeElementOf(view) };
    stopAwaitingRef.current = pending && view ? onNextGesture(view, () => awaitHost(null)) : null;
  };
  useEffect(() => () => stopAwaitingRef.current?.(), []);

  const start = (value: SentenceValueId) => {
    if (!edit) return;
    awaitHost(null);
    if (selected?.rowId !== value.rowId || selectedColumnOf(selected) !== value.columnId) {
      navigation.select(cellSelection(value), () => null, false);
    }
    edit.onStartEdit(value);
  };

  const editorOf = (): OpenValueEditor | null => {
    if (!edit || !target || !rule) return null;
    const token = valueTokenOf(rule, target);
    const column = columnNameOf(rule, target.columnId) || bandColumnNameOf(bands, target.columnId);
    const field = edit.valueField(target);
    const held = hasStop(rule, target.columnId);
    const cancel = () => {
      awaitHost({ from: target, move: 'cancel', rules, refocus: true });
      edit.onCancel();
    };
    const producer = onOpenDecision && producerOf(rule, target.columnId);
    return {
      target,
      producer: producer
        ? {
            label: labels.openDecision(producer.text),
            onOpen: (byKey) => {
              edit.onCancel();
              onOpenDecision?.(producer.decisionId, byKey);
            },
          }
        : undefined,
      value: token?.text ?? '',
      ariaLabel: held
        ? labels.cell(column, token ? tokenText(token, labels.emptyValue) : '', row + 1)
        : edit.labels.newCondition(column, row + 1),
      column,
      icon: bandColumnOf(bands, target.columnId)?.icon,
      field,
      adds: !held,
      onCommit: (commit, move, refocus) => {
        awaitHost({ from: target, move, rules, refocus });
        edit.onCommit(target, commit, move);
      },
      onCancel: cancel,
      onClear:
        token?.text && isOutcome(rule, target.columnId)
          ? () => clear({ rowId: target.rowId, columnId: target.columnId }, true, true)
          : undefined,
    };
  };

  const resolve = ({ from, move, rules: before, refocus }: PendingSettle) => {
    const cell = { rowId: from.rowId, columnId: from.columnId };
    const rowRule = rules.find((candidate) => candidate.rowId === from.rowId);
    if (move === 'cancel' || (move === 'none' && refocus)) {
      if (hasStop(rowRule, cell.columnId)) navigation.select(cellSelection(cell));
      else navigation.select(ruleSelection(from.rowId), addConditionOf);
      return;
    }
    const sibling = { ...from, index: from.index + (move === 'left' ? -1 : 1) };
    if ((move === 'left' || move === 'right') && rowRule && valueTokenOf(rowRule, sibling)) {
      start(sibling);
      return;
    }
    navigation.selectAfter(cell, move, before);
  };

  useLayoutEffect(() => {
    const opened = target ? valueKey(target) : undefined;
    if (opened === openedRef.current) return;
    openedRef.current = opened;
    if (
      target &&
      (selected?.rowId !== target.rowId || selectedColumnOf(selected) !== target.columnId)
    ) {
      onSelect?.(cellSelection(target));
    }
  });

  useLayoutEffect(() => {
    const gone = target && !rule ? valueKey(target) : null;
    if (gone !== null && gone !== goneRef.current) edit?.onCancel();
    goneRef.current = gone;
  });

  const staysOn = (rowId: string): boolean => {
    const view = container();
    const focused = view && activeElementOf(view);
    return view !== null && (hasLostFocus(view) || focused === view || rowIdOf(focused) === rowId);
  };

  useLayoutEffect(() => {
    const refocus = refocusRef.current;
    if (refocus === null) return;
    const stayed = staysOn(refocus.cell.rowId);
    if (stayed && textIn(rules, refocus.cell) === refocus.text) return;
    refocusRef.current = null;
    if (stayed) navigation.refocus(refocus.scroll);
  });

  useLayoutEffect(() => {
    const pending = pendingRef.current;
    if (!pending || (target && valueKey(target) === valueKey(pending.from))) return;
    awaitHost(null);
    if (!target && focusStays(container(), pending.focused)) resolve(pending);
  });

  const cancelEditOf = (cell: SentenceSelection) => {
    if (target?.rowId !== cell.rowId || (cell.kind === 'cell' && target.columnId !== cell.columnId))
      return;
    awaitHost(null);
    edit?.onCancel();
  };

  const clear = (cell: SentenceCellId, refocusNow: boolean, scroll: boolean) => {
    const selection = cellSelection(cell);
    refocusRef.current = { cell: selection, text: textIn(rules, selection), scroll };
    if (edit?.onClearCell(cell) === undefined) cancelEditOf(selection);
    if (refocusNow && staysOn(cell.rowId)) navigation.refocus(scroll);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>): boolean => {
    refocusRef.current = null;
    const columnId = navigation.selectedColumnId;
    const rowId = selected?.rowId;
    if (!edit || !(isStartKey(event) || isClearKey(event)) || isIgnoredKey(event)) return false;
    if (columnId === null || rowId === undefined) return false;
    event.preventDefault();
    if (isClearKey(event)) clear({ rowId, columnId }, true, true);
    else start({ rowId, columnId, index: 0 });
    return true;
  };

  const onClear = ({ cell }: Extract<RuleAction, { action: 'clear' }>) => {
    clear(cell, selected?.rowId === cell.rowId, false);
    if (selected?.rowId !== cell.rowId) {
      navigation.select(ruleSelection(cell.rowId), undefined, false);
    }
  };

  const deleteRule = (rowId: string) => {
    const deleted = ruleSelection(rowId);
    refocusRef.current = { cell: deleted, text: textIn(rules, deleted), scroll: true };
    edit?.onDeleteRule(rowId);
    cancelEditOf(deleted);
    if (selected?.rowId === rowId && staysOn(rowId)) navigation.refocus();
  };

  const onClick = (event: React.MouseEvent<HTMLElement>): boolean => {
    const action = edit ? clickedAction(event.target) : null;
    if (action?.action === 'clear') {
      onClear(action);
      return true;
    }
    if (action || endsTextSelection(event.target)) return false;
    const value = edit ? clickedValue(event.target) : null;
    if (!value) return false;
    start(value);
    return true;
  };

  const onPointerDown = () => {
    refocusRef.current = null;
  };

  return {
    editor: editorOf(),
    editorKey: target ? valueKey(target) : undefined,
    onKeyDown,
    onClick,
    onPointerDown,
    deleteRule,
  };
};
