import { act, render, waitFor } from '@testing-library/react';
import {
  type Edge,
  type Node,
  Position,
  type ReactFlowInstance,
  ReactFlowProvider,
  useEdges,
  useReactFlow,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';

// The global canvas test setup stubs React Flow out entirely; this hook is
// store-orchestration logic, so it needs the real provider/store/subscription.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

import { NodeRegistryProvider } from '../../../../core';
import type { NodeManifest } from '../../../../schema';
import type { CanvasEdgeData } from '../types';
import type { EdgeRouter, RouteRequest } from './types';
import { useGraphRouter } from './useGraphRouter';

const nodes: Node[] = [
  { id: 'a', position: { x: 0, y: 0 }, width: 100, height: 40, data: {} },
  { id: 'b', position: { x: 300, y: 0 }, width: 100, height: 40, data: {} },
];

function makeEdge(id: string, data: CanvasEdgeData = {}): Edge {
  return { id, source: 'a', target: 'b', data };
}

/** An edge that opted into graph routing (`routing: 'waypoint'` declared). */
function makeRoutableEdge(id: string, data: CanvasEdgeData = {}): Edge {
  return makeEdge(id, { routing: 'waypoint', ...data });
}

/** Routes every requested edge through one fixed bend, recording requests. */
function makeRecordingRouter() {
  const requests: RouteRequest[] = [];
  const router: EdgeRouter = {
    route(request) {
      requests.push(request);
      return request.edges.map((edge) => ({
        edgeId: edge.edgeId,
        waypoints: [{ id: `${edge.edgeId}-r0`, x: 200, y: 100 }],
      }));
    },
  };
  return { router, requests };
}

function Probe({ router, latestEdges }: { router: EdgeRouter; latestEdges: { current: Edge[] } }) {
  useGraphRouter(router);
  latestEdges.current = useEdges();
  return null;
}

function renderRouter(initialEdges: Edge[], router: EdgeRouter, graphNodes: Node[] = nodes) {
  const latestEdges = { current: initialEdges };
  render(
    // defaultNodes/defaultEdges (not initial*) make the store own the elements,
    // so the hook's setEdges writes land instead of no-opping as "controlled".
    <ReactFlowProvider defaultNodes={graphNodes} defaultEdges={initialEdges}>
      <Probe router={router} latestEdges={latestEdges} />
    </ReactFlowProvider>
  );
  return latestEdges;
}

describe('useGraphRouter', () => {
  it('routes only opted-in edges — handle, manual-waypoint, and undeclared edges are excluded', async () => {
    const { router, requests } = makeRecordingRouter();
    renderRouter(
      [
        makeRoutableEdge('routable'),
        makeEdge('preset', { routing: 'handle' }),
        makeRoutableEdge('manual', { waypoints: [{ id: 'w1', x: 150, y: 50 }] }),
        // SequenceEdge at the store level: its preset applies routing: 'handle'
        // at render time only, so store data carries no routing field. Routing
        // is opt-in precisely so edges like this are never touched.
        makeEdge('sequenceLike', { enableExecution: true }),
      ],
      router
    );

    await waitFor(() => expect(requests.length).toBeGreaterThan(0));
    expect(requests[0]!.edges.map((edge) => edge.edgeId)).toEqual(['routable']);
  });

  it('writes routedWaypoints to routable edges without touching other edge data', async () => {
    const { router } = makeRecordingRouter();
    const latest = renderRouter(
      [makeRoutableEdge('routable'), makeEdge('sequenceLike', { enableExecution: true })],
      router
    );

    await waitFor(() => {
      const routed = latest.current.find((edge) => edge.id === 'routable');
      expect((routed?.data as CanvasEdgeData).routedWaypoints).toEqual([
        { id: 'routable-r0', x: 200, y: 100 },
      ]);
    });
    const sequenceLike = latest.current.find((edge) => edge.id === 'sequenceLike');
    expect('routedWaypoints' in (sequenceLike?.data as CanvasEdgeData)).toBe(false);
  });

  it('removes stale routedWaypoints when an edge has been taken over manually', async () => {
    const { router } = makeRecordingRouter();
    const latest = renderRouter(
      [
        makeRoutableEdge('takenOver', {
          waypoints: [{ id: 'w1', x: 150, y: 50 }],
          routedWaypoints: [{ id: 'stale', x: 1, y: 2 }],
        }),
      ],
      router
    );

    await waitFor(() => {
      const edge = latest.current.find((e) => e.id === 'takenOver');
      expect('routedWaypoints' in (edge?.data as CanvasEdgeData)).toBe(false);
    });
    // the manual waypoints themselves are untouched
    const edge = latest.current.find((e) => e.id === 'takenOver');
    expect((edge?.data as CanvasEdgeData).waypoints).toEqual([{ id: 'w1', x: 150, y: 50 }]);
  });

  it('does not re-run the router in response to its own routedWaypoints write', async () => {
    const { router, requests } = makeRecordingRouter();
    const latest = renderRouter([makeRoutableEdge('routable')], router);

    await waitFor(() => {
      const edge = latest.current.find((e) => e.id === 'routable');
      expect((edge?.data as CanvasEdgeData).routedWaypoints).toBeDefined();
    });
    expect(requests.length).toBe(1);
  });

  it('requests nested nodes in absolute coordinates, not parent-relative ones', async () => {
    const { router, requests } = makeRecordingRouter();
    renderRouter(
      [{ id: 'nested', source: 'child', target: 'b', data: { routing: 'waypoint' } }],
      router,
      [
        { id: 'container', position: { x: 500, y: 300 }, width: 400, height: 200, data: {} },
        {
          id: 'child',
          parentId: 'container',
          // Parent-relative, as React Flow stores it for a child node.
          position: { x: 40, y: 20 },
          width: 100,
          height: 40,
          data: {},
        },
        { id: 'b', position: { x: 1000, y: 320 }, width: 100, height: 40, data: {} },
      ]
    );

    await waitFor(() => expect(requests.length).toBeGreaterThan(0));

    const child = requests[0]!.nodes.find((node) => node.id === 'child');
    expect(child).toMatchObject({ x: 540, y: 320 });

    // Anchors sit on the child's absolute box, so the route is planned in the
    // same coordinate frame the edge is drawn in.
    const routed = requests[0]!.edges[0]!;
    expect(routed.source).toMatchObject({ x: 640, y: 340 });
    expect(routed.target).toMatchObject({ x: 1000, y: 340 });
  });

  it('never invokes the router when no edge is routable and nothing is stale', async () => {
    const { router, requests } = makeRecordingRouter();
    const latest = renderRouter(
      [makeEdge('p1', { routing: 'handle' }), makeEdge('p2', { enableExecution: true })],
      router
    );

    await waitFor(() => expect(latest.current.length).toBe(2));
    expect(requests.length).toBe(0);
  });

  describe('border attachment', () => {
    const borderManifest: NodeManifest = {
      nodeType: 'test.border',
      version: '1.0.0',
      display: { label: 'Border', edgeAttachment: 'border', shape: 'pill' },
      tags: [],
      sortOrder: 0,
      handleConfiguration: [],
    };
    const ends = {
      source: { x: 50, y: 0, position: Position.Top },
      target: { x: 350, y: 40, position: Position.Bottom },
    };

    /** Routes every requested edge through one bend, attaching at fixed border points. */
    function makeBorderRouter() {
      const requests: RouteRequest[] = [];
      const router: EdgeRouter = {
        route(request) {
          requests.push(request);
          return request.edges.map((edge) => ({
            edgeId: edge.edgeId,
            waypoints: [{ id: `${edge.edgeId}-r0`, x: 200, y: -32 }],
            ...ends,
          }));
        },
      };
      return { router, requests };
    }

    function renderWithRegistry(initialEdges: Edge[], router: EdgeRouter, graphNodes: Node[]) {
      const latestEdges = { current: initialEdges };
      render(
        <NodeRegistryProvider registrations={[borderManifest]}>
          <ReactFlowProvider defaultNodes={graphNodes} defaultEdges={initialEdges}>
            <Probe router={router} latestEdges={latestEdges} />
          </ReactFlowProvider>
        </NodeRegistryProvider>
      );
      return latestEdges;
    }

    it('flags only border-attached nodes in the request, from the manifest or the node', async () => {
      const { router, requests } = makeRecordingRouter();
      renderWithRegistry([makeRoutableEdge('routable')], router, [
        { ...nodes[0]!, type: 'test.border' },
        { ...nodes[1]!, data: { display: { edgeAttachment: 'border' } } },
        { id: 'c', position: { x: 0, y: 200 }, width: 100, height: 40, data: {} },
        {
          id: 'd',
          type: 'test.border',
          position: { x: 300, y: 200 },
          width: 100,
          height: 40,
          data: { display: { edgeAttachment: 'handle' } },
        },
      ]);

      await waitFor(() => expect(requests.length).toBeGreaterThan(0));
      const byId = new Map(requests[0]!.nodes.map((n) => [n.id, n]));
      expect(byId.get('a')!.edgeAttachment).toBe('border');
      expect(byId.get('b')!.edgeAttachment).toBe('border');
      // Border-attached nodes carry their resolved shape.
      expect(byId.get('a')!.shape).toBe('pill');
      expect('shape' in byId.get('b')!).toBe(false);
      // Nodes without the option are requested exactly as before it existed.
      expect('edgeAttachment' in byId.get('c')!).toBe(false);
      expect('edgeAttachment' in byId.get('d')!).toBe(false);
      expect('shape' in byId.get('d')!).toBe(false);
    });

    it('writes the ends the router picked to routedEndpoints', async () => {
      const { router } = makeBorderRouter();
      const latest = renderWithRegistry(
        [makeRoutableEdge('routable')],
        router,
        nodes.map((n) => ({ ...n, type: 'test.border' }))
      );

      await waitFor(() => {
        const edge = latest.current.find((e) => e.id === 'routable');
        expect((edge?.data as CanvasEdgeData).routedEndpoints).toEqual(ends);
      });
    });

    it('ignores ends the router returns for nodes that are not border-attached', async () => {
      const { router } = makeBorderRouter();
      const latest = renderWithRegistry([makeRoutableEdge('routable')], router, [
        { ...nodes[0]!, type: 'test.border' },
        nodes[1]!,
      ]);

      await waitFor(() => {
        const data = latest.current.find((e) => e.id === 'routable')?.data as CanvasEdgeData;
        expect(data.routedWaypoints).toEqual([{ id: 'routable-r0', x: 200, y: -32 }]);
        expect(data.routedEndpoints).toEqual({ source: ends.source });
      });
    });

    it('removes routedEndpoints when the edge is taken over manually', async () => {
      const { router } = makeBorderRouter();
      const latest = renderRouter(
        [
          makeRoutableEdge('takenOver', {
            waypoints: [{ id: 'w1', x: 150, y: 50 }],
            routedWaypoints: [{ id: 'stale', x: 1, y: 2 }],
            routedEndpoints: ends,
          }),
        ],
        router
      );

      await waitFor(() => {
        const data = latest.current.find((e) => e.id === 'takenOver')?.data as CanvasEdgeData;
        expect('routedWaypoints' in data).toBe(false);
        expect('routedEndpoints' in data).toBe(false);
      });
    });

    it('removes routed ends and their waypoints when the router skips the edge', async () => {
      const skipping: EdgeRouter = { route: () => [] };
      const latest = renderRouter(
        [
          makeRoutableEdge('skipped', {
            routedWaypoints: [{ id: 'stale', x: 1, y: 2 }],
            routedEndpoints: ends,
          }),
          makeRoutableEdge('plain', { routedWaypoints: [{ id: 'kept', x: 1, y: 2 }] }),
        ],
        skipping
      );

      await waitFor(() => {
        const data = latest.current.find((e) => e.id === 'skipped')?.data as CanvasEdgeData;
        expect('routedWaypoints' in data).toBe(false);
        expect('routedEndpoints' in data).toBe(false);
      });
      // An edge without routed ends keeps its waypoints, as before.
      const plain = latest.current.find((e) => e.id === 'plain')?.data as CanvasEdgeData;
      expect(plain.routedWaypoints).toEqual([{ id: 'kept', x: 1, y: 2 }]);
    });

    it('removes routedEndpoints when the router stops returning them', async () => {
      const { router } = makeRecordingRouter();
      const latest = renderRouter(
        [makeRoutableEdge('routable', { routedEndpoints: ends })],
        router
      );

      await waitFor(() => {
        const data = latest.current.find((e) => e.id === 'routable')?.data as CanvasEdgeData;
        expect(data.routedWaypoints).toEqual([{ id: 'routable-r0', x: 200, y: 100 }]);
        expect('routedEndpoints' in data).toBe(false);
      });
    });

    it('removes routed ends and their waypoints when the router rejects', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const rejecting: EdgeRouter = { route: () => Promise.reject(new Error('worker died')) };
      const latest = renderRouter(
        [
          makeRoutableEdge('stale', {
            routedWaypoints: [{ id: 'stale', x: 1, y: 2 }],
            routedEndpoints: ends,
          }),
          makeRoutableEdge('plain', { routedWaypoints: [{ id: 'kept', x: 1, y: 2 }] }),
        ],
        rejecting
      );

      await waitFor(() => {
        const data = latest.current.find((e) => e.id === 'stale')?.data as CanvasEdgeData;
        expect('routedWaypoints' in data).toBe(false);
        expect('routedEndpoints' in data).toBe(false);
      });
      // An edge without routed ends keeps its waypoints, as before.
      const plain = latest.current.find((e) => e.id === 'plain')?.data as CanvasEdgeData;
      expect(plain.routedWaypoints).toEqual([{ id: 'kept', x: 1, y: 2 }]);
      expect(error).toHaveBeenCalled();
      error.mockRestore();
    });

    describe('hidden nodes and lines', () => {
      const graph: Node[] = [
        {
          id: 'a',
          type: 'test.border',
          position: { x: 0, y: 0 },
          width: 100,
          height: 40,
          data: {},
        },
        {
          id: 'b',
          type: 'test.border',
          position: { x: 0, y: 200 },
          width: 100,
          height: 40,
          data: {},
        },
        {
          id: 'c',
          type: 'test.border',
          position: { x: 300, y: 0 },
          width: 100,
          height: 40,
          data: {},
        },
        { id: 'd', position: { x: 300, y: 200 }, width: 100, height: 40, data: {} },
        { id: 'e', position: { x: 600, y: 200 }, width: 100, height: 40, data: {} },
      ];
      const line = (id: string, source: string, target: string, hidden?: boolean): Edge => ({
        id,
        source,
        target,
        hidden,
        data: { routing: 'waypoint' },
      });

      it('requests a hidden node without the border flag and skips hidden lines on border nodes', async () => {
        const { router, requests } = makeRecordingRouter();
        renderWithRegistry(
          [
            line('shown', 'a', 'b'),
            line('onHiddenNode', 'c', 'b'),
            line('hiddenOnBorder', 'a', 'b', true),
            line('hiddenElsewhere', 'd', 'e', true),
          ],
          router,
          graph.map((n) => (n.id === 'c' ? { ...n, hidden: true } : n))
        );

        await waitFor(() => expect(requests.length).toBeGreaterThan(0));
        const request = requests.at(-1)!;
        const byId = new Map(request.nodes.map((n) => [n.id, n]));
        expect(byId.get('a')!.edgeAttachment).toBe('border');
        expect('edgeAttachment' in byId.get('c')!).toBe(false);
        expect('shape' in byId.get('c')!).toBe(false);
        // Lines without a border-attached node are requested as before, hidden or not.
        expect(request.edges.map((e) => e.edgeId).sort()).toEqual([
          'hiddenElsewhere',
          'onHiddenNode',
          'shown',
        ]);
      });

      it('routes again when a node or a line is hidden or shown', async () => {
        const { router, requests } = makeRecordingRouter();
        const flow: { current?: ReactFlowInstance } = {};
        function Control() {
          flow.current = useReactFlow();
          return null;
        }
        const latestEdges = { current: [] as Edge[] };
        render(
          <NodeRegistryProvider registrations={[borderManifest]}>
            <ReactFlowProvider
              defaultNodes={graph}
              defaultEdges={[line('x', 'a', 'b'), line('y', 'a', 'c')]}
            >
              <Probe router={router} latestEdges={latestEdges} />
              <Control />
            </ReactFlowProvider>
          </NodeRegistryProvider>
        );
        await waitFor(() => expect(requests.length).toBe(1));
        const ids = () =>
          requests
            .at(-1)!
            .edges.map((e) => e.edgeId)
            .sort();
        expect(ids()).toEqual(['x', 'y']);

        act(() =>
          flow.current!.setEdges((es) => es.map((e) => (e.id === 'y' ? { ...e, hidden: true } : e)))
        );
        await waitFor(() => expect(requests.length).toBe(2));
        expect(ids()).toEqual(['x']);

        act(() =>
          flow.current!.setNodes((ns) => ns.map((n) => (n.id === 'b' ? { ...n, hidden: true } : n)))
        );
        await waitFor(() => expect(requests.length).toBe(3));
        const b = requests.at(-1)!.nodes.find((n) => n.id === 'b')!;
        expect('edgeAttachment' in b).toBe(false);

        act(() => {
          flow.current!.setNodes((ns) => ns.map((n) => ({ ...n, hidden: false })));
          flow.current!.setEdges((es) => es.map((e) => ({ ...e, hidden: false })));
        });
        await waitFor(() => expect(ids()).toEqual(['x', 'y']));
      });
    });
  });
});
