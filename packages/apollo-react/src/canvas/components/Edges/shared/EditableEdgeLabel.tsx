import {
  EdgeLabelRenderer,
  useReactFlow,
  useStoreApi,
  ViewportPortal,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { cn } from '@uipath/apollo-wind';
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { useSafeLingui } from '../../../../i18n';
import { useInlineLabelEditing } from '../../BaseNode/useInlineLabelEditing';
import { CanvasTooltip } from '../../CanvasTooltip';
import {
  LABEL_HALO,
  useEditorRef,
  useFocusBackOnClose,
  useLabelEditorRegistration,
} from '../../shared/labelEditing';
import { clickEdgeLabel } from '../../shared/selection';
import type { Point } from './types';

/**
 * `origin` is the label center shown when the drag began, which can be ahead of the host's.
 * `pointerId` is the pointer that started it; any other is ignored until it ends.
 */
type Drag = { pointerId: number; start: Point; origin: Point; moved: boolean };
/**
 * Where the gesture is: `pressed` until it passes the drag threshold, `cancelled` once the edge is
 * deselected mid-gesture, which stays spent until its release.
 */
type DragPhase = 'idle' | 'pressed' | 'dragging' | 'cancelled';
/** Where the label was dropped, kept until the host moves the label point. */
type Dropped = { from: Point; at: Point };

// As BPMN labels its flows today: bare muted text, kept readable over the path by the label
// halo, in a box that only shows while the edge is selected. BPMN caps the padded text at 160px
// inside the box's 1.5px border, so this one box is capped 3px wider.
const LABEL_CLASS =
  'react-flow__edge-label nodrag nopan absolute top-0 left-0 max-w-[163px] wrap-break-word ' +
  'text-center pointer-events-auto cursor-pointer px-1 py-0.5 rounded-lg ' +
  'border-[1.5px] border-transparent text-xs/tight font-normal ' +
  'text-(--canvas-foreground-de-emp) duration-150 ease-out [translate:var(--edge-label-offset)] ' +
  'transition-[background-color,border-color,translate] motion-reduce:transition-[background-color,border-color]';
const LABEL_SET_CLASS = 'whitespace-pre-wrap';
// Nothing to read yet, so it recedes, on one line and without the halo.
const LABEL_UNSET_CLASS = 'whitespace-nowrap italic';
const LABEL_SELECTED_CLASS =
  'border-(--canvas-primary) bg-[color-mix(in_srgb,var(--canvas-primary),transparent_70%)]';
const LABEL_DRAGGING_CLASS = 'bg-[color-mix(in_srgb,var(--canvas-primary),transparent_85%)]';
const NO_OFFSET: Point = { x: 0, y: 0 };
const LABEL_DIMMED_CLASS = 'pointer-events-none opacity-30';
// Flow's label chip, with its text cut to one line until it is edited. The edge's color is its
// border; an unset label recedes as BPMN's does. Falls back to core color tokens for a host that
// doesn't import canvas/styles/variables.css.
const CHIP_CLASS =
  'react-flow__edge-label nodrag nopan absolute top-0 left-0 max-w-48 overflow-hidden text-ellipsis ' +
  'whitespace-nowrap pointer-events-auto cursor-default ' +
  'px-2 py-1 rounded text-xs font-medium border shadow-[0_1px_3px_0_rgba(0,0,0,0.1)] ' +
  'text-[var(--canvas-foreground,var(--color-foreground))] ' +
  'bg-[var(--canvas-background,var(--color-background))] [translate:var(--edge-label-offset)]';
const CHIP_UNSET_CLASS = 'italic text-(--canvas-foreground-de-emp)';
// A dragged label carries its offset in its position, so dropping the offset must not ease.
const LABEL_MOVED_CLASS = 'transition-[background-color,border-color]';

// Screen pixels a press must travel before it drags the label.
const DRAG_THRESHOLD_PX = 3;

const edgeElement = (flow: HTMLElement | null | undefined, edgeId: string) =>
  flow?.querySelector<SVGElement>(`.react-flow__edge[data-id="${CSS.escape(edgeId)}"]`);
/** xyflow listens on the focused edge for Escape to deselect it. */
const focusEdge = (flow: HTMLElement | null, edgeId: string) =>
  edgeElement(flow, edgeId)?.focus({ preventScroll: true });

export type EditableEdgeLabelStrings = {
  /** The editor's accessible name. */
  editLabel: string;
  /** Shown while a selected edge that can be renamed has no label. */
  edgeLabelPlaceholder: string;
};

/**
 * An edge label styled as BPMN's flow label or Flow's edge label, with what a host can opt into:
 * inline renaming on double-click or through `useCanvasLabelEditing`, a placeholder for an edge
 * with no label, and dragging the label off the path. Shared by Flow, BPMN and Case edges.
 */
export const EditableEdgeLabel = memo(function EditableEdgeLabel({
  edgeId,
  x,
  y,
  offset = NO_OFFSET,
  text = '',
  content,
  color,
  selected,
  zIndex,
  dimmed,
  className,
  onSizeChange,
  onRename,
  onMove,
  constrain,
  strings,
  variant = 'text',
  selectOnClick = true,
  onMouseEnter,
  onMouseLeave,
}: {
  edgeId: string;
  x: number;
  y: number;
  /** Eased away from `x`/`y`, for a spot that changes with selection rather than the path. */
  offset?: Point;
  text?: string;
  /** Shown in place of `text`, read-only, for a host's own label content. */
  content?: React.ReactNode;
  /**
   * `text` overrides the muted text color with it, for an edge a status colors; `chip` draws it as
   * the border.
   */
  color?: string;
  selected?: boolean;
  /**
   * For a canvas that stacks nodes and edges together. The label then leaves xyflow's label
   * layer, whose own z-index would cap it below a lifted edge, and takes this one.
   */
  zIndex?: number;
  /** Fades the label and takes it off the pointer. */
  dimmed?: boolean;
  /** Appended to the label's own classes. */
  className?: string;
  /** The label's size in flow units, whenever it changes, for laying out around it. */
  onSizeChange?: (size: { width: number; height: number }) => void;
  onRename?: (edgeId: string, label: string) => void;
  /** Called on drag end with the label's center in flow coordinates. */
  onMove?: (edgeId: string, position: Point) => void;
  /** Holds a dragged center in bounds, during the drag as well as at its end. */
  constrain?: (position: Point) => Point;
  /** In place of the canvas's translated copy, say from a host's own strings. */
  strings?: EditableEdgeLabelStrings;
  /** `text` is BPMN's haloed flow label, `chip` Flow's bordered edge label. */
  variant?: 'text' | 'chip';
  /** False leaves a click to the edge's own handler, as Flow does on a read-only canvas. */
  selectOnClick?: boolean;
  /** For an edge that tracks hover, so pointing at the label keeps the edge hovered. */
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}) {
  const { screenToFlowPosition } = useReactFlow();
  const store = useStoreApi();
  const { _ } = useSafeLingui();
  const editLabel = strings?.editLabel ?? _({ id: 'edge-label.edit-label', message: 'Edit label' });
  const placeholder =
    strings?.edgeLabelPlaceholder ?? _({ id: 'edge-label.add-label', message: 'Add label' });

  const onChange = useCallback(
    (values: { label: string }) => onRename?.(edgeId, values.label),
    [edgeId, onRename]
  );
  // Blur ends the edit, so deselecting the edge does not have to. Losing `onRename` mid-edit
  // (leaving design mode) cancels it, since there is nowhere left to store the draft.
  const edit = useInlineLabelEditing({
    label: text,
    subLabel: '',
    selected: true,
    readonly: !onRename,
    discardDraftOnReadonly: true,
    onChange,
  });
  const { startEditing, labelInputRef: inputRef } = edit;
  useLabelEditorRegistration(edgeId, () => {
    if (!onRename || !selected) return false;
    // A start during an edit keeps the draft.
    if (!edit.isEditing) startEditing(inputRef);
    return true;
  });
  const editorRef = useEditorRef(inputRef);
  const markClose = useFocusBackOnClose(edit.isEditing, () =>
    edgeElement(store.getState().domNode, edgeId)
  );
  // The hook reads focus leaving for nowhere as a move to its sub-label input, which is not
  // mounted here. Name the document so the blur commits.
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

  // An edit that ends with focus nowhere hands it back to the edge, so Escape still deselects.
  const wasEditing = useRef(false);
  useEffect(() => {
    const ended = wasEditing.current && !edit.isEditing;
    wasEditing.current = edit.isEditing;
    if (!ended || !selected) return;
    const { domNode } = store.getState();
    const active = domNode?.ownerDocument.activeElement;
    if (!active || active === domNode?.ownerDocument.body) focusEdge(domNode, edgeId);
  }, [edit.isEditing, selected, store, edgeId]);

  // The label sits outside the edge's own element, so a click selects the edge here. It also
  // takes focus to the edge, where xyflow listens for Escape to deselect. React still bubbles the
  // portalled click to the edge's own handler, which would select it again.
  const { isEditing, handleDoubleClick, labelInputRef } = edit;
  // The click a finished drag fires is not a selection: with the multi-selection key held, it
  // would take the edge out of the selection.
  const dragClick = useRef(false);
  const onClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      event.stopPropagation();
      if (dragClick.current) {
        dragClick.current = false;
        return;
      }
      // A click in the editor places the caret; taking focus to the edge would commit.
      if (isEditing) return;
      if (clickEdgeLabel(store, edgeId)) focusEdge(store.getState().domNode, edgeId);
    },
    [isEditing, store, edgeId]
  );

  // A label that can be renamed owns its double-click: it starts the edit, or while editing
  // selects a word instead of restarting from the stored text. Otherwise it reaches the host.
  const onDoubleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!onRename) return;
      if (isEditing) event.stopPropagation();
      else handleDoubleClick(labelInputRef)(event);
    },
    [onRename, isEditing, handleDoubleClick, labelInputRef]
  );

  // Measured, not guessed: a label wraps onto as many lines as its text and width need.
  // State, not a ref: switching layers remounts the label, and the observer must follow it.
  const [labelElement, setLabelElement] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!labelElement || !onSizeChange || typeof ResizeObserver === 'undefined') return;
    // Offsets are in the element's own px, which inside the viewport are flow units.
    const report = () =>
      onSizeChange({ width: labelElement.offsetWidth, height: labelElement.offsetHeight });
    report();
    const observer = new ResizeObserver(report);
    observer.observe(labelElement);
    return () => observer.disconnect();
  }, [labelElement, onSizeChange]);

  const drag = useRef<Drag | null>(null);
  const [dropped, setDropped] = useState<Dropped | null>(null);
  const [phase, setPhase] = useState<DragPhase>('idle');
  const dragging = phase === 'dragging';
  // The host moved the label, so the drop is spent: coming back to that point (an undo) must
  // not revive it.
  // Where the host puts the label, its offset included: its point alone stays put when a drop
  // lands on the midpoint, or an undo takes it back off.
  const placedX = x + offset.x;
  const placedY = y + offset.y;
  if (dropped && (dropped.from.x !== placedX || dropped.from.y !== placedY)) setDropped(null);
  // Moving stopped being available (leaving design mode), so nothing will store the drop.
  if (dropped && !onMove) setDropped(null);
  // Where it shows. The offset eases on its own, so a path moving under the label never lags.
  const shift = dropped ? NO_OFFSET : offset;
  const base = dropped?.at ?? { x, y };
  const at = { x: base.x + shift.x, y: base.y + shift.y };
  const draggable = !!onMove && !!selected && !edit.isEditing;
  // Deselected mid-gesture: the label goes back to where the drag began, and reselecting the
  // edge before the release cannot resume it.
  if ((phase === 'pressed' || dragging) && !draggable) {
    setPhase('cancelled');
    if (dragging) setDropped(null);
  }
  const unset = !text && content == null && !edit.isEditing;
  const chip = variant === 'chip';

  const positionFor = (event: React.PointerEvent, { start, origin }: Drag): Point => {
    const from = screenToFlowPosition(start, { snapToGrid: false });
    const to = screenToFlowPosition({ x: event.clientX, y: event.clientY }, { snapToGrid: false });
    const position = { x: origin.x + to.x - from.x, y: origin.y + to.y - from.y };
    return constrain ? constrain(position) : position;
  };

  const endDrag = () => {
    drag.current = null;
    setPhase('idle');
  };
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // A press always starts its own click, so one left over from a drag can't swallow it.
    dragClick.current = false;
    if (!draggable || event.button !== 0) return;
    // A second pointer leaves a live drag alone; a drag whose pointer is gone gives way.
    if (drag.current && event.currentTarget.hasPointerCapture?.(drag.current.pointerId)) return;
    drag.current = {
      pointerId: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      origin: at,
      moved: false,
    };
    setPhase('pressed');
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId || phase === 'cancelled') return;
    // A click's jitter is not a move, or it would pin the label off the path's midpoint.
    if (
      !drag.current.moved &&
      Math.hypot(event.clientX - drag.current.start.x, event.clientY - drag.current.start.y) <
        DRAG_THRESHOLD_PX
    )
      return;
    drag.current.moved = true;
    setPhase('dragging');
    setDropped({ from: { x: placedX, y: placedY }, at: positionFor(event, drag.current) });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    const ended = drag.current;
    endDrag();
    dragClick.current = !!ended?.moved;
    if (!ended?.moved || phase === 'cancelled' || !draggable) return;
    const position = positionFor(event, ended);
    setDropped({ from: { x: placedX, y: placedY }, at: position });
    onMove?.(edgeId, position);
  };

  const Layer = zIndex === undefined ? EdgeLabelRenderer : ViewportPortal;
  return (
    <Layer>
      <CanvasTooltip
        content={edit.isEditing ? undefined : text}
        smartTooltip
        delay
        disableHoverableContent
      >
        <div
          ref={setLabelElement}
          data-edge-label={edgeId}
          data-id={edgeId}
          data-placeholder={unset || undefined}
          data-dimmed={dimmed || undefined}
          data-dragging={dragging || undefined}
          className={cn(
            chip ? CHIP_CLASS : LABEL_CLASS,
            chip ? unset && CHIP_UNSET_CLASS : unset ? LABEL_UNSET_CLASS : LABEL_SET_CLASS,
            !chip && selected && LABEL_SELECTED_CLASS,
            dragging && LABEL_DRAGGING_CLASS,
            dropped && LABEL_MOVED_CLASS,
            // Grab while it can be dragged, else the pointer of a click that selects. The text
            // cursor belongs to the textarea alone.
            draggable && (dragging ? 'cursor-grabbing' : 'cursor-grab'),
            edit.isEditing && 'cursor-default',
            dimmed && LABEL_DIMMED_CLASS,
            className
          )}
          style={
            {
              transform: `translate(-50%, -50%) translate(${base.x}px, ${base.y}px)`,
              '--edge-label-offset': `${shift.x}px ${shift.y}px`,
              ...(unset || chip ? undefined : LABEL_HALO),
              color: chip ? undefined : color,
              borderColor: chip ? color : undefined,
              zIndex,
            } as React.CSSProperties
          }
          onClick={selectOnClick ? onClick : undefined}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
          onDoubleClick={onDoubleClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={(event) => {
            if (drag.current?.pointerId !== event.pointerId) return;
            endDrag();
            setDropped(null);
          }}
          // The pointer went where its release never reached the label, such as out of the
          // window: the drag ends where it was last shown, so the label never stays mid-drag.
          onLostPointerCapture={(event) => {
            if (drag.current?.pointerId !== event.pointerId) return;
            const ended = drag.current;
            endDrag();
            if (ended.moved && draggable && dropped) onMove?.(edgeId, dropped.at);
          }}
        >
          {edit.isEditing ? (
            <textarea
              ref={editorRef}
              value={edit.localLabel}
              rows={1}
              aria-label={editLabel}
              onChange={(event) => edit.setLocalLabel(event.target.value)}
              onKeyDown={(event) => {
                markClose(event);
                edit.handleKeyDown(event);
              }}
              onBlur={onBlur}
              // A host's edge menu stays closed during an edit; the browser's own still opens.
              onContextMenu={(event) => event.stopPropagation()}
              className="nowheel field-sizing-content block max-w-full min-w-8 resize-none border-none bg-transparent p-0 font-[inherit] text-inherit [text-align:inherit] outline-none"
            />
          ) : (
            (content ?? (text || placeholder))
          )}
        </div>
      </CanvasTooltip>
    </Layer>
  );
});
