import type { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useMemo } from 'react';
import { useEdgePath } from '../../../../hooks';
import { ARROW_ANGLE_MAP, ARROW_OFFSETS, EDGE_CONSTANTS } from '../constants';
import { useEdgeLineJumps } from '../crossings';
import {
  buildPathVertices,
  createRoundedPath,
  extractSegments,
  getPathArcMidpoint,
} from '../geometry';
import type { EdgeRouting, PathVertex, Point, Segment, Waypoint } from '../types';
import type { PathBuilder } from '../waypoints';

const EMPTY_VERTICES: PathVertex[] = [];
const EMPTY_SEGMENTS: Segment[] = [];

export type UseEdgeGeometryArgs = {
  routing: EdgeRouting;
  /** Edge id — the key this edge's polyline is published under for line jumps. */
  edgeId: string;
  /** Source node id — used by handle routing for loop detection. */
  sourceNodeId: string;
  /** Target node id — used by handle routing for loop detection. */
  targetNodeId: string;
  sourceHandleId?: string | null;
  targetHandleId?: string | null;
  sourceX: number;
  sourceY: number;
  sourcePosition: Position;
  targetX: number;
  targetY: number;
  targetPosition: Position;
  /**
   * Waypoints for `waypoint` routing. Either manual (user-placed) or
   * router-produced. `autoRouted` distinguishes the two and controls whether
   * bends get face-clearance.
   */
  waypoints: Waypoint[];
  /**
   * True when `waypoints` are router-produced (not user-placed), so the path
   * builder may shift bends off the node faces. Manual waypoints render as-is.
   */
  autoRouted?: boolean;
  /**
   * When false, `segments` is always empty and segment extraction is skipped.
   * Segments are only consumed by the editing chrome, so consumers with
   * editing disabled avoid the per-render allocation. Defaults to true.
   */
  enableSegments?: boolean;
  /**
   * When true, target endpoint is inset by `ARROW_OFFSETS[targetPosition]`
   * so the line stops at the same visual distance from the target as the
   * arrow polygon would have filled.
   */
  hideArrowHead?: boolean;
  /**
   * When true, this edge shares its polyline with the other opted-in edges and
   * hops over the ones it crosses. Waypoint routing only — handle-routed edges
   * produce a path string with no vertices to intersect.
   */
  enableLineJumps?: boolean;
  /**
   * When true the drawn path runs straight from anchor to anchor through `waypoints` as given:
   * no derived stubs or elbows, so a stored route that is not orthogonal is kept as is.
   * `buildPath` still routes orthogonally, for previewing and writing edits. Waypoint routing only.
   */
  verbatimWaypoints?: boolean;
  /**
   * Corner radius (px) for the rounded (smooth-step) waypoint path. Defaults to
   * `EDGE_CONSTANTS.BORDER_RADIUS`. `createRoundedPath` clamps it to half the
   * shorter adjacent segment, so an over-large value degrades gracefully on
   * short segments. Only affects `waypoint` routing.
   */
  borderRadius?: number;
};

export type EdgeGeometry = {
  /** SVG path `d` attribute. */
  edgePath: string;
  /** Ordered, provenance-tagged vertices of the path. Empty for handle routing. */
  pathPoints: PathVertex[];
  /** Per-segment metadata for hit-testing and editing. Empty for handle routing. */
  segments: Segment[];
  /** Position recommended for centered labels along the path. */
  labelPoint: Point;
  /**
   * Builds the waypoint-routed path for a candidate waypoint list with this
   * edge's endpoints, so editing previews match what is rendered.
   */
  buildPath: PathBuilder;
  /** Arrow geometry (independent of routing strategy). */
  arrow: {
    angle: number;
    offset: Point;
  };
};

/** Direction of travel along the last segment with any length, in the arrow's convention. */
function lastSegmentAngle(points: readonly { x: number; y: number }[]) {
  for (let i = points.length - 1; i > 0; i--) {
    const to = points[i]!;
    const from = points[i - 1]!;
    if (to.x !== from.x || to.y !== from.y) return Math.atan2(to.y - from.y, to.x - from.x);
  }
  return undefined;
}

/**
 * Compute edge geometry for the active routing strategy. The waypoint pipeline
 * (vertices → segments → rounded path) runs only for `waypoint` routing;
 * handle-routed edges skip it entirely. The handle strategy (`useEdgePath`) is
 * a memoized hook that must be called unconditionally (rules of hooks), so for
 * waypoint routing it is fed constant inputs — its memo never invalidates and
 * no smooth-step path is recomputed on coordinate changes.
 */
export function useEdgeGeometry(args: UseEdgeGeometryArgs): EdgeGeometry {
  const {
    routing,
    edgeId,
    sourceNodeId,
    targetNodeId,
    sourceHandleId,
    targetHandleId,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    waypoints,
    autoRouted = false,
    enableSegments = true,
    hideArrowHead = false,
    enableLineJumps = false,
    verbatimWaypoints = false,
    borderRadius = EDGE_CONSTANTS.BORDER_RADIUS,
  } = args;

  const arrowOffset = ARROW_OFFSETS[targetPosition];
  const isWaypoint = routing === 'waypoint';
  const isHandle = routing === 'handle';

  // The single path builder: renders `waypoints` below and lets the editor
  // preview candidate waypoints against exactly the same geometry.
  const buildPath = useCallback<PathBuilder>(
    (candidate) =>
      buildPathVertices(
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        candidate,
        autoRouted
      ),
    [sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition, autoRouted]
  );

  const pathPoints = useMemo(() => {
    if (!isWaypoint) return EMPTY_VERTICES;
    if (!verbatimWaypoints) return buildPath(waypoints);
    const sourceOffset = ARROW_OFFSETS[sourcePosition];
    return [
      { x: sourceX + sourceOffset.x, y: sourceY + sourceOffset.y, waypointIndex: -1 },
      ...waypoints.map(({ x, y }, waypointIndex) => ({ x, y, waypointIndex })),
      { x: targetX + arrowOffset.x, y: targetY + arrowOffset.y, waypointIndex: -1 },
    ];
  }, [
    isWaypoint,
    verbatimWaypoints,
    buildPath,
    waypoints,
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    arrowOffset,
  ]);

  const segments = useMemo(
    () => (enableSegments ? extractSegments(pathPoints) : EMPTY_SEGMENTS),
    [enableSegments, pathPoints]
  );

  // Publishing the vertices and reading back the crossings happens between the
  // two halves of the waypoint pipeline: jumps are derived from `pathPoints` and
  // only ever change the path string, so this can't feed back into itself.
  const jumps = useEdgeLineJumps(edgeId, pathPoints, isWaypoint && enableLineJumps);

  const waypointPath = useMemo(
    () => createRoundedPath(pathPoints, borderRadius, jumps),
    [pathPoints, borderRadius, jumps]
  );

  const handle = useEdgePath({
    sourceNodeId: isHandle ? sourceNodeId : '',
    targetNodeId: isHandle ? targetNodeId : '',
    sourceHandleId: isHandle ? sourceHandleId : null,
    targetHandleId: isHandle ? targetHandleId : null,
    sourceX: isHandle ? sourceX : 0,
    sourceY: isHandle ? sourceY : 0,
    sourcePosition,
    targetX: isHandle ? (hideArrowHead ? targetX + arrowOffset.x : targetX) : 0,
    targetY: isHandle ? (hideArrowHead ? targetY + arrowOffset.y : targetY) : 0,
    targetPosition,
  });

  const labelPoint = useMemo(
    () => (isHandle ? { x: handle.labelX, y: handle.labelY } : getPathArcMidpoint(pathPoints)),
    [isHandle, handle.labelX, handle.labelY, pathPoints]
  );

  // A verbatim route can end at any angle, so the arrow follows its last segment.
  const angle =
    isWaypoint && verbatimWaypoints
      ? (lastSegmentAngle(pathPoints) ?? ARROW_ANGLE_MAP[targetPosition])
      : ARROW_ANGLE_MAP[targetPosition];
  const arrow = { angle, offset: arrowOffset };

  if (isHandle) {
    return {
      edgePath: handle.edgePath,
      pathPoints: EMPTY_VERTICES,
      segments: EMPTY_SEGMENTS,
      buildPath,
      labelPoint,
      arrow,
    };
  }

  return {
    edgePath: waypointPath,
    pathPoints,
    segments,
    buildPath,
    labelPoint,
    arrow,
  };
}
