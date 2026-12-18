import type React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ConditionEditorProps } from './ConditionEditor';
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
import { unusedInputsOf } from './ruleMenuEntries';
import { cellSelection, ruleSelection, selectedColumnOf } from './sentenceSelection';
import {
  addConditionOf,
  clickedAction,
  type ConditionPart,
  clickedDecision,
  clickedPart,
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
  /** The cell the edit moved to when it swapped the condition's input; `from` still says whether the edit is open. */
  landOn?: SentenceValueId;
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

/** What the entered condition's editor needs of the view; the rest comes from the view's strings, refusal and container. */
export type EnteredEditor = Omit<
  ConditionEditorProps,
  'labels' | 'refusal' | 'container' | 'dataTestId'
>;

/** The part of a condition an edit entered on, and whether to open that part's menu. */
interface EditEntry {
  key: string;
  part: ConditionPart;
  opens: boolean;
}

export interface ValueEditing {
  /** The open value's popover, or null when no value is being edited or its condition is drawn in its sentence. */
  editor: OpenValueEditor | null;
  /** The open condition drawn in its sentence, or null. */
  entered: EnteredEditor | null;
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

const isOperatorKey = (event: React.KeyboardEvent): boolean =>
  event.altKey &&
  !event.shiftKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  (event.key === 'ArrowDown' || event.key === 'ArrowUp');

/** Whether `target` is in the entered condition or one of its menus, which handle their own keys and clicks. */
export const inConditionEditor = (target: EventTarget | null): boolean =>
  target instanceof Element &&
  target.closest('[data-condition-editor], [data-condition-menu]') !== null;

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
  const openKey = target ? valueKey(target) : undefined;
  const openedRef = useRef(openKey);
  const [entry, setEntry] = useState<EditEntry | null>(null);
  const [expressionKey, setExpressionKey] = useState<string | null>(null);
  const [fieldsChanged, setFieldsChanged] = useState(false);
  if (entry && entry.key !== openKey) setEntry(null);
  if (expressionKey !== null && expressionKey !== openKey) setExpressionKey(null);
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

  const start = (
    value: SentenceValueId,
    part: ConditionPart = { kind: 'value', index: value.index },
    opens = false
  ) => {
    if (!edit) return;
    awaitHost(null);
    setEntry({ key: valueKey(value), part, opens });
    if (selected?.rowId !== value.rowId || selectedColumnOf(selected) !== value.columnId) {
      navigation.select(cellSelection(value), () => null, false);
    }
    edit.onStartEdit(value);
  };

  const editorsOf = (): { editor: OpenValueEditor | null; entered: EnteredEditor | null } => {
    if (!edit || !target || !rule) return { editor: null, entered: null };
    const token = valueTokenOf(rule, target);
    const column = columnNameOf(rule, target.columnId) || bandColumnNameOf(bands, target.columnId);
    const field = edit.valueField(target);
    const held = hasStop(rule, target.columnId);
    const cancel = () => {
      awaitHost({ from: target, move: 'cancel', rules, refocus: true });
      edit.onCancel();
    };
    const producer = onOpenDecision && producerOf(rule, target.columnId);
    const producerEntry = producer
      ? {
          label: labels.openDecision(producer.text),
          onOpen: (byKey: boolean) => {
            edit.onCancel();
            onOpenDecision?.(producer.decisionId, byKey);
          },
        }
      : undefined;
    const ariaLabel = held
      ? labels.cell(column, token ? tokenText(token, labels.emptyValue) : '', row + 1)
      : edit.labels.newCondition(column, row + 1);
    const asExpression = expressionKey === openKey;
    if (field.kind === 'condition' && !asExpression) {
      const here = entry?.key === openKey ? entry : null;
      return {
        editor: null,
        entered: {
          target,
          part: here?.part ?? { kind: 'value', index: target.index },
          opens: here?.opens ?? false,
          field,
          adds: !held,
          column,
          ariaLabel,
          changedAriaLabel: (name) => edit.labels.newCondition(name, row + 1),
          unusedInputs: unusedInputsOf(edit, rule, bands).map(({ id, name }) => ({ id, name })),
          fieldOf: edit.onChangeInput
            ? (columnId) => edit.valueField({ rowId: target.rowId, columnId })
            : undefined,
          producer: producerEntry,
          onCommit: (commit, move, refocus) => {
            awaitHost({ from: target, move, rules, refocus });
            return edit.onCommit(target, commit, move) === undefined;
          },
          onChangeInput: (to, commit, move, refocus) => {
            awaitHost({
              from: target,
              landOn: { rowId: target.rowId, columnId: to, index: 0 },
              move,
              rules,
              refocus,
            });
            return (
              edit.onChangeInput?.(
                { rowId: target.rowId, columnId: target.columnId },
                { rowId: target.rowId, columnId: to },
                commit
              ) === undefined && edit.onChangeInput !== undefined
            );
          },
          onCancel: cancel,
          onRemove: held
            ? () => clear({ rowId: target.rowId, columnId: target.columnId }, true, true)
            : cancel,
          onEditExpression: (changed) => {
            setFieldsChanged(changed);
            setExpressionKey(openKey ?? null);
          },
        },
      };
    }
    return {
      entered: null,
      editor: {
        target,
        producer: producerEntry,
        value: token?.text ?? '',
        ariaLabel,
        column,
        icon: bandColumnOf(bands, target.columnId)?.icon,
        field,
        adds: !held,
        opensAsExpression: asExpression && field.kind === 'condition' ? true : undefined,
        fieldsChanged: asExpression && fieldsChanged ? true : undefined,
        onCommit: (commit, move, refocus) => {
          awaitHost({ from: target, move, rules, refocus });
          edit.onCommit(target, commit, move);
        },
        onCancel: cancel,
        onClear:
          token?.text && isOutcome(rule, target.columnId)
            ? () => clear({ rowId: target.rowId, columnId: target.columnId }, true, true)
            : undefined,
      },
    };
  };

  const resolve = ({ from, landOn, move, rules: before, refocus }: PendingSettle) => {
    const at = landOn ?? from;
    const cell = { rowId: at.rowId, columnId: at.columnId };
    const rowRule = rules.find((candidate) => candidate.rowId === at.rowId);
    if (move === 'cancel' || (move === 'none' && refocus)) {
      if (hasStop(rowRule, cell.columnId)) navigation.select(cellSelection(cell));
      else navigation.select(ruleSelection(at.rowId), addConditionOf);
      return;
    }
    const sibling = { ...at, index: at.index + (move === 'left' ? -1 : 1) };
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
    const opensOperator = isOperatorKey(event);
    if (!edit || !(isStartKey(event) || isClearKey(event) || opensOperator)) return false;
    if (isIgnoredKey(event) || columnId === null || rowId === undefined) return false;
    const keyedRule = rules.find((candidate) => candidate.rowId === rowId);
    if (opensOperator && (!keyedRule || isOutcome(keyedRule, columnId))) return false;
    event.preventDefault();
    if (isClearKey(event)) clear({ rowId, columnId }, true, true);
    else if (opensOperator) start({ rowId, columnId, index: 0 }, { kind: 'operator' }, true);
    else start({ rowId, columnId, index: 0 }, { kind: 'value', index: 0 }, false);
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
    if (inConditionEditor(event.target)) return true;
    const action = edit ? clickedAction(event.target) : null;
    if (action?.action === 'clear') {
      onClear(action);
      return true;
    }
    if (action || endsTextSelection(event.target)) return false;
    const value = edit ? clickedValue(event.target) : null;
    if (!value) return false;
    start(value, clickedPart(event.target) ?? { kind: 'value', index: value.index }, true);
    return true;
  };

  const onPointerDown = () => {
    refocusRef.current = null;
  };

  const { editor, entered } = editorsOf();
  return {
    editor,
    entered,
    editorKey: target ? valueKey(target) : undefined,
    onKeyDown,
    onClick,
    onPointerDown,
    deleteRule,
  };
};
