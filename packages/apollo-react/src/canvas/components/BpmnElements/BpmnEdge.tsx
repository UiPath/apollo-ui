import {
  EdgeLabelRenderer,
  type EdgeProps,
  type EdgeTypes,
  Position,
  type ReactFlowState,
  useStore,
  ViewportPortal,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ElementStatusValues } from '../../types/execution';
import { ValidationErrorSeverity } from '../../types/validation';
import { useBaseCanvasModeOr } from '../BaseCanvas';
import { edgeTargetStatusToEdgeColor, getStatusAnimation } from '../Edges/EdgeUtils';
import { EDGE_CONSTANTS, EMPTY_WAYPOINTS } from '../Edges/shared/constants';
import {
  buildPathVertices,
  getPathArcMidpoint,
  getPathArcPoint,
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
  EdgeToolbarActionItem,
  EdgeToolbarConfig,
} from '../Toolbar/EdgeToolbar/EdgeToolbar.types';
import { BpmnEdgeLabel } from './BpmnEdgeLabel';
import { Arrowhead, HOLLOW_FILL, SourceMarker } from './BpmnEdgeMarkers';
import {
  clampLabel,
  NO_OFFSET,
  placeToolbar,
  runsVertically,
  segmentDirection,
  selectedLabelOffset,
} from './bpmn.edgeGeometry';
import { selectNotSeveral, selectSeveralSelected } from './bpmn.elementState';
import {
  type BpmnEdgeData,
  type BpmnEdge as BpmnEdgeModel,
  type BpmnWaypointsChange,
  useBpmnActions,
  useBpmnOverlay,
  useBpmnStrings,
} from './bpmn.model';

type EdgeKind = 'sequence' | 'message' | 'association' | 'data';

const DOTTED = '2,5';
// As BPMN draws a message flow today.
const MESSAGE_DASH = '10,11';
// BPMN flows carry as much meaning as the shapes, so they read stronger than Flow's edges:
// the resting color matches the element borders.
const REST_COLOR = 'var(--foreground-muted)';
const STROKE = { strokeWidth: 2 };
// Important, since the path and its handles set their own pointer events inline.
const DIMMED = 'opacity-30 transition-opacity duration-100 [&_*]:pointer-events-none!';
const SELECTED_STROKE = { strokeWidth: 4 };
const RECONNECT_HANDLE_RADIUS = 5;

const DIRECTION: Record<Position, Point> = {
  [Position.Right]: { x: 1, y: 0 },
  [Position.Left]: { x: -1, y: 0 },
  [Position.Top]: { x: 0, y: -1 },
  [Position.Bottom]: { x: 0, y: 1 },
};

// Until the label is measured: one line of a short word.
const UNMEASURED_LABEL = { width: 48, height: 20 };

const stopPropagation = (event: React.SyntheticEvent) => event.stopPropagation();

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

/** The status a flow shows, as on nodes: `None` and an info validation are no status. */
function shownStatus({ executionStatus, validationStatus }: BpmnEdgeData) {
  if (executionStatus && executionStatus !== ElementStatusValues.None) return executionStatus;
  if (validationStatus && validationStatus !== ValidationErrorSeverity.INFO)
    return validationStatus;
  return undefined;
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

/** The stored point with the handle anchor's offset to it, so a dock follows its node. */
type Dock = { stored: Point[]; source: Point; target: Point };

function BpmnEdgeBase({
  kind,
  id,
  type,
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

  // In a multi-selection a flow keeps its selected stroke but leaves its edit mode: no toolbar,
  // handles or selected label.
  const severalSelected = useStore(selected ? selectSeveralSelected : selectNotSeveral);
  const soleSelected = !!selected && !severalSelected;
  const orthogonal = kind === 'sequence' || kind === 'message';
  // A selected flow's bends follow a dragged end, whatever else is selected.
  const followsEnds = orthogonal && canEdit && !!selected;
  // As in BPMN today: the path is only adjustable once the flow alone is selected.
  const editingEnabled = followsEnds && soleSelected;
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
  // Both docks moved by the same amount, as when their pool is dragged or both ends are: the
  // whole route moves with them, drawn and stored as it was. The rebalancer translates a
  // selected flow's bends itself while its ends are dragged.
  const shiftX = stored ? startX - stored[0]!.x : 0;
  const shiftY = stored ? startY - stored[0]!.y : 0;
  const groupMove = drifted && near(stored![stored!.length - 1]!, endX - shiftX, endY - shiftY);
  const translate = groupMove && !(followsEnds && endsDragging);
  const followed = useMemo(
    () =>
      translate
        ? bends.map((bend) => ({ ...bend, x: bend.x + shiftX, y: bend.y + shiftY }))
        : bends,
    [translate, bends, shiftX, shiftY]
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
    (next: Waypoint[], source: BpmnWaypointsChange['source']) => {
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
        vertices.map(({ x, y }) => ({ x, y })),
        { source }
      );
    },
    [cache, id, setWaypoints, sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition]
  );
  const onDragFrame = useCallback(
    (next: Waypoint[]) => onWaypointsChange(next, 'drag'),
    [onWaypointsChange]
  );
  const onRouteCommit = useCallback(
    (next: Waypoint[], change: 'drag' | 'edit') =>
      onWaypointsChange(next, change === 'drag' ? 'drag-end' : 'edit'),
    [onWaypointsChange]
  );

  // Bends kept as they are, between the docks: for a straight kind, or a route moved whole.
  const storeAsIs = (next: Waypoint[], source: BpmnWaypointsChange['source']) =>
    setWaypoints(
      id,
      [{ x: startX, y: startY }, ...next.map(({ x, y }) => ({ x, y })), { x: endX, y: endY }],
      { source }
    );

  // Whether the rebalancer stored the route at the end of this drag, so the fallback below does
  // not write the pre-drag bends over it.
  const rebalanceSaved = useRef(false);
  // The rebalancer stores the route from a layout effect, through the callback it saw a render
  // ago. Read through a ref refreshed first, so a drag that ends with a final move stores that.
  const writeRoute = useRef(onWaypointsChange);
  useLayoutEffect(() => {
    writeRoute.current = groupMove ? storeAsIs : onWaypointsChange;
  });
  const onRebalance = useCallback((next: Waypoint[]) => {
    rebalanceSaved.current = true;
    writeRoute.current(next, 'node-move');
  }, []);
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
    enabled: followsEnds,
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
    // A straight kind keeps its bends as they are; routing them would make it orthogonal. A route
    // moved whole is stored as moved, so a diagonal one gains no elbows.
    if (!orthogonal || groupMove) {
      storeAsIs(waypoints, 'node-move');
      return;
    }
    onWaypointsChange(waypoints, 'node-move');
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
    // Once a dock has moved the stored bends no longer meet it, so the route is derived, unless
    // the whole route moved with it.
    verbatimWaypoints: !!stored && (!drifted || groupMove),
  });

  const editor = useWaypointEditor({
    edgeId: id,
    waypoints,
    pathPoints: geometry.pathPoints,
    enabled: editingEnabled,
    onChange: onDragFrame,
    onCommit: onRouteCommit,
    buildPath: geometry.buildPath,
  });

  const status = data && shownStatus(data);
  const insertTarget = data?.insertTarget === true;
  const color = resolveEdgeColor({
    // As a node keeps its status colors when selected or hovered; the halo still marks selection.
    selected: selected && !status,
    isHovered: isHovered && !status,
    isInvalid: false,
    isDiffAdded: false,
    isDiffRemoved: false,
    suggestionType: data?.modification,
    previewEdge: insertTarget,
    statusColor: status ? edgeTargetStatusToEdgeColor[status] : REST_COLOR,
  });

  const dimmed = data?.dimmed === true;
  const { insertOnEdge, deleteEdge, startReconnect, edgeToolbar } = actions;
  // Test ids as on the node toolbar, so one end-to-end suite drives both.
  const defaultToolbar = useMemo<EdgeToolbarActionItem[]>(
    () => [
      ...(kind === 'sequence' && insertOnEdge
        ? [
            {
              id: 'add-element',
              icon: 'plus',
              label: strings.addElement,
              testId: 'toolbar-item-add-element',
              // The host's actions take what they document, not the button pressed too.
              onAction: (edgeId: string, position: Point) => insertOnEdge(edgeId, position),
            },
          ]
        : []),
      {
        id: 'delete',
        icon: 'trash-2',
        label: strings.delete,
        testId: 'toolbar-item-delete',
        onAction: (edgeId: string) => deleteEdge(edgeId),
      },
    ],
    [deleteEdge, insertOnEdge, kind, strings.addElement, strings.delete]
  );
  const toolbarConfig = useMemo<EdgeToolbarConfig>(
    () => ({
      actions: edgeToolbar
        ? edgeToolbar({ id, type: type ?? '', data: data ?? {} }, defaultToolbar)
        : defaultToolbar,
    }),
    [edgeToolbar, id, type, data, defaultToolbar]
  );
  const toolbarEnabled =
    canEdit &&
    (selected ? soleSelected : isHovered) &&
    !editor.isDragging &&
    !dimmed &&
    toolbarConfig.actions.length > 0;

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
    () =>
      !storedLabelPoint && soleSelected ? selectedLabelOffset(vertical, labelSize) : NO_OFFSET,
    [storedLabelPoint, soleSelected, vertical, labelSize]
  );
  const labelPoint = useMemo(
    () => ({ x: labelAnchor.x + labelOffset.x, y: labelAnchor.y + labelOffset.y }),
    [labelAnchor, labelOffset]
  );
  const constrainLabel = useCallback((center: Point) => clampLabel(center, drawn), [drawn]);
  // The toolbar stays on the path; it only clears the label when the label sits there too.
  const { renameEdge, moveEdgeLabel } = actions;
  const labelPlaceholder = canEdit && !!renameEdge && soleSelected && !data?.label;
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
  const pathControl = data?.pathControl;
  // As the labels and toolbar: in the overlay's layer when the host stacks nodes and edges.
  const ControlLayer = overlay ? ViewportPortal : EdgeLabelRenderer;
  const controlAt = pathControl?.at ?? 0.5;
  const controlPoint = useMemo(
    () => (pathControl ? getPathArcPoint(drawn, controlAt) : null),
    [pathControl, drawn, controlAt]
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

  const d = orthogonal ? geometry.edgePath : straight;
  // Only an in-progress flow rebuilds the dot, and only when its path changes.
  const runningPath = status === ElementStatusValues.InProgress ? d : undefined;
  const runningDot = useMemo(
    () => runningPath && getStatusAnimation(ElementStatusValues.InProgress, runningPath),
    [runningPath]
  );
  const thick = selected || insertTarget || data?.emphasized === true;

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
          d={d}
          color={color}
          selected={selected || insertTarget}
          strokeStyle={kind === 'message' ? 'dashed' : 'solid'}
          dasharray={orthogonal ? (kind === 'message' ? MESSAGE_DASH : undefined) : DOTTED}
          isReadOnly={!canEdit}
          style={thick ? SELECTED_STROKE : STROKE}
          enforceStrokeWidth
          pathRef={pathRef}
        />
        {runningDot}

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
          soleSelected &&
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
            selected={soleSelected}
            zIndex={overlay?.zIndex}
            dimmed={dimmed}
            onSizeChange={setLabelSize}
            onRename={canEdit ? renameEdge : undefined}
            onMove={canEdit ? moveEdgeLabel : undefined}
            constrain={constrainLabel}
          />
        )}
      </g>

      {pathControl && controlPoint && (
        <ControlLayer>
          <div
            data-bpmn-path-control={id}
            className="nodrag nopan pointer-events-auto absolute top-0 left-0"
            style={{
              transform: `translate(-50%, -50%) translate(${controlPoint.x}px, ${controlPoint.y}px)`,
              // Above the flow labels, as the toolbar is.
              zIndex: overlay ? overlay.zIndex + 1 : undefined,
            }}
            // React bubbles a portalled click to xyflow's edge handler, which would select the flow.
            onClick={stopPropagation}
            onDoubleClick={stopPropagation}
          >
            {pathControl.content}
          </div>
        </ControlLayer>
      )}

      {toolbarEnabled && (
        <EdgeToolbar
          edgeId={id}
          visible
          positioning={toolbarPlacement.positioning}
          hoverBridge={toolbarPlacement.bridge}
          config={toolbarConfig}
          layout={toolbarPlacement.layout}
          variant="bar"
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
