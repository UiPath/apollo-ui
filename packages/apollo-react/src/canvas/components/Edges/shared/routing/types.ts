import type { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import type { NodeEdgeAttachment, NodeShape } from '../../../../schema';
import type { EdgeEndpoint, Waypoint } from '../types';

/** Per-edge anchor point. Coordinates are absolute canvas coords. */
export type RouteAnchor = {
  nodeId: string;
  handleId?: string | null;
  x: number;
  y: number;
  position: Position;
};

/** A single edge as seen by the router. */
export type RouteEdgeRequest = {
  edgeId: string;
  source: RouteAnchor;
  target: RouteAnchor;
};

/** A node as seen by the router. Width/height let routers do obstacle avoidance. */
export type RouteNodeRequest = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /**
   * Where the node's lines attach (its resolved `display.edgeAttachment`). Present only when it is
   * `'border'`: the router may then attach each line anywhere on the node's border and returns
   * the point it picked in {@link RoutedEdge}. Absent, lines attach at the handles.
   */
  edgeAttachment?: Extract<NodeEdgeAttachment, 'border'>;
  /**
   * The node's resolved `display.shape`, given only with `edgeAttachment: 'border'`, so a router
   * can end lines on the drawn outline rather than the bounding box.
   */
  shape?: NodeShape;
};

export type RouteRequest = {
  edges: RouteEdgeRequest[];
  nodes: RouteNodeRequest[];
};

export type RoutedEdge = {
  edgeId: string;
  /** Intermediate waypoints (excluding source/target endpoints). */
  waypoints: Waypoint[];
  /**
   * Where the line leaves its source, when the router picked it, and the side it leaves from.
   * Only used when the source node was requested with `edgeAttachment: 'border'`; otherwise
   * ignored, and the line leaves from the source handle.
   *
   * Like a handle position, the point sits outside the border by the arrow offset
   * (`EDGE_CONSTANTS.ARROW_OFFSET`, 8px) along `position`: the renderer moves each end in by that
   * much, so the line meets the border (and an arrow's tip touches it). Waypoints need no offset.
   * At this end the route's waypoints are drawn as given, without the face clearance routed bends
   * get at an end drawn from its handle.
   */
  source?: EdgeEndpoint;
  /** Where the line enters its target, when the router picked it. Same rules as `source`. */
  target?: EdgeEndpoint;
};

/**
 * Pluggable router contract. Per-edge routers ignore `req.nodes`; obstacle-aware
 * routers (ELK, dagre, custom) consume the full graph. Implementations may be
 * synchronous (return RoutedEdge[] directly) or asynchronous (return a Promise,
 * for routers running in a worker).
 */
export interface EdgeRouter {
  route(req: RouteRequest): RoutedEdge[] | Promise<RoutedEdge[]>;
}
