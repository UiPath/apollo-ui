import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import type { NodeShape } from '../../../../schema';
import { outlineInset } from '../../../../utils/nodeOutline';
import type { Point } from '../types';
import { CLAIMS_DRD, type DrdGraph, PACT_DRD } from './__fixtures__/drdGraphs';
import {
  crossings,
  drawnPaths,
  drdRequest,
  endsOffOutline,
  segmentsBehindNodes,
  sharedSegments,
  tightCorners,
} from './__fixtures__/routeChecks';
import { trackEdgeRouter, trackEdgeRouterTesting } from './trackEdgeRouter';
import type { RoutedEdge, RouteNodeRequest, RouteRequest } from './types';

const route = (req: RouteRequest) => trackEdgeRouter.route(req) as RoutedEdge[];
/** Every corner gets Apollo's full 16px radius when both its segments are at least 32px. */
const FULL_RADIUS_SEGMENT = 32;

function checkGraph(graph: DrdGraph) {
  const req = drdRequest(graph);
  const routes = route(req);
  return { req, routes, paths: drawnPaths(req, routes) };
}

describe('trackEdgeRouter', () => {
  describe('leaves handle-attached graphs alone', () => {
    it('returns an empty route for every edge when no node has border attachment', () => {
      const req = drdRequest(CLAIMS_DRD, false);
      expect(route(req)).toEqual(req.edges.map((e) => ({ edgeId: e.edgeId, waypoints: [] })));
    });

    it('does not route an edge with one handle-attached end', () => {
      const req = drdRequest(PACT_DRD);
      req.nodes = req.nodes.map((n) =>
        n.id === 'decision' ? { ...n, edgeAttachment: undefined } : n
      );
      const routes = route(req);
      for (const r of routes) {
        if (r.edgeId.endsWith('->decision')) {
          expect(r).toEqual({ edgeId: r.edgeId, waypoints: [] });
        } else {
          expect(r.source).toBeDefined();
        }
      }
    });
  });

  describe('two inputs each feeding two decisions (MST-19545)', () => {
    const { req, routes, paths } = checkGraph(PACT_DRD);

    it('gives every line its own point on each node', () => {
      const ends = routes.flatMap((r) => [
        `${r.edgeId.split('->')[0]}@${r.source!.x},${r.source!.y}`,
        `${r.edgeId.split('->')[1]}@${r.target!.x},${r.target!.y}`,
      ]);
      expect(new Set(ends).size).toBe(ends.length);
    });

    it('never merges two lines', () => {
      expect(sharedSegments(paths)).toEqual([]);
    });

    it('puts every bend on the 16px grid', () => {
      for (const r of routes) {
        for (const w of r.waypoints) {
          expect(w.x % 16).toBe(0);
          expect(w.y % 16).toBe(0);
        }
      }
    });

    it('crosses only where the inputs swap sides', () => {
      // dezastru → Decision 3 and valoare → Decision must cross once whatever the routing.
      expect(crossings(paths)).toBe(1);
    });

    it('draws every corner at the same radius (MST-19546)', () => {
      expect(tightCorners(paths, FULL_RADIUS_SEGMENT)).toEqual([]);
    });

    it('keeps every line clear of the nodes', () => {
      expect(segmentsBehindNodes(req, paths)).toEqual([]);
    });
  });

  describe('a 20-element DRD with lines that skip levels', () => {
    const { req, routes, paths } = checkGraph(CLAIMS_DRD);
    const nodes = new Map(req.nodes.map((n) => [n.id, n]));

    it('never merges two lines', () => {
      expect(sharedSegments(paths)).toEqual([]);
    });

    it('never draws a line behind a node (MST-19526)', () => {
      expect(segmentsBehindNodes(req, paths)).toEqual([]);
    });

    it('draws every corner at the same radius (MST-19546)', () => {
      expect(tightCorners(paths, FULL_RADIUS_SEGMENT)).toEqual([]);
    });

    it('orders tracks to cross less', () => {
      // 67 with tracks taken left to right; today's handle routing shows 48 but merges 65
      // segments and runs 35 lines behind nodes, hiding where they cross.
      expect(crossings(paths)).toBeLessThanOrEqual(45);
    });

    it('attaches each line on the facing side, clear of the corners, at its own point', () => {
      const seen = new Set<string>();
      for (const r of routes) {
        for (const [end, nodeId] of [
          [r.source!, r.edgeId.split('->')[0]!],
          [r.target!, r.edgeId.split('->')[1]!],
        ] as const) {
          const n = nodes.get(nodeId)!;
          const key = `${nodeId}@${end.x},${end.y}`;
          expect(seen.has(key), key).toBe(false);
          seen.add(key);
          if (end.position === Position.Top || end.position === Position.Bottom) {
            expect(end.x).toBeGreaterThanOrEqual(n.x + n.height / 3);
            expect(end.x).toBeLessThanOrEqual(n.x + n.width - n.height / 3);
          }
        }
      }
    });

    it('ends every line on the drawn outline, 8px outside it for the renderer to tuck back', () => {
      expect(endsOffOutline(req, routes)).toEqual([]);
    });

    it('keeps lines off the round ends of input data', () => {
      for (const r of routes) {
        const n = nodes.get(r.edgeId.split('->')[0]!)!;
        if (n.shape !== 'pill') continue;
        expect(r.source!.x).toBeGreaterThanOrEqual(n.x + n.height / 2);
        expect(r.source!.x).toBeLessThanOrEqual(n.x + n.width - n.height / 2);
      }
    });

    it('leaves and enters each node straight for at least one grid step', () => {
      for (const path of paths.values()) {
        const first = Math.hypot(path[1]!.x - path[0]!.x, path[1]!.y - path[0]!.y);
        const last = Math.hypot(path.at(-1)!.x - path.at(-2)!.x, path.at(-1)!.y - path.at(-2)!.y);
        // The drawn ends meet the node's edge.
        expect(first).toBeGreaterThanOrEqual(16);
        expect(last).toBeGreaterThanOrEqual(16);
      }
    });

    it('puts every bend on the grid, tracks in a crowded gap on half steps', () => {
      // The gap under the second row needs 5 tracks; 4 fit on whole steps.
      for (const r of routes) {
        for (const w of r.waypoints) {
          expect(w.x % 16, `${r.edgeId} x`).toBe(0);
          expect(w.y % 8, `${r.edgeId} y`).toBe(0);
        }
      }
    });

    it('joins side-by-side nodes with a straight line between their sides', () => {
      const r = routes.find((q) => q.edgeId === 'guide->arbitration')!;
      expect(r.waypoints).toEqual([]);
      expect(r.source).toMatchObject({ position: Position.Right });
      expect(r.target).toMatchObject({ position: Position.Left, y: r.source!.y });
    });

    it('is deterministic', () => {
      expect(route(drdRequest(CLAIMS_DRD))).toEqual(routes);
    });
  });

  it('climbs around a node in a row it skips', () => {
    // The input sits right under the middle decision, which sits right under the top one.
    const graph: DrdGraph = {
      nodes: [
        { id: 'top', kind: 'decision', label: 'Top', x: 0, y: 0, width: 288, height: 64 },
        { id: 'mid', kind: 'decision', label: 'Mid', x: 0, y: 176, width: 288, height: 64 },
        { id: 'in', kind: 'inputData', label: 'In', x: 32, y: 352, width: 240, height: 64 },
      ],
      edges: [
        { id: 'in->top', source: 'in', target: 'top', kind: 'information' },
        { id: 'in->mid', source: 'in', target: 'mid', kind: 'information' },
        { id: 'mid->top', source: 'mid', target: 'top', kind: 'information' },
      ],
    };
    const { req, paths } = checkGraph(graph);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
    expect(sharedSegments(paths)).toEqual([]);
    expect(tightCorners(paths, FULL_RADIUS_SEGMENT)).toEqual([]);
  });

  it('goes over the top between two nodes of one row with a node between them', () => {
    const graph: DrdGraph = {
      nodes: [
        { id: 'a', kind: 'knowledgeSource', label: 'A', x: 0, y: 0, width: 224, height: 64 },
        { id: 'b', kind: 'knowledgeModel', label: 'B', x: 256, y: 0, width: 224, height: 64 },
        { id: 'c', kind: 'knowledgeModel', label: 'C', x: 512, y: 0, width: 224, height: 64 },
      ],
      edges: [{ id: 'a->c', source: 'a', target: 'c', kind: 'authority' }],
    };
    const { req, routes, paths } = checkGraph(graph);
    expect(routes[0]!.source).toMatchObject({ position: Position.Top, y: -8 });
    expect(routes[0]!.target).toMatchObject({ position: Position.Top, y: -8 });
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('routes a line that runs downward the same way, ends swapped', () => {
    const graph: DrdGraph = {
      nodes: [
        { id: 'up', kind: 'inputData', label: 'Up', x: 0, y: 0, width: 240, height: 64 },
        { id: 'down', kind: 'decision', label: 'Down', x: 320, y: 176, width: 288, height: 64 },
      ],
      edges: [{ id: 'up->down', source: 'up', target: 'down', kind: 'information' }],
    };
    const { routes, paths } = checkGraph(graph);
    expect(routes[0]!.source).toMatchObject({ position: Position.Bottom, y: 72 });
    expect(routes[0]!.target).toMatchObject({ position: Position.Top, y: 168 });
    expect(tightCorners(paths, FULL_RADIUS_SEGMENT)).toEqual([]);
  });

  it('squeezes tracks closer instead of merging lines when a gap is crowded', () => {
    // More tracks than fit two grid steps clear of the rows in a 112px gap: 5 on half steps, 24
    // closer still.
    for (const n of [8, 24]) {
      const { req, paths } = checkGraph(crossOver(n, 1, 112));
      expect(sharedSegments(paths), `${n} lines`).toEqual([]);
      expect(segmentsBehindNodes(req, paths), `${n} lines`).toEqual([]);
    }
  });

  it('keeps lines apart when rows sit closer than the track clearance', () => {
    for (const gap of [48, 64, 80]) {
      for (const n of [2, 6]) {
        const { req, paths } = checkGraph(crossOver(n, 1, gap));
        expect(sharedSegments(paths), `${n} lines, ${gap}px gap`).toEqual([]);
        expect(segmentsBehindNodes(req, paths), `${n} lines, ${gap}px gap`).toEqual([]);
      }
    }
  });

  it('goes over the top between two nodes of one row that do not face each other', () => {
    // b overlaps both a and c, so all three form one row, but a and c share no height.
    const graph: DrdGraph = {
      nodes: [
        { id: 'a', kind: 'inputData', label: 'A', x: 0, y: 0, width: 240, height: 64 },
        { id: 'c', kind: 'inputData', label: 'C', x: 304, y: 96, width: 240, height: 64 },
        { id: 'b', kind: 'inputData', label: 'B', x: 608, y: 48, width: 240, height: 64 },
      ],
      edges: [{ id: 'a->c', source: 'a', target: 'c', kind: 'information' }],
    };
    const { req, routes, paths } = checkGraph(graph);
    const [r] = routes;
    expect(r!.source).toMatchObject({ position: Position.Top, y: -8 });
    expect(r!.target).toMatchObject({ position: Position.Top, y: 88 });
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('stacks a few straight lines between side-by-side nodes from the middle, below first', () => {
    const graph: DrdGraph = {
      nodes: [
        { id: 'a', kind: 'knowledgeSource', label: 'A', x: 0, y: 0, width: 224, height: 64 },
        { id: 'b', kind: 'knowledgeModel', label: 'B', x: 256, y: 0, width: 224, height: 64 },
      ],
      edges: ['e0', 'e1', 'e2'].map((id) => ({
        id,
        source: 'a',
        target: 'b',
        kind: 'authority' as const,
      })),
    };
    expect(checkGraph(graph).routes.map((r) => r.source!.y)).toEqual([32, 48, 16]);
  });

  it('keeps many straight lines between side-by-side nodes on their facing sides', () => {
    // 5 fit on half steps, 9 spread evenly, 12 squeeze closer to the corners.
    for (const count of [5, 9, 12]) {
      const graph: DrdGraph = {
        nodes: [
          { id: 'a', kind: 'knowledgeSource', label: 'A', x: 0, y: 0, width: 224, height: 64 },
          { id: 'b', kind: 'knowledgeModel', label: 'B', x: 256, y: 0, width: 224, height: 64 },
        ],
        edges: Array.from({ length: count }, (_, i) => ({
          id: `e${i}`,
          source: 'a',
          target: 'b',
          kind: 'authority' as const,
        })),
      };
      const { routes, paths } = checkGraph(graph);
      const ys = routes.map((r) => r.source!.y);
      expect(new Set(ys).size, `${count} lines`).toBe(count);
      for (const r of routes) {
        expect(r.target!.y).toBe(r.source!.y);
        expect(r.source!.y, `${count} lines`).toBeGreaterThan(0);
        expect(r.source!.y, `${count} lines`).toBeLessThan(64);
        if (count <= 9) {
          expect(r.source!.y, `${count} lines`).toBeGreaterThanOrEqual(16);
          expect(r.source!.y, `${count} lines`).toBeLessThanOrEqual(48);
        }
      }
      expect(sharedSegments(paths), `${count} lines`).toEqual([]);
    }
  });

  it('squeezes attachment points on a crowded narrow side, off the other lines', () => {
    // Five inputs feeding a 64px-wide decision: one grid point fits clear of its corners.
    const graph: DrdGraph = {
      nodes: [
        { id: 'd', kind: 'decision', label: 'D', x: 576, y: 0, width: 64, height: 64 },
        ...Array.from({ length: 5 }, (_, i) => ({
          id: `i${i}`,
          kind: 'inputData' as const,
          label: `I${i}`,
          x: i * 272,
          y: 176,
          width: 240,
          height: 64,
        })),
      ],
      edges: Array.from({ length: 5 }, (_, i) => ({
        id: `i${i}->d`,
        source: `i${i}`,
        target: 'd',
        kind: 'information' as const,
      })),
    };
    const { req, routes, paths } = checkGraph(graph);
    const xs = routes.map((r) => r.target!.x);
    expect(new Set(xs).size).toBe(5);
    for (const x of xs) {
      expect(x % 4).toBe(0);
      expect(x).toBeGreaterThan(576 + 16);
      expect(x).toBeLessThan(576 + 64 - 16);
    }
    expect(sharedSegments(paths)).toEqual([]);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('caps the track search on crowded gaps, and caches it', () => {
    // Five gaps of 24 crossing lines each: the most the track order is searched for. Each gap
    // scores at most the cap, plus one order per starting point.
    const { evaluations, clearCache, MAX_EVALUATIONS } = trackEdgeRouterTesting;
    const req = drdRequest(crossOver(24, 5, 112));
    clearCache();
    route(req);
    expect(evaluations()).toBeGreaterThan(MAX_EVALUATIONS);
    expect(evaluations()).toBeLessThanOrEqual(5 * (MAX_EVALUATIONS + 4));
    route(req);
    expect(evaluations()).toBe(0);
  });

  it('routes the same whatever was routed before', () => {
    // Same geometry, other ids: the cached order of one graph never decides the other's.
    const { clearCache } = trackEdgeRouterTesting;
    const graph = crossOver(6, 1, 112);
    const renamed: DrdGraph = {
      nodes: graph.nodes.map((n) => ({ ...n, id: `x${n.id}` })),
      edges: graph.edges.map((e) => ({
        ...e,
        id: `x${e.id}`,
        source: `x${e.source}`,
        target: `x${e.target}`,
      })),
    };
    clearCache();
    const fresh = route(drdRequest(renamed));
    clearCache();
    route(drdRequest(graph));
    expect(route(drdRequest(renamed))).toEqual(fresh);
  });

  it('ends a line on the wave of a knowledge source', () => {
    // Input data feeding a knowledge source from the right: the line enters where the wave
    // rises above the box.
    const graph: DrdGraph = {
      nodes: [
        { id: 'ks', kind: 'knowledgeSource', label: 'KS', x: 0, y: 0, width: 224, height: 64 },
        { id: 'in', kind: 'inputData', label: 'In', x: 160, y: 176, width: 240, height: 64 },
      ],
      edges: [{ id: 'in->ks', source: 'in', target: 'ks', kind: 'authority' }],
    };
    const { req, routes } = checkGraph(graph);
    expect(routes[0]!.target!.x).toBeGreaterThan(224 * 0.2);
    expect(routes[0]!.target!.y).toBeLessThan(64 + 8 - 1);
    expect(endsOffOutline(req, routes)).toEqual([]);
  });

  it('meets curved and cut sides on straight side-by-side lines', () => {
    const graph: DrdGraph = {
      nodes: [
        { id: 'in', kind: 'inputData', label: 'In', x: 0, y: 0, width: 240, height: 64 },
        { id: 'km', kind: 'knowledgeModel', label: 'KM', x: 272, y: 0, width: 224, height: 64 },
      ],
      edges: ['e0', 'e1', 'e2'].map((id) => ({
        id,
        source: 'in',
        target: 'km',
        kind: 'knowledge' as const,
      })),
    };
    const { req, routes } = checkGraph(graph);
    // Off the middle, the pill's right side curves in.
    expect(routes.some((r) => r.source!.x < 240 + 8)).toBe(true);
    expect(endsOffOutline(req, routes)).toEqual([]);
  });

  it('drops a line straight on a shared half step rather than jogging', () => {
    // Two 64px nodes 16px apart side to side: no whole grid step is open to both.
    const graph: DrdGraph = {
      nodes: [
        { id: 'top', kind: 'decision', label: 'Top', x: 0, y: 0, width: 64, height: 64 },
        { id: 'low', kind: 'decision', label: 'Low', x: 16, y: 176, width: 64, height: 64 },
      ],
      edges: [{ id: 'low->top', source: 'low', target: 'top', kind: 'information' }],
    };
    const { routes, paths } = checkGraph(graph);
    expect(routes[0]!.waypoints).toEqual([]);
    expect(routes[0]!.source!.x).toBe(40);
    expect(routes[0]!.target!.x).toBe(40);
    expect(tightCorners(paths, FULL_RADIUS_SEGMENT)).toEqual([]);
  });

  it('leaves from the side of a node whose top another node of its row covers', () => {
    // The source chains the other two into one row; the blocker sits right above the target.
    const graph: DrdGraph = {
      nodes: [
        {
          id: 'blocker',
          kind: 'inputData',
          label: 'Blocker',
          x: 320,
          y: 0,
          width: 240,
          height: 64,
        },
        { id: 'src', kind: 'inputData', label: 'Src', x: 0, y: 48, width: 240, height: 64 },
        { id: 'tgt', kind: 'inputData', label: 'Tgt', x: 320, y: 96, width: 240, height: 64 },
      ],
      edges: [{ id: 'src->tgt', source: 'src', target: 'tgt', kind: 'information' }],
    };
    const { req, routes, paths } = checkGraph(graph);
    expect(routes[0]!.target).toMatchObject({ position: Position.Left });
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
    expect(endsOffOutline(req, routes)).toEqual([]);
  });

  it('attaches beside a node that covers part of a side', () => {
    const graph: DrdGraph = {
      nodes: [
        {
          id: 'blocker',
          kind: 'inputData',
          label: 'Blocker',
          x: 448,
          y: 0,
          width: 240,
          height: 64,
        },
        { id: 'src', kind: 'inputData', label: 'Src', x: 0, y: 48, width: 240, height: 64 },
        { id: 'tgt', kind: 'inputData', label: 'Tgt', x: 320, y: 96, width: 240, height: 64 },
      ],
      edges: [{ id: 'src->tgt', source: 'src', target: 'tgt', kind: 'information' }],
    };
    const { req, routes, paths } = checkGraph(graph);
    expect(routes[0]!.target).toMatchObject({ position: Position.Top });
    expect(routes[0]!.target!.x).toBeLessThanOrEqual(448 - 8);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('keeps a line leaving beside a node off the straight lines on that side', () => {
    // n0 covers n4's top, so the line from n5 leaves n4's left side, where the two straight lines
    // from n3 arrive.
    const graph: DrdGraph = {
      nodes: [
        { id: 'n0', kind: 'inputData', label: '', x: 608, y: 224, width: 240, height: 64 },
        { id: 'n3', kind: 'knowledgeSource', label: '', x: 240, y: 272, width: 224, height: 64 },
        { id: 'n4', kind: 'knowledgeModel', label: '', x: 640, y: 304, width: 224, height: 64 },
        { id: 'n5', kind: 'inputData', label: '', x: 48, y: 160, width: 240, height: 64 },
      ],
      edges: [
        { id: 'e0:n3->n4', source: 'n3', target: 'n4', kind: 'information' },
        { id: 'e3:n5->n4', source: 'n5', target: 'n4', kind: 'information' },
        { id: 'e4:n4->n3', source: 'n4', target: 'n3', kind: 'information' },
      ],
    };
    const { req, routes, paths } = checkGraph(graph);
    const [e0, e3, e4] = routes;
    expect(e3!.target).toMatchObject({ position: Position.Left });
    expect(new Set([e0!.target!.y, e3!.target!.y, e4!.source!.y]).size).toBe(3);
    expect(sharedSegments(paths)).toEqual([]);
    expect(endsOffOutline(req, routes)).toEqual([]);
  });

  it('leaves beside a node when the uncovered sliver of its top is too narrow for its lines', () => {
    // The blocker covers all of the target's top but a 32px sliver at its left, inside the
    // corner margin.
    const decision = (id: string, x: number, y: number) => ({
      id,
      kind: 'decision' as const,
      label: id,
      x,
      y,
      width: 288,
      height: 64,
    });
    const graph: DrdGraph = {
      nodes: [
        decision('a', 0, -240),
        decision('b', 320, -240),
        decision('blocker', 352, 0),
        decision('chain', -320, 48),
        decision('tgt', 320, 96),
      ],
      edges: [
        { id: 'tgt->a', source: 'tgt', target: 'a', kind: 'information' },
        { id: 'tgt->b', source: 'tgt', target: 'b', kind: 'information' },
      ],
    };
    const { req, routes, paths } = checkGraph(graph);
    for (const r of routes) {
      expect(r.source!.position).not.toBe(Position.Top);
    }
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
    expect(sharedSegments(paths)).toEqual([]);
  });

  it('nests several lines leaving the same side of a node, so they do not cross', () => {
    const decision = (id: string, x: number, y: number) => ({
      id,
      kind: 'decision' as const,
      label: id,
      x,
      y,
      width: 288,
      height: 64,
    });
    const graph: DrdGraph = {
      nodes: [
        decision('blocker', 320, 0),
        decision('chain', -320, 48),
        decision('tgt', 320, 96),
        decision('a', -640, -240),
        decision('b', -320, -240),
        decision('c', 0, -240),
      ],
      edges: ['a', 'b', 'c'].map((id) => ({
        id: `tgt->${id}`,
        source: 'tgt',
        target: id,
        kind: 'information' as const,
      })),
    };
    const { req, routes, paths } = checkGraph(graph);
    for (const r of routes) expect(r.source).toMatchObject({ position: Position.Left });
    expect(crossings(paths)).toBe(0);
    expect(sharedSegments(paths)).toEqual([]);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('keeps lines apart on a covered side they have no room to leave', () => {
    // The blocker covers all of the target's top but a sliver, and neighbours on both sides leave
    // no room beside it: the lines pass behind the blocker, apart, rather than drawing as one.
    const decision = (id: string, x: number, y: number) => ({
      id,
      kind: 'decision' as const,
      label: id,
      x,
      y,
      width: 288,
      height: 64,
    });
    const graph: DrdGraph = {
      nodes: [
        decision('blocker', 288, 0),
        decision('L', 0, 48),
        decision('R', 624, 96),
        decision('tgt', 320, 96),
        decision('a', 0, -240),
        decision('b', 320, -240),
        decision('c', 640, -240),
      ],
      edges: ['a', 'b', 'c'].map((id) => ({
        id: `${id}->tgt`,
        source: id,
        target: 'tgt',
        kind: 'information' as const,
      })),
    };
    const { routes, paths } = checkGraph(graph);
    const xs = routes.map((r) => r.target!.x).sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(4);
    expect(sharedSegments(paths)).toEqual([]);
  });

  it('keeps lines on a covered side clear of the covering node while its sliver can hold them', () => {
    // The blocker leaves an 18px sliver at the target's left, and another line's vertical takes
    // a point in it: the five lines still fit there, 4px apart, rather than going behind.
    const decision = (id: string, x: number, y: number) => ({
      id,
      kind: 'decision' as const,
      label: id,
      x,
      y,
      width: 288,
      height: 64,
    });
    const graph: DrdGraph = {
      nodes: [
        decision('tgt', 320, 96),
        decision('blk', 368, 0),
        decision('C', 1400, 48),
        decision('u0', -336, -240),
        decision('u1', 160, -240),
      ],
      edges: [
        { id: 'u0->tgt#0', source: 'u0', target: 'tgt', kind: 'information' },
        ...[0, 1, 2, 3].map((i) => ({
          id: `u1->tgt#${i}`,
          source: 'u1',
          target: 'tgt',
          kind: 'information' as const,
        })),
        { id: 'u0->C', source: 'u0', target: 'C', kind: 'information' },
        { id: 'u1->C', source: 'u1', target: 'C', kind: 'information' },
      ],
    };
    const { req, paths } = checkGraph(graph);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
    expect(sharedSegments(paths)).toEqual([]);
  });

  it('keeps lines in the sliver of a covered side off a line climbing past it', () => {
    const graph: DrdGraph = {
      nodes: [
        { id: 'tgt', kind: 'decision', label: '', x: 320, y: 96, width: 288, height: 64 },
        { id: 'blk', kind: 'decision', label: '', x: 368, y: 160, width: 288, height: 64 },
        { id: 'C', kind: 'decision', label: '', x: 800, y: 128, width: 288, height: 64 },
        { id: 'o0', kind: 'decision', label: '', x: 480, y: 336, width: 288, height: 64 },
        { id: 'o2', kind: 'inputData', label: '', x: 496, y: 576, width: 224, height: 64 },
        { id: 'o3', kind: 'inputData', label: '', x: 128, y: 576, width: 224, height: 64 },
        { id: 'o4', kind: 'knowledgeModel', label: '', x: -560, y: 336, width: 240, height: 64 },
      ],
      edges: [
        { id: 'tgt->o0#0', source: 'tgt', target: 'o0', kind: 'information' },
        { id: 'o2->tgt#0', source: 'o2', target: 'tgt', kind: 'information' },
        { id: 'o3->tgt#0', source: 'o3', target: 'tgt', kind: 'information' },
        { id: 'o3->tgt#1', source: 'o3', target: 'tgt', kind: 'information' },
        { id: 'tgt->o4#0', source: 'tgt', target: 'o4', kind: 'information' },
      ],
    };
    const { routes, paths } = checkGraph(graph);
    const xs = routes
      .map((r) => (r.edgeId.startsWith('tgt') ? r.source! : r.target!).x)
      .sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(4);
    expect(sharedSegments(paths)).toEqual([]);
  });

  it('keeps lines passing behind a covering node apart and off the other lines there', () => {
    // Neighbours on both sides leave no room beside the target, so its lines pass behind the
    // blocker: evenly spread, but each moved off the verticals of lines from elsewhere.
    const node = (id: string, kind: DrdGraph['nodes'][number]['kind'], x: number, y: number) => ({
      id,
      kind,
      label: id,
      x,
      y,
      width: kind === 'decision' ? 288 : 224,
      height: 64,
    });
    const graph: DrdGraph = {
      nodes: [
        node('tgt', 'decision', 320, 96),
        node('blk', 'decision', 272, 16),
        node('C', 'decision', 752, 64),
        node('L', 'decision', 0, 80),
        node('R', 'decision', 640, 128),
        { ...node('o0', 'decision', 528, -144), width: 224 },
        { ...node('o1', 'inputData', -48, -144), width: 288 },
        node('o3', 'inputData', -80, -384),
        { ...node('o4', 'decision', 320, -384), width: 224 },
      ],
      edges: [
        ['o0', 'tgt', 0],
        ['o1', 'tgt', 0],
        ['o1', 'tgt', 1],
        ['tgt', 'o3', 0],
        ['o3', 'tgt', 1],
        ['tgt', 'o4', 0],
        ['o4', 'tgt', 1],
      ].map(([source, target, i]) => ({
        id: `${source}->${target}#${i}`,
        source: source as string,
        target: target as string,
        kind: 'information' as const,
      })),
    };
    const { routes, paths } = checkGraph(graph);
    expect(routes).toHaveLength(7);
    const xs = routes
      .map((r) => (r.edgeId.startsWith('tgt') ? r.source! : r.target!).x)
      .sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(4);
    expect(sharedSegments(paths)).toEqual([]);
  });

  it('keeps lines moved off other verticals apart from each other behind a covering node', () => {
    // Fifteen lines into a knowledge source whose top another one covers, with no room beside it.
    const node = (
      id: string,
      kind: DrdGraph['nodes'][number]['kind'],
      x: number,
      y: number,
      width: number
    ) => ({ id, kind, label: id, x, y, width, height: 64 });
    const into = (source: string, count: number) =>
      Array.from({ length: count }, (_, i) => ({
        id: `${source}->tgt#${i}`,
        source,
        target: 'tgt',
        kind: 'information' as const,
      }));
    const graph: DrdGraph = {
      nodes: [
        node('tgt', 'knowledgeSource', 320, 96, 224),
        node('blk', 'knowledgeSource', 336, 32, 224),
        node('L', 'inputData', 64, 104, 240),
        node('R', 'knowledgeSource', 560, 88, 224),
        node('u0', 'knowledgeModel', 464, -384, 224),
        node('u1', 'decision', -64, -144, 288),
        node('u2', 'knowledgeModel', 320, -144, 224),
        node('u3', 'decision', -384, -144, 288),
        node('u4', 'knowledgeModel', -320, -384, 224),
      ],
      edges: [
        ...into('u0', 4),
        ...into('u1', 3),
        ...into('u2', 3),
        ...into('u4', 3),
        ...into('u3', 2),
        { id: 'u3->R', source: 'u3', target: 'R', kind: 'information' },
        { id: 'u2->L', source: 'u2', target: 'L', kind: 'information' },
        { id: 'u4->L', source: 'u4', target: 'L', kind: 'information' },
      ],
    };
    const { routes, paths } = checkGraph(graph);
    const xs = routes
      .filter((r) => r.edgeId.includes('->tgt#'))
      .map((r) => r.target!.x)
      .sort((p, q) => p - q);
    expect(xs).toHaveLength(15);
    for (let i = 1; i < xs.length; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(4);
    expect(sharedSegments(paths)).toEqual([]);
  });

  it('keeps lines spread on a covered side off the verticals of lines from elsewhere', () => {
    // tgt's bottom is covered but for a stretch whose edges line up with other lines' verticals.
    const graph: DrdGraph = {
      nodes: [
        { id: 'tgt', kind: 'knowledgeSource', label: '', x: 320, y: 96, width: 224, height: 64 },
        { id: 'blk', kind: 'inputData', label: '', x: 408, y: 176, width: 240, height: 64 },
        { id: 'R', kind: 'inputData', label: '', x: 688, y: 144, width: 240, height: 64 },
        { id: 'o0', kind: 'inputData', label: '', x: 208, y: 576, width: 240, height: 64 },
        { id: 'o1', kind: 'decision', label: '', x: 320, y: 576, width: 288, height: 64 },
        { id: 'o2', kind: 'inputData', label: '', x: -560, y: 336, width: 240, height: 64 },
      ],
      edges: [
        { id: 'o0-from#0', source: 'tgt', target: 'o0', kind: 'information' },
        { id: 'o0-from#1', source: 'tgt', target: 'o0', kind: 'information' },
        { id: 'o0-x-blk', source: 'o0', target: 'blk', kind: 'information' },
        { id: 'o1-to#0', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o1-from#1', source: 'tgt', target: 'o1', kind: 'information' },
        { id: 'o1-to#2', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o1-to#3', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o1-x-blk', source: 'o1', target: 'blk', kind: 'information' },
      ],
    };
    expect(sharedSegments(checkGraph(graph).paths)).toEqual([]);
  });

  it('gives every line a finite route when a covered side spreads its lines', () => {
    // tgt's top is covered but for a stretch just too narrow for six lines a grid step apart.
    const graph: DrdGraph = {
      nodes: [
        { id: 'tgt', kind: 'knowledgeSource', label: '', x: 320, y: 96, width: 224, height: 64 },
        { id: 'blk', kind: 'decision', label: '', x: 208, y: 0, width: 288, height: 64 },
        { id: 'C', kind: 'decision', label: '', x: -640, y: 48, width: 288, height: 64 },
        { id: 'L', kind: 'decision', label: '', x: 16, y: 96, width: 288, height: 64 },
        { id: 'R', kind: 'decision', label: '', x: 560, y: 96, width: 288, height: 64 },
        { id: 'U', kind: 'decision', label: '', x: 288, y: -240, width: 288, height: 64 },
        { id: 'V', kind: 'decision', label: '', x: 688, y: -240, width: 288, height: 64 },
      ],
      edges: [
        ...[0, 1, 2, 3, 4, 5].map((i) => ({
          id: `tgt#${i}`,
          source: i % 2 ? 'V' : 'U',
          target: 'tgt',
          kind: 'information' as const,
        })),
        { id: 'U->C', source: 'U', target: 'C', kind: 'information' },
        { id: 'V->R', source: 'V', target: 'R', kind: 'information' },
      ],
    };
    const { routes } = checkGraph(graph);
    const points = routes.flatMap((r) => [r.source, r.target, ...r.waypoints]);
    expect(routes).toHaveLength(graph.edges.length);
    for (const p of points) {
      expect(Number.isFinite(p?.x)).toBe(true);
      expect(Number.isFinite(p?.y)).toBe(true);
    }
  });

  it('keeps lines off a covering node when the stretch left beside it has room', () => {
    // blk0 covers most of tgt's top; the stretch it leaves holds all seven lines.
    const graph: DrdGraph = {
      nodes: [
        { id: 'tgt', kind: 'inputData', label: '', x: 320, y: 96, width: 240, height: 64 },
        { id: 'blk0', kind: 'inputData', label: '', x: 256, y: 16, width: 240, height: 64 },
        { id: 'C0', kind: 'knowledgeModel', label: '', x: 1300, y: 48, width: 224, height: 64 },
        { id: 'o0', kind: 'decision', label: '', x: 384, y: -384, width: 288, height: 64 },
        { id: 'o1', kind: 'decision', label: '', x: 880, y: -400, width: 288, height: 64 },
      ],
      edges: [
        { id: 'o0-from#0', source: 'tgt', target: 'o0', kind: 'information' },
        { id: 'o0-to#1', source: 'o0', target: 'tgt', kind: 'information' },
        { id: 'o0-from#2', source: 'tgt', target: 'o0', kind: 'information' },
        { id: 'o1-to#0', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o1-from#1', source: 'tgt', target: 'o1', kind: 'information' },
        { id: 'o1-to#2', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o1-to#3', source: 'o1', target: 'tgt', kind: 'information' },
      ],
    };
    const { req, paths } = checkGraph(graph);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
    expect(sharedSegments(paths)).toEqual([]);
  });

  it('keeps lines leaving beside a node off a crowded side of straight lines', () => {
    const decision = (id: string, x: number, y: number) => ({
      id,
      kind: 'decision' as const,
      label: id,
      x,
      y,
      width: 288,
      height: 64,
    });
    const graph: DrdGraph = {
      nodes: [
        decision('blocker', 400, 0),
        decision('C', 1000, 48),
        decision('L', 0, 96),
        decision('tgt', 400, 96),
        decision('up', 0, -240),
        decision('up2', -320, -240),
        decision('up3', -640, -240),
      ],
      edges: [
        ...['up', 'up2', 'up3'].map((id) => ({
          id: `tgt->${id}`,
          source: 'tgt',
          target: id,
          kind: 'information' as const,
        })),
        ...[0, 1, 2].map((i) => ({
          id: `L->tgt#${i}`,
          source: 'L',
          target: 'tgt',
          kind: 'information' as const,
        })),
      ],
    };
    const { req, routes, paths } = checkGraph(graph);
    const ys = routes
      .map((r) => (r.source!.position === Position.Left ? r.source! : r.target!).y)
      .sort((p, q) => p - q);
    for (let i = 1; i < ys.length; i++) expect(ys[i]! - ys[i - 1]!).toBeGreaterThanOrEqual(4);
    expect(sharedSegments(paths)).toEqual([]);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('puts a line heading back across the node on the innermost stub', () => {
    // The target's top is covered and a node beside it blocks its right, so both its lines
    // leave on the left, though one heads right.
    const decision = (id: string, x: number, y: number) => ({
      id,
      kind: 'decision' as const,
      label: id,
      x,
      y,
      width: 288,
      height: 64,
    });
    const graph: DrdGraph = {
      nodes: [
        decision('blocker', 320, 0),
        decision('chain', -320, 48),
        decision('tgt', 320, 96),
        decision('mid', 640, 96),
        decision('far', 960, 96),
      ],
      edges: [
        { id: 'tgt->far', source: 'tgt', target: 'far', kind: 'information' },
        { id: 'chain->tgt', source: 'chain', target: 'tgt', kind: 'information' },
      ],
    };
    const { req, routes, paths } = checkGraph(graph);
    expect(routes[0]!.source).toMatchObject({ position: Position.Left });
    expect(routes[1]!.target).toMatchObject({ position: Position.Left });
    expect(crossings(paths)).toBe(0);
    expect(sharedSegments(paths)).toEqual([]);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('keeps straight lines off the wave of a knowledge source', () => {
    // The two nodes share 32px of height, down into the knowledge source's wave.
    const graph: DrdGraph = {
      nodes: [
        { id: 'ks', kind: 'knowledgeSource', label: 'KS', x: 0, y: 0, width: 224, height: 64 },
        { id: 'd', kind: 'decision', label: 'D', x: 256, y: 32, width: 288, height: 64 },
      ],
      edges: [
        { id: 'ks->d#1', source: 'ks', target: 'd', kind: 'authority' },
        { id: 'ks->d#2', source: 'ks', target: 'd', kind: 'authority' },
      ],
    };
    const { req, routes, paths } = checkGraph(graph);
    for (const r of routes) {
      // Off the wave, so the end sits on the straight side, the arrow offset outside it.
      expect(r.source).toMatchObject({ x: 224 + 8, position: Position.Right });
    }
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
    expect(sharedSegments(paths)).toEqual([]);
  });

  it('goes around a row too wide to search when a line skips it', () => {
    // 800 nodes side by side leave no free grid line within the search's reach.
    const wall = Array.from({ length: 800 }, (_, i) => ({
      id: `w${i}`,
      kind: 'decision' as const,
      label: `W${i}`,
      x: i * 256,
      y: 176,
      width: 240,
      height: 64,
    }));
    const graph: DrdGraph = {
      nodes: [
        { id: 'top', kind: 'decision', label: 'Top', x: 102_400, y: 0, width: 288, height: 64 },
        ...wall,
        { id: 'low', kind: 'decision', label: 'Low', x: 102_400, y: 352, width: 288, height: 64 },
      ],
      edges: [{ id: 'low->top', source: 'low', target: 'top', kind: 'information' }],
    };
    const { req, paths } = checkGraph(graph);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('goes over the top when a node reaches partly between two side-by-side nodes', () => {
    // c starts in the stretch between a and b and runs on past b's left side.
    const req = shapedRequest(
      [
        { id: 'a', x: 0, y: 0, width: 96, height: 64 },
        { id: 'c', x: 112, y: 0, width: 200, height: 64 },
        { id: 'b', x: 256, y: 0, width: 96, height: 64 },
      ],
      [['a', 'b']]
    );
    const routes = route(req);
    expect(routes[0]!.source).toMatchObject({ position: Position.Top });
    expect(routes[0]!.target).toMatchObject({ position: Position.Top });
    expect(segmentsBehindNodes(req, drawnPaths(req, routes))).toEqual([]);
  });

  it('gives two lines on a round node as narrow as it is tall their own points', () => {
    for (const shape of ['circle', 'pill'] as const) {
      const req = shapedRequest(
        [
          { id: 'u1', x: 0, y: 0, width: 96, height: 64 },
          { id: 'u2', x: 160, y: 0, width: 96, height: 64 },
          { id: 'c', x: 80, y: 176, width: 96, height: 96, shape },
        ],
        [
          ['c', 'u1'],
          ['c', 'u2'],
        ]
      );
      const routes = route(req);
      expect(routes[0]!.source!.x).not.toBe(routes[1]!.source!.x);
      expect(sharedSegments(drawnPaths(req, routes))).toEqual([]);
      expect(endsOffOutline(req, routes)).toEqual([]);
    }
  });

  it('ends lines on rounded corners and a wide circle where they meet the drawn outline', () => {
    // Copilot's case: side lines 4px from a rectangle's rounded corner; and a circle twice as
    // wide as it is tall, drawn as an ellipse.
    const req = shapedRequest(
      [
        { id: 'a', x: 0, y: 0, width: 288, height: 64, shape: 'rectangle' },
        { id: 'b', x: 320, y: 32, width: 288, height: 64, shape: 'rectangle' },
        { id: 'e', x: 640, y: 0, width: 192, height: 96, shape: 'circle' },
      ],
      [
        ['a', 'b'],
        ['a', 'b'],
        ['b', 'e'],
        ['b', 'e'],
      ]
    );
    const routes = route(req);
    expect(routes.some((r) => r.source!.x < 288 + 8)).toBe(true);
    expect(routes.some((r) => r.target!.x > 640 - 8)).toBe(true);
    expect(endsOffOutline(req, routes)).toEqual([]);
    expect(segmentsBehindNodes(req, drawnPaths(req, routes))).toEqual([]);
  });

  it('keeps lines on a node much taller than it is wide', () => {
    // 96 by 384: a corner margin from the height would pass the middle of the top side.
    const req = shapedRequest(
      [
        { id: 't', x: 0, y: 176, width: 96, height: 384 },
        ...[0, 1, 2, 3, 4].map((i) => ({
          id: `u${i}`,
          x: -200 + i * 128,
          y: 0,
          width: 96,
          height: 64,
        })),
      ],
      [0, 1, 2, 3, 4].map((i) => ['t', `u${i}`] as [string, string])
    );
    const routes = route(req);
    for (const r of routes) {
      expect(r.source!.x).toBeGreaterThanOrEqual(16);
      expect(r.source!.x).toBeLessThanOrEqual(80);
    }
    const paths = drawnPaths(req, routes);
    expect(sharedSegments(paths)).toEqual([]);
    expect(endsOffOutline(req, routes)).toEqual([]);
  });

  it('keeps the middle third of a narrow node for its lines', () => {
    // 24px wide: a third each side, 8 to 16. 40px wide: 13.3 to 26.7, wider than a grid step
    // from each corner (16 to 24) would leave.
    for (const [width, from, to] of [
      [24, 8, 16],
      [40, 40 / 3, 80 / 3],
    ] as const) {
      const req = shapedRequest(
        [
          { id: 'n', x: 0, y: 176, width, height: 96 },
          ...[0, 1, 2].map((i) => ({
            id: `u${i}`,
            x: -160 + i * 128,
            y: 0,
            width: 96,
            height: 64,
          })),
        ],
        [0, 1, 2].map((i) => ['n', `u${i}`] as [string, string])
      );
      const xs = route(req).map((r) => r.source!.x);
      expect(new Set(xs).size).toBe(3);
      expect(Math.min(...xs)).toBeCloseTo(from);
      expect(Math.max(...xs)).toBeCloseTo(to);
    }
  });

  it('keeps the track of a line between rows only 16px apart', () => {
    // Copilot's case: the track and both ends sit at y=72, so its bends looked collinear with the
    // ends and were dropped, and the renderer redrew the line along the lower card's top.
    const req = shapedRequest(
      [
        { id: 'a', x: 0, y: 0, width: 64, height: 64 },
        { id: 'b', x: 160, y: 80, width: 64, height: 64 },
      ],
      [['a', 'b']]
    );
    const routes = route(req);
    expect(routes[0]!.waypoints.map(({ x, y }) => pt(x, y))).toEqual([pt(32, 72), pt(192, 72)]);
    const path = drawnPaths(req, routes).get('a->b#0')!;
    expect(path).toEqual([pt(32, 64), pt(32, 72), pt(192, 72), pt(192, 80)]);
    expect(segmentsBehindNodes(req, drawnPaths(req, routes))).toEqual([]);
  });

  it('keeps a line between rows that touch on their shared edge', () => {
    // With no bends left, the renderer would bend the line itself on the grid line below the
    // shared edge, inside the lower card.
    const req = shapedRequest(
      [
        { id: 'a', x: 0, y: 0, width: 64, height: 72 },
        { id: 'b', x: 160, y: 72, width: 64, height: 64 },
      ],
      [['a', 'b']]
    );
    const paths = drawnPaths(req, route(req));
    expect(paths.get('a->b#0')!.every((q) => q.y === 72)).toBe(true);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('moves a channel so a line that skips a row keeps full corners', () => {
    // Copilot's case: the channel picked first sat 16px from the upper end.
    const req = shapedRequest(
      [
        { id: 'a', x: 0, y: 0, width: 64, height: 64 },
        { id: 'm', x: 160, y: 176, width: 64, height: 64 },
        { id: 'c', x: 16, y: 352, width: 64, height: 64 },
      ],
      [['c', 'a']]
    );
    const paths = drawnPaths(req, route(req));
    expect(tightCorners(paths, FULL_RADIUS_SEGMENT)).toEqual([]);
    expect(segmentsBehindNodes(req, paths)).toEqual([]);
  });

  it('keeps a channel where moving it would detour far across other lines', () => {
    // o0's line to-3 skips a row with a 20px jog. A channel with full corners would add a 128px
    // detour across the lines leaving o0 beside it, so the jog stays.
    const req = shapedRequest(
      [
        { id: 'tgt', x: 320, y: 96, width: 224, height: 64, shape: 'document' },
        { id: 'blk0', x: 448, y: 176, width: 224, height: 64, shape: 'clipped' },
        { id: 'C0', x: 1300, y: 160, width: 224, height: 64, shape: 'document' },
        { id: 'C1', x: -580, y: 128, width: 224, height: 64, shape: 'clipped' },
        { id: 'L', x: 16, y: 48, width: 224, height: 64, shape: 'document' },
        { id: 'o0', x: 192, y: 560, width: 288, height: 64, shape: 'rectangle' },
        { id: 'o1', x: 928, y: 352, width: 240, height: 64, shape: 'pill' },
        { id: 'o2', x: -224, y: 608, width: 224, height: 64, shape: 'document' },
      ],
      [
        ['tgt', 'o0', 'o0-from#0'],
        ['o0', 'tgt', 'o0-to#1'],
        ['o0', 'tgt', 'o0-to#2'],
        ['o0', 'tgt', 'o0-to#3'],
        ['o1', 'tgt', 'o1-to#0'],
        ['o1', 'C1', 'o1-x-C1'],
        ['tgt', 'o2', 'o2-from#0'],
        ['o2', 'tgt', 'o2-to#1'],
        ['tgt', 'o2', 'o2-from#2'],
        ['o2', 'C1', 'o2-x-C1'],
        ['L', 'tgt', 'L-e#0'],
        ['blk0', 'o2', 'blk0-e#0'],
        ['blk0', 'L', 'blk0-e#1'],
      ]
    );
    const paths = drawnPaths(req, route(req));
    // Up from o0, one jog in the gap below tgt's row, up into tgt: no detour across the others.
    expect(paths.get('o0-to#3')!.map((q) => q.x)).toEqual([416, 416, 436, 436]);
  });

  it('keeps a channel where moving it would cut across lines leaving the same side', () => {
    // o1's lines skip o0's row. Moving one line's channel for full corners would take it
    // across its neighbours leaving o1's top, though the detour would be short.
    const graph: DrdGraph = {
      nodes: [
        { id: 'tgt', kind: 'knowledgeModel', label: 'tgt', x: 320, y: 96, width: 224, height: 64 },
        { id: 'blk0', kind: 'inputData', label: 'blk0', x: 192, y: 192, width: 240, height: 64 },
        { id: 'C0', kind: 'decision', label: 'C0', x: 1300, y: 144, width: 288, height: 64 },
        { id: 'C1', kind: 'inputData', label: 'C1', x: -580, y: 160, width: 240, height: 64 },
        { id: 'o0', kind: 'knowledgeModel', label: 'o0', x: -384, y: 304, width: 224, height: 64 },
        { id: 'o1', kind: 'inputData', label: 'o1', x: 448, y: 608, width: 240, height: 64 },
      ],
      edges: [
        { id: 'o0-from#0', source: 'tgt', target: 'o0', kind: 'information' },
        { id: 'o0-to#1', source: 'o0', target: 'tgt', kind: 'information' },
        { id: 'o0-x-blk0', source: 'o0', target: 'blk0', kind: 'information' },
        { id: 'o1-to#0', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o1-to#1', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o1-to#2', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o1-to#3', source: 'o1', target: 'tgt', kind: 'information' },
      ],
    };
    const { paths } = checkGraph(graph);
    expect(crossings(paths)).toBe(0);
  });

  it('keeps a channel where moving it would send the line away and back', () => {
    // tgt's line to o2 skips o1's row with a short jog. The nearest channel with full corners
    // lies 40px the other way, so the line would head away from o2 and come back 80px longer.
    const graph: DrdGraph = {
      nodes: [
        { id: 'tgt', kind: 'decision', label: 'tgt', x: 320, y: 96, width: 288, height: 64 },
        {
          id: 'blk0',
          kind: 'knowledgeSource',
          label: 'blk0',
          x: 400,
          y: 176,
          width: 224,
          height: 64,
        },
        { id: 'C0', kind: 'decision', label: 'C0', x: 1300, y: 144, width: 288, height: 64 },
        { id: 'C1', kind: 'inputData', label: 'C1', x: -580, y: 160, width: 240, height: 64 },
        { id: 'L', kind: 'knowledgeModel', label: 'L', x: 16, y: 48, width: 224, height: 64 },
        { id: 'R', kind: 'knowledgeSource', label: 'R', x: 688, y: 96, width: 224, height: 64 },
        { id: 'o0', kind: 'knowledgeSource', label: 'o0', x: -544, y: 336, width: 224, height: 64 },
        { id: 'o1', kind: 'decision', label: 'o1', x: 64, y: 320, width: 288, height: 64 },
        { id: 'o2', kind: 'knowledgeSource', label: 'o2', x: -96, y: 560, width: 224, height: 64 },
      ],
      edges: [
        { id: 'o0-to#0', source: 'o0', target: 'tgt', kind: 'information' },
        { id: 'o0-from#1', source: 'tgt', target: 'o0', kind: 'information' },
        { id: 'o1-to#0', source: 'o1', target: 'tgt', kind: 'information' },
        { id: 'o2-from#0', source: 'tgt', target: 'o2', kind: 'information' },
        { id: 'o2-x-o0', source: 'o2', target: 'o0', kind: 'information' },
      ],
    };
    const { paths } = checkGraph(graph);
    expect(paths.get('o2-from#0')!.map((q) => q.x)).toEqual([392, 392, 368, 368, 48, 48]);
  });
});

describe('segmentsBehindNodes (the test check itself)', () => {
  /** A line from node `a` heading away along `path`, its first point on `a`. */
  const check = (a: Parameters<typeof shapedRequest>[0][number], path: Point[]) => {
    const req = shapedRequest(
      [a, { id: 'b', x: 2000, y: 2000, width: 96, height: 64 }],
      [['a', 'b']]
    );
    return segmentsBehindNodes(req, new Map([[req.edges[0]!.edgeId, path]]));
  };
  const rectangle = { id: 'a', x: 0, y: 0, width: 288, height: 64, shape: 'rectangle' as const };
  const wide = { id: 'a', x: 0, y: 0, width: 128, height: 64, shape: 'circle' as const };

  it('flags an end sunk into a straight side', () => {
    expect(check(rectangle, [pt(144, 20), pt(144, -40)])).toEqual(['a->b#0 behind a']);
  });

  it('flags a line running through its own node', () => {
    expect(check(rectangle, [pt(144, 0), pt(144, 100)])).toEqual(['a->b#0 behind a']);
  });

  it('allows an end on a curved outline inside the box, but not one sunk past it', () => {
    // A wide circle's side, 4px from its top: the ellipse lies about 33px inside the box.
    const x = 128 - outlineInset('circle', 128, 64, 'right', 4);
    expect(x).toBeLessThan(128 - 32);
    expect(check(wide, [pt(x, 4), pt(200, 4)])).toEqual([]);
    expect(check(wide, [pt(x - 2, 4), pt(200, 4)])).toEqual(['a->b#0 behind a']);
  });
});

const pt = (x: number, y: number): Point => ({ x, y });

/** A request of border-attached nodes with the given shapes, lines from top to bottom handles. */
function shapedRequest(
  nodes: (Omit<RouteNodeRequest, 'edgeAttachment'> & { shape?: NodeShape })[],
  edges: ([string, string] | [string, string, string])[]
): RouteRequest {
  const all: RouteNodeRequest[] = nodes.map((n) => ({ ...n, edgeAttachment: 'border' }));
  const byId = new Map(all.map((n) => [n.id, n]));
  return {
    nodes: all,
    edges: edges.map(([s, t, id], i) => {
      const a = byId.get(s)!;
      const b = byId.get(t)!;
      return {
        edgeId: id ?? `${s}->${t}#${i}`,
        source: { nodeId: s, x: a.x + a.width / 2, y: a.y, position: Position.Top },
        target: { nodeId: t, x: b.x + b.width / 2, y: b.y + b.height, position: Position.Bottom },
      };
    }),
  };
}

/**
 * `rows` + 1 rows of `n` nodes, `gap` px apart, where node `i` of each row feeds node `n - 1 - i`
 * of the row above: every gap holds `n` lines that all cross each other.
 */
function crossOver(n: number, rows: number, gap: number): DrdGraph {
  const nodes: DrdGraph['nodes'] = [];
  const edges: DrdGraph['edges'] = [];
  for (let r = 0; r <= rows; r++) {
    for (let i = 0; i < n; i++) {
      nodes.push({
        id: `r${r}n${i}`,
        kind: r === rows ? 'inputData' : 'decision',
        label: `R${r}N${i}`,
        x: i * 320 + (r % 2) * 16,
        y: r * (64 + gap),
        width: r % 2 ? 240 : 288,
        height: 64,
      });
      if (r > 0) {
        edges.push({
          id: `r${r}n${i}->r${r - 1}n${n - 1 - i}`,
          source: `r${r}n${i}`,
          target: `r${r - 1}n${n - 1 - i}`,
          kind: 'information',
        });
      }
    }
  }
  return { nodes, edges };
}
