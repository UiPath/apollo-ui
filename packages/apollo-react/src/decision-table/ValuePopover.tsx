import { Braces } from 'lucide-react';
import type React from 'react';
import { forwardRef, useId, useImperativeHandle, useRef, useState } from 'react';
import { ExpressionEditorFrame, type ExpressionEditorFrameProps } from './ExpressionEditorFrame';
import { activeElementOf, isComposing } from './gridEvents';
import type { CellCommitMove, GridCellEditorContext } from './gridTypes';
import { PopoverFooter, type PopoverFooterLabels, type PopoverFooterLink } from './PopoverFooter';
import { PopoverHeader } from './PopoverHeader';
import { POPOVER_CLASS, POPOVER_ERROR_CLASS } from './sentenceStyles';
import { type DraftProblemLabels, useShapeDraft } from './useShapeDraft';
import { ValueFields, type ValueFieldsLabels } from './ValueFields';
import type {
  CommitRefusal,
  ExpressionEditorProps,
  ValueCommit,
  ValueFieldData,
} from './valueTypes';

/** The popover's strings. */
export interface ValuePopoverLabels
  extends PopoverFooterLabels,
    ValueFieldsLabels,
    DraftProblemLabels {
  /** @deprecated Unused: a condition's operator is edited in its sentence. */
  operator?: string;
  editExpression: string;
  clear: string;
}

/** What the popover's overlay asks of it. */
export interface ValuePopoverHandle {
  /** Applies the draft in place, as Apply does. */
  apply: () => void;
}

export interface ValuePopoverProps
  extends Pick<ExpressionEditorProps, 'target' | 'value' | 'ariaLabel'>,
    Pick<GridCellEditorContext, 'onCancel'> {
  column: string;
  /** The column type's glyph, before its name. */
  icon: React.ReactNode;
  field: ValueFieldData<number>;
  /** Whether the condition is one the rule does not have yet, which needs a value to apply. */
  adds: boolean;
  /** Starts in the expression editor on the condition's expression, as if Edit expression was pressed. */
  opensAsExpression?: boolean;
  /** Whether the inline fields changed before the expression opened, so the expression applies as shown even unedited. */
  fieldsChanged?: boolean;
  /** `refocus` when focus was inside the popover, so an in-place commit returns it to the value. */
  onCommit: (commit: ValueCommit<number>, move: CellCommitMove, refocus: boolean) => void;
  /** @deprecated Never called: a condition's operator is edited in its sentence. */
  onOperatorChange?: (place: number) => void;
  /** Empties an outcome; undefined for a condition or an empty outcome. */
  onClear: (() => void) | undefined;
  /** The host's expression editor, which Edit expression swaps in for the fields on the whole condition; without it the popover's own text field. */
  renderEditor: ExpressionEditorFrameProps['renderEditor'];
  labels: ValuePopoverLabels;
  producer?: { label: string; onOpen: (byKey: boolean) => void } | undefined;
  /** The host's refusal of the last commit, announced as it shows. */
  refusal: CommitRefusal | null;
  /** The text field's testid; derived ids: `-expression`, `-clear` and the footer's. */
  dataTestId: string;
}

/** The footer's links: Edit expression while the popover's own fields show, and an outcome's Clear. */
const footerLinks = (
  editExpression: (() => void) | undefined,
  onClear: (() => void) | undefined,
  producer: ValuePopoverProps['producer'],
  labels: ValuePopoverLabels,
  dataTestId: string
): PopoverFooterLink[] => [
  ...(editExpression
    ? [
        {
          label: labels.editExpression,
          icon: <Braces aria-hidden />,
          onClick: editExpression,
          dataTestId: `${dataTestId}-expression`,
        },
      ]
    : []),
  ...(onClear
    ? [{ label: labels.clear, onClick: onClear, dataTestId: `${dataTestId}-clear` }]
    : []),
  ...(producer
    ? [
        {
          label: producer.label,
          onClick: (event: React.MouseEvent) => producer.onOpen(event.detail === 0),
          dataTestId: `${dataTestId}-producer`,
        },
      ]
    : []),
];

/** The editor of an outcome or an expression. Enter applies and moves down. Apply or a press outside applies in place. A condition's expression applied unchanged commits the condition as it opened. */
export const ValuePopover = forwardRef<ValuePopoverHandle, ValuePopoverProps>(
  (
    {
      target,
      value,
      ariaLabel,
      column,
      icon,
      field,
      adds,
      opensAsExpression = false,
      fieldsChanged = false,
      onCommit,
      onCancel,
      onClear,
      producer,
      renderEditor,
      labels,
      refusal,
      dataTestId,
    },
    ref
  ) => {
    const id = useId();
    const problemId = `${id}-problem`;
    const refusalId = `${id}-refusal`;
    const [root, setRoot] = useState<HTMLDivElement | null>(null);
    const openedExpression =
      opensAsExpression && field.kind === 'condition' ? field.expression : null;
    const [draft, setDraft] = useState(openedExpression ?? value);
    const [seed, setSeed] = useState<string | null>(openedExpression);
    const draftRef = useRef(openedExpression ?? value);
    const seedRef = useRef<string | null>(openedExpression);
    const shapeDraft = useShapeDraft(field, value, adds);
    const { current, problem } = shapeDraft;
    const expression = seed !== null;
    const changeDraft = (next: string) => {
      draftRef.current = next;
      setDraft(next);
    };
    const settling = (): ValueCommit<number> | null => {
      const text = draftRef.current;
      const seed = seedRef.current;
      if ((seed !== null && text !== seed) || fieldsChanged) return { kind: 'expression', text };
      return problem === null ? current : null;
    };

    const focusInside = (): boolean => root?.contains(activeElementOf(root)) ?? false;
    const commit = (next: ValueCommit<number>, move: CellCommitMove, refocus = focusInside()) => {
      onCommit(next, move, refocus);
    };
    const settle = (move: CellCommitMove) => {
      const next = settling();
      if (next) commit(next, move);
    };
    useImperativeHandle(ref, () => ({
      apply: () => settle('none'),
    }));
    const pick = (next: string) => {
      shapeDraft.setText(next);
      commit(shapeDraft.commitOf(next), 'none');
    };
    const onValueKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
      if (isComposing(event) || event.key !== 'Enter') return;
      event.preventDefault();
      settle('down');
    };
    const editExpression = () => {
      const opened = field.kind === 'condition' ? field.expression : shapeDraft.text;
      seedRef.current = opened;
      changeDraft(opened);
      setSeed(opened);
    };

    return (
      <div ref={setRoot} className={POPOVER_CLASS}>
        <PopoverHeader icon={icon} column={column} />
        {expression ? (
          <ExpressionEditorFrame
            renderEditor={renderEditor}
            target={target}
            value={draft}
            ariaLabel={ariaLabel}
            onChange={changeDraft}
            onApply={() => settle('down')}
            onCancel={onCancel}
            dataTestId={`${dataTestId}-expression-editor`}
          />
        ) : (
          <>
            <ValueFields
              draft={shapeDraft}
              index={target.index}
              column={column}
              ariaLabel={ariaLabel}
              onPick={pick}
              onValueKeyDown={onValueKeyDown}
              describedBy={
                [problem && problemId, refusal && refusalId].filter(Boolean).join(' ') || undefined
              }
              labels={labels}
              dataTestId={dataTestId}
            />
            {problem && (
              <span id={problemId} className={POPOVER_ERROR_CLASS}>
                {labels[problem]}
              </span>
            )}
          </>
        )}
        {refusal && (
          <span key={refusal.attempt} id={refusalId} role="alert" className={POPOVER_ERROR_CLASS}>
            {refusal.message}
          </span>
        )}
        <PopoverFooter
          links={footerLinks(
            expression || field.kind === 'condition' ? undefined : editExpression,
            onClear,
            producer,
            labels,
            dataTestId
          )}
          onCancel={onCancel}
          onApply={() => settle('none')}
          apply={
            expression
              ? {
                  kind: 'editor',
                  dimmed: draft === seed && !fieldsChanged && problem !== null,
                }
              : { kind: 'fields', disabled: problem !== null }
          }
          labels={labels}
          dataTestId={dataTestId}
        />
      </div>
    );
  }
);

ValuePopover.displayName = 'ValuePopover';
