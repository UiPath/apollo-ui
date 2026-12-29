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

    describe('routed ends over time', () => {
      const pair: Node[] = [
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
      ];

      /** Straight down from the middle of the source's bottom to the target's top, no bends. */
      const straight = (request: RouteRequest) => {
        const byId = new Map(request.nodes.map((n) => [n.id, n]));
        return request.edges.map((edge) => {
          const s = byId.get(edge.source.nodeId)!;
          const t = byId.get(edge.target.nodeId)!;
          return {
            edgeId: edge.edgeId,
            waypoints: [],
            source: { x: s.x + s.width / 2, y: s.y + s.height, position: Position.Bottom },
            target: { x: t.x + t.width / 2, y: t.y, position: Position.Top },
          };
        });
      };

      function renderFlow(graphNodes: Node[], initialEdges: Edge[], router: EdgeRouter) {
        const flow: { current?: ReactFlowInstance } = {};
        function Control() {
          flow.current = useReactFlow();
          return null;
        }
        const latest = { current: initialEdges };
        render(
          <NodeRegistryProvider registrations={[borderManifest]}>
            <ReactFlowProvider defaultNodes={graphNodes} defaultEdges={initialEdges}>
              <Probe router={router} latestEdges={latest} />
              <Control />
            </ReactFlowProvider>
          </NodeRegistryProvider>
        );
        const edge = (id: string) => latest.current.find((e) => e.id === id)!;
        const data = (id: string) => edge(id).data as CanvasEdgeData;
        const move = (dx: number, ids: string[]) =>
          act(() =>
            flow.current!.setNodes((ns) =>
              ns.map((n) =>
                ids.includes(n.id)
                  ? { ...n, position: { x: n.position.x + dx, y: n.position.y } }
                  : n
              )
            )
          );
        return { edge, data, move, flow };
      }

      it('writes the ends of an asynchronous route only for border-attached nodes', async () => {
        const router: EdgeRouter = { route: (request) => Promise.resolve(straight(request)) };
        const { data } = renderFlow(
          [pair[0]!, { ...pair[1]!, type: undefined }],
          [makeRoutableEdge('routable', {})].map((e) => ({ ...e, source: 'a', target: 'b' })),
          router
        );

        await waitFor(() =>
          expect(data('routable').routedEndpoints).toEqual({
            source: { x: 50, y: 40, position: Position.Bottom },
          })
        );
      });

      it('moves the ends of a straight line when both of its nodes move', async () => {
        const { data, move } = renderFlow(
          pair,
          [{ ...makeRoutableEdge('line'), source: 'a', target: 'b' }],
          {
            route: straight,
          }
        );
        await waitFor(() => expect(data('line').routedEndpoints?.source?.x).toBe(50));

        // The route still has no bends, so only the ends tell the two positions apart.
        move(64, ['a', 'b']);
        await waitFor(() => expect(data('line').routedEndpoints?.source?.x).toBe(114));
        expect(data('line').routedEndpoints?.target?.x).toBe(114);
        expect(data('line').routedWaypoints).toEqual([]);
      });

      it('draws from the handles while an asynchronous route for a moved node is on its way', async () => {
        let pending = false;
        const router: EdgeRouter = {
          route: (request) =>
            pending ? new Promise(() => {}) : Promise.resolve(straight(request)),
        };
        const { data, move } = renderFlow(
          [
            ...pair,
            {
              id: 'c',
              type: 'test.border',
              position: { x: 300, y: 0 },
              width: 100,
              height: 40,
              data: {},
            },
          ],
          [
            { ...makeRoutableEdge('moved'), source: 'a', target: 'b' },
            { ...makeRoutableEdge('still'), source: 'c', target: 'b' },
          ],
          router
        );
        await waitFor(() => expect(data('moved').routedEndpoints).toBeDefined());
        await waitFor(() => expect(data('still').routedEndpoints).toBeDefined());

        pending = true;
        move(64, ['a']);
        await waitFor(() => expect('routedEndpoints' in data('moved')).toBe(false));
        expect('routedWaypoints' in data('moved')).toBe(false);
        // A line whose nodes didn't move keeps its routed ends until the route arrives.
        expect(data('still').routedEndpoints?.source?.x).toBe(350);
      });

      it('removes routed ends when the router throws', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const throwing: EdgeRouter = {
          route: () => {
            throw new Error('bad graph');
          },
        };
        const { data } = renderFlow(
          pair,
          [
            {
              ...makeRoutableEdge('stale', {
                routedWaypoints: [{ id: 'stale', x: 1, y: 2 }],
                routedEndpoints: ends,
              }),
              source: 'a',
              target: 'b',
            },
          ],
          throwing
        );

        await waitFor(() => expect('routedEndpoints' in data('stale')).toBe(false));
        expect('routedWaypoints' in data('stale')).toBe(false);
        expect(error).toHaveBeenCalled();
        error.mockRestore();
      });

      it('leaves the reconnect setting of an edge to the host', async () => {
        const { edge, data, move, flow } = renderFlow(
          pair,
          [makeRoutableEdge('unset'), { ...makeRoutableEdge('set'), reconnectable: true }],
          { route: straight }
        );
        await waitFor(() => expect(data('set').routedEndpoints).toBeDefined());
        expect('reconnectable' in edge('unset')).toBe(false);
        expect(edge('set').reconnectable).toBe(true);

        // A setting the host changes while the ends are routed is still there after routing again.
        act(() =>
          flow.current!.setEdges((es) =>
            es.map((e) => ({ ...e, reconnectable: 'source' as const }))
          )
        );
        move(64, ['a']);
        await waitFor(() => expect(data('set').routedEndpoints?.source?.x).toBe(114));
        expect(edge('unset').reconnectable).toBe('source');
        expect(edge('set').reconnectable).toBe('source');
      });

      describe('while an asynchronous route is on its way', () => {
        /** Routes at once until `pending`, and then never answers. */
        function renderPending(graphNodes: Node[], edges: Edge[]) {
          const state = { pending: false };
          const flow = renderFlow(graphNodes, edges, {
            route: (request) =>
              state.pending ? new Promise(() => {}) : Promise.resolve(straight(request)),
          });
          const setEdges = (change: (edge: Edge) => Edge) => {
            state.pending = true;
            act(() => flow.flow.current!.setEdges((es) => es.map(change)));
          };
          return { ...flow, setEdges };
        }
        const c = { ...pair[0]!, id: 'c', position: { x: 300, y: 0 } };

        it.each([
          'source',
          'target',
        ] as const)('draws an edge from the handles when its %s is another node', async (end) => {
          const { data, setEdges } = renderPending(
            [...pair, c],
            [makeRoutableEdge('changed'), makeRoutableEdge('still')]
          );
          await waitFor(() => expect(data('changed').routedEndpoints).toBeDefined());

          // No node moved, but the routed end is on the node the edge used to have.
          setEdges((e) => (e.id === 'changed' ? { ...e, [end]: 'c' } : e));
          await waitFor(() => expect(data('changed')).not.toHaveProperty('routedEndpoints'));
          expect(data('changed')).not.toHaveProperty('routedWaypoints');
          expect(data('still').routedEndpoints).toBeDefined();
        });

        it('cleans up an edge between handle-attached nodes that left router control', async () => {
          const routedWaypoints = [{ id: 'r', x: 5, y: 6 }];
          const { data, setEdges } = renderPending(
            pair.map((n) => ({ ...n, type: undefined })),
            [makeRoutableEdge('manual', { routedWaypoints }), makeRoutableEdge('still')]
          );
          await waitFor(() => expect(data('manual').routedWaypoints).toEqual([]));

          const waypoints = [{ id: 'w', x: 1, y: 2 }];
          setEdges((e) => (e.id === 'manual' ? { ...e, data: { ...e.data, waypoints } } : e));
          await waitFor(() => expect(data('manual')).not.toHaveProperty('routedWaypoints'));
        });

        it('cleans up an edge that left router control', async () => {
          const { data, setEdges } = renderPending(pair, [
            makeRoutableEdge('manual'),
            makeRoutableEdge('still'),
          ]);
          await waitFor(() => expect(data('manual').routedEndpoints).toBeDefined());

          const waypoints = [{ id: 'w', x: 1, y: 2 }];
          setEdges((e) => (e.id === 'manual' ? { ...e, data: { ...e.data, waypoints } } : e));
          await waitFor(() => expect(data('manual')).not.toHaveProperty('routedEndpoints'));
          expect(data('manual')).not.toHaveProperty('routedWaypoints');
          expect(data('manual').waypoints).toEqual(waypoints);
          expect(data('still').routedEndpoints).toBeDefined();
        });
      });
    });
  });
});
