import {
  type EdgeProps,
  type EdgeTypes,
  Position,
  type ReactFlowState,
  useStore,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useBaseCanvasModeOr } from '../BaseCanvas';
import { EDGE_CONSTANTS, EMPTY_WAYPOINTS } from '../Edges/shared/constants';
import {
  buildPathVertices,
  getPathArcMidpoint,
  isSegmentInteractable,
  isSegmentPerpendicular,
} from '../Edges/shared/geometry';
import { useEdgeGeometry, useNodeDragRebalance, useWaypointEditor } from '../Edges/shared/hooks';
import { EdgePath, SegmentDragHandle, WaypointHandle } from '../Edges/shared/primitives';
import { resolveEdgeColor } from '../Edges/shared/resolveEdgeColor';
import type { Point, Waypoint } from '../Edges/shared/types';
import { generateWaypointId } from '../Edges/shared/waypoints';
import { EdgeToolbar } from '../Toolbar/EdgeToolbar';
import type {
  EdgeToolbarConfig,
  EdgeToolbarPositionData,
} from '../Toolbar/EdgeToolbar/EdgeToolbar.types';
import { BpmnEdgeLabel } from './BpmnEdgeLabel';
import {
  type BpmnEdge as BpmnEdgeModel,
  useBpmnActions,
  useBpmnOverlay,
  useBpmnStrings,
} from './bpmn.model';

type EdgeKind = 'sequence' | 'message' | 'association' | 'data';

const HOLLOW_FILL = 'var(--canvas-background, var(--color-background))';
const DOTTED = '2,5';
// BPMN flows carry as much meaning as the shapes, so they read stronger than Flow's edges:
// the resting color matches the element borders.
const REST_COLOR = 'var(--foreground-muted)';
const STROKE = { strokeWidth: 2 };
// Important, since the path and its handles set their own pointer events inline.
const DIMMED = 'opacity-30 transition-opacity duration-100 [&_*]:pointer-events-none!';
const SELECTED_STROKE = { strokeWidth: 4 };
// The arrowhead BPMN draws today: 8px long and 12px wide, its corners rounded by a 2px stroke.
const ARROW_LENGTH = 8;
const ARROW_HALF_WIDTH = 6;
const ARROW_STROKE = {
  strokeWidth: 2,
  strokeLinejoin: 'round' as const,
  strokeLinecap: 'round' as const,
  pointerEvents: 'none' as const,
};
const RECONNECT_HANDLE_RADIUS = 5;

const DIRECTION: Record<Position, Point> = {
  [Position.Right]: { x: 1, y: 0 },
  [Position.Left]: { x: -1, y: 0 },
  [Position.Top]: { x: 0, y: -1 },
  [Position.Bottom]: { x: 0, y: 1 },
};

// Toolbar center, measured from the path.
const TOOLBAR_OFFSET = 24;
// `CanvasInlineButton` is 28px across, with 4px between buttons.
const BUTTON_SIZE = 28;
const BUTTON_GAP = 4;
// From the path to the toolbar's near edge. An unplaced label keeps the same gap on the other side.
const PATH_GAP = TOOLBAR_OFFSET - BUTTON_SIZE / 2;
// How far a dragged label's center may stray from the path, as BPMN keeps it today.
const LABEL_REACH = 40;
// Space kept between a label and a toolbar moved off it.
const LABEL_GAP = 4;
// Reaches past that space, and past the 0-4px between the toolbar and the path's hit area.
const HOVER_BRIDGE = LABEL_GAP + 4;
// Until the label is measured: one line of a short word.
const UNMEASURED_LABEL = { width: 48, height: 20 };

type Box = { center: Point; width: number; height: number };
type ToolbarPlacement = {
  positioning: EdgeToolbarPositionData;
  bridge: { side: 'left' | 'bottom'; size: number };
  /** The direction the toolbar's box was sized for, so the buttons lay out to fit it. */
  layout: 'row' | 'column';
};

const overlaps = (a: Box, b: Box, margin: number) =>
  Math.abs(a.center.x - b.center.x) < (a.width + b.width) / 2 + margin &&
  Math.abs(a.center.y - b.center.y) < (a.height + b.height) / 2 + margin;

/** Whether the segment the anchor lies on runs more up and down than across. */
function runsVertically(anchor: Point, pathPoints: readonly Point[]): boolean {
  let nearest = Number.POSITIVE_INFINITY;
  let vertical = false;
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const a = pathPoints[i]!;
    const b = pathPoints[i + 1]!;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const detour =
      Math.hypot(anchor.x - a.x, anchor.y - a.y) + Math.hypot(b.x - anchor.x, b.y - anchor.y);
    if (detour - length < nearest) {
      nearest = detour - length;
      vertical = Math.abs(b.y - a.y) > Math.abs(b.x - a.x);
    }
  }
  return vertical;
}

const NO_OFFSET: Point = { x: 0, y: 0 };

/**
 * How far an unplaced label moves off the midpoint while its flow is selected, opposite the
 * toolbar: below a horizontal run, left of a vertical one. It is placed by its near edge, so a
 * label that wraps grows away from the path.
 */
function selectedLabelOffset(vertical: boolean, size: { width: number; height: number }): Point {
  return vertical
    ? { x: -PATH_GAP - size.width / 2, y: 0 }
    : { x: 0, y: PATH_GAP + size.height / 2 };
}

function nearestOnPath(point: Point, pathPoints: readonly Point[]): Point {
  let nearest = pathPoints[0] ?? point;
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const a = pathPoints[i]!;
    const b = pathPoints[i + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    const t =
      lengthSquared === 0
        ? 0
        : Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
    const candidate = { x: a.x + t * dx, y: a.y + t * dy };
    const distance = Math.hypot(point.x - candidate.x, point.y - candidate.y);
    if (distance < best) {
      best = distance;
      nearest = candidate;
    }
  }
  return nearest;
}

/** Holds a label's center within `LABEL_REACH` of the nearest point on the path. */
function clampLabel(center: Point, pathPoints: readonly Point[]): Point {
  const near = nearestOnPath(center, pathPoints);
  const distance = Math.hypot(center.x - near.x, center.y - near.y);
  if (distance <= LABEL_REACH) return center;
  const scale = LABEL_REACH / distance;
  return { x: near.x + (center.x - near.x) * scale, y: near.y + (center.y - near.y) * scale };
}

/**
 * Fixed toolbar spot at the path's midpoint, in place of apollo's pointer-following one: above a
 * horizontal run, beside a vertical run. Only a label that would sit under it moves it, to just
 * above the label, however many lines the label runs to.
 */
function placeToolbar(
  anchor: Point,
  vertical: boolean,
  label: Box | null,
  buttons: number
): ToolbarPlacement {
  // A column beside a vertical run, so the buttons do not reach back across the path.
  const span = buttons * BUTTON_SIZE + (buttons - 1) * BUTTON_GAP;
  const toolbar: Box = vertical
    ? { center: { x: anchor.x + TOOLBAR_OFFSET, y: anchor.y }, width: BUTTON_SIZE, height: span }
    : { center: { x: anchor.x, y: anchor.y - TOOLBAR_OFFSET }, width: span, height: BUTTON_SIZE };

  if (label && overlaps(toolbar, label, LABEL_GAP)) {
    const y = label.center.y - label.height / 2 - LABEL_GAP - BUTTON_SIZE / 2;
    return {
      positioning: { pathPosition: anchor, offsetPosition: { x: label.center.x, y } },
      bridge: { side: 'bottom', size: HOVER_BRIDGE },
      layout: 'row',
    };
  }
  return {
    positioning: { pathPosition: anchor, offsetPosition: toolbar.center },
    bridge: { side: vertical ? 'left' : 'bottom', size: HOVER_BRIDGE },
    layout: vertical ? 'column' : 'row',
  };
}

/** Unit direction of travel along the first or last segment that has any length. */
function segmentDirection(points: readonly Point[], end: 'first' | 'last'): Point | undefined {
  const last = points.length - 1;
  for (let i = 0; i < last; i++) {
    const from = end === 'first' ? points[i]! : points[last - i - 1]!;
    const to = end === 'first' ? points[i + 1]! : points[last - i]!;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (length > 0) return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  }
  return undefined;
}

// Within half a pixel, so a dock rebuilt from its anchor and offset still counts as unmoved.
const near = (point: Point, x: number, y: number) =>
  Math.abs(point.x - x) < 0.5 && Math.abs(point.y - y) < 0.5;

/** Whether the node, or any node it sits in, is being dragged. */
function isMoving(state: ReactFlowState, nodeId: string) {
  for (let node = state.nodeLookup.get(nodeId); node; ) {
    if (node.dragging) return true;
    node = node.parentId ? state.nodeLookup.get(node.parentId) : undefined;
  }
  return false;
}

const samePoints = (a: Point[], b: Point[]) =>
  a.length === b.length && a.every((point, i) => point.x === b[i]!.x && point.y === b[i]!.y);

/**
 * BPMN stores the whole polyline (source anchor, bends, target anchor) with no ids; apollo's
 * editor wants only the bends, each with a stable id. This is the render-time adapter: ids are
 * kept while the stored positions still match what the editor last wrote.
 */
function useBendWaypoints(stored: Point[] | undefined) {
  const cache = useRef<Waypoint[]>(EMPTY_WAYPOINTS);
  const bends = useMemo(() => {
    const next = stored && stored.length > 2 ? stored.slice(1, -1) : [];
    if (!samePoints(cache.current, next)) {
      cache.current = next.length
        ? next.map((point) => ({ ...point, id: generateWaypointId() }))
        : EMPTY_WAYPOINTS;
    }
    return cache.current;
  }, [stored]);
  return { bends, cache };
}

/** Start-of-flow markers: default slash, conditional diamond, message circle. */
function SourceMarker({
  kind,
  origin,
  direction,
  color,
}: {
  kind: 'default' | 'conditional' | 'message';
  origin: Point;
  /** Unit vector along the flow's first segment. */
  direction: Point;
  color: string;
}) {
  const d = direction;
  const n = { x: -d.y, y: d.x };
  const at = (along: number, across: number) =>
    `${origin.x + d.x * along + n.x * across},${origin.y + d.y * along + n.y * across}`;
  const stroke = { stroke: color, strokeWidth: 2, pointerEvents: 'none' as const };

  if (kind === 'default') {
    return <polyline points={`${at(7, 5)} ${at(12, -5)}`} fill="none" {...stroke} />;
  }
  if (kind === 'conditional') {
    return (
      <polygon
        points={`${at(0, 0)} ${at(7, 4)} ${at(14, 0)} ${at(7, -4)}`}
        fill={HOLLOW_FILL}
        {...stroke}
      />
    );
  }
  return (
    <circle cx={origin.x + d.x * 5} cy={origin.y + d.y * 5} r={4} fill={HOLLOW_FILL} {...stroke} />
  );
}

/**
 * `filled` ends a sequence flow, `hollow` a message flow, `open` an association or a data
 * association. The tip vertex is the end of the path, so the rounded corner reaches 1px past it.
 */
function Arrowhead({
  variant,
  tip,
  angle,
  color,
}: {
  variant: 'filled' | 'hollow' | 'open';
  tip: Point;
  /** Direction the flow arrives in, in radians. */
  angle: number;
  color: string;
}) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const wing = (side: number) =>
    `${tip.x - ARROW_LENGTH * cos - side * ARROW_HALF_WIDTH * sin},${
      tip.y - ARROW_LENGTH * sin + side * ARROW_HALF_WIDTH * cos
    }`;
  if (variant === 'open') {
    return (
      <polyline
        data-bpmn-open-arrow
        points={`${wing(-1)} ${tip.x},${tip.y} ${wing(1)}`}
        fill="none"
        stroke={color}
        {...ARROW_STROKE}
      />
    );
  }
  return (
    <path
      data-bpmn-arrow={variant}
      d={`M${wing(-1)} L${tip.x},${tip.y} L${wing(1)} Z`}
      fill={variant === 'filled' ? color : HOLLOW_FILL}
      stroke={color}
      {...ARROW_STROKE}
    />
  );
}

/** The stored point with the handle anchor's offset to it, so a dock follows its node. */
type Dock = { stored: Point[]; source: Point; target: Point };

function BpmnEdgeBase({
  kind,
  id,
  selected,
  source,
  target,
  sourceX: sourceAnchorX,
  sourceY: sourceAnchorY,
  sourcePosition = Position.Right,
  targetX: targetAnchorX,
  targetY: targetAnchorY,
  targetPosition = Position.Left,
  data,
}: EdgeProps<BpmnEdgeModel> & { kind: EdgeKind }) {
  const canEdit = useBaseCanvasModeOr('design') === 'design';
  const actions = useBpmnActions();
  const strings = useBpmnStrings();
  const overlay = useBpmnOverlay();
  const [isHovered, setIsHovered] = useState(false);
  const onMouseEnter = useCallback(() => setIsHovered(true), []);
  const onMouseLeave = useCallback(() => setIsHovered(false), []);
  const [labelSize, setLabelSize] = useState(UNMEASURED_LABEL);
  const pathRef = useRef<SVGPathElement | null>(null);

  const orthogonal = kind === 'sequence' || kind === 'message';
  // As in BPMN today: the path is only adjustable once the edge is selected.
  const editingEnabled = orthogonal && canEdit && !!selected;
  const stored = data?.waypoints && data.waypoints.length >= 2 ? data.waypoints : null;
  const { bends, cache } = useBendWaypoints(data?.waypoints);

  // xyflow only marks the node under the pointer, so a node moved with its parent (a pool, a
  // boundary event's activity) counts as moving through its ancestors.
  const endMoving = useStore(
    (state: ReactFlowState) => isMoving(state, source) || isMoving(state, target)
  );
  // The ends themselves, which is when the rebalancer moves a selected flow's bends.
  const endsDragging = useStore(
    (state: ReactFlowState) =>
      !!(state.nodeLookup.get(source)?.dragging || state.nodeLookup.get(target)?.dragging)
  );

  // A stored dock need not be the handle's anchor (the center of a side). Its offset from the
  // anchor is taken when the stored route changes and then kept, so the dock is exactly as
  // stored at rest and moves with its node until the host stores the next route.
  const dock = useRef<Dock | null>(null);
  if (!stored) {
    dock.current = null;
  } else if (!dock.current || !samePoints(dock.current.stored, stored)) {
    const first = stored[0]!;
    const last = stored[stored.length - 1]!;
    dock.current = {
      stored,
      source: { x: first.x - sourceAnchorX, y: first.y - sourceAnchorY },
      target: { x: last.x - targetAnchorX, y: last.y - targetAnchorY },
    };
  }
  const startX = sourceAnchorX + (dock.current?.source.x ?? 0);
  const startY = sourceAnchorY + (dock.current?.source.y ?? 0);
  const endX = targetAnchorX + (dock.current?.target.x ?? 0);
  const endY = targetAnchorY + (dock.current?.target.y ?? 0);
  const drifted =
    !!stored && !(near(stored[0]!, startX, startY) && near(stored[stored.length - 1]!, endX, endY));
  // Both docks moved by the same amount, as when their pool is dragged: the whole route moves
  // with them. Left to the rebalancer while it is moving a selected flow's bends itself.
  const shiftX = stored ? startX - stored[0]!.x : 0;
  const shiftY = stored ? startY - stored[0]!.y : 0;
  const groupMove =
    drifted &&
    !(editingEnabled && endsDragging) &&
    near(stored![stored!.length - 1]!, endX - shiftX, endY - shiftY);
  const followed = useMemo(
    () =>
      groupMove
        ? bends.map((bend) => ({ ...bend, x: bend.x + shiftX, y: bend.y + shiftY }))
        : bends,
    [groupMove, bends, shiftX, shiftY]
  );

  // apollo's edge geometry pulls each end in by the arrow offset, as for handles that sit
  // outside the node. BPMN docks are on the border, so push them out by as much.
  const sourceX = startX + DIRECTION[sourcePosition].x * EDGE_CONSTANTS.ARROW_OFFSET;
  const sourceY = startY + DIRECTION[sourcePosition].y * EDGE_CONSTANTS.ARROW_OFFSET;
  const targetX = endX + DIRECTION[targetPosition].x * EDGE_CONSTANTS.ARROW_OFFSET;
  const targetY = endY + DIRECTION[targetPosition].y * EDGE_CONSTANTS.ARROW_OFFSET;

  // Controlled: every edit goes to the host's model, never to the xyflow store. What is written
  // is the route as apollo draws it for `next`, corners included, so drawing the stored polyline
  // as is gives the same line back.
  const { setWaypoints } = actions;
  const onWaypointsChange = useCallback(
    (next: Waypoint[]) => {
      const vertices = buildPathVertices(
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        next
      );
      const previous = cache.current;
      cache.current = vertices.slice(1, -1).map((vertex) => {
        const kept =
          (vertex.waypointIndex >= 0 ? next[vertex.waypointIndex] : undefined) ??
          previous.find((waypoint) => waypoint.x === vertex.x && waypoint.y === vertex.y);
        return kept ?? { id: generateWaypointId(), x: vertex.x, y: vertex.y };
      });
      setWaypoints(
        id,
        vertices.map(({ x, y }) => ({ x, y }))
      );
    },
    [cache, id, setWaypoints, sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition]
  );

  // Whether the rebalancer stored the route at the end of this drag, so the fallback below does
  // not write the pre-drag bends over it.
  const rebalanceSaved = useRef(false);
  const onRebalance = useCallback(
    (next: Waypoint[]) => {
      rebalanceSaved.current = true;
      onWaypointsChange(next);
    },
    [onWaypointsChange]
  );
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
    waypoints: followed,
    enabled: editingEnabled,
    onChange: onRebalance,
  });

  // Once a dock has moved off the stored route (a drag, a parent's drag, a keyboard nudge), the
  // stored bends no longer meet it, so the route is derived and stored again when the move
  // settles. The rebalancer stores it itself for a selected flow whose bends follow the node.
  // Runs after the rebalancer's layout effect, since that hook is called first.
  const savedDocks = useRef<string | null>(null);
  useLayoutEffect(() => {
    const docks = `${startX},${startY},${endX},${endY}`;
    if (rebalanceSaved.current) {
      rebalanceSaved.current = false;
      savedDocks.current = docks;
      return;
    }
    // The host has the route: a later move to the same spot (after an undo) is a new write.
    if (!drifted) savedDocks.current = null;
    if (!drifted || endMoving || !stored || !canEdit) return;
    // Once per position, while the host has yet to apply it.
    if (savedDocks.current === docks) return;
    savedDocks.current = docks;
    // A straight kind keeps its bends as they are; routing them would make it orthogonal.
    if (!orthogonal) {
      setWaypoints(id, [
        { x: startX, y: startY },
        ...waypoints.map(({ x, y }) => ({ x, y })),
        { x: endX, y: endY },
      ]);
      return;
    }
    onWaypointsChange(waypoints);
  });

  const filledArrow = kind === 'sequence';
  const geometry = useEdgeGeometry({
    routing: 'waypoint',
    edgeId: id,
    sourceNodeId: source,
    targetNodeId: target,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    waypoints,
    enableSegments: editingEnabled,
    enableLineJumps: orthogonal,
    // Once a dock has moved the stored bends no longer meet it, so the route is derived.
    verbatimWaypoints: !!stored && !drifted,
  });

  const editor = useWaypointEditor({
    edgeId: id,
    waypoints,
    pathPoints: geometry.pathPoints,
    enabled: editingEnabled,
    onChange: onWaypointsChange,
    buildPath: geometry.buildPath,
  });

  const color = resolveEdgeColor({
    selected,
    isHovered,
    isInvalid: false,
    isDiffAdded: false,
    isDiffRemoved: false,
    suggestionType: data?.modification,
    previewEdge: false,
    // The lowest-priority slot above the default, so hover, selection and diff colors still win.
    statusColor: REST_COLOR,
  });

  const dimmed = data?.dimmed === true;
  const toolbarEnabled = canEdit && (isHovered || !!selected) && !editor.isDragging && !dimmed;
  const { insertOnEdge, deleteEdge, startReconnect } = actions;
  const toolbarConfig = useMemo<EdgeToolbarConfig>(
    () => ({
      actions: [
        ...(kind === 'sequence' && insertOnEdge
          ? [{ id: 'add-element', icon: 'plus', label: strings.addElement, onAction: insertOnEdge }]
          : []),
        { id: 'delete', icon: 'trash-2', label: strings.delete, onAction: deleteEdge },
      ],
    }),
    [deleteEdge, insertOnEdge, kind, strings.addElement, strings.delete]
  );

  const pathPoints = geometry.pathPoints;
  // Without a stored route the ends are the anchors; with one, its docks.
  const origin = useMemo(() => ({ x: startX, y: startY }), [startX, startY]);
  const tip = useMemo(() => ({ x: endX, y: endY }), [endX, endY]);
  // A straight kind is drawn through its stored bends as given.
  const line = useMemo(() => [origin, ...waypoints, tip], [origin, waypoints, tip]);
  const straight = `M${line.map((point) => `${point.x},${point.y}`).join(' L')}`;

  // Markers follow the first and last segments, which a stored route may run at any angle.
  const drawn = orthogonal ? pathPoints : line;
  const startDirection = segmentDirection(drawn, 'first') ?? DIRECTION[sourcePosition];
  const endDirection = segmentDirection(drawn, 'last');
  const endAngle = endDirection ? Math.atan2(endDirection.y, endDirection.x) : geometry.arrow.angle;

  const midPoint = useMemo(
    () => (orthogonal ? geometry.labelPoint : getPathArcMidpoint(line)),
    [orthogonal, geometry.labelPoint, line]
  );
  const vertical = useMemo(() => runsVertically(midPoint, drawn), [midPoint, drawn]);
  const storedLabelPoint = data?.labelPosition;
  const labelAnchor = storedLabelPoint ?? midPoint;
  // As BPMN today: on the path at rest, moved clear of it while the flow is selected.
  const labelOffset = useMemo(
    () => (!storedLabelPoint && selected ? selectedLabelOffset(vertical, labelSize) : NO_OFFSET),
    [storedLabelPoint, selected, vertical, labelSize]
  );
  const labelPoint = useMemo(
    () => ({ x: labelAnchor.x + labelOffset.x, y: labelAnchor.y + labelOffset.y }),
    [labelAnchor, labelOffset]
  );
  const constrainLabel = useCallback((center: Point) => clampLabel(center, drawn), [drawn]);
  // The toolbar stays on the path; it only clears the label when the label sits there too.
  const { renameEdge, moveEdgeLabel } = actions;
  const labelPlaceholder = canEdit && !!renameEdge && !!selected && !data?.label;
  const hasLabel = !!data?.label || labelPlaceholder;
  const toolbarPlacement = useMemo(
    () =>
      placeToolbar(
        midPoint,
        vertical,
        hasLabel ? { center: labelPoint, ...labelSize } : null,
        toolbarConfig.actions.length
      ),
    [midPoint, vertical, hasLabel, labelPoint, labelSize, toolbarConfig]
  );
  const associationDirection = data?.associationDirection ?? 'none';
  const sourceMarker =
    kind === 'message'
      ? 'message'
      : kind === 'sequence' && data?.defaultFlow
        ? 'default'
        : kind === 'sequence' && data?.conditionExpression
          ? 'conditional'
          : null;

  return (
    <>
      <g
        data-edge-hovered={isHovered || undefined}
        data-dimmed={dimmed || undefined}
        className={dimmed ? DIMMED : undefined}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
      >
        <EdgePath
          id={id}
          d={orthogonal ? geometry.edgePath : straight}
          color={color}
          selected={selected}
          strokeStyle={kind === 'message' ? 'dashed' : 'solid'}
          dasharray={orthogonal ? undefined : DOTTED}
          isReadOnly={!canEdit}
          style={selected ? SELECTED_STROKE : STROKE}
          enforceStrokeWidth
          pathRef={pathRef}
        />

        {editingEnabled &&
          geometry.segments.map((segment, index) =>
            isSegmentInteractable(segment) && isSegmentPerpendicular(segment) ? (
              <SegmentDragHandle
                key={segment.id}
                segment={segment}
                segmentIndex={index}
                handlers={editor.segmentHandlers}
              />
            ) : null
          )}
        {editingEnabled &&
          waypoints.map((waypoint, index) => (
            <WaypointHandle
              key={waypoint.id}
              waypoint={waypoint}
              index={index}
              forceVisible
              handlers={editor.waypointHandlers}
            />
          ))}

        {filledArrow && <Arrowhead variant="filled" tip={tip} angle={endAngle} color={color} />}
        {kind === 'message' && (
          <Arrowhead variant="hollow" tip={tip} angle={endAngle} color={color} />
        )}
        {(kind === 'data' || (kind === 'association' && associationDirection !== 'none')) && (
          <Arrowhead variant="open" tip={tip} angle={endAngle} color={color} />
        )}
        {kind === 'association' && associationDirection === 'both' && (
          <Arrowhead
            variant="open"
            tip={origin}
            // Against the first segment, which a bent association need not run parallel to the last.
            angle={Math.atan2(-startDirection.y, -startDirection.x)}
            color={color}
          />
        )}
        {sourceMarker && (
          <SourceMarker
            kind={sourceMarker}
            origin={origin}
            direction={startDirection}
            color={color}
          />
        )}

        {startReconnect &&
          canEdit &&
          selected &&
          (['source', 'target'] as const).map((end) => {
            const at = end === 'source' ? origin : tip;
            return (
              <circle
                key={end}
                data-bpmn-reconnect={end}
                className="nodrag nopan"
                cx={at.x}
                cy={at.y}
                r={RECONNECT_HANDLE_RADIUS}
                fill={HOLLOW_FILL}
                stroke={color}
                strokeWidth={2}
                style={{ cursor: 'move', pointerEvents: 'all' }}
                onMouseDown={(event) => {
                  event.stopPropagation();
                  startReconnect(id, end, event);
                }}
              />
            );
          })}

        {hasLabel && (
          <BpmnEdgeLabel
            edgeId={id}
            x={labelAnchor.x}
            y={labelAnchor.y}
            offset={labelOffset}
            text={data?.label}
            // The text stays muted unless a suggestion colors it.
            color={data?.modification ? color : undefined}
            selected={selected}
            zIndex={overlay?.zIndex}
            dimmed={dimmed}
            onSizeChange={setLabelSize}
            onRename={canEdit ? renameEdge : undefined}
            onMove={canEdit ? moveEdgeLabel : undefined}
            constrain={constrainLabel}
          />
        )}
      </g>

      {toolbarEnabled && (
        <EdgeToolbar
          edgeId={id}
          visible
          positioning={toolbarPlacement.positioning}
          hoverBridge={toolbarPlacement.bridge}
          config={toolbarConfig}
          layout={toolbarPlacement.layout}
          // Above the flow labels the overlay lifts to the same layer.
          zIndex={overlay ? overlay.zIndex + 1 : undefined}
          onMouseEnter={onMouseEnter}
          onMouseLeave={onMouseLeave}
        />
      )}
    </>
  );
}

const forKind = (kind: EdgeKind) =>
  memo(function BpmnEdge(props: EdgeProps<BpmnEdgeModel>) {
    return <BpmnEdgeBase {...props} kind={kind} />;
  });

/** Each kind on its own, for a host that registers edge kinds one at a time. */
export const BpmnSequenceFlowEdge = forKind('sequence');
export const BpmnMessageFlowEdge = forKind('message');
export const BpmnAssociationEdge = forKind('association');
export const BpmnDataAssociationEdge = forKind('data');

/** Keyed by BPMN `$type`, as a host registers its edge types. */
export const bpmnEdgeTypes: EdgeTypes = {
  'bpmn:SequenceFlow': BpmnSequenceFlowEdge,
  'bpmn:MessageFlow': BpmnMessageFlowEdge,
  'bpmn:Association': BpmnAssociationEdge,
  'bpmn:DataInputAssociation': BpmnDataAssociationEdge,
  'bpmn:DataOutputAssociation': BpmnDataAssociationEdge,
};
