import {
  type ConnectionMode,
  type Edge,
  type InternalNode,
  type ReactFlowState,
  useReactFlow,
  useStore,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useEffect, useRef } from 'react';
import { useNodeManifestResolver } from '../../../../hooks/useCanvasNodeLayout';
import type { NodeEdgeAttachment, NodeShape } from '../../../../schema';
import { getNodeDimensions } from '../../../../utils/container';
import { type ResolutionContext, resolveDisplay } from '../../../../utils/manifest-resolver';
import type { CanvasEdgeData, EdgeEndpoint } from '../types';
import { waypointsPositionallyEqual } from '../waypoints';
import { type RouteNodeLookup, resolveRouteAnchors, toRouteNode } from './anchors';
import type {
  EdgeRouter,
  RoutedEdge,
  RouteEdgeRequest,
  RouteNodeRequest,
  RouteRequest,
} from './types';

/**
 * An edge is router-controlled only while it explicitly declares
 * `routing: 'waypoint'` in its data and the user hasn't taken over with
 * manual waypoints. Routing is opt-in by design: presets that apply their
 * routing mode at render time (SequenceEdge sets `routing: 'handle'` in the
 * component, not in store data) and custom/legacy edge types are
 * indistinguishable from waypoint edges at the store level, so anything that
 * doesn't declare itself is left untouched rather than silently polluted
 * with router output. Note this is stricter than rendering: CanvasEdge
 * *renders* waypoint routing when `routing` is unset, but is only
 * router-fed when it declares it.
 *
 * The manual-waypoints clause is load-bearing: it is what makes the router
 * yield to `useWaypointEditor` (which materializes routed points into
 * `data.waypoints` on the first segment drag) and what arms the stale
 * `routedWaypoints` cleanup. Custom predicates should compose with it rather
 * than replace it: `(edge) => defaultIsRoutable(edge) && isMyEdge(edge)`.
 */
export function defaultIsRoutable(edge: Edge): boolean {
  const data = edge.data as CanvasEdgeData | undefined;
  return data?.routing === 'waypoint' && !data.waypoints?.length;
}

/**
 * Subscribes to graph changes, runs the supplied router, and writes the
 * results back to each edge's `data.routedWaypoints`. Manual `data.waypoints`
 * always take priority over routed output (CanvasEdge picks manual first).
 *
 * Only routable edges are included in requests and written to: by default
 * those declaring `routing: 'waypoint'` without manual waypoints (see
 * {@link defaultIsRoutable}; overridable for graphs with their own
 * discriminator). When an edge leaves router control — the user materialized
 * manual waypoints, or the predicate changed — its stale `routedWaypoints`
 * key is removed so render-only routing metadata never leaks into
 * persistence or undo state.
 *
 * The subscription is a fingerprint of the routing-relevant store state (node
 * geometry, edge connectivity, routability), so selection changes and the
 * hook's own `routedWaypoints` writes do not re-run the router. Position
 * changes still re-route at frame rate during a drag. The cleanup flag drops
 * stale RESULTS, but does NOT abort the router's in-flight work. For
 * expensive routers (e.g. ELK in a worker), gate routing on `onNodeDragStop`
 * or wrap the router in a debouncer; otherwise the worker burns CPU on every
 * superseded request.
 *
 * Both `router` and `isRoutable` must be referentially stable (module
 * constants or memoized) — new identities re-run routing every render.
 *
 * Anchors and node boxes are absolute canvas coordinates resolved from React
 * Flow's measured handle bounds (see {@link resolveRouteAnchors}), so nested
 * graphs and multi-handle nodes are routed from the same points the renderer
 * draws from. Before handles are measured, anchors fall back to the node-box
 * faces of a left-to-right flow.
 *
 * Nodes whose lines attach anywhere on their border (`display.edgeAttachment:
 * 'border'`, on the node or its manifest) are flagged in the request, with
 * their resolved shape. When the router returns the points it picked on them
 * (`RoutedEdge.source` / `target`), they are written to `data.routedEndpoints`
 * and the edge is drawn from them. Points returned for other nodes are ignored.
 * An edge with routed ends that gets no route at all, or whose router throws or
 * rejects, loses them along with the waypoints made for them, so it is never
 * drawn from a node's old position. While an asynchronous route is on its way,
 * so does an edge whose routed ends were made for another node, or for one that
 * has moved since, and an edge that left router control is cleaned up. Hidden
 * nodes (a collapsed group's) are requested without the flag, and hidden edges
 * touching a border-attached node aren't requested, so lines don't make room
 * for what isn't drawn. Nothing else changes for nodes without the option.
 */
export function useGraphRouter(
  router: EdgeRouter,
  isRoutable: (edge: Edge) => boolean = defaultIsRoutable
): void {
  const { getEdges, setEdges } = useReactFlow();
  const store = useStoreApi();
  const getManifestForNode = useNodeManifestResolver();
  const displayOf = useCallback(
    (node: InternalNode): RouteDisplay => {
      const context = node.data as ResolutionContext;
      const manifest = getManifestForNode(node);
      // Without a manifest only the node's own display applies, as it does for rendering.
      const display = manifest ? resolveDisplay(manifest.display, context) : context?.display;
      return { edgeAttachment: display?.edgeAttachment, shape: display?.shape };
    },
    [getManifestForNode]
  );
  // Read through a ref in the effect: the signature already records which nodes are
  // border-attached, and their shapes, so a new registry object alone doesn't route again.
  const displayRef = useRef(displayOf);
  displayRef.current = displayOf;
  // What each edge's routed ends were last made for (see `endsBasis`), by edge id.
  const routedFor = useRef<ReadonlyMap<string, string>>(new Map());
  const signature = useStore(
    useCallback(
      (state: ReactFlowState) => routeSignature(state, isRoutable, displayOf),
      [isRoutable, displayOf]
    )
  );

  useEffect(() => {
    // `signature` is the dependency that drives this effect; the store is read
    // imperatively so the effect doesn't also re-run on unrelated store churn.
    if (!signature) return;

    let cancelled = false;

    // Copy-on-write: drag frames usually reconcile to no change, so only clone the array once an
    // edge actually differs.
    const update = (step: (edge: Edge) => Edge) =>
      setEdges((current) => {
        let next: Edge[] | null = null;
        for (let i = 0; i < current.length; i++) {
          const edge = current[i]!;
          const reconciled = step(edge);
          if (reconciled !== edge) {
            next ??= [...current];
            next[i] = reconciled;
          }
        }
        return next ?? current;
      });

    const apply = (
      routes: RoutedEdge[],
      borderNodes: ReadonlySet<string> = NO_NODES,
      madeFor?: ReadonlyMap<string, string>
    ) => {
      if (cancelled) return;
      if (madeFor) routedFor.current = madeFor;
      const byId = new Map(routes.map((r) => [r.edgeId, r]));
      update((edge) => reconcileEdge(edge, byId, isRoutable, borderNodes));
    };

    // A router that throws or rejects: as for an edge it skips, routed ends from before would
    // stay at a node's old position, so they go with their waypoints. Edges without them are left
    // as they were.
    const fail = (err: unknown) => {
      if (cancelled) return;
      console.error('[useGraphRouter] router.route() failed:', err);
      apply([]);
    };

    const edges = getEdges();
    if (!edges.some(isRoutable)) {
      // Nothing to route. Reconcile only if some edge still carries stale
      // router output (it just became manual); otherwise skip the store
      // dispatch entirely — this is the steady state for handle-routed
      // graphs, hit on every drag frame.
      const hasStale = edges.some((edge) => hasRouterOutput(edge.data as CanvasEdgeData));
      if (hasStale) apply([]);
      return;
    }

    const { nodeLookup, connectionMode } = store.getState();
    const request = buildRequest(nodeLookup, edges, isRoutable, connectionMode, displayRef.current);
    if (request.edges.length === 0) {
      // Routable edges exist but none could be resolved (dangling endpoints).
      apply([]);
      return;
    }

    // Router-picked ends are only taken for border-attached nodes.
    const border = request.nodes.filter((n) => n.edgeAttachment === 'border');
    const borderNodes = new Set(border.map((n) => n.id));
    const boxes = new Map(border.map((n) => [n.id, boxKey(n)]));
    const madeFor = new Map(request.edges.map((e) => [e.edgeId, endsBasis(e, boxes)]));
    const cleanup = () => {
      cancelled = true;
    };

    let result: RoutedEdge[] | Promise<RoutedEdge[]>;
    try {
      result = router.route(request);
    } catch (err) {
      fail(err);
      return cleanup;
    }

    if (result instanceof Promise) {
      // The route may take long, or never arrive, so what it can't change is settled now. Routed
      // ends made for another node, or for one that moved (or stopped being border-attached),
      // would stay where that node was: the edge is drawn from its handles until the route
      // arrives. An edge that left router control loses its router output.
      const settle = (edge: Edge) => {
        if (!isRoutable(edge)) return withoutRouterOutput(edge);
        const current = routedFor.current.get(edge.id) === madeFor.get(edge.id);
        return current ? edge : withoutRoutedEnds(edge);
      };
      if (edges.some((edge) => settle(edge) !== edge)) update(settle);
      result.then((routes) => apply(routes, borderNodes, madeFor)).catch(fail);
    } else {
      apply(result, borderNodes, madeFor);
    }

    return cleanup;
  }, [signature, router, isRoutable, store, getEdges, setEdges]);
}

/**
 * One edge's reconcile step: strip stale router output from edges that left
 * router control, write fresh routed waypoints when positions changed, and
 * return the same reference when nothing needs to happen.
 */
function reconcileEdge(
  edge: Edge,
  routesById: Map<string, RoutedEdge>,
  isRoutable: (edge: Edge) => boolean,
  borderNodes: ReadonlySet<string>
): Edge {
  if (!isRoutable(edge)) return withoutRouterOutput(edge);

  const data = edge.data as CanvasEdgeData | undefined;
  const route = routesById.get(edge.id);
  if (!route) {
    // No route this time. Routed ends would keep the line on a node's old position, and the
    // waypoints were made for them, so both go; an edge without them is left as it was.
    return withoutRoutedEnds(edge);
  }
  const prev = data?.routedWaypoints ?? [];
  const source = borderNodes.has(edge.source) ? route.source : undefined;
  const target = borderNodes.has(edge.target) ? route.target : undefined;
  const endpoints =
    source || target ? { ...(source && { source }), ...(target && { target }) } : undefined;
  // Position-only compare: arbitrary consumer routers may generate fresh ids
  // each call, so id-aware equality would always miss and the
  // write→re-render→write cycle would never terminate.
  const sameEndpoints = endpointsEqual(data?.routedEndpoints, endpoints);
  if (waypointsPositionallyEqual(prev, route.waypoints) && sameEndpoints) return edge;
  const { routedEndpoints: _ends, ...rest } = data ?? {};
  return {
    ...edge,
    data: {
      ...rest,
      routedWaypoints: route.waypoints,
      ...(endpoints && { routedEndpoints: endpoints }),
    },
  };
}

/**
 * The edge without anything a router wrote, for one that left router control: the render-only
 * cache can't be persisted alongside the user's manual waypoints.
 */
function withoutRouterOutput(edge: Edge): Edge {
  const data = edge.data as CanvasEdgeData | undefined;
  if (!hasRouterOutput(data)) return edge;
  const { routedWaypoints: _waypoints, routedEndpoints: _ends, ...rest } = data!;
  return { ...edge, data: rest };
}

/** The edge without its routed ends and the waypoints made for them; as it is without ends. */
function withoutRoutedEnds(edge: Edge): Edge {
  const data = edge.data as CanvasEdgeData | undefined;
  return data?.routedEndpoints ? withoutRouterOutput(edge) : edge;
}

/** What an edge's routed ends on a node depend on: its box and shape. */
const boxKey = (n: RouteNodeRequest) => `${n.x},${n.y},${n.width},${n.height},${n.shape ?? ''}`;

/** What an edge's routed ends are made for: its two nodes, and the boxes of the border-attached. */
const endsBasis = ({ source, target }: RouteEdgeRequest, boxes: ReadonlyMap<string, string>) =>
  JSON.stringify([
    source.nodeId,
    boxes.get(source.nodeId),
    target.nodeId,
    boxes.get(target.nodeId),
  ]);

const NO_NODES: ReadonlySet<string> = new Set();

/** What routing needs from a node's resolved display. */
type RouteDisplay = { edgeAttachment?: NodeEdgeAttachment; shape?: NodeShape };

/** Whether an edge still carries anything a router wrote. */
function hasRouterOutput(data: CanvasEdgeData | undefined): boolean {
  return data?.routedWaypoints !== undefined || data?.routedEndpoints !== undefined;
}

function endpointEqual(p: EdgeEndpoint | undefined, q: EdgeEndpoint | undefined): boolean {
  if (!p || !q) return p === q;
  return p.x === q.x && p.y === q.y && p.position === q.position;
}

function endpointsEqual(
  p: CanvasEdgeData['routedEndpoints'],
  q: CanvasEdgeData['routedEndpoints']
): boolean {
  return endpointEqual(p?.source, q?.source) && endpointEqual(p?.target, q?.target);
}

/**
 * Fingerprint of everything `buildRequest` reads. Excludes selection state and
 * edge `data` — except each edge's routability, so the transition to/from
 * manual waypoints triggers a reconcile (routing or cleanup) — and notably
 * excludes `routedWaypoints`, so the router's own output never re-triggers it.
 *
 * Node boxes are absolute, and each node carries its handle counts, so the first
 * measurement — and any port added or removed afterwards — re-routes even when
 * no node box changed. Resolving each edge's anchors here instead would be the
 * exact input, but it roughly triples the cost of a selector that runs on every
 * store update; anything that moves a handle without changing the handle set
 * moves the node box too.
 */
function routeSignature(
  state: ReactFlowState,
  isRoutable: (edge: Edge) => boolean,
  displayOf: (node: InternalNode) => RouteDisplay
): string {
  let sig = '';
  for (const node of state.nodeLookup.values()) {
    const { width, height } = getNodeDimensions(node);
    const { x, y } = node.internals.positionAbsolute;
    const bounds = node.internals.handleBounds;
    const display = displayOf(node);
    const border =
      display.edgeAttachment === 'border'
        ? `,b${display.shape ?? ''}${node.hidden ? ',h' : ''}`
        : '';
    sig += `${node.id}:${x},${y},${width},${height},${bounds?.source?.length ?? -1},${bounds?.target?.length ?? -1}${border}|`;
  }
  for (const edge of state.edges) {
    sig += `${edge.id}:${edge.source}/${edge.sourceHandle ?? ''}>${edge.target}/${edge.targetHandle ?? ''}:${isRoutable(edge) ? 'r' : 'm'}${edge.hidden ? 'h' : ''}|`;
  }
  return sig;
}

function buildRequest(
  nodeLookup: RouteNodeLookup,
  edges: Edge[],
  isRoutable: (edge: Edge) => boolean,
  connectionMode: ConnectionMode,
  displayOf: (node: InternalNode) => RouteDisplay
): RouteRequest {
  const borderIds = new Set<string>();
  const routeNodes = Array.from(nodeLookup.values(), (node) => {
    const routeNode = toRouteNode(node);
    // Only 'border' is passed on, so other nodes are requested exactly as before the option. A
    // hidden node isn't drawn, so it isn't flagged and border-attached lines don't route around it.
    const { edgeAttachment, shape } = displayOf(node);
    if (edgeAttachment === 'border') {
      borderIds.add(node.id);
      if (!node.hidden) {
        routeNode.edgeAttachment = 'border';
        if (shape) routeNode.shape = shape;
      }
    }
    return routeNode;
  });

  const routeEdges: RouteEdgeRequest[] = [];
  for (const edge of edges) {
    if (!isRoutable(edge)) continue;
    // A hidden line on a border-attached node would take a track the drawn lines then go around.
    if (edge.hidden && (borderIds.has(edge.source) || borderIds.has(edge.target))) continue;
    const anchors = resolveRouteAnchors(nodeLookup, edge, connectionMode);
    if (!anchors) continue;

    routeEdges.push({
      edgeId: edge.id,
      source: anchors.source,
      target: anchors.target,
    });
  }

  return { nodes: routeNodes, edges: routeEdges };
}
