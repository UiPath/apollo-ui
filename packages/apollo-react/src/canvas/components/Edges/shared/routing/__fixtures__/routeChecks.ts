import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { outlineInset } from '../../../../../utils/nodeOutline';
import { EDGE_CONSTANTS } from '../../constants';
import { buildPathVertices } from '../../geometry';
import type { Point } from '../../types';
import type { RoutedEdge, RouteEdgeRequest, RouteNodeRequest, RouteRequest } from '../types';
import { DRD_SHAPE, type DrdGraph } from './drdGraphs';

/**
 * Builds a router request for a DRD fixture, the way `useGraphRouter` would: one source handle on
 * top of each node, one target handle at the bottom middle, and each element's shape.
 */
export function drdRequest(graph: DrdGraph, border = true): RouteRequest {
  const nodes: RouteNodeRequest[] = graph.nodes.map((n) => ({
    id: n.id,
    x: n.x,
    y: n.y,
    width: n.width,
    height: n.height,
    ...(border && { edgeAttachment: 'border' as const, shape: DRD_SHAPE[n.kind] }),
  }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges: RouteEdgeRequest[] = graph.edges.map((e) => {
    const s = byId.get(e.source)!;
    const t = byId.get(e.target)!;
    return {
      edgeId: e.id,
      source: { nodeId: s.id, x: s.x + s.width / 2, y: s.y, position: Position.Top },
      target: { nodeId: t.id, x: t.x + t.width / 2, y: t.y + t.height, position: Position.Bottom },
    };
  });
  return { nodes, edges };
}

/** Each edge's drawn polyline: the router's ends (or the handles) and waypoints, as CanvasEdge renders them. */
export function drawnPaths(req: RouteRequest, routes: RoutedEdge[]): Map<string, Point[]> {
  const byId = new Map(routes.map((r) => [r.edgeId, r]));
  const paths = new Map<string, Point[]>();
  for (const edge of req.edges) {
    const route = byId.get(edge.edgeId);
    const s = route?.source ?? edge.source;
    const t = route?.target ?? edge.target;
    const vertices = buildPathVertices(
      s.x,
      s.y,
      s.position,
      t.x,
      t.y,
      t.position,
      route?.waypoints ?? [],
      // As CanvasEdge: bends get face clearance unless the router placed the ends.
      !route?.source && !route?.target
    );
    paths.set(
      edge.edgeId,
      vertices.map(({ x, y }) => ({ x, y }))
    );
  }
  return paths;
}

type Seg = { a: Point; b: Point };
const segmentsOf = (path: Point[]): Seg[] => path.slice(1).map((b, i) => ({ a: path[i]!, b }));
const len = (s: Seg) => Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y);
const vertical = (s: Seg) => Math.abs(s.a.x - s.b.x) < 0.5;

/** Pairs of edges that run along the same line for more than a pixel. */
export function sharedSegments(paths: Map<string, Point[]>): string[] {
  const out: string[] = [];
  const entries = [...paths];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [idA, pa] = entries[i]!;
      const [idB, pb] = entries[j]!;
      for (const s of segmentsOf(pa)) {
        for (const q of segmentsOf(pb)) {
          if (overlapLength(s, q) > 1) out.push(`${idA} / ${idB}`);
        }
      }
    }
  }
  return [...new Set(out)];
}

function overlapLength(s: Seg, q: Seg): number {
  if (len(s) < 0.5 || len(q) < 0.5) return 0;
  if (vertical(s) && vertical(q) && Math.abs(s.a.x - q.a.x) < 0.5) {
    return span(s.a.y, s.b.y, q.a.y, q.b.y);
  }
  if (!vertical(s) && !vertical(q) && Math.abs(s.a.y - q.a.y) < 0.5) {
    return span(s.a.x, s.b.x, q.a.x, q.b.x);
  }
  return 0;
}

const span = (a1: number, a2: number, b1: number, b2: number) =>
  Math.min(Math.max(a1, a2), Math.max(b1, b2)) - Math.max(Math.min(a1, a2), Math.min(b1, b2));

/** Places where one edge's horizontal segment crosses another edge's vertical segment. */
export function crossings(paths: Map<string, Point[]>): number {
  let count = 0;
  const entries = [...paths];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      for (const s of segmentsOf(entries[i]![1])) {
        for (const q of segmentsOf(entries[j]![1])) {
          if (properCross(s, q)) count++;
        }
      }
    }
  }
  return count;
}

function properCross(s: Seg, q: Seg): boolean {
  if (vertical(s) === vertical(q)) return false;
  const [v, h] = vertical(s) ? [s, q] : [q, s];
  const x = v.a.x;
  const y = h.a.y;
  const inside = (p: number, a: number, b: number) =>
    p > Math.min(a, b) + 0.5 && p < Math.max(a, b) - 0.5;
  return inside(x, h.a.x, h.b.x) && inside(y, v.a.y, v.b.y);
}

/**
 * Segments drawn over any node, the line's own two included: its ends should only touch them.
 * Where an end meets a rounded or cut outline inside the node's box, the stretch between the
 * outline and the box doesn't count; an end sunk past the outline still does.
 */
export function segmentsBehindNodes(req: RouteRequest, paths: Map<string, Point[]>): string[] {
  const out: string[] = [];
  for (const edge of req.edges) {
    const segments = segmentsOf(paths.get(edge.edgeId)!);
    segments.forEach((seg, i) => {
      for (const node of req.nodes) {
        let s = seg;
        if (i === 0 && node.id === edge.source.nodeId) s = { a: toBoxEdge(s.a, s.b, node), b: s.b };
        if (i === segments.length - 1 && node.id === edge.target.nodeId) {
          s = { a: s.a, b: toBoxEdge(s.b, s.a, node) };
        }
        if (len(s) > 0.5 && throughBox(s, node)) out.push(`${edge.edgeId} behind ${node.id}`);
      }
    });
  }
  return [...new Set(out)];
}

/**
 * An end inside a node's box moved out to the box edge, along its straight segment to `toward`,
 * when the drawn outline lies that deep there (`outlineInset`), so only the stretch between the
 * outline and the box is exempt: an end sunk past the outline, or a line running through its own
 * node, still counts.
 */
function toBoxEdge(end: Point, toward: Point, n: RouteNodeRequest): Point {
  const vertical = Math.abs(end.x - toward.x) < 0.5;
  const side = vertical
    ? toward.y < end.y
      ? 'top'
      : 'bottom'
    : toward.x < end.x
      ? 'left'
      : 'right';
  const moved = {
    top: { x: end.x, y: n.y },
    bottom: { x: end.x, y: n.y + n.height },
    left: { x: n.x, y: end.y },
    right: { x: n.x + n.width, y: end.y },
  }[side];
  const along = vertical ? end.x - n.x : end.y - n.y;
  const depth = Math.hypot(moved.x - end.x, moved.y - end.y);
  return depth <= outlineInset(n.shape, n.width, n.height, side, along) + 0.5 ? moved : end;
}

function throughBox(s: Seg, n: RouteNodeRequest): boolean {
  const x1 = Math.min(s.a.x, s.b.x);
  const x2 = Math.max(s.a.x, s.b.x);
  const y1 = Math.min(s.a.y, s.b.y);
  const y2 = Math.max(s.a.y, s.b.y);
  return x2 > n.x + 0.5 && x1 < n.x + n.width - 0.5 && y2 > n.y + 0.5 && y1 < n.y + n.height - 0.5;
}

/** Corners whose shorter neighbouring segment is under `min`, so the corner draws tighter. */
export function tightCorners(paths: Map<string, Point[]>, min: number): string[] {
  const out: string[] = [];
  for (const [id, path] of paths) {
    const segments = segmentsOf(path);
    for (let i = 1; i < segments.length; i++) {
      const shorter = Math.min(len(segments[i - 1]!), len(segments[i]!));
      if (shorter < min - 0.5) out.push(`${id} @ ${path[i]!.x},${path[i]!.y} (${shorter})`);
    }
  }
  return out;
}

/**
 * Router ends that don't meet their node's drawn outline. The renderer tucks each end back by the
 * arrow offset, so that tucked-in point should lie on the outline.
 */
export function endsOffOutline(req: RouteRequest, routes: RoutedEdge[]): string[] {
  const nodes = new Map(req.nodes.map((n) => [n.id, n]));
  const edges = new Map(req.edges.map((e) => [e.edgeId, e]));
  const out: string[] = [];
  const offset = EDGE_CONSTANTS.ARROW_OFFSET;
  for (const r of routes) {
    const edge = edges.get(r.edgeId)!;
    for (const [end, nodeId] of [
      [r.source, edge.source.nodeId],
      [r.target, edge.target.nodeId],
    ] as const) {
      if (!end) continue;
      const n = nodes.get(nodeId)!;
      const at = (side: 'top' | 'bottom' | 'left' | 'right', along: number) =>
        outlineInset(n.shape, n.width, n.height, side, along);
      const [actual, expected] =
        end.position === Position.Top
          ? [end.y + offset, n.y + at('top', end.x - n.x)]
          : end.position === Position.Bottom
            ? [end.y - offset, n.y + n.height - at('bottom', end.x - n.x)]
            : end.position === Position.Left
              ? [end.x + offset, n.x + at('left', end.y - n.y)]
              : [end.x - offset, n.x + n.width - at('right', end.y - n.y)];
      if (Math.abs(actual - expected) > 0.01) {
        out.push(`${r.edgeId} at ${nodeId}: ${actual} instead of ${expected}`);
      }
    }
  }
  return out;
}
