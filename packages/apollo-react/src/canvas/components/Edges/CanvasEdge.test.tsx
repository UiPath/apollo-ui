import { fireEvent, render, screen } from '@testing-library/react';
import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BaseCanvasModeProvider } from '../BaseCanvas/BaseCanvasModeProvider';
import { CanvasEdge } from './CanvasEdge';
import type { CanvasEdgeProps } from './shared/types';

const {
  addSelectedEdges,
  capturedArrowProps,
  capturedEdgePathProps,
  edgeLookup,
  getState,
  setState,
  unselectNodesAndEdges,
  useEdgeGeometry,
  useEdgeToolbarState,
} = vi.hoisted(() => ({
  addSelectedEdges: vi.fn(),
  capturedArrowProps: { current: undefined as { target?: { x: number; y: number } } | undefined },
  capturedEdgePathProps: {
    current: undefined as { color?: string; strokeStyle?: string } | undefined,
  },
  edgeLookup: new Map(),
  getState: vi.fn(),
  setState: vi.fn(),
  unselectNodesAndEdges: vi.fn(),
  useEdgeGeometry: vi.fn((_args: Record<string, unknown>) => ({
    arrow: { angle: 0, offset: 0 },
    edgePath: 'M 0 0 L 100 0',
    labelPoint: { x: 50, y: 0 },
    pathPoints: [],
    segments: [],
  })),
  useEdgeToolbarState: vi.fn((_args: Record<string, unknown>) => ({ showToolbar: false })),
}));

vi.mock('@uipath/apollo-react/canvas/xyflow/react', async () => {
  const actual = await vi.importActual('@uipath/apollo-react/canvas/xyflow/react');
  return { ...actual, useStoreApi: () => ({ getState, setState }) };
});

vi.mock('./shared/hooks', () => ({
  useEdgeGeometry,
  useExecutionEdge: () => ({ animation: null, statusColor: undefined }),
  useNodeDragRebalance: ({ waypoints }: { waypoints: unknown[] }) => waypoints,
  useWaypointEditor: () => ({
    isDragging: false,
    segmentHandlers: {},
    waypointHandlers: {},
  }),
}));

vi.mock('../Toolbar', () => ({
  EdgeToolbar: () => null,
  useEdgeToolbarState,
}));

vi.mock('./shared/primitives', () => ({
  EdgeArrow: (props: { target?: { x: number; y: number } }) => {
    capturedArrowProps.current = props;
    return null;
  },
  EdgeLabel: ({ text, onClick }: { text: string; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {text}
    </button>
  ),
  EdgePath: (props: { color?: string; strokeStyle?: string }) => {
    capturedEdgePathProps.current = props;
    return null;
  },
  SegmentDragHandle: () => null,
  WaypointHandle: () => null,
}));

const baseProps = {
  id: 'e1',
  source: 'a',
  target: 'b',
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
  sourceX: 0,
  sourceY: 0,
  targetX: 100,
  targetY: 0,
  data: { label: 'Alpha' },
} as unknown as CanvasEdgeProps;

function renderEdge(
  mode: 'design' | 'readonly' = 'design',
  edge: { selected?: boolean; selectable?: boolean } = {},
  data: CanvasEdgeProps['data'] = baseProps.data
) {
  edgeLookup.set('e1', { id: 'e1', ...edge });
  getState.mockReturnValue({
    addSelectedEdges,
    edgeLookup,
    elementsSelectable: true,
    multiSelectionActive: false,
    unselectNodesAndEdges,
  });

  return render(
    <BaseCanvasModeProvider mode={mode}>
      <svg>
        <CanvasEdge {...baseProps} data={data} selected={edge.selected ?? false} />
      </svg>
    </BaseCanvasModeProvider>
  );
}

describe('CanvasEdge label selection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    edgeLookup.clear();
  });

  it('uses the xyflow selection action and closes an active node selection', () => {
    renderEdge();

    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));

    expect(setState).toHaveBeenCalledWith({ nodesSelectionActive: false });
    expect(addSelectedEdges).toHaveBeenCalledWith(['e1']);
  });

  it('toggles an already-selected edge when multi-selection is active', () => {
    renderEdge('design', { selected: true });

    getState.mockReturnValue({
      addSelectedEdges,
      edgeLookup,
      elementsSelectable: true,
      multiSelectionActive: true,
      unselectNodesAndEdges,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));

    expect(unselectNodesAndEdges).toHaveBeenCalledWith({
      nodes: [],
      edges: [expect.objectContaining({ id: 'e1' })],
    });
  });

  it('does not select a label when the edge is not selectable', () => {
    renderEdge('design', { selectable: false });

    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));

    expect(addSelectedEdges).not.toHaveBeenCalled();
    expect(setState).not.toHaveBeenCalled();
  });

  it('does not attach label selection in read-only mode', () => {
    renderEdge('readonly');

    fireEvent.click(screen.getByRole('button', { name: 'Alpha' }));

    expect(addSelectedEdges).not.toHaveBeenCalled();
    expect(setState).not.toHaveBeenCalled();
  });
});

/**
 * `autoRouted` is what applies node-face clearance, so a host that persists both
 * route fields needs it to be a declared input rather than something inferred
 * from which key the route happened to land in.
 */
describe('CanvasEdge autoRouted', () => {
  const lastAutoRouted = () => useEdgeGeometry.mock.lastCall?.[0].autoRouted;

  beforeEach(() => {
    vi.clearAllMocks();
    edgeLookup.clear();
  });

  it('treats a route arriving in routedWaypoints as auto-routed', () => {
    renderEdge('design', {}, { routedWaypoints: [{ id: 'r0', x: 50, y: 20 }] });

    expect(lastAutoRouted()).toBe(true);
  });

  it('treats manual waypoints as not auto-routed', () => {
    renderEdge('design', {}, { waypoints: [{ id: 'w1', x: 50, y: 20 }] });

    expect(lastAutoRouted()).toBe(false);
  });

  it('honours an explicit flag over the field the route arrived in', () => {
    renderEdge('design', {}, { waypoints: [{ id: 'w1', x: 50, y: 20 }], autoRouted: true });

    expect(lastAutoRouted()).toBe(true);
  });

  it('honours an explicit false for a route stored in routedWaypoints', () => {
    renderEdge('design', {}, { routedWaypoints: [{ id: 'r0', x: 50, y: 20 }], autoRouted: false });

    expect(lastAutoRouted()).toBe(false);
  });
});

describe('CanvasEdge suggestionType', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    edgeLookup.clear();
    capturedEdgePathProps.current = undefined;
  });

  it('stamps data-suggestion-type on the edge group', () => {
    const { container } = renderEdge('design', {}, { suggestionType: 'update' });

    expect(container.querySelector('g[data-suggestion-type="update"]')).not.toBeNull();
  });

  it('omits data-suggestion-type when unset', () => {
    const { container } = renderEdge('design', {}, {});

    expect(container.querySelector('g[data-suggestion-type]')).toBeNull();
  });

  it('dashes the path for a delete suggestion', () => {
    renderEdge('design', {}, { suggestionType: 'delete' });

    expect(capturedEdgePathProps.current?.strokeStyle).toBe('dashed');
  });

  it('does not dash add/update suggestions', () => {
    renderEdge('design', {}, { suggestionType: 'add' });
    expect(capturedEdgePathProps.current?.strokeStyle).toBe('solid');

    renderEdge('design', {}, { suggestionType: 'update' });
    expect(capturedEdgePathProps.current?.strokeStyle).toBe('solid');
  });

  it('suggestionType overrides a stale legacy isDiffRemoved flag for dashing', () => {
    renderEdge('design', {}, { suggestionType: 'add', isDiffRemoved: true });

    expect(capturedEdgePathProps.current?.strokeStyle).toBe('solid');
  });

  it('falls back to the legacy isDiffRemoved flag when suggestionType is absent', () => {
    renderEdge('design', {}, { isDiffRemoved: true });

    expect(capturedEdgePathProps.current?.strokeStyle).toBe('dashed');
  });
});

describe('CanvasEdge routed endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    edgeLookup.clear();
  });

  const ends = () => {
    const args = useEdgeGeometry.mock.lastCall?.[0] as Record<string, unknown>;
    return [
      args.sourceX,
      args.sourceY,
      args.sourcePosition,
      args.targetX,
      args.targetY,
      args.targetPosition,
    ];
  };
  const routedEndpoints = {
    source: { x: 32, y: 200, position: Position.Top },
    target: { x: 64, y: 64, position: Position.Bottom },
  };

  it('draws from the handles when there are no routed endpoints', () => {
    renderEdge('design', {}, { routedWaypoints: [{ id: 'r0', x: 50, y: 20 }] });
    expect(ends()).toEqual([0, 0, Position.Right, 100, 0, Position.Left]);
  });

  it('draws from the points a router picked on the node borders', () => {
    renderEdge('design', {}, { routedWaypoints: [], routedEndpoints });
    expect(ends()).toEqual([32, 200, Position.Top, 64, 64, Position.Bottom]);
  });

  it('points the arrow at the routed target, or at the target handle without one', () => {
    renderEdge('design', {}, { routedWaypoints: [], routedEndpoints });
    expect(capturedArrowProps.current?.target).toEqual({ x: 64, y: 64 });
    renderEdge(
      'design',
      {},
      { routedWaypoints: [], routedEndpoints: { source: routedEndpoints.source } }
    );
    expect(capturedArrowProps.current?.target).toEqual({ x: 100, y: 0 });
  });

  it('keeps the handle for an end the router did not place', () => {
    renderEdge('design', {}, { routedEndpoints: { target: routedEndpoints.target } });
    expect(ends()).toEqual([0, 0, Position.Right, 64, 64, Position.Bottom]);
  });

  it('draws the bends as given when the router placed the ends, with face clearance otherwise', () => {
    const autoRouted = () =>
      (useEdgeGeometry.mock.lastCall?.[0] as Record<string, unknown>).autoRouted;
    renderEdge('design', {}, { routedWaypoints: [{ id: 'r0', x: 50, y: 20 }] });
    expect(autoRouted()).toBe(true);
    renderEdge('design', {}, { routedWaypoints: [{ id: 'r0', x: 50, y: 20 }], routedEndpoints });
    expect(autoRouted()).toBe(false);
    renderEdge('design', {}, { routedWaypoints: [], routedEndpoints, autoRouted: true });
    expect(autoRouted()).toBe(false);
  });

  it('keeps face clearance at an end the router did not place', () => {
    const autoRouted = () =>
      (useEdgeGeometry.mock.lastCall?.[0] as Record<string, unknown>).autoRouted;
    const route = [{ id: 'r0', x: 50, y: 20 }];
    renderEdge(
      'design',
      {},
      { routedWaypoints: route, routedEndpoints: { target: routedEndpoints.target } }
    );
    expect(autoRouted()).toBe('source');
    renderEdge(
      'design',
      {},
      { routedWaypoints: route, routedEndpoints: { source: routedEndpoints.source } }
    );
    expect(autoRouted()).toBe('target');
    renderEdge(
      'design',
      {},
      {
        routedWaypoints: route,
        routedEndpoints: { source: routedEndpoints.source },
        autoRouted: false,
      }
    );
    expect(autoRouted()).toBe(false);
  });

  it('turns off hand-editing while the router places the ends', () => {
    const segments = () =>
      (useEdgeGeometry.mock.lastCall?.[0] as Record<string, unknown>).enableSegments;
    renderEdge(
      'design',
      {},
      { routedWaypoints: [{ id: 'r0', x: 50, y: 20 }], enableEditing: true }
    );
    expect(segments()).toBe(true);
    renderEdge('design', {}, { routedWaypoints: [], routedEndpoints, enableEditing: true });
    expect(segments()).toBe(false);
    // Stale routed ends next to manual waypoints aren't drawn, so they don't block editing.
    renderEdge(
      'design',
      {},
      { waypoints: [{ id: 'w1', x: 50, y: 20 }], routedEndpoints, enableEditing: true }
    );
    expect(segments()).toBe(true);
  });

  it('places the toolbar by the sides the line is drawn from', () => {
    renderEdge('design', {}, { routedWaypoints: [], routedEndpoints, enableToolbar: true });
    expect(useEdgeToolbarState.mock.lastCall?.[0]).toMatchObject({
      sourcePosition: Position.Top,
      targetPosition: Position.Bottom,
    });
  });

  it('ignores routed endpoints once the edge has manual waypoints', () => {
    renderEdge('design', {}, { waypoints: [{ id: 'w1', x: 50, y: 20 }], routedEndpoints });
    expect(ends()).toEqual([0, 0, Position.Right, 100, 0, Position.Left]);
  });
});
