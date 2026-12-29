import { useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useCallback, useContext, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useIsomorphicLayoutEffect } from '../../hooks/useIsomorphicLayoutEffect';
import { cx } from '../../utils/CssUtil';
import { useBaseCanvasModeOr } from '../BaseCanvas';
import { useInlineLabelEditing } from '../BaseNode/useInlineLabelEditing';
import { useRecordNodeLabelOverflow } from '../BaseNode/useRecordNodeLabelOverflow';
import {
  LABEL_HALO,
  useEditorRef,
  useFocusBackOnClose,
  useLabelEditorRegistration,
} from '../shared/labelEditing';
import { NodeShellContext } from './BpmnNodeOverlay';
import { ELEMENT_FOREGROUND } from './bpmn.elementState';
import { useBpmnActions, useBpmnStrings } from './bpmn.model';

const LABEL_PLACEMENT = {
  // 4px each side, as BPMN's own task label, so a short name stays on one line.
  inside: 'flex w-full flex-1 items-center justify-center px-1 text-center',
  below:
    'absolute top-full left-1/2 z-10 mt-1 flex w-20 -translate-x-1/2 justify-center text-center',
  above:
    'absolute bottom-full left-1/2 z-10 mb-1 flex w-20 -translate-x-1/2 justify-center text-center',
  left: 'absolute top-1/2 right-full z-10 mr-1 flex w-20 -translate-y-1/2 justify-end text-right',
  right: 'absolute top-1/2 left-full z-10 ml-1 flex w-20 -translate-y-1/2 justify-start text-left',
  top: 'absolute inset-x-8 top-2 flex justify-center text-center',
  'top-left': 'absolute top-1.5 left-3 text-left',
  annotation: 'flex h-full w-full items-center pl-4 text-left',
  header: 'flex h-full w-full items-center justify-center [writing-mode:vertical-rl] rotate-180',
  'header-top': 'flex h-full w-full items-center justify-center overflow-hidden px-2',
  center: 'flex h-full w-full items-center justify-center px-2 text-center',
} as const;

const OUTSIDE_PLACEMENTS: ReadonlySet<string> = new Set(['below', 'above', 'left', 'right']);
/**
 * BPMN label built on apollo's `useInlineLabelEditing`. `NodeLabel` itself only lays out as
 * "beside the icon" or "below at 150% of the node's width", neither of which fits a 100x80 task
 * or a 36px event, so the hook is the reusable part.
 */
export const BpmnLabel = memo(function BpmnLabel({
  nodeId,
  label = '',
  placement,
  selected,
  dragging,
  unclamped = false,
  placeholder,
}: {
  nodeId: string;
  label?: string;
  placement: keyof typeof LABEL_PLACEMENT;
  selected?: boolean;
  dragging?: boolean;
  /** Wraps the whole label instead of cutting it off at three lines. */
  unclamped?: boolean;
  /** Shown muted in place of an empty label on an editable canvas. */
  placeholder?: string;
}) {
  const { rename } = useBpmnActions();
  const strings = useBpmnStrings();
  const readonly = useBaseCanvasModeOr('design') !== 'design';
  const onChange = useCallback(
    (values: { label: string }) => rename(nodeId, values.label),
    [nodeId, rename]
  );
  const outside = OUTSIDE_PLACEMENTS.has(placement);
  const { overlayElement, setLabelEditing } = useContext(NodeShellContext);
  const lifted = outside && overlayElement !== undefined;
  const edit = useInlineLabelEditing({
    label,
    subLabel: '',
    selected,
    dragging,
    readonly,
    onChange,
  });
  const { isEditing, startEditing, labelInputRef } = edit;
  // A layout effect, so the node's controls go in the frame the editor appears.
  useIsomorphicLayoutEffect(() => {
    if (!isEditing) return;
    setLabelEditing?.(true);
    return () => setLabelEditing?.(false);
  }, [isEditing, setLabelEditing]);
  useLabelEditorRegistration(nodeId, () => {
    if (readonly || !selected) return false;
    // A start during an edit keeps the draft.
    if (!isEditing) startEditing(labelInputRef);
    return true;
  });
  const store = useStoreApi();
  const markClose = useFocusBackOnClose(isEditing, () =>
    store
      .getState()
      .domNode?.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(nodeId)}"]`)
  );
  const editorRef = useEditorRef(labelInputRef);

  // The hook skips the save when focus moves to its sub-label input, and with none mounted it
  // reads focus leaving for nowhere as that case. Name the document so the blur commits.
  const { handleBlur } = edit;
  const onBlur = useCallback(
    (event: React.FocusEvent<HTMLTextAreaElement>) =>
      handleBlur(
        event.relatedTarget
          ? event
          : { ...event, relatedTarget: event.currentTarget.ownerDocument.body }
      ),
    [handleBlur]
  );
  const showPlaceholder = !label && !!placeholder && !readonly;
  // The in-node label sits where the label is drawn, lifted or not, so its size keeps the label
  // inside a fit to screen.
  const labelRef = useRef<HTMLDivElement>(null);
  useRecordNodeLabelOverflow(labelRef, placement);

  const editor = (
    <textarea
      ref={editorRef}
      value={edit.localLabel}
      rows={1}
      aria-label={strings.editLabel}
      onChange={(event) => edit.setLocalLabel(event.target.value)}
      onKeyDown={(event) => {
        markClose(event);
        edit.handleKeyDown(event);
      }}
      onBlur={onBlur}
      // Selecting a word must not reach a host's node double-click.
      onDoubleClick={(event) => event.stopPropagation()}
      // A host's node menu stays closed during an edit; the browser's own still opens.
      onContextMenu={(event) => event.stopPropagation()}
      className="nodrag nopan nowheel pointer-events-auto field-sizing-content max-w-full resize-none rounded-sm border-none bg-transparent px-1 font-[inherit] text-xs leading-4 font-normal text-foreground [text-align:inherit] outline-1 outline-dashed outline-border-de-emp"
    />
  );
  const textClassName = cx(
    'text-xs leading-4 font-normal',
    showPlaceholder ? 'text-foreground-muted' : ELEMENT_FOREGROUND,
    placement === 'header' || placement === 'header-top'
      ? 'whitespace-nowrap'
      : unclamped
        ? 'whitespace-pre-wrap wrap-break-word'
        : 'line-clamp-3 wrap-break-word',
    // An empty label still needs somewhere to double-click to add one.
    !label && !showPlaceholder && !readonly && 'min-h-4 min-w-12'
  );
  const text = showPlaceholder ? placeholder : label;
  const textStyle = outside ? LABEL_HALO : undefined;

  if (!lifted) {
    return (
      <div ref={labelRef} data-node-part="label" className={LABEL_PLACEMENT[placement]}>
        {edit.isEditing ? (
          editor
        ) : (
          <div
            onDoubleClick={readonly ? undefined : edit.handleDoubleClick(edit.labelInputRef)}
            className={textClassName}
            style={textStyle}
          >
            {text}
          </div>
        )}
      </div>
    );
  }

  // The label in the node stays the one to click, drag and double-click, unseen; what is read
  // and typed into is drawn in the overlay, above any flow that crosses it.
  return (
    <>
      <div ref={labelRef} data-node-part="label" className={LABEL_PLACEMENT[placement]}>
        <div
          onDoubleClick={readonly ? undefined : edit.handleDoubleClick(edit.labelInputRef)}
          className={cx(textClassName, 'opacity-0')}
        >
          {text}
        </div>
      </div>
      {overlayElement &&
        createPortal(
          <div
            data-bpmn-label-overlay={nodeId}
            aria-hidden={edit.isEditing ? undefined : true}
            className={LABEL_PLACEMENT[placement]}
          >
            {edit.isEditing ? (
              editor
            ) : (
              <div className={textClassName} style={textStyle}>
                {text}
              </div>
            )}
          </div>,
          overlayElement
        )}
    </>
  );
});
