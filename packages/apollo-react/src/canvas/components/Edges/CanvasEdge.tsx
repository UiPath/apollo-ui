import { Position, useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';
import { type MouseEvent, memo, useCallback, useMemo, useRef, useState } from 'react';
import { isPreviewEdge } from '../../utils/createPreviewNode';
import { useBaseCanvasMode } from '../BaseCanvas/BaseCanvasModeProvider';
import { EdgeToolbar, useEdgeToolbarState } from '../Toolbar';
import { areEdgePropsEqual } from './shared/areEdgePropsEqual';
import { EMPTY_WAYPOINTS } from './shared/constants';
import { isSegmentInteractable, isSegmentPerpendicular } from './shared/geometry';
import {
  useEdgeGeometry,
  useExecutionEdge,
  useNodeDragRebalance,
  useWaypointEditor,
} from './shared/hooks';
import {
  EdgeArrow,
  EdgeLabel,
  EdgePath,
  SegmentDragHandle,
  WaypointHandle,
} from './shared/primitives';
import { resolveEdgeColor } from './shared/resolveEdgeColor';
import type { CanvasEdgeProps } from './shared/types';

/**
 * Single edge component for Apollo Canvas. Behaviors are toggled via flags
 * on `data`:
 *
 * - `routing: 'waypoint' | 'handle'` (default `'waypoint'`)
 * - `autoRouted`      — route came from a router/layout engine, so its bends get
 *                       node-face clearance (default: inferred from whether the
 *                       route arrived in `waypoints` or `routedWaypoints`; never
 *                       at an end placed through `routedEndpoints`)
 * - `enableEditing`   — drag/insert/remove waypoints (waypoint routing only, and
 *                       not while a router places the ends)
 * - `enableExecution` — subscribe to execution + validation status
 * - `enableToolbar`   — render add-node toolbar
 * - `enableLineJumps` — arc over crossing edges (waypoint routing only)
 */
export const CanvasEdge = memo(function CanvasEdge({
  id,
  selected,
  animated,
  source,
  target,
  sourceX,
  sourceY,
  sourcePosition = Position.Right,
  targetX,
  targetY,
  targetPosition = Position.Left,
  sourceHandleId,
  targetHandleId,
  style,
  data,
}: CanvasEdgeProps) {
  const isReadOnly = useBaseCanvasMode().mode === 'readonly';
  const [isHovered, setIsHovered] = useState(false);
  const onMouseEnter = useCallback(() => setIsHovered(true), []);
  const onMouseLeave = useCallback(() => setIsHovered(false), []);
  const pathRef = useRef<SVGPathElement | null>(null);
  const store = useStoreApi();

  const onLabelClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      event.stopPropagation();
      const {
        addSelectedEdges,
        edgeLookup,
        elementsSelectable,
        multiSelectionActive,
        unselectNodesAndEdges,
      } = store.getState();
      const edge = edgeLookup.get(id);

      if (!edge || !(edge.selectable ?? elementsSelectable)) return;

      store.setState({ nodesSelectionActive: false });
      if (edge.selected && multiSelectionActive) {
        unselectNodesAndEdges({ nodes: [], edges: [edge] });
      } else {
        addSelectedEdges([id]);
      }
    },
    [id, store]
  );

  const routing = data?.routing ?? 'waypoint';
  const storedWaypoints = data?.waypoints ?? EMPTY_WAYPOINTS;
  const strokeStyle = data?.strokeStyle ?? 'solid';
  const hideArrowHead = !!data?.hideArrowHead;
  const label = data?.label;

  // Ends a router placed on a node's border (`display.edgeAttachment: 'border'`). `useGraphRouter`
  // only writes them while the edge has no manual waypoints; a host that keeps stale ones next to
  // manual waypoints gets the ends from the handles (below), so editing stays on.
  const routerPlacesEnds =
    storedWaypoints.length === 0 &&
    !!(data?.routedEndpoints?.source || data?.routedEndpoints?.target);

  // Hand-editing isn't supported while a router places the ends: new waypoints would be taken
  // from the routed path but drawn from the handles, so the line would jump.
  const editingEnabled =
    !!data?.enableEditing && routing === 'waypoint' && !isReadOnly && !routerPlacesEnds;

  // While a connected node is dragged, the waypoints follow it (and persist on
  // release); otherwise these are the stored waypoints unchanged.
  const waypoints = useNodeDragRebalance({
    edgeId: id,
    source,
    target,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    waypoints: storedWaypoints,
    enabled: editingEnabled,
    onChange: data?.onWaypointsChange,
  });

  const routedWaypoints = data?.routedWaypoints ?? EMPTY_WAYPOINTS;
  const effectiveWaypoints = waypoints.length > 0 ? waypoints : routedWaypoints;

  // Like routed waypoints, routed ends only apply while the edge has no manual waypoints; any
  // end without one is drawn from its handle, as before.
  const routedEnds = waypoints.length === 0 ? data?.routedEndpoints : undefined;
  const fromX = routedEnds?.source?.x ?? sourceX;
  const fromY = routedEnds?.source?.y ?? sourceY;
  const fromPosition = routedEnds?.source?.position ?? sourcePosition;
  const toX = routedEnds?.target?.x ?? targetX;
  const toY = routedEnds?.target?.y ?? targetY;
  const toPosition = routedEnds?.target?.position ?? targetPosition;
  // A router that placed an end keeps its bends clear of it, so that end gets no face clearance;
  // an end still drawn from its handle keeps it.
  const handleClearance = data?.autoRouted ?? waypoints.length === 0;
  const autoRouted = endClearance(handleClearance, !!routedEnds?.source, !!routedEnds?.target);
  const executionEnabled = !!data?.enableExecution;
  const toolbarEnabled = !!data?.enableToolbar && !isReadOnly;

  const previewEdge = isPreviewEdge({ id, source, target });

  const geometry = useEdgeGeometry({
    routing,
    edgeId: id,
    sourceNodeId: source,
    targetNodeId: target,
    sourceHandleId,
    targetHandleId,
    sourceX: fromX,
    sourceY: fromY,
    sourcePosition: fromPosition,
    targetX: toX,
    targetY: toY,
    targetPosition: toPosition,
    waypoints: effectiveWaypoints,
    autoRouted,
    enableSegments: editingEnabled,
    hideArrowHead,
    enableLineJumps: !!data?.enableLineJumps,
  });

  const editor = useWaypointEditor({
    edgeId: id,
    waypoints,
    pathPoints: geometry.pathPoints,
    enabled: editingEnabled,
    onChange: data?.onWaypointsChange,
    buildPath: geometry.buildPath,
  });

  const execution = useExecutionEdge({
    edgeId: id,
    target,
    edgePath: geometry.edgePath,
    enabled: executionEnabled,
  });

  const isDiffRemoved = data?.isDiffRemoved ?? false;
  const suggestionType = data?.suggestionType;
  // suggestionType takes precedence over the legacy isDiffRemoved flag, so a
  // stale isDiffRemoved: true doesn't force a dash when suggestionType says
  // otherwise (e.g. 'add' or 'update').
  const isDashedForSuggestion = suggestionType ? suggestionType === 'delete' : isDiffRemoved;

  const color = resolveEdgeColor({
    selected,
    isHovered,
    isInvalid: data?.isInvalid ?? false,
    isDiffAdded: data?.isDiffAdded ?? false,
    isDiffRemoved,
    suggestionType,
    previewEdge,
    statusColor: execution.statusColor,
  });

  const toolbar = useEdgeToolbarState({
    edgeId: id,
    pathElementRef: pathRef,
    isHovered: toolbarEnabled && isHovered,
    source,
    target,
    sourceHandleId,
    targetHandleId,
    // The sides the line is drawn from, which a routed end may change.
    sourcePosition: fromPosition,
    targetPosition: toPosition,
  });

  const showEditingChrome = editingEnabled && (isHovered || selected || editor.isDragging);
  const opacity = (style?.opacity as number | undefined) ?? 1;

  // Held stable so the memoized arrow survives re-renders that move nothing but
  // the stroke, such as a line jump forming somewhere along the path.
  const arrowTarget = useMemo(() => ({ x: toX, y: toY }), [toX, toY]);

  return (
    <>
      <g
        data-edge-hovered={isHovered || undefined}
        data-suggestion-type={suggestionType}
        // React Flow puts the reconnect grips at the handles; `reactflow-reset.css` hides the one
        // of an end drawn elsewhere.
        data-routed-source={routedEnds?.source ? true : undefined}
        data-routed-target={routedEnds?.target ? true : undefined}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onMouseMove={toolbarEnabled ? toolbar.handleMouseMoveOnPath : undefined}
      >
        <EdgePath
          id={id}
          d={geometry.edgePath}
          color={color}
          selected={selected}
          animated={animated}
          strokeStyle={previewEdge || isDashedForSuggestion ? 'dashed' : strokeStyle}
          isReadOnly={isReadOnly}
          style={style}
          opacity={opacity}
          pathRef={pathRef}
        />

        {showEditingChrome &&
          geometry.segments.map((segment, index) => {
            if (!isSegmentInteractable(segment) || !isSegmentPerpendicular(segment)) return null;
            return (
              <SegmentDragHandle
                key={segment.id}
                segment={segment}
                segmentIndex={index}
                handlers={editor.segmentHandlers}
              />
            );
          })}

        {editingEnabled &&
          waypoints.map((waypoint, index) => (
            <WaypointHandle
              key={waypoint.id}
              waypoint={waypoint}
              index={index}
              forceVisible={showEditingChrome}
              handlers={editor.waypointHandlers}
            />
          ))}

        {!hideArrowHead && (
          <EdgeArrow
            target={arrowTarget}
            angle={geometry.arrow.angle}
            offset={geometry.arrow.offset}
            color={color}
            opacity={opacity}
          />
        )}

        {execution.animation}

        {typeof label === 'string' && label.length > 0 && (
          <EdgeLabel
            x={geometry.labelPoint.x}
            y={geometry.labelPoint.y}
            text={label}
            borderColor={color}
            onClick={isReadOnly ? undefined : onLabelClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
          />
        )}
      </g>

      {toolbarEnabled && toolbar.showToolbar && toolbar.toolbarPositioning && (
        <EdgeToolbar
          edgeId={id}
          visible={toolbar.showToolbar}
          positioning={toolbar.toolbarPositioning}
          config={toolbar.config}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
        />
      )}
    </>
  );
}, areEdgePropsEqual);

/**
 * Which ends get node-face clearance: none at an end the router placed, and `handleClearance` at
 * an end drawn from its handle.
 */
function endClearance(
  handleClearance: boolean,
  sourceRouted: boolean,
  targetRouted: boolean
): boolean | 'source' | 'target' {
  if (!handleClearance || (sourceRouted && targetRouted)) return false;
  if (sourceRouted) return 'target';
  if (targetRouted) return 'source';
  return true;
}
