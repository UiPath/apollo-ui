import {
  Handle,
  type HandleProps,
  Position,
  useStore,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  HandleConfigurationSpecificPosition,
  HandleLabelVisibility,
  HandleNotchStyle,
  HandleVisibility,
} from '../../schema/node-definition/handle';
import { canvasEventBus } from '../../utils/CanvasEventBus';
import { cx } from '../../utils/CssUtil';
import { calculateGridAlignedHandlePositions } from '../../utils/handle-positioning';
import {
  drawsAddButton,
  getHandleActionPortal,
  getHandleHitRegionClipPath,
  getInwardHandleLayout,
  hasAddAction,
  type InwardHandleLayout,
  splitWrappedLabel,
} from './ButtonHandleLayoutUtils';
import { pixelToPercent } from './ButtonHandleStyleUtils';
import { HandleButton, HandleHoverBridge } from './HandleButton';
import { HandleLabel, WrappedLabelLines } from './HandleLabel';
import { HandleNotch, type HandleType } from './HandleNotch';
import { NodeDropZone } from './NodeDropZone';
import { useButtonHandleSizeAndPosition } from './useButtonHandleSizeAndPosition';

export interface HandleActionEvent {
  handleId: string;
  nodeId: string;
  /** Whether the clicked handle is a `source` or a `target` (a "+" shown by `incomingAddButton`). */
  type: 'source' | 'target';
  handleType: HandleType;
  position: Position;
  originalEvent: React.MouseEvent;
}

/** Payload passed to `onMouseEnter` / `onMouseLeave` handlers on a button handle. */
export interface HandleMouseEvent {
  handleId: string;
  nodeId: string;
  handleType: HandleType;
  position: Position;
}

/**
 * Props forwarded to the underlying xyflow `Handle`, including `data-*` attributes. `className`
 * and `style` are applied after apollo's own; mouse handlers run after apollo's.
 */
export type ButtonHandleHandleProps = Omit<HandleProps, 'id' | 'type' | 'position' | 'children'> & {
  [key: `data-${string}`]: string | number | boolean | undefined;
};

type ButtonHandleProps = {
  id: string;
  nodeId: string;
  type: 'source' | 'target';
  position: Position;
  // Defaults to `position`. Loop/container handles can render on one side while
  // React Flow anchors the edge on another side.
  connectionPosition?: Position;
  /**
   * On a container, whether this handle is on its outside or inside (connecting to its children).
   * With `connectAnywhere`, an outer handle ignores lines dragged from a node inside the container.
   * When omitted, a handle whose `connectionPosition` differs from `position` counts as inner.
   */
  boundary?: 'outer' | 'inner';
  handleType: HandleType;
  label?: string;
  labelIcon?: React.ReactNode;
  labelBackgroundColor?: string;
  visible?: boolean;
  /** Whether the label is shown. Defaults to `visible` when omitted. */
  labelVisible?: boolean;
  /** When the label is shown. `hover` keeps the add button mounted so the label never reflows. */
  labelVisibility?: HandleLabelVisibility;
  /** Break a label drawn beside the handle at its spaces; see `HandleLabel`. */
  labelWrap?: boolean;
  showButton?: boolean;
  /**
   * Draws the add button on a `target` handle too, which otherwise never has one. Its action
   * event carries `type: 'target'`, for a host that adds a node connecting into this one.
   * The label then sits under the "+" on one line, so `labelWrap` no longer applies. Its accessible
   * name defaults to "Add incoming node", or "Add node into {label} handle" with a label.
   * `showButton` only shows or hides the "+" for hover and selection; to turn it off for good on
   * a single handle, leave this off. (`ButtonHandles` maps a handle's `showButton: false` to that.)
   * Defaults to `false`.
   */
  incomingAddButton?: boolean;
  /** A drop anywhere on the node connects to this handle; see `handleManifestSchema`. */
  connectAnywhere?: boolean;
  /**
   * The handle's group is hidden (`visible: false`), so it is drawn only to anchor its edges. With
   * `connectAnywhere`, the node then takes no drops for it. Set by `ButtonHandles` from its config.
   */
  inHiddenGroup?: boolean;
  isLocked?: boolean;
  selected?: boolean;
  /** Fills the notch as hover does, for a handle a connection is about to end on. */
  highlighted?: boolean;
  index?: number; // 0-based index of this handle on the edge
  total?: number; // Total number of handles on this edge
  onAction?: (event: HandleActionEvent) => void;
  onMouseEnter?: (event: HandleMouseEvent) => void;
  onMouseLeave?: (event: HandleMouseEvent) => void;
  /**
   * Whether the "+" also emits `handle:action`, `handle:mouseenter` and `handle:mouseleave` on
   * `canvasEventBus`. Turn it off for a node family whose host handles them through the callbacks
   * alone, so global listeners keyed on node ids do not act on them. Defaults to `true`.
   */
  emitCanvasEvents?: boolean;
  showNotches?: boolean;
  /** `compact` draws a 10px notch, 12px while hovered or about to take a connection. */
  notchSize?: 'default' | 'compact';
  /**
   * Notch style: a ring with a dot or a cross, in place of the default notch. Outward handles
   * only: an inner (inward) handle keeps the default notch, so its label sits close to the edge.
   */
  notch?: HandleNotchStyle;
  customPositionAndOffsets?: HandleConfigurationSpecificPosition;
  nodeWidth?: number;
  nodeHeight?: number;
  portalAction?: boolean;
  addButtonTitle?: string;
  /** Accessible name of the add button, in place of the built-in English one. */
  addButtonAriaLabel?: string;
  /** `data-testid` for the add button. */
  addButtonTestId?: string;
  /** Appended to the add button's own classes. */
  addButtonClassName?: string;
  /** While the menu the add button opened is open: drawn pressed, and `aria-expanded`. */
  addButtonPressed?: boolean;
  /** Scales the "+" and its label, growing away from the node. Defaults to 1. */
  buttonScale?: number;
  /**
   * `expand-on-hover` makes the "+" the handle itself: a small button against the node in place
   * of the notch, growing outward to full size while the pointer is over the handle or the
   * button, selected or not. Defaults to `always` (notch plus a full-size button beyond it). It
   * applies to a handle that connects on its own side, not one whose `connectionPosition` points
   * inward.
   */
  buttonReveal?: 'always' | 'expand-on-hover';
  /**
   * `node` makes the xyflow handle fill the node's box, so edges anchor on the node's border
   * instead of 12px outside it. The notch, "+" and label are then portalled into the handle's
   * parent, so `hitRegion`'s clip cannot hide them, and a shown notch starts a connection like
   * the handle itself. Supports one handle per side; ignores a `connectionPosition` that differs
   * from `position`.
   * Defaults to `edge` (a box straddling the node's edge).
   */
  anchor?: 'edge' | 'node';
  /**
   * With `anchor="node"`, the part of the node that belongs to this handle. `strip` is a
   * 24px span centered on the handle, the size of the "+", for starting connections without
   * covering the rest of the node. `quadrant` is the triangular quarter of the node nearest this
   * side, so a connection dropped anywhere on the node lands on the nearest side.
   * Defaults to `strip`.
   */
  hitRegion?: 'strip' | 'quadrant';
  /**
   * With `anchor="node"`, where the notch, "+" and label are portalled instead of the handle's
   * parent: an element the size of the node, for a host that draws them in a layer above the
   * nodes. `null` holds them back until the element exists.
   */
  visualsContainer?: HTMLElement | null;
  /**
   * Forwarded to the xyflow `Handle`: `isConnectable`, `isConnectableStart`, `isConnectableEnd`,
   * `onPointerDown`, `className`, `style`, `data-*` and the like. Use its `onMouseEnter` /
   * `onMouseLeave` for hover on the handle element itself; the top-level `onMouseEnter` /
   * `onMouseLeave` only cover the "+" button.
   */
  handleProps?: ButtonHandleHandleProps;
};

const stopPropagation = (event: React.SyntheticEvent) => event.stopPropagation();

const NODE_ANCHOR_STYLE = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  width: '100%',
  height: '100%',
  transform: 'none',
} as const;

const ButtonHandleBase = ({
  id,
  nodeId,
  type,
  position,
  connectionPosition: requestedConnectionPosition = position,
  handleType,
  label,
  labelIcon,
  labelBackgroundColor,
  visible = true,
  labelVisible,
  labelVisibility,
  labelWrap = false,
  showButton = true,
  incomingAddButton = false,
  connectAnywhere = false,
  isLocked = false,
  selected = false,
  highlighted = false,
  index = 0,
  total = 1,
  onAction,
  onMouseEnter,
  onMouseLeave,
  emitCanvasEvents = true,
  showNotches = true,
  notchSize,
  notch,
  customPositionAndOffsets,
  nodeWidth,
  nodeHeight,
  portalAction = false,
  addButtonTitle,
  addButtonAriaLabel,
  addButtonTestId,
  addButtonClassName,
  addButtonPressed = false,
  buttonScale,
  buttonReveal = 'always',
  anchor = 'edge',
  hitRegion = 'strip',
  visualsContainer: hostVisualsContainer,
  handleProps,
}: ButtonHandleProps) => {
  // A node-anchored handle always connects on its own side, as documented.
  const connectionPosition = anchor === 'node' ? position : requestedConnectionPosition;
  const handleRef = useRef<HTMLDivElement>(null);
  // Where node-anchored visuals are portalled: beside the handle, out of reach of its clip.
  const [handleParent, setVisualsContainer] = useState<HTMLElement | null>(null);
  const visualsContainer = hostVisualsContainer === undefined ? handleParent : hostVisualsContainer;
  // Only looked up when the host names no container, since the lookup costs every handle a render.
  const findsContainer = anchor === 'node' && hostVisualsContainer === undefined;
  const setHandleElement = useCallback(
    (element: HTMLDivElement | null) => {
      handleRef.current = element;
      if (findsContainer && element) setVisualsContainer(element.parentElement);
    },
    [findsContainer]
  );
  const {
    className: hostClassName,
    style: hostStyle,
    onMouseEnter: hostMouseEnter,
    onMouseLeave: hostMouseLeave,
    onMouseDown: hostMouseDown,
    ...hostHandleProps
  } = handleProps ?? {};
  const [isHovered, setIsHovered] = useState(false);
  const isVertical = position === Position.Top || position === Position.Bottom;

  const dispatchMouseEvent = useCallback(
    (
      eventName: 'handle:mouseenter' | 'handle:mouseleave',
      handler: ((event: HandleMouseEvent) => void) | undefined
    ) => {
      const payload: HandleMouseEvent = {
        handleId: id,
        nodeId,
        handleType,
        position: connectionPosition,
      };
      handler?.(payload);
      if (emitCanvasEvents) canvasEventBus.emit(eventName, payload);
    },
    [id, nodeId, handleType, connectionPosition, emitCanvasEvents]
  );

  const handleButtonMouseEnter = useCallback(
    () => dispatchMouseEvent('handle:mouseenter', onMouseEnter),
    [dispatchMouseEvent, onMouseEnter]
  );

  const handleButtonMouseLeave = useCallback(
    () => dispatchMouseEvent('handle:mouseleave', onMouseLeave),
    [dispatchMouseEvent, onMouseLeave]
  );

  // Calculate position along the edge for multiple handles
  // Use grid-aligned positions when node dimensions are available
  const positionPercent = useMemo(() => {
    // Determine which dimension to use based on handle position
    const relevantSize = isVertical ? nodeWidth : nodeHeight;

    // If node size is available, use grid-aligned positioning
    if (relevantSize && relevantSize > 0) {
      const gridPositions = calculateGridAlignedHandlePositions(relevantSize, total);
      const pixelPosition = gridPositions[index] ?? relevantSize / 2;
      return pixelToPercent(pixelPosition, relevantSize);
    }

    // Fallback to percentage-based positioning
    return ((index + 1) / (total + 1)) * 100;
  }, [index, total, isVertical, nodeWidth, nodeHeight]);

  const handleButtonClick = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation();

      const actionEvent: HandleActionEvent = {
        handleId: id,
        nodeId,
        type,
        handleType,
        position: connectionPosition,
        originalEvent: event,
      };

      // Call direct callback first for immediate response
      onAction?.(actionEvent);

      // Emit to event bus for global listeners
      if (!emitCanvasEvents) return;
      canvasEventBus.emit('handle:action', {
        handleId: id,
        nodeId,
        type,
        handleType,
        position: connectionPosition,
        // timestamp: Date.now(), // Optional - uncomment if you need timing info
      });
    },
    [connectionPosition, id, nodeId, type, handleType, onAction, emitCanvasEvents]
  );

  // Separate from `isHovered`, which mousedown clears: collapsing the button mid-click would
  // move it out from under the pointer.
  const [isPointerOver, setIsPointerOver] = useState(false);
  const markAsHovered = useCallback(() => {
    setIsHovered(true);
    setIsPointerOver(true);
  }, []);
  const unmarkAsHovered = useCallback(() => {
    setIsHovered(false);
    setIsPointerOver(false);
  }, []);
  const clearHoverOnMouseDown = useCallback(() => setIsHovered(false), []);
  // Apollo's own hover tracking first, then the host's handler.
  const onHandleMouseEnter = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      markAsHovered();
      hostMouseEnter?.(event);
    },
    [markAsHovered, hostMouseEnter]
  );
  const onHandleMouseLeave = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      unmarkAsHovered();
      hostMouseLeave?.(event);
    },
    [unmarkAsHovered, hostMouseLeave]
  );
  const onHandleMouseDown = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      clearHoverOnMouseDown();
      hostMouseDown?.(event);
    },
    [clearHoverOnMouseDown, hostMouseDown]
  );
  const buttonIsHandle = buttonReveal === 'expand-on-hover';
  // Selection leaves the buttons small too: only the one under the pointer expands.
  // A pressed button keeps its full size while its menu is open.
  const compactButton = buttonIsHandle ? !(isPointerOver || addButtonPressed) : undefined;
  const showActionButton = !!onAction && hasAddAction({ type, incomingAddButton });
  // An incoming "+" adds a node feeding this one, so it must not read as the outgoing "Add node".
  const resolvedAddButtonAriaLabel =
    addButtonAriaLabel ??
    (type === 'target'
      ? label
        ? `Add node into ${label} handle`
        : 'Add incoming node'
      : undefined);

  // Label visibility defaults to the handle's own visibility (current behavior).
  const resolvedLabelVisible = labelVisible ?? visible;
  // When the label is hover-gated, keep the add button mounted (opacity-toggled)
  // so the flex stack never reflows and the label doesn't jump as the button appears.
  const keepButtonMounted = labelVisibility === 'hover' && !isLocked;

  const {
    width: handleWidth,
    height: handleHeight,
    top,
    bottom,
    left,
    right,
    transform,
  } = useButtonHandleSizeAndPosition({
    position,
    positionPercent,
    numHandles: total,
    customPositionAndOffsets,
  });

  if (connectionPosition !== position) {
    const layout = getInwardHandleLayout(position, handleType);

    return (
      <div
        className={cx(
          'absolute flex overflow-visible',
          visible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        )}
        style={{
          top,
          bottom,
          left,
          right,
          transform: layout.rootTransform,
        }}
        onMouseEnter={markAsHovered}
        onMouseLeave={unmarkAsHovered}
        onMouseDown={unmarkAsHovered}
      >
        <InwardHandleContent
          handleType={handleType}
          isVertical={isVertical}
          selected={selected}
          hovered={isHovered || highlighted}
          showNotch={showNotches && !connectAnywhere}
          label={label}
          labelIcon={labelIcon}
          labelBackgroundColor={labelBackgroundColor}
          labelVisible={resolvedLabelVisible}
          labelWrap={labelWrap}
          layout={layout}
        />
        <Handle
          {...hostHandleProps}
          ref={setHandleElement}
          type={type}
          position={connectionPosition}
          id={id}
          onMouseEnter={onHandleMouseEnter}
          onMouseLeave={onHandleMouseLeave}
          onMouseDown={onHandleMouseDown}
          className={cx(
            'absolute! z-20 flex! items-center! justify-center! overflow-visible! border-0! rounded-none! bg-transparent!',
            visible
              ? 'cursor-crosshair! pointer-events-auto! opacity-100'
              : 'cursor-default! pointer-events-none! opacity-0',
            hostClassName
          )}
          style={{ ...layout.anchorStyle, ...hostStyle }}
        />
        {showActionButton ? (
          <HandleButton
            visible={showButton}
            labelVisible={resolvedLabelVisible}
            keepButtonMounted={keepButtonMounted}
            position={connectionPosition}
            onAction={handleButtonClick}
            onMouseEnter={handleButtonMouseEnter}
            onMouseLeave={handleButtonMouseLeave}
            handleRef={handleRef}
            title={addButtonTitle}
            ariaLabel={resolvedAddButtonAriaLabel}
            testId={addButtonTestId}
            buttonClassName={addButtonClassName}
            pressed={addButtonPressed}
            scale={buttonScale}
            label={label}
            renderLabel={false}
          />
        ) : null}
      </div>
    );
  }

  const portal =
    showActionButton && portalAction && !customPositionAndOffsets
      ? getHandleActionPortal({
          nodeId,
          position,
          positionPercent,
          total,
          nodeWidth,
          nodeHeight,
        })
      : undefined;

  // The button stands in for the notch. Also hidden while the handle is, or the notch would fade
  // out visibly as the handle appears.
  const notchShown =
    showNotches &&
    !connectAnywhere &&
    !(buttonIsHandle && showActionButton && (showButton || !visible));
  const notchElement = (
    <HandleNotch
      handleType={handleType}
      isVertical={isVertical}
      selected={selected}
      hovered={isHovered || highlighted}
      showNotch={notchShown}
      size={notchSize}
      {...notch}
    />
  );
  const actionOrLabel = (
    <>
      {showActionButton ? (
        <HandleButton
          visible={showButton}
          labelVisible={resolvedLabelVisible}
          keepButtonMounted={keepButtonMounted}
          position={position}
          onAction={handleButtonClick}
          onMouseEnter={handleButtonMouseEnter}
          onMouseLeave={handleButtonMouseLeave}
          handleRef={handleRef}
          title={addButtonTitle}
          ariaLabel={resolvedAddButtonAriaLabel}
          testId={addButtonTestId}
          buttonClassName={addButtonClassName}
          pressed={addButtonPressed}
          scale={buttonScale}
          label={label}
          labelIcon={labelIcon}
          labelBackgroundColor={labelBackgroundColor}
          portal={portal}
          compact={compactButton}
        />
      ) : (
        label && (
          <HandleLabel
            position={position}
            backgroundColor={labelBackgroundColor}
            label={label}
            labelIcon={labelIcon}
            visible={resolvedLabelVisible}
            wrap={labelWrap}
          />
        )
      )}
    </>
  );

  if (anchor === 'node') {
    const notchGrabbable = notchShown && visible;

    return (
      <Handle
        {...hostHandleProps}
        ref={setHandleElement}
        type={type}
        position={position}
        id={id}
        onMouseEnter={onHandleMouseEnter}
        onMouseLeave={onHandleMouseLeave}
        onMouseDown={onHandleMouseDown}
        className={cx(
          'border-0! rounded-none! bg-transparent!',
          !visible && 'pointer-events-none!',
          hostClassName
        )}
        style={{
          ...NODE_ANCHOR_STYLE,
          clipPath: getHandleHitRegionClipPath(position, hitRegion, positionPercent),
          ...hostStyle,
        }}
      >
        {/* A React child, so events still reach the handle's handlers, but not a DOM one. */}
        {visualsContainer &&
          createPortal(
            // The box an edge-anchored handle would occupy, so the visuals land where they do there.
            <div
              data-handle-visuals={id}
              className={cx(
                'absolute z-20 flex items-center justify-center pointer-events-none',
                visible ? 'opacity-100' : 'opacity-0'
              )}
              style={{
                width: handleWidth,
                height: handleHeight,
                top,
                bottom,
                left,
                right,
                transform,
              }}
            >
              {/* xyflow reads the handle type off the pressed element, so the notch carries it. */}
              <div
                data-handle-grab-zone={notchGrabbable ? '' : undefined}
                data-handleid={id}
                data-handlepos={position}
                data-nodeid={nodeId}
                className={cx(
                  'flex size-4 shrink-0 items-center justify-center',
                  notchGrabbable && [type, 'nodrag nopan pointer-events-auto cursor-crosshair']
                )}
              >
                {notchElement}
              </div>
              {/* Keeps a press on the "+" from reading as a press on the handle. */}
              <span
                className="contents"
                onPointerDown={stopPropagation}
                onMouseDown={(event) => {
                  event.stopPropagation();
                  clearHoverOnMouseDown();
                }}
              >
                {actionOrLabel}
              </span>
            </div>,
            visualsContainer
          )}
      </Handle>
    );
  }

  return (
    <Handle
      {...hostHandleProps}
      ref={setHandleElement}
      type={type}
      position={position}
      id={id}
      onMouseEnter={onHandleMouseEnter}
      onMouseLeave={onHandleMouseLeave}
      onMouseDown={onHandleMouseDown}
      className={cx(
        'flex! items-center! justify-center! border-0! rounded-none! bg-transparent!',
        visible ? 'opacity-100' : 'pointer-events-none! opacity-0',
        hostClassName
      )}
      style={{
        width: handleWidth,
        height: handleHeight,
        top,
        bottom,
        left,
        right,
        transform,
        ...hostStyle,
      }}
    >
      {notchElement}
      {actionOrLabel}
    </Handle>
  );
};

/**
 * A `connectAnywhere` handle, drawn without its dot. Click-to-connect ends on a click, which the
 * node's drop area doesn't take, so the dot comes back while a click-connection started on another
 * node waits for its end. An `expand-on-hover` "+" then goes back beside the dot instead of standing
 * in for it, as a click on the "+" adds a node. Only these handles read the store for it.
 */
const ConnectAnywhereHandle = (props: ButtonHandleProps) => {
  const { nodeId } = props;
  const clickConnectingFromElsewhere = useStore(
    (state) =>
      !!state.connectionClickStartHandle && state.connectionClickStartHandle.nodeId !== nodeId
  );
  return (
    <ButtonHandleBase
      {...props}
      connectAnywhere={!clickConnectingFromElsewhere}
      buttonReveal={clickConnectingFromElsewhere ? 'always' : props.buttonReveal}
    />
  );
};

// The zone comes after the handle, so if xyflow measures it mid-drag, lookups by id still find
// the real handle first.
const ButtonHandleWithDropZone = (props: ButtonHandleProps) => {
  const { connectAnywhere, handleProps, nodeId, id, type, visible = true, position } = props;
  // An inner handle connects to the container's children. Without a boundary, one that connects
  // on the opposite side is inner, as ContainerNode lays them out.
  const inner = props.boundary
    ? props.boundary === 'inner'
    : props.anchor !== 'node' && (props.connectionPosition ?? position) !== position;
  const dropsAnywhere =
    connectAnywhere &&
    visible &&
    !props.inHiddenGroup &&
    handleProps?.isConnectable !== false &&
    handleProps?.isConnectableEnd !== false;
  return (
    <>
      {connectAnywhere ? <ConnectAnywhereHandle {...props} /> : <ButtonHandleBase {...props} />}
      {dropsAnywhere && (
        <NodeDropZone nodeId={nodeId} handleId={id} type={type} takesDropsFromInside={inner} />
      )}
    </>
  );
};

export const ButtonHandle = memo(ButtonHandleWithDropZone);

function InwardHandleContent({
  handleType,
  isVertical,
  selected,
  hovered,
  showNotch,
  label,
  labelIcon,
  labelBackgroundColor,
  labelVisible = true,
  labelWrap = false,
  layout,
}: {
  handleType: HandleType;
  isVertical: boolean;
  selected: boolean;
  hovered: boolean;
  showNotch?: boolean;
  label?: string;
  labelIcon?: React.ReactNode;
  labelBackgroundColor?: string;
  labelVisible?: boolean;
  labelWrap?: boolean;
  layout: InwardHandleLayout;
}) {
  const labelElement = label ? (
    <div
      aria-hidden={labelVisible ? undefined : true}
      className={cx(
        'pointer-events-none flex items-center gap-1.5 border border-border bg-surface px-2 py-0.5',
        // A pill would pinch a label on two lines, so a multi-line one gets softer corners.
        'whitespace-nowrap',
        labelWrap && splitWrappedLabel(label).length > 1 ? 'rounded-lg' : 'rounded-full',
        'text-xs font-medium leading-4 text-foreground-muted transition-opacity duration-250',
        labelVisible ? 'opacity-100' : 'opacity-0'
      )}
      style={labelBackgroundColor ? { backgroundColor: labelBackgroundColor } : undefined}
    >
      {labelIcon}
      <span className={labelWrap ? 'text-center' : undefined}>
        {labelWrap ? <WrappedLabelLines label={label} /> : label}
      </span>
    </div>
  ) : null;
  const notchElement = (
    <span className="relative z-10 flex shrink-0" style={layout.notchStyle}>
      <HandleNotch
        handleType={handleType}
        isVertical={isVertical}
        selected={selected}
        hovered={hovered}
        showNotch={showNotch}
      />
    </span>
  );

  return (
    <div className={cx('flex items-center', layout.contentDirectionClassName)}>
      {labelElement}
      {notchElement}
    </div>
  );
}

export interface ButtonHandleConfig {
  /** Is of type string but `ButtonHandleId` should be used for reserved ids */
  id: string;
  type: 'source' | 'target';
  handleType: HandleType;
  label?: string;
  labelIcon?: React.ReactNode;
  showButton?: boolean;
  /** Draws the add button on a `target` handle; see `ButtonHandle`'s `incomingAddButton`. */
  incomingAddButton?: boolean;
  /** A drop anywhere on the node connects to this handle; see `handleManifestSchema`. */
  connectAnywhere?: boolean;
  /** Set by the node for a handle whose group is hidden; see `ButtonHandle`'s `inHiddenGroup`. */
  inHiddenGroup?: boolean;
  labelBackgroundColor?: string;
  /** When the handle's label is shown. Defaults to `always`. */
  labelVisibility?: HandleLabelVisibility;
  /** Break a label drawn beside the handle at its spaces. */
  labelWrap?: boolean;
  /**
   * Notch style: a ring with a dot or a cross, in place of the default notch. Outward handles
   * only: an inner (inward) handle keeps the default notch, so its label sits close to the edge.
   */
  notch?: HandleNotchStyle;
  /** Config-level visibility — controls whether the handle is rendered at all. */
  visible?: boolean;
  /** `always` shows the handle and its notch at rest; the add button still waits for hover or selection. */
  handleVisibility?: HandleVisibility;
  /** Runtime visibility — controls opacity (e.g. connected handles stay visible). */
  showHandle?: boolean;
  onAction?: (event: HandleActionEvent) => void;
  onMouseEnter?: (event: HandleMouseEvent) => void;
  onMouseLeave?: (event: HandleMouseEvent) => void;
  customPositionAndOffsets?: HandleConfigurationSpecificPosition;
}

const ButtonHandlesBase = ({
  nodeId,
  handles,
  position,
  connectionPosition = position,
  boundary,
  selected = false,
  hovered = false,
  visible = true,
  showAddButton = true,
  isLocked = false,
  showNotches = true,
  customPositionAndOffsets,
  shouldShowAddButtonFn = ({ showAddButton, selected, hovered }) =>
    showAddButton && (selected || hovered),
  nodeWidth,
  nodeHeight,
  portalActions = false,
  addButtonTitle,
}: {
  nodeId: string;
  handles: ButtonHandleConfig[];
  position: Position;
  connectionPosition?: Position;
  /** On a container, whether these handles are on its outside or inside; see `ButtonHandle`. */
  boundary?: 'outer' | 'inner';
  selected?: boolean;
  hovered?: boolean;
  visible?: boolean;
  showAddButton?: boolean;
  isLocked?: boolean;
  showNotches?: boolean;
  customPositionAndOffsets?: HandleConfigurationSpecificPosition;
  nodeWidth?: number;
  nodeHeight?: number;
  /**
   * Render add-button affordances (button and label) in the node overlay layer: a source's, or a
   * target's with `incomingAddButton`.
   */
  portalActions?: boolean;
  /** Native tooltip for the handles' add buttons (sources, and targets with `incomingAddButton`). */
  addButtonTitle?: string;

  /**
   * Allows for consumers to control the predicate for showing the add button from the props that's passed in
   *
   * Defaults to:
   * ```ts
   * ({ showAddButton, selected, hovered }) => showAddButton && (selected || hovered)
   * ```
   */
  shouldShowAddButtonFn?: ({
    showAddButton,
    selected,
    hovered,
  }: {
    showAddButton: boolean;
    selected: boolean;
    hovered: boolean;
  }) => boolean;
}) => {
  const finalSelected = shouldShowAddButtonFn({ showAddButton, selected, hovered });

  // Only render handles whose config marks them as visible.
  // Handles with visible: false are excluded from the DOM entirely —
  // group-level visibility (hover/selection state) is handled via opacity.
  const visibleHandles = handles.filter((h) => h.visible ?? true);

  // Show the hover bridge when any handle in this group can show an add button.
  const hasAddButtons = visibleHandles.some((h) => drawsAddButton(h) && h.onAction);

  return (
    <>
      <HandleHoverBridge position={connectionPosition} visible={hasAddButtons && finalSelected} />
      {visibleHandles.map((handle, index) => {
        const alwaysShown = handle.handleVisibility === 'always';
        const handleVisible = alwaysShown || (handle.showHandle ?? visible);
        // Hover-gated labels follow the node's hover/selection state; others
        // track the handle's own visibility (current always-on behavior).
        const labelVisible =
          handleVisible && (handle.labelVisibility !== 'hover' || selected || hovered);

        return (
          <ButtonHandle
            key={handle.id}
            id={handle.id}
            nodeId={nodeId}
            type={handle.type}
            position={position}
            connectionPosition={connectionPosition}
            boundary={boundary}
            handleType={handle.handleType}
            label={handle.label}
            labelIcon={handle.labelIcon}
            labelBackgroundColor={handle.labelBackgroundColor}
            labelVisibility={handle.labelVisibility}
            labelWrap={handle.labelWrap}
            notch={handle.notch}
            index={index}
            total={visibleHandles.length}
            selected={selected}
            visible={handleVisible}
            labelVisible={labelVisible}
            showButton={finalSelected && handleVisible && handle.showButton !== false}
            // Off with `showButton: false`, so the label is drawn as a plain target label again.
            incomingAddButton={handle.type === 'target' && drawsAddButton(handle)}
            connectAnywhere={handle.connectAnywhere}
            inHiddenGroup={handle.inHiddenGroup}
            isLocked={isLocked || handle.showButton === false}
            onAction={handle.onAction}
            onMouseEnter={handle.onMouseEnter}
            onMouseLeave={handle.onMouseLeave}
            showNotches={showNotches || alwaysShown}
            customPositionAndOffsets={customPositionAndOffsets}
            nodeWidth={nodeWidth}
            nodeHeight={nodeHeight}
            portalAction={portalActions && hasAddAction(handle)}
            addButtonTitle={addButtonTitle}
          />
        );
      })}
    </>
  );
};

export const ButtonHandles = memo(ButtonHandlesBase);
