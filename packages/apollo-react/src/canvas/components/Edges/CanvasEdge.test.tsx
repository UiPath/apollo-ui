import { fireEvent, render, screen } from '@testing-library/react';
import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BaseCanvasModeProvider } from '../BaseCanvas/BaseCanvasModeProvider';
import { CanvasEdge } from './CanvasEdge';
import type { CanvasEdgeProps } from './shared/types';

const { capturedEdgePathProps, capturedLabelProps, useEdgeGeometry } = vi.hoisted(() => ({
  capturedEdgePathProps: {
    current: undefined as { color?: string; strokeStyle?: string } | undefined,
  },
  capturedLabelProps: { current: undefined as Record<string, unknown> | undefined },
  useEdgeGeometry: vi.fn((_args: { autoRouted: boolean }) => ({
    arrow: { angle: 0, offset: 0 },
    edgePath: 'M 0 0 L 100 0',
    labelPoint: { x: 50, y: 0 },
    pathPoints: [],
    segments: [],
  })),
}));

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
  useEdgeToolbarState: () => ({ showToolbar: false }),
}));

// Its clicks, focus and drag guard are covered by its own tests. It portals out of the edge's
// group as the real one does, with any hover handlers it is given on its root.
vi.mock('./shared/EditableEdgeLabel', async () => {
  const { createPortal } = await import('react-dom');
  return {
    EditableEdgeLabel: (props: Record<string, unknown>) => {
      capturedLabelProps.current = props;
      return createPortal(
        <div
          data-testid="edge-label"
          onMouseEnter={props.onMouseEnter as () => void}
          onMouseLeave={props.onMouseLeave as () => void}
        />,
        document.body
      );
    },
  };
});

vi.mock('./shared/primitives', () => ({
  EdgeArrow: () => null,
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
  edge: { selected?: boolean } = {},
  data: CanvasEdgeProps['data'] = baseProps.data
) {
  return render(
    <BaseCanvasModeProvider mode={mode}>
      <svg>
        <CanvasEdge {...baseProps} data={data} selected={edge.selected ?? false} />
      </svg>
    </BaseCanvasModeProvider>
  );
}

describe('CanvasEdge label', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedLabelProps.current = undefined;
  });

  it("draws the shared chip at the path's label point in the edge color, with no renaming", () => {
    renderEdge('design', { selected: true });

    expect(capturedLabelProps.current).toMatchObject({
      variant: 'chip',
      edgeId: 'e1',
      x: 50,
      y: 0,
      text: 'Alpha',
      color: capturedEdgePathProps.current?.color,
      selected: true,
    });
    expect(capturedLabelProps.current).not.toHaveProperty('onRename');
    expect(capturedLabelProps.current).not.toHaveProperty('onMove');
  });

  // React counts the portalled label as part of the edge's group, for hover as for clicks.
  it('hovers the edge from its label, and stays hovered moving from the label onto the path', () => {
    const { container } = renderEdge();
    const label = screen.getByTestId('edge-label');
    const hovered = () => container.querySelector('g[data-edge-hovered]');

    fireEvent.mouseOver(label, { relatedTarget: document.body });
    const group = hovered();
    expect(group).not.toBeNull();

    fireEvent.mouseOut(label, { relatedTarget: group });
    fireEvent.mouseOver(group!, { relatedTarget: label });
    expect(hovered()).not.toBeNull();

    fireEvent.mouseOut(group!, { relatedTarget: document.body });
    expect(hovered()).toBeNull();
  });

  it('draws no label for an empty one', () => {
    renderEdge('design', {}, { label: '' });

    expect(capturedLabelProps.current).toBeUndefined();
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
