import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@uipath/apollo-wind';
import { Check } from 'lucide-react';
import type React from 'react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ConditionCellBar, type ConditionCellBarLabels } from './ConditionCellBar';
import {
  type ConditionEditorLabels,
  nameMenuEntriesOf,
  operatorMenuEntriesOf,
} from './conditionMenus';
import type { DecisionTextEditLabels } from './decisionTextTypes';
import { hasLostFocus, isComposing } from './gridEvents';
import type { CellCommitMove } from './gridTypes';
import { MarkGlyph } from './MarkGlyph';
import {
  CONDITION_EDITOR_BUTTON_KIND_CLASS,
  CONDITION_EDITOR_CLASS,
  CONDITION_EDITOR_FIELD_CLASS,
  CONDITION_EDITOR_LIST_CLASS,
  CONDITION_EDITOR_WORD_CLASS,
  DESTRUCTIVE_MENU_ITEM_CLASS,
  POLICY_CHECK_CLASS,
  POLICY_ITEM_CLASS,
  POPOVER_SURFACE_CLASS,
} from './sentenceStyles';
import type { ConditionPart } from './sentenceTargets';
import type { SentenceValueId } from './sentenceTypes';
import type { RuleWindow } from './useRuleWindow';
import { type DraftPreview, useShapeDraft } from './useShapeDraft';
import { ValueChecklist } from './ValueChecklist';
import type { CommitRefusal, ValueCommit, ValueFieldData } from './valueTypes';

type ConditionField = Extract<ValueFieldData<number>, { kind: 'condition' }>;

/** The menu or list one of the editor's buttons opens. */
type OpenMenu = 'name' | 'operator' | 'value' | 'list';

/** The strings the entered condition and the box under it use. */
export type ConditionEditorViewLabels = ConditionEditorLabels &
  ConditionCellBarLabels &
  Pick<DecisionTextEditLabels, 'editExpression' | 'notAllowed' | 'addValue' | 'setValue'>;

export interface ConditionEditorProps {
  target: SentenceValueId;
  /** The part a click or key entered on. */
  part: ConditionPart;
  /** Whether a click entered, so that part's menu opens at once. */
  opens: boolean;
  field: ConditionField;
  /** Whether the rule has no condition on this input yet, so a value is needed to apply. */
  adds: boolean;
  /** The input's name. */
  column: string;
  /** The group's name, e.g. "age is less than 25, rule 1". */
  ariaLabel: string;
  /** The group's name once "Change to" picks the input `column`. */
  changedAriaLabel: (column: string) => string;
  /** The inputs the rule has no condition on, which "Change to" offers. */
  unusedInputs: readonly { id: string; name: string }[];
  /** The host's field for a condition on another input; undefined when the host cannot change the input. */
  fieldOf: ((columnId: string) => ValueFieldData<number>) | undefined;
  producer: { label: string; onOpen: (byKey: boolean) => void } | undefined;
  /** Each of these returns whether the host took the commit; false when it refused. */
  onCommit: (commit: ValueCommit<number>, move: CellCommitMove, refocus: boolean) => boolean;
  onChangeInput: (
    to: string,
    commit: ValueCommit<number>,
    move: CellCommitMove,
    refocus: boolean
  ) => boolean;
  onCancel: () => void;
  onRemove: () => void;
  /** `fieldsChanged` when the draft differs from the condition as it opened, which the expression then replaces. */
  onEditExpression: (fieldsChanged: boolean) => void;
  refusal: CommitRefusal | null;
  container: RuleWindow['container'];
  labels: ConditionEditorViewLabels;
  /** The caller passes `${dataTestId}-editor`; derived ids: `-input`, `-operator`, `-value`, `-list`, `-low`, `-high`, `-add`, `-bar`, `-cancel`. */
  dataTestId: string;
}

/** A condition on another input the editor swapped to. */
interface ChangedInput {
  id: string;
  name: string;
  field: ConditionField;
}

const SHORTCUTS = 'Alt+ArrowDown Alt+ArrowUp';

const MIN_FIELD_CHARS = 4;
const MAX_FIELD_CHARS = 24;

type FieldStyle = React.CSSProperties & Record<'--condition-field-chars', string>;

const fieldStyleOf = (text: string): FieldStyle => ({
  '--condition-field-chars': String(
    Math.min(MAX_FIELD_CHARS, Math.max(MIN_FIELD_CHARS, text.length))
  ),
});

/** The held and drafted values the allowed values leave out, which a list of choices shows after them, marked. */
const outsideAllowed = (
  allowed: readonly string[],
  options: readonly (string | undefined)[]
): string[] =>
  allowed.length > 0
    ? [...new Set(options)].filter(
        (option): option is string =>
          option !== undefined && option.trim() !== '' && !allowed.includes(option)
      )
    : [];

const inMenu = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('[data-condition-menu]') !== null;

interface BodyProps
  extends Omit<ConditionEditorProps, 'unusedInputs' | 'fieldOf' | 'changedAriaLabel'> {
  /** The input the condition changed to, which commits as a change of input. */
  changedTo: string | undefined;
  inputs: readonly { id: string; name: string }[];
  canChange: boolean;
  onPickInput: (columnId: string) => void;
}

const ConditionEditorBody: React.FC<BodyProps> = ({
  target,
  part,
  opens,
  field,
  adds,
  column,
  ariaLabel,
  changedTo,
  inputs,
  canChange,
  onPickInput,
  producer,
  onCommit,
  onChangeInput,
  onCancel,
  onRemove,
  onEditExpression,
  refusal,
  container,
  labels,
  dataTestId,
}) => {
  const id = useId();
  const problemId = `${id}-problem`;
  const refusalId = `${id}-refusal`;
  const [root, setRoot] = useState<HTMLSpanElement | null>(null);
  const [open, setOpen] = useState<OpenMenu | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const keepFocusRef = useRef(false);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const byKeyRef = useRef(false);
  const listOpenedWithRef = useRef('');
  const listEscapedRef = useRef(false);
  const committedRef = useRef<string | null>(null);
  const draft = useShapeDraft(field, '', adds, target.index);
  const { picker, shape, allowedValues, problem } = draft;
  const describedBy =
    [problem && problemId, refusal && refusalId].filter(Boolean).join(' ') || undefined;
  const choices = allowedValues.length > 0;
  const operatorLabel = picker?.operators.find(({ place }) => place === picker.operator)?.label;
  const offersOperators = picker !== null && picker.operators.length > 1;

  const controlsOf = (kind: string): HTMLElement[] =>
    root ? [...root.querySelectorAll<HTMLElement>(`[data-cell-control="${kind}"]`)] : [];
  const focusFirstEmpty = () => {
    const values = controlsOf('value');
    const empty = values.find((control) =>
      control instanceof HTMLInputElement
        ? control.value.trim() === ''
        : control.hasAttribute('data-empty')
    );
    (empty ?? values[0])?.focus();
  };

  const settle = (preview: DraftPreview, move: CellCommitMove, refocus: boolean): boolean => {
    if (preview.problem) {
      setFocusRequest((count) => count + 1);
      return false;
    }
    const serialized = JSON.stringify(preview.commit);
    if (serialized === committedRef.current) return true;
    const taken =
      changedTo === undefined
        ? onCommit(preview.commit, move, refocus)
        : onChangeInput(changedTo, preview.commit, move, refocus);
    if (taken) {
      committedRef.current = serialized;
      listOpenedWithRef.current = serialized;
    } else {
      committedRef.current = null;
    }
    return taken;
  };
  const apply = (move: CellCommitMove, refocus: boolean): boolean =>
    settle({ commit: draft.current, problem }, move, refocus);
  const latestRef = useRef(apply);
  latestRef.current = apply;
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new request is the signal; the focus reads the DOM
  useEffect(() => {
    if (focusRequest > 0) focusFirstEmpty();
  }, [focusRequest]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the entry applies once, when the group mounts
  useLayoutEffect(() => {
    if (!root) return;
    const [nameButton] = controlsOf('name');
    const [operatorButton] = controlsOf('operator');
    const values = controlsOf('value');
    const entryAt = (index: number) => {
      const control = values[index] ?? values[0];
      const named = control?.dataset.valueMenu;
      const menu: OpenMenu | undefined = named === 'value' || named === 'list' ? named : undefined;
      return { control, menu: opens ? menu : undefined };
    };
    const entry =
      part.kind === 'name'
        ? { control: nameButton, menu: opens ? ('name' as const) : undefined }
        : part.kind === 'operator' && operatorButton
          ? { control: operatorButton, menu: opens ? ('operator' as const) : undefined }
          : entryAt(part.kind === 'value' ? part.index : 0);
    const control = entry.control ?? operatorButton ?? nameButton;
    control?.focus();
    if (entry.control && entry.menu) {
      if (entry.menu === 'list') listOpenedWithRef.current = JSON.stringify(draft.current);
      setOpen(entry.menu);
    }
  }, [root]);

  useEffect(() => {
    if (!root) return;
    const document = root.ownerDocument;
    const swallow = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    const swallowClick = (event: Event) => {
      swallow(event);
      stopSwallowing();
    };
    let releaseTimer: ReturnType<typeof setTimeout> | undefined;
    const stopSwallowing = () => {
      clearTimeout(releaseTimer);
      document.removeEventListener('mousedown', swallow, true);
      document.removeEventListener('click', swallowClick, true);
      document.removeEventListener('pointerup', releaseAfterClick, true);
      document.removeEventListener('pointercancel', stopSwallowing, true);
    };
    // A press that ends without a click, such as a touch that scrolls, would leave the next keyboard click swallowed.
    const releaseAfterClick = () => {
      releaseTimer = setTimeout(stopSwallowing);
    };
    const onPointerDown = (event: PointerEvent) => {
      stopSwallowing();
      const path = event.composedPath();
      if (path.includes(root) || path.some((node) => inMenu(node))) return;
      if (latestRef.current('none', true)) return;
      swallow(event);
      document.addEventListener('mousedown', swallow, true);
      document.addEventListener('click', swallowClick, true);
      document.addEventListener('pointerup', releaseAfterClick, true);
      document.addEventListener('pointercancel', stopSwallowing, true);
    };
    const onDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event)) return;
      if (hasLostFocus(root)) onCancelRef.current();
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onDocumentKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onDocumentKeyDown);
      stopSwallowing();
    };
  }, [root]);

  const menu = (kind: OpenMenu) => ({
    open: open === kind,
    onOpenChange: (next: boolean) => {
      if (next) {
        keepFocusRef.current = false;
        byKeyRef.current = false;
      }
      setOpen((current) => (next ? kind : current === kind ? null : current));
    },
  });
  const onCloseAutoFocus = (event: Event) => {
    const returnTo = returnFocusRef.current;
    returnFocusRef.current = null;
    if (keepFocusRef.current) {
      keepFocusRef.current = false;
      event.preventDefault();
    } else if (returnTo?.isConnected) {
      event.preventDefault();
      returnTo.focus();
    }
  };
  const modality = {
    onKeyDownCapture: () => {
      byKeyRef.current = true;
    },
    onPointerDownCapture: () => {
      byKeyRef.current = false;
    },
    onPointerMoveCapture: () => {
      byKeyRef.current = false;
    },
  };
  const choose = (action: () => void) => () => {
    keepFocusRef.current = true;
    action();
  };
  const [openedWith] = useState(() => JSON.stringify(draft.current));
  const editExpression = () => onEditExpression(JSON.stringify(draft.current) !== openedWith);
  // A list operator picked on a value that is not a list opens the checklist, so values can be ticked. It applies when it closes.
  const opensChecklistOnPick = (place: number): boolean =>
    picker?.operators.find((option) => option.place === place)?.shape === 'list' &&
    shape !== 'list';
  const pickOperator = (value: string) => {
    const place = Number(value);
    keepFocusRef.current = true;
    if (opensChecklistOnPick(place)) {
      listOpenedWithRef.current = JSON.stringify(draft.current);
      listEscapedRef.current = false;
      draft.changeOperator(place);
      setOpen('list');
      return;
    }
    draft.changeOperator(place);
    const preview = draft.withOperator(place);
    keepFocusRef.current = settle(preview, 'none', true) || preview.problem !== null;
  };
  const pickValue = (text: string) => {
    draft.setText(text);
    keepFocusRef.current = settle(draft.withText(text), 'none', true);
  };
  const toggleList = (next: boolean) => {
    if (next) {
      keepFocusRef.current = false;
      listEscapedRef.current = false;
      listOpenedWithRef.current = JSON.stringify(draft.current);
      setOpen('list');
      return;
    }
    setOpen((current) => (current === 'list' ? null : current));
    const escaped = listEscapedRef.current;
    listEscapedRef.current = false;
    if (!escaped && JSON.stringify(draft.current) !== listOpenedWithRef.current) {
      keepFocusRef.current = apply('none', true);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (inMenu(event.target) || !root) return;
    if (event.key === 'Escape' && !isComposing(event)) {
      event.preventDefault();
      event.stopPropagation();
      onCancel();
      return;
    }
    if (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp') && offersOperators) {
      event.preventDefault();
      event.stopPropagation();
      const [operatorButton] = controlsOf('operator');
      const focused = event.target instanceof HTMLElement ? event.target : null;
      returnFocusRef.current = focused === operatorButton ? null : focused;
      keepFocusRef.current = false;
      setOpen('operator');
      return;
    }
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
    const controls = [...root.querySelectorAll<HTMLElement>('[data-cell-control]')];
    if (controls.length === 0) return;
    const at = controls.findIndex(
      (control) => event.target instanceof Node && control.contains(event.target)
    );
    const step = event.shiftKey ? -1 : 1;
    const next = at < 0 ? (event.shiftKey ? controls.length - 1 : 0) : at + step;
    event.preventDefault();
    event.stopPropagation();
    controls[(next + controls.length) % controls.length]?.focus();
  };
  const onFieldKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Enter' || isComposing(event)) return;
    event.preventDefault();
    apply('none', true);
  };
  const onBlur = (event: React.FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget;
    if (!(next instanceof Element) || root?.contains(next) || inMenu(next)) return;
    if (container()?.contains(next)) return;
    apply('none', false);
  };

  const textField = (
    text: string,
    onChange: (next: string) => void,
    name: string,
    testId: string,
    invalid: boolean
  ) => (
    <Input
      aria-label={name}
      aria-invalid={invalid || refusal !== null}
      aria-describedby={invalid || refusal ? describedBy : undefined}
      aria-keyshortcuts={offersOperators ? SHORTCUTS : undefined}
      className={CONDITION_EDITOR_FIELD_CLASS}
      style={fieldStyleOf(text)}
      data-cell-control="value"
      data-testid={testId}
      value={text}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => onChange(event.currentTarget.value)}
      onKeyDown={onFieldKeyDown}
    />
  );

  const nameEntries = nameMenuEntriesOf({
    unused: inputs,
    canChange,
    producer,
    labels,
  });
  const nameMenu = (
    <DropdownMenu modal={false} {...menu('name')}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={CONDITION_EDITOR_BUTTON_KIND_CLASS.name}
          aria-label={labels.conditionInput(column)}
          data-cell-control="name"
          data-testid={`${dataTestId}-input`}
        >
          {column}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        container={root}
        className={POPOVER_SURFACE_CLASS}
        data-condition-menu=""
        onCloseAutoFocus={onCloseAutoFocus}
        {...modality}
      >
        {nameEntries.map((entry, index) => {
          switch (entry.kind) {
            case 'decision':
              return (
                <DropdownMenuItem
                  key={index}
                  onSelect={choose(() => producer?.onOpen(byKeyRef.current))}
                >
                  {entry.text}
                </DropdownMenuItem>
              );
            case 'label':
              return <DropdownMenuLabel key={index}>{entry.text}</DropdownMenuLabel>;
            case 'input':
              return (
                <DropdownMenuItem key={index} onSelect={() => onPickInput(entry.columnId)}>
                  {entry.name}
                </DropdownMenuItem>
              );
            case 'separator':
              return <DropdownMenuSeparator key={index} />;
            case 'remove':
              return (
                <DropdownMenuItem
                  key={index}
                  className={DESTRUCTIVE_MENU_ITEM_CLASS}
                  onSelect={choose(onRemove)}
                >
                  {entry.text}
                </DropdownMenuItem>
              );
          }
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  // The expression editor opens on the original input, so a staged input change has no Edit expression.
  const operatorEntries = picker
    ? operatorMenuEntriesOf({
        operators: picker.operators,
        current: picker.operator,
        labels,
      }).filter((entry) => changedTo === undefined || entry.kind === 'operator')
    : [];
  const operatorControl = picker && (
    <DropdownMenu modal={false} {...menu('operator')}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={CONDITION_EDITOR_BUTTON_KIND_CLASS.operator}
          aria-label={labels.operatorIs(operatorLabel ?? '')}
          aria-keyshortcuts={offersOperators ? SHORTCUTS : undefined}
          data-cell-control="operator"
          data-testid={`${dataTestId}-operator`}
        >
          {operatorLabel}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        container={root}
        className={POPOVER_SURFACE_CLASS}
        data-condition-menu=""
        onCloseAutoFocus={onCloseAutoFocus}
        {...modality}
      >
        <DropdownMenuRadioGroup value={String(picker?.operator)} onValueChange={pickOperator}>
          {operatorEntries.map((entry) =>
            entry.kind === 'operator' ? (
              <DropdownMenuRadioItem
                key={entry.place}
                value={String(entry.place)}
                className={POLICY_ITEM_CLASS}
              >
                {entry.checked && (
                  <span aria-hidden className={POLICY_CHECK_CLASS}>
                    <Check />
                  </span>
                )}
                {entry.label}
              </DropdownMenuRadioItem>
            ) : null
          )}
        </DropdownMenuRadioGroup>
        {operatorEntries.map((entry, index) =>
          entry.kind === 'separator' ? (
            <DropdownMenuSeparator key={index} />
          ) : entry.kind === 'expression' ? (
            <DropdownMenuItem key={index} onSelect={choose(editExpression)}>
              {entry.text}
            </DropdownMenuItem>
          ) : null
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const valueButton = (kind: 'value' | 'list', text: string, testId: string) => (
    <button
      type="button"
      className={CONDITION_EDITOR_BUTTON_KIND_CLASS.value}
      aria-label={labels.conditionValue}
      aria-keyshortcuts={offersOperators ? SHORTCUTS : undefined}
      aria-invalid={problem !== null || refusal !== null}
      aria-describedby={describedBy}
      data-cell-control="value"
      data-value-menu={kind}
      data-empty={text === '' ? '' : undefined}
      data-testid={testId}
    >
      {text === '' ? labels.setValue : text}
    </button>
  );

  const allowedList = [...new Set(allowedValues)];
  const outside = outsideAllowed(allowedValues, [draft.heldValueAt(target.index), draft.text]);
  const choiceMenu = (
    <DropdownMenu modal={false} {...menu('value')}>
      <DropdownMenuTrigger asChild>
        {valueButton('value', draft.text, `${dataTestId}-value`)}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        container={root}
        className={POPOVER_SURFACE_CLASS}
        data-condition-menu=""
        onCloseAutoFocus={onCloseAutoFocus}
        {...modality}
      >
        <DropdownMenuRadioGroup
          value={[...allowedList, ...outside].includes(draft.text) ? draft.text : ''}
          onValueChange={pickValue}
        >
          {[...allowedList, ...outside].map((value, index) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              className={POLICY_ITEM_CLASS}
              aria-describedby={index >= allowedList.length ? `${id}-not-allowed` : undefined}
            >
              {value === draft.text && (
                <span aria-hidden className={POLICY_CHECK_CLASS}>
                  <Check />
                </span>
              )}
              {value}
              {index >= allowedList.length && <MarkGlyph tone="error" />}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {outside.length > 0 && (
          <span id={`${id}-not-allowed`} hidden>
            {labels.notAllowed}
          </span>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const heldFocus = draft.heldList[target.index];
  const listFocus =
    heldFocus !== undefined && draft.listed.includes(heldFocus)
      ? heldFocus
      : (draft.checked[0] ?? draft.listed[0]);
  const listMenu = (
    <Popover open={open === 'list'} onOpenChange={toggleList}>
      <PopoverTrigger asChild>
        {valueButton('list', draft.checked.join(', '), `${dataTestId}-list`)}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        container={root}
        className={CONDITION_EDITOR_LIST_CLASS}
        aria-label={column}
        data-condition-menu=""
        onEscapeKeyDown={() => {
          listEscapedRef.current = true;
        }}
        onCloseAutoFocus={onCloseAutoFocus}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || isComposing(event)) return;
          event.preventDefault();
          setOpen((current) => (current === 'list' ? null : current));
          keepFocusRef.current = apply('none', true);
        }}
      >
        <ValueChecklist
          listed={draft.listed}
          checked={draft.checked}
          notAllowed={outsideAllowed(allowedValues, draft.listed)}
          notAllowedLabel={labels.notAllowed}
          onToggle={draft.toggle}
          locked={draft.lastChecked}
          onAdd={choices ? undefined : draft.add}
          adding={draft.adding}
          onAddingChange={draft.setAdding}
          addLabel={labels.addValue}
          focused={listFocus}
          focusRef={() => undefined}
          label={column}
          describedBy={describedBy}
          keyShortcuts={undefined}
          dataTestId={dataTestId}
        />
      </PopoverContent>
    </Popover>
  );

  const missing = problem === 'missingEnd';
  const values = (() => {
    switch (shape) {
      case 'valueless':
        return null;
      case 'range':
        return (
          <>
            {textField(
              draft.text,
              (next) => draft.setRange(next, draft.high, draft.ends),
              labels.rangeLow,
              `${dataTestId}-low`,
              missing && draft.text.trim() === ''
            )}{' '}
            <span className={CONDITION_EDITOR_WORD_CLASS}>{labels.rangeAnd}</span>{' '}
            {textField(
              draft.high,
              (next) => draft.setRange(draft.text, next, draft.ends),
              labels.rangeHigh,
              `${dataTestId}-high`,
              missing && draft.high.trim() === ''
            )}
          </>
        );
      case 'list':
        return listMenu;
      default:
        return choices
          ? choiceMenu
          : textField(
              draft.text,
              draft.setText,
              labels.conditionValue,
              dataTestId,
              problem !== null
            );
    }
  })();

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is a block, and this group stands inline in a sentence
    <span
      ref={setRoot}
      role="group"
      aria-label={ariaLabel}
      className={CONDITION_EDITOR_CLASS}
      data-condition-editor={target.columnId}
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      {nameMenu} {operatorControl}
      {values && <> {values}</>}
      <ConditionCellBar
        anchor={root}
        container={container}
        ends={shape === 'range' ? draft.ends : undefined}
        onEndsChange={(ends) => draft.setRange(draft.text, draft.high, ends)}
        problem={problem}
        problemId={problemId}
        refusalId={refusalId}
        refusal={refusal}
        onCancel={onCancel}
        labels={labels}
        dataTestId={dataTestId}
      />
    </span>
  );
};

/** A condition being edited, drawn as controls in its sentence. A complete pick, Enter, or a press or focus outside applies it. Escape cancels. */
export const ConditionEditor: React.FC<ConditionEditorProps> = ({
  unusedInputs,
  fieldOf,
  changedAriaLabel,
  ...props
}) => {
  const [changed, setChanged] = useState<ChangedInput | null>(null);
  const originalId = props.target.columnId;
  const pickInput = (columnId: string) => {
    if (columnId === originalId) {
      setChanged(null);
      return;
    }
    const name = [...unusedInputs, { id: originalId, name: props.column }].find(
      (input) => input.id === columnId
    )?.name;
    const field = fieldOf?.(columnId);
    if (name !== undefined && field?.kind === 'condition')
      setChanged({ id: columnId, name, field });
  };
  return (
    <ConditionEditorBody
      key={changed?.id ?? originalId}
      {...props}
      {...(changed
        ? {
            part: { kind: 'value', index: 0 } as const,
            opens: false,
            field: changed.field,
            adds: true,
            column: changed.name,
            ariaLabel: changedAriaLabel(changed.name),
            producer: undefined,
          }
        : {})}
      changedTo={changed?.id}
      inputs={
        changed
          ? [
              ...unusedInputs.filter((input) => input.id !== changed.id),
              { id: originalId, name: props.column },
            ]
          : unusedInputs
      }
      canChange={fieldOf !== undefined}
      onPickInput={pickInput}
    />
  );
};
