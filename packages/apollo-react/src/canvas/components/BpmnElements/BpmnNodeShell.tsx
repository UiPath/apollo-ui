import {
  type OnResize,
  type OnResizeEnd,
  type OnResizeStart,
  Position,
  type ReactFlowState,
  type ResizeParams,
  type ShouldResize,
  useStore,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { cx } from '../../utils/CssUtil';
import { resolveNodeHandleAffordances, selectIsConnecting } from '../../utils/NodeUtils';
import { useBaseCanvasModeOr } from '../BaseCanvas';
import { BaseContainer } from '../BaseNode/BaseNodeContainer';
import type { NodeOutlinePath } from '../BaseNode/BaseNodeOutline';
import {
  ButtonHandle,
  type ButtonHandleHandleProps,
  type HandleActionEvent,
} from '../ButtonHandle';
import {
  EXPANDED_BUTTON_PX,
  EXPANDED_BUTTON_REACH_PX,
  HandleHoverBridge,
} from '../ButtonHandle/HandleButton';
import { ResizeControls } from '../ContainerNode/ContainerNodeParts';
import { selectAnyNodeDragging, selectNotDragging } from '../shared/dragging';
import { selectNotSeveral, selectSeveralSelected } from '../shared/selection';
import { NodeToolbar } from '../Toolbar/NodeToolbar';
import type { ToolbarAction } from '../Toolbar/shared/toolbar.types';
import { NodeOverlay, NodeShellContext } from './BpmnNodeOverlay';
import { hasStatus, shownValidation } from './BpmnStatusBadge';
import { MODIFICATION_TINT, resolveElementState } from './bpmn.elementState';
import {
  type BpmnNodeBox,
  type BpmnNodeData,
  bpmnHandleId,
  bpmnHandleSide,
  useBpmnActions,
  useBpmnOverlay,
  useBpmnStrings,
} from './bpmn.model';
import { OutsideAdornments } from './bpmn.nodeParts';

const SIDES = [Position.Left, Position.Right, Position.Top, Position.Bottom];
// BPMN offers "+" on every side but the incoming one.
const DEFAULT_ADD_SIDES = [Position.Top, Position.Right, Position.Bottom];
const NO_SIDES: Position[] = [];
// The toolbar rests 12px off the node; this lifts it to 2px above the expanded top "+".
const TOOLBAR_OFFSET = EXPANDED_BUTTON_REACH_PX + 2 - 12;
// With no handles there is nothing to clear, so the toolbar sits 4px off the node.
const TOOLBAR_OFFSET_NO_HANDLES = -8;

/** The toolbar's offset: past the expanded top "+" when it shows, close with no handles at all. */
function getToolbarOffset(showsHandles: boolean, topButtonShown: boolean, extraReach: number) {
  if (!showsHandles) return TOOLBAR_OFFSET_NO_HANDLES;
  if (!topButtonShown) return false;
  return TOOLBAR_OFFSET + extraReach;
}
// Hover bridge reach: just past the expanded "+", instead of the 60px a labeled Flow handle needs.
const BRIDGE_EXTENT = EXPANDED_BUTTON_REACH_PX + 8;
// A selected node's toolbar and "+" scale by the inverse of the zoom, up to this factor, so they
// stay usable when the canvas is zoomed out.
const MAX_ZOOM_SCALE = 3;
// Clamped here, so a zoom step that leaves the scale unchanged does not re-render the node.
const selectControlScale = (state: ReactFlowState) =>
  Math.min(Math.max(1 / state.transform[2], 1), MAX_ZOOM_SCALE);
const selectNoScale = () => 1;
// xyflow leaves connectability to each node's handles to honor: the node's own `connectable`,
// else the canvas's `nodesConnectable`.
const selectConnectable = (nodeId: string) => (state: ReactFlowState) =>
  state.nodeLookup.get(nodeId)?.connectable ?? state.nodesConnectable;
// Whether a dragged connection starts at this node.
const selectIsConnectionSource = (nodeId: string) => (state: ReactFlowState) =>
  state.connection.inProgress && state.connection.fromNode?.id === nodeId;
// The side of this node a dragged connection would end on, if it can.
const selectTargetSide = (nodeId: string) => (state: ReactFlowState) => {
  const { inProgress, toHandle, isValid } = state.connection;
  return inProgress && isValid && toHandle?.nodeId === nodeId
    ? bpmnHandleSide(toHandle.id)
    : undefined;
};
// As BPMN fills elements today: the canvas background, a step darker than Flow's raised card in
// dark themes, and slightly translucent so an overlapped element's outline still shows through.
const ELEMENT_FILL = 'color-mix(in srgb, var(--canvas-background) 92%, transparent)';
const TOOLBAR_BUTTONS = '[role="toolbar"] button:not(:disabled)';
const ADD_BUTTONS = '[data-handle-visuals] button:not(:disabled)';
// The "+" are reached clockwise from the top, as they sit around the node.
const CLOCKWISE = [Position.Top, Position.Right, Position.Bottom, Position.Left];
const addButtonSide = (button: Element) =>
  CLOCKWISE.indexOf(
    button.closest('[data-handle-visuals]')?.querySelector<HTMLElement>('[data-handlepos]')?.dataset
      .handlepos as Position
  );
// A node xyflow made focusable; with `nodesFocusable` off, focus() on it would do nothing.
const canFocus = (element: Element): element is HTMLElement =>
  element instanceof HTMLElement && element.tabIndex >= 0;

/**
 * The toolbar and "+" are drawn in the overlay's portal or after the node's own parts, so the
 * browser's Tab order reaches them late or not at all. This puts them right after their node, the
 * toolbar first: Tab from the node goes to the first control and on through the rest, Shift+Tab
 * from the first control and Escape on any go back to the node, and Tab from the last goes on to
 * the next node. Selecting the node leaves focus on it, so its own keys, such as the arrows that
 * nudge it, keep working. A control that goes away while focused, as a "+" does once the element it
 * added takes the selection, hands focus back to the node rather than out of the canvas.
 */
function useControlsKeyboard(wrapper: HTMLElement | null, controlsHost: HTMLElement | null) {
  useEffect(() => {
    if (!wrapper || !controlsHost) return;
    const controls = () => [
      ...controlsHost.querySelectorAll<HTMLElement>(TOOLBAR_BUTTONS),
      ...[...controlsHost.querySelectorAll<HTMLElement>(ADD_BUTTONS)].sort(
        (a, b) => addButtonSide(a) - addButtonSide(b)
      ),
    ];
    const onNodeKeyDown = (event: KeyboardEvent) => {
      if (event.target !== wrapper || event.key !== 'Tab' || event.shiftKey) return;
      const first = controls()[0];
      if (!first) return;
      event.preventDefault();
      first.focus();
    };
    const onControlKeyDown = (event: KeyboardEvent) => {
      const list = controls();
      const index = list.indexOf(event.target as HTMLElement);
      if (index < 0) return;
      if (event.key === 'Escape' || (event.key === 'Tab' && event.shiftKey && index === 0)) {
        if (!canFocus(wrapper)) return;
        event.preventDefault();
        // Kept from xyflow, which would read an Escape inside the node as a deselect.
        event.stopPropagation();
        wrapper.focus();
        return;
      }
      if (event.key !== 'Tab') return;
      const nodes = [...(wrapper.parentElement?.children ?? [])].filter((node) =>
        node.classList.contains('react-flow__node')
      );
      const next = event.shiftKey
        ? list[index - 1]
        : (list[index + 1] ?? nodes.slice(nodes.indexOf(wrapper) + 1).find(canFocus));
      if (!next) return;
      event.preventDefault();
      next.focus();
    };
    // Cleared by a press elsewhere, so a pointer that moves focus away keeps its choice. A press on
    // the control itself keeps it, as a press on one not yet focused focuses it.
    let focusedControl: HTMLElement | null = null;
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      focusedControl = controls().includes(target) ? target : null;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!focusedControl?.contains(event.target as Node)) focusedControl = null;
    };
    const document = wrapper.ownerDocument;
    const onControlsChange = () => {
      if (!focusedControl || focusedControl.isConnected) return;
      focusedControl = null;
      const active = document.activeElement;
      if ((!active || active === document.body) && canFocus(wrapper)) wrapper.focus();
    };
    const observer = new MutationObserver(onControlsChange);
    observer.observe(controlsHost, { childList: true, subtree: true });
    wrapper.addEventListener('keydown', onNodeKeyDown);
    controlsHost.addEventListener('keydown', onControlKeyDown);
    controlsHost.addEventListener('focusin', onFocusIn);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      observer.disconnect();
      wrapper.removeEventListener('keydown', onNodeKeyDown);
      controlsHost.removeEventListener('keydown', onControlKeyDown);
      controlsHost.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [wrapper, controlsHost]);
}

/** Whether the node has focus from the keyboard, which xyflow's stylesheet leaves undrawn. */
function useFocusVisible(wrapper: HTMLElement | null) {
  const [focusVisible, setFocusVisible] = useState(false);
  useEffect(() => {
    if (!wrapper) return;
    const update = () =>
      setFocusVisible(document.activeElement === wrapper && wrapper.matches(':focus-visible'));
    update();
    wrapper.addEventListener('focus', update);
    wrapper.addEventListener('blur', update);
    return () => {
      wrapper.removeEventListener('focus', update);
      wrapper.removeEventListener('blur', update);
    };
  }, [wrapper]);
  return focusVisible;
}
// Flow's container minimums are sized for its cards and would snap a small BPMN element up.
const RESIZE_MINIMUMS = { left: 60, right: 60, top: 40, bottom: 40 };
const boxOf = ({ x, y, width, height }: ResizeParams): BpmnNodeBox => ({ x, y, width, height });
// Important, since the button's own rest and hover border colors are equally specific.
const SELECTED_BUTTON_OUTLINE = 'border-(color:--canvas-primary)!';
// As BPMN selects an element today: a light halo around it, and its border, label and glyphs in
// the primary color. Its fill stays.
const SELECTED_TINT =
  '[--bpmn-element-border:var(--canvas-primary)] [--bpmn-element-foreground:var(--canvas-primary)] [--bpmn-element-icon:var(--canvas-primary)] text-(color:--bpmn-element-icon)';
// Under the node's outline, so a halo meeting a drawn stroke (the gateway's) leaves it whole.
// Future Light's pressed surface is white on its near-white canvas, so it takes a subtle border.
const HALO =
  'pointer-events-none absolute -z-20 outline-6 outline-(--canvas-secondary-pressed) in-[.future-light]:outline-(--canvas-border-subtle)';
// The focus ring follows the halo's shape, past the halo when the node is selected, in the color
// and offset of a focused button's ring.
const FOCUS_RING = 'pointer-events-none absolute outline-2 outline-ring';
// A status pulse quieter than Flow's, as a diagram can hold many at once: thinner and fainter.
const STATUS_GLOW = '[--glow-spread:4px] [--glow-strength:25%]';
const HALO_SHAPE = {
  circle: 'inset-0 rounded-full',
  square: 'inset-0 rounded-(--node-radius)',
} as const;
// A target takes a drop anywhere on its quarter of the node, but never starts a connection, so
// xyflow leaves it inert and the body draggable until one is in progress.
const TARGET_HANDLE_PROPS = { isConnectableStart: false } as const;
// Keeps a source's strip from shadowing the target underneath it while a connection is dragged.
const SOURCE_HANDLE_PROPS = { isConnectableEnd: false } as const;
// An anchor-only source is only there for edges to attach to.
const ANCHOR_HANDLE_PROPS = { isConnectableStart: false, isConnectableEnd: false } as const;

export interface BpmnNodeShellProps {
  id: string;
  data: BpmnNodeData;
  selected?: boolean;
  dragging?: boolean;
  width: number;
  height: number;
  /** `false` renders `children` as the whole node, for elements with no card (pool, group). */
  frame?: boolean;
  shape?: 'circle' | 'square';
  radius?: string;
  outlinePath?: NodeOutlinePath;
  borderStyle?: 'solid' | 'dashed';
  /** Border, or outline stroke, width in px. Defaults to the container's 1px. */
  borderWidth?: number;
  /**
   * Positions and shapes the selection halo, for an outline the default box does not follow.
   * Required for an element with no card (`frame={false}`) to have one.
   */
  haloClassName?: string;
  isStacked?: boolean;
  /**
   * `'anchors'` keeps the handles for flows to attach to and connections to end on, but never
   * shows them or starts a connection from them.
   */
  connectable?: boolean | 'anchors';
  /** Sides whose source handle carries the "+" add button. */
  addSides?: Position[];
  /**
   * The toolbar's actions, or a function that builds them, called only once the toolbar can first
   * show: hovered or selected. It is kept from then on, so the toolbar can fade out, and pinned
   * actions show after that first time.
   */
  toolbar?: ToolbarAction[] | (() => ToolbarAction[]);
  toolbarAlign?: 'start' | 'center' | 'end';
  /** `false` shows the toolbar only while selected, for elements too large to hover usefully. */
  toolbarOnHover?: boolean;
  resizable?: boolean;
  /** Rendered beside the card instead of inside it: external labels. */
  outside?: React.ReactNode;
  /** Laid over the card via `BaseContainer`'s overlay slot. Not drawn while the label is edited. */
  overlay?: React.ReactNode;
  children?: React.ReactNode;
}

/**
 * What every BPMN renderer shares, composed from apollo primitives: `BaseContainer` for the card
 * and its rest/hover/selected/status states, `ButtonHandle` for handles and the "+" (anchored on
 * the node, so edges end on its border and a connection can be dropped anywhere on it),
 * `resolveNodeHandleAffordances` for when they show, and `NodeToolbar` for actions.
 *
 * Nothing here reads a manifest or writes the xyflow store.
 */
// Not memoized: every caller passes fresh children, so a memo would never skip a render.
export function BpmnNodeShell({
  id,
  data,
  selected = false,
  dragging = false,
  width,
  height,
  frame = true,
  shape = 'square',
  radius = '8px',
  outlinePath,
  borderStyle,
  borderWidth,
  haloClassName,
  isStacked,
  connectable = true,
  addSides = DEFAULT_ADD_SIDES,
  toolbar,
  toolbarAlign = 'center',
  toolbarOnHover = true,
  resizable,
  outside,
  overlay,
  children,
}: BpmnNodeShellProps) {
  const [hovered, setHovered] = useState(false);
  // The editor of a long label grows over the node's edges, so the controls over it hide.
  const [labelEditing, setLabelEditing] = useState(false);
  const isConnecting = useStore(selectIsConnecting);
  const canEdit = useBaseCanvasModeOr('design') === 'design';
  const { addAfter, startConnection, resize, resizeStart, resizeEnd, canResize } = useBpmnActions();
  const strings = useBpmnStrings();
  const lifted = useBpmnOverlay();
  // Only a selected node follows the zoom, so zooming re-renders that node alone.
  const controlScale = useStore(selected ? selectControlScale : selectNoScale);
  // A node or canvas that turns connecting off, or a canvas not in design mode, draws no new
  // flows here; the "+" still adds an element where it shows.
  const connects = useStore(useMemo(() => selectConnectable(id), [id])) && canEdit;
  // Only a node that could show a toolbar or "+" scans the selection.
  const multipleNodesSelected = useStore(
    selected || hovered ? selectSeveralSelected : selectNotSeveral
  );
  // The pointer hovers the elements a drag passes over, so none shows its controls until it ends.
  const anyDragging =
    useStore(selected || hovered ? selectAnyNodeDragging : selectNotDragging) || dragging;
  // How much further the scaled "+" reaches than the constants above assume.
  const extraReach = EXPANDED_BUTTON_PX * (controlScale - 1);
  const [overlayElement, setOverlayElement] = useState<HTMLDivElement | null>(null);
  const [rootElement, setRootElement] = useState<HTMLDivElement | null>(null);
  const state = resolveElementState(data);
  const modificationTint = !frame && data.modification && MODIFICATION_TINT[data.modification];
  const stateClassName = cx(
    state.className,
    modificationTint && !state.tintsBorder && modificationTint.border,
    modificationTint && !state.tintsFill && modificationTint.fill
  );
  // A host state or a status keeps its own colors over the selection's.
  const selectionTint = selected && !state.tintsBorder && !hasStatus(data);
  // On the overlay too, so the parts lifted into it (outside labels) take the tint.
  const elementClassName = cx(stateClassName, selectionTint && SELECTED_TINT);
  const selectTarget = useMemo(() => selectTargetSide(id), [id]);
  const draggedTo = useStore(selectTarget);
  const isConnectionSource = useStore(useMemo(() => selectIsConnectionSource(id), [id]));
  // The visible notch is the source handle's: the target handle that takes the drop has none.
  const targetSide = draggedTo ?? data.connectionSide;

  const affordances = resolveNodeHandleAffordances({
    isConnecting,
    selected,
    hovered,
    dragging: anyDragging,
    canEdit,
    multipleNodesSelected,
  });
  const interactive = connectable === true;
  // A node in a multi-selection hides its handles, as it does its toolbar and "+". A connection
  // in progress still shows them, for it to end on.
  const inMultiSelection = !!selected && multipleNodesSelected && !isConnecting;
  // As in BPMN today, a connection in progress shows notches only on the node it could end on
  // under the pointer, never on the node it starts from. One the host runs is unknown to xyflow,
  // so it is read from the host's states.
  const { connectionState } = data;
  const shouldShowHandles =
    interactive &&
    !labelEditing &&
    (connectionState
      ? connectionState === 'target-picked' || (connectionState === 'target' && hovered)
      : affordances.shouldShowHandles &&
        !inMultiSelection &&
        (!isConnecting || ((hovered || !!draggedTo) && !isConnectionSource)));
  // No toolbar or "+" on any element while a connection is drawn, xyflow's or the host's.
  const connecting = isConnecting || !!connectionState;
  const isAddButtonVisible =
    interactive && affordances.isAddButtonVisible && !connecting && !labelEditing;

  const onAdd = useCallback(
    (event: HandleActionEvent) => addAfter(event.nodeId, event.position),
    [addAfter]
  );

  const style = {
    width,
    height,
    '--node-w': `${width}px`,
    '--node-h': `${height}px`,
    '--node-radius': radius,
  } as React.CSSProperties;

  const onResize = useCallback<OnResize>(
    (_event, params) => resize?.(id, boxOf(params)),
    [id, resize]
  );
  const onResizeStart = useCallback<OnResizeStart>(
    (_event, params) => resizeStart?.(id, boxOf(params)),
    [id, resizeStart]
  );
  const onResizeEnd = useCallback<OnResizeEnd>(
    (_event, params) => resizeEnd?.(id, boxOf(params)),
    [id, resizeEnd]
  );
  const shouldResize = useMemo<ShouldResize | undefined>(
    () => canResize && ((_event, params) => canResize(id, boxOf(params))),
    [id, canResize]
  );
  const minWidth = data.minSize?.width;
  const minHeight = data.minSize?.height;
  const resizeMinimums = useMemo(
    () =>
      minWidth === undefined || minHeight === undefined
        ? RESIZE_MINIMUMS
        : { left: minWidth, right: minWidth, top: minHeight, bottom: minHeight },
    [minWidth, minHeight]
  );

  // Latched, so the toolbar is built when it can first show and kept for its fade-out after.
  const toolbarCanShow = selected || (toolbarOnHover && hovered);
  const [toolbarWanted, setToolbarWanted] = useState(toolbarCanShow);
  if (toolbarCanShow && !toolbarWanted) setToolbarWanted(true);
  const toolbarActions = useMemo(
    () => (typeof toolbar === 'function' ? (toolbarWanted ? toolbar() : undefined) : toolbar),
    [toolbar, toolbarWanted]
  );

  const toolbarConfig = useMemo(
    () =>
      // The host's, so shown in any mode: the host picks the actions for the one it is in.
      toolbarActions?.length
        ? {
            actions: toolbarActions,
            position: 'top' as const,
            align: toolbarAlign,
            testId: 'node-toolbar',
          }
        : null,
    [toolbarActions, toolbarAlign]
  );

  const sidesWithAdd = canEdit ? (data.addSides ?? addSides) : NO_SIDES;
  const toolbarOffset = getToolbarOffset(
    interactive,
    isAddButtonVisible && sidesWithAdd.includes(Position.Top),
    extraReach
  );

  const sourceHandleProps = useMemo(
    () =>
      Object.fromEntries(
        SIDES.map((side) => [
          side,
          // Connecting edits the diagram, so the host is only told in design mode.
          startConnection && canEdit
            ? {
                ...SOURCE_HANDLE_PROPS,
                onPointerDown: (event: React.PointerEvent) => startConnection(id, side, event),
              }
            : SOURCE_HANDLE_PROPS,
        ])
      ) as Record<Position, ButtonHandleHandleProps>,
    [id, startConnection, canEdit]
  );

  // Pinned actions stay up on a node that is neither selected nor hovered, so it watches drags too.
  const hasPinnedAction = !!toolbarActions?.some((item) => 'isPinned' in item && item.isPinned);
  const pinnedOverDrag = useStore(hasPinnedAction ? selectAnyNodeDragging : selectNotDragging);
  const toolbarNode = toolbarConfig && (
    <NodeToolbar
      nodeId={id}
      config={toolbarConfig}
      expanded={selected || (toolbarOnHover && hovered)}
      hidden={anyDragging || pinnedOverDrag || multipleNodesSelected || connecting || labelEditing}
      offsetToolbar={toolbarOffset}
      scale={controlScale}
    />
  );
  const shellParts = useMemo(
    // `undefined` leaves each part where it renders by default.
    () => ({ overlayElement: lifted ? overlayElement : undefined, setLabelEditing }),
    [lifted, overlayElement]
  );
  // The handles' visuals go in the overlay or, without one, in this node's own element: one
  // lookup here instead of one per handle.
  const handleVisuals = lifted ? overlayElement : rootElement;
  // xyflow's node element, which takes focus and selects on Enter or Space.
  const wrapper = rootElement?.closest<HTMLElement>('.react-flow__node') ?? null;
  useControlsKeyboard(wrapper, lifted ? overlayElement : rootElement);
  const focusVisible = useFocusVisible(wrapper);
  const haloShape = haloClassName ?? HALO_SHAPE[shape];

  return (
    <NodeShellContext.Provider value={shellParts}>
      <div
        ref={setRootElement}
        data-connection-state={connectionState}
        data-drop-state={data.dropState}
        className={cx(
          'group/bpmn-node relative transition-opacity duration-100',
          STATUS_GLOW,
          elementClassName
        )}
        style={style}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* An element with no card has a halo only where it names one. */}
        {selected && (frame || haloClassName) && (
          <span data-bpmn-selection-halo className={cx(HALO, haloShape)} />
        )}
        {focusVisible && (frame || haloClassName) && (
          <span
            data-bpmn-focus-ring
            className={cx(
              FOCUS_RING,
              selected ? 'outline-offset-8' : 'outline-offset-2',
              haloShape
            )}
          />
        )}
        {frame ? (
          <BaseContainer
            shape={shape}
            // The halo and tint above stand in for the container's own selection ring.
            isSelected={false}
            isHovered={hovered}
            isStacked={isStacked}
            interactionState={
              dragging ? 'drag' : selected ? 'selected' : hovered ? 'hover' : 'default'
            }
            // A tinted border stands in for the status colors while the state is on.
            executionStatus={state.tintsBorder ? undefined : data.executionStatus}
            validationStatus={state.tintsBorder ? undefined : shownValidation(data)}
            suggestionType={state.tintsBorder ? undefined : data.modification}
            background={
              state.tintsFill ? 'var(--bpmn-element-fill)' : (data.backgroundColor ?? ELEMENT_FILL)
            }
            borderColor={
              state.tintsBorder || selectionTint ? 'var(--bpmn-element-border)' : undefined
            }
            outlinePath={outlinePath}
            borderStyle={borderStyle}
            borderWidth={borderWidth}
            // BPMN borders carry meaning (event and activity kinds), so they read darker than Flow's.
            borderTone="strong"
            overlay={labelEditing ? undefined : overlay}
          >
            {children}
          </BaseContainer>
        ) : (
          children
        )}
        {outside}
        {state.ring && (
          <span
            data-bpmn-drop-ring
            className="pointer-events-none absolute -inset-0.5 rounded-[calc(var(--node-radius)+2px)] border-2 border-(color:--canvas-primary)"
          />
        )}
        {data.adornments?.outside && <OutsideAdornments adornments={data.adornments.outside} />}
        {lifted ? (
          <NodeOverlay
            nodeId={id}
            selected={selected}
            data={data}
            stateClassName={elementClassName}
            zIndex={lifted.zIndex}
            width={width}
            height={height}
            elementRef={setOverlayElement}
          >
            {toolbarNode}
          </NodeOverlay>
        ) : (
          toolbarNode
        )}
        {/* Only with a host `resize`, so a host that draws its own resizers gets no second set, and
            not in a multi-selection, which hides every control. */}
        {resizable && selected && !multipleNodesSelected && canEdit && resize && (
          <ResizeControls
            minimums={resizeMinimums}
            onResize={onResize}
            onResizeStart={onResizeStart}
            onResizeEnd={onResizeEnd}
            shouldResize={shouldResize}
          />
        )}
        {/* Keeps hover alive across the gap between the node and its "+" / toolbar. */}
        {interactive &&
          sidesWithAdd.map((side) => (
            <HandleHoverBridge
              key={`bridge-${side}`}
              position={side}
              visible={isAddButtonVisible}
              extent={BRIDGE_EXTENT + extraReach}
            />
          ))}
        {connectable !== false &&
          SIDES.map((side) => (
            <ButtonHandle
              key={`target-${side}`}
              id={bpmnHandleId(id, 'target', side)}
              nodeId={id}
              type="target"
              position={side}
              handleType="input"
              anchor="node"
              hitRegion="quadrant"
              showNotches={false}
              handleProps={connects ? TARGET_HANDLE_PROPS : ANCHOR_HANDLE_PROPS}
              visualsContainer={handleVisuals}
            />
          ))}
        {connectable !== false &&
          SIDES.map((side) => (
            <ButtonHandle
              key={`source-${side}`}
              id={bpmnHandleId(id, 'source', side)}
              nodeId={id}
              type="source"
              position={side}
              handleType="output"
              visible={shouldShowHandles}
              showButton={isAddButtonVisible && sidesWithAdd.includes(side)}
              selected={selected}
              highlighted={side === targetSide}
              anchor="node"
              hitRegion="strip"
              handleProps={interactive && connects ? sourceHandleProps[side] : ANCHOR_HANDLE_PROPS}
              buttonReveal="expand-on-hover"
              notchSize="compact"
              onAction={sidesWithAdd.includes(side) ? onAdd : undefined}
              emitCanvasEvents={false}
              addButtonTestId={`quick-add-handle-${id}-${side}`}
              addButtonAriaLabel={strings.quickAdd}
              addButtonClassName={selected ? SELECTED_BUTTON_OUTLINE : undefined}
              addButtonPressed={data.addMenuSide === side}
              buttonScale={controlScale}
              visualsContainer={handleVisuals}
            />
          ))}
      </div>
    </NodeShellContext.Provider>
  );
}
