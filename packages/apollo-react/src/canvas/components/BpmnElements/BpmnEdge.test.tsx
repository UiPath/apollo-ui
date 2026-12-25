import {
  type EdgeProps,
  Position,
  ReactFlowProvider,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ElementStatusValues } from '../../types/execution';
import { ValidationErrorSeverity } from '../../types/validation';
import { fireEvent, render, screen } from '../../utils/testing';
import { BaseCanvasModeProvider } from '../BaseCanvas';
import { EDGE_COLORS } from '../Edges/shared/constants';
import {
  type BpmnActions,
  BpmnActionsProvider,
  BpmnAssociationEdge,
  BpmnDataAssociationEdge,
  type BpmnEdge,
  type BpmnEdgeData,
  BpmnMessageFlowEdge,
  BpmnSequenceFlowEdge,
  BpmnStringsProvider,
} from '.';

// The shared setup mocks XYFlow; the edge is checked against the real store. Only the label
// layer is stubbed, since it portals into a container that only a mounted ReactFlow provides.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async () => ({
  ...(await vi.importActual<object>('@uipath/apollo-react/canvas/xyflow/react')),
  EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// The label portals into a container that only a mounted ReactFlow provides.
// The size the mocked label reports, as the real one measures itself.
let labelSize: { width: number; height: number } | undefined;
let constrainLabel: ((position: { x: number; y: number }) => { x: number; y: number }) | undefined;
vi.mock('../Edges/shared/EditableEdgeLabel', () => ({
  EditableEdgeLabel: ({
    x,
    y,
    offset,
    text,
    dimmed,
    className,
    selected,
    onSizeChange,
    onRename,
    onMove,
    constrain,
  }: {
    x: number;
    y: number;
    offset?: { x: number; y: number };
    text?: string;
    dimmed?: boolean;
    className?: string;
    selected?: boolean;
    onSizeChange?: (size: { width: number; height: number }) => void;
    onRename?: unknown;
    onMove?: unknown;
    constrain?: typeof constrainLabel;
  }) => {
    constrainLabel = constrain;
    return (
      <text
        ref={() => labelSize && onSizeChange?.(labelSize)}
        data-testid="bpmn-edge-label"
        // Where it shows: the point, plus the offset it eases to.
        data-x={x + (offset?.x ?? 0)}
        data-y={y + (offset?.y ?? 0)}
        data-editable={!!onRename || !!onMove}
        data-dimmed={dimmed}
        className={className}
        data-selected={!!selected}
      >
        {text}
      </text>
    );
  },
}));
vi.mock('../Toolbar/EdgeToolbar', () => ({
  EdgeToolbar: ({
    edgeId,
    config,
    positioning,
    hoverBridge,
    layout,
    variant,
  }: {
    edgeId: string;
    variant?: string;
    config: {
      actions: {
        id: string;
        label: string;
        testId?: string;
        onAction: (edgeId: string, position: unknown, trigger?: Element) => void;
      }[];
    };
    positioning: { offsetPosition: { x: number; y: number } };
    hoverBridge?: { side: string; size: number };
    layout?: string;
  }) => (
    <g
      data-testid="edge-toolbar"
      data-layout={layout}
      data-variant={variant}
      data-x={positioning.offsetPosition.x}
      data-y={positioning.offsetPosition.y}
      data-bridge={hoverBridge && `${hoverBridge.side} ${hoverBridge.size}`}
    >
      {config.actions.map((action) => (
        <text
          key={action.id}
          data-testid={action.testId}
          // As the real toolbar: the flow, the toolbar's spot on the path and the button.
          onClick={(event) =>
            action.onAction(edgeId, positioning.offsetPosition, event.currentTarget)
          }
        >
          {action.label}
        </text>
      ))}
    </g>
  ),
}));

const setWaypoints = vi.fn();
const deleteFlow = vi.fn();
// A host's flow toolbar, as the tests need one.
const hostEdgeToolbar = () => [
  {
    id: 'delete',
    icon: 'trash-2',
    label: 'Delete',
    testId: 'toolbar-item-delete',
    onAction: (edgeId: string) => deleteFlow(edgeId),
  },
];
const baseActions = {
  addAfter: vi.fn(),
  rename: vi.fn(),
  setWaypoints,
  edgeToolbar: hostEdgeToolbar,
} satisfies BpmnActions;

// A 100x80 task at the origin flowing right into another at x=220: the handle anchors are the
// centers of the facing sides.
const edgeProps = (data: BpmnEdgeData = {}, extra: Partial<EdgeProps<BpmnEdge>> = {}) =>
  ({
    id: 'flow',
    source: 'a',
    target: 'b',
    sourceX: 100,
    sourceY: 40,
    sourcePosition: Position.Right,
    targetX: 220,
    targetY: 40,
    targetPosition: Position.Left,
    data,
    ...extra,
  }) as EdgeProps<BpmnEdge>;

let store: ReturnType<typeof useStoreApi>;
function StoreProbe() {
  store = useStoreApi();
  return null;
}

const tree = (
  props: EdgeProps<BpmnEdge>,
  {
    actions = baseActions,
    strings,
    Flow = BpmnSequenceFlowEdge,
  }: {
    actions?: BpmnActions;
    strings?: React.ComponentProps<typeof BpmnStringsProvider>['strings'];
    Flow?: typeof BpmnSequenceFlowEdge;
  } = {}
) => (
  <ReactFlowProvider>
    <StoreProbe />
    <BpmnStringsProvider strings={strings}>
      <BpmnActionsProvider value={actions}>
        <svg>
          <Flow {...props} />
        </svg>
      </BpmnActionsProvider>
    </BpmnStringsProvider>
  </ReactFlowProvider>
);

/** Marks `node` as dragged or dropped, with `children` placed inside it. */
const drag = (node: string, dragging: boolean, children: string[] = []) =>
  act(() =>
    store.setState({
      nodeLookup: new Map<string, object>([
        ...children.map((id) => [id, { parentId: node, dragging: false }] as const),
        [node, { dragging }],
      ]) as never,
    })
  );

type Vertex = [number, number];
const path = () => document.querySelector('.react-flow__edge-path') as SVGPathElement;
const arrow = () => document.querySelector('[data-bpmn-arrow]') as SVGPathElement;
/** An arrowhead's vertices: one wing, the tip, the other wing. */
const vertices = (head: Element) =>
  [
    ...(head.getAttribute('d') ?? head.getAttribute('points')!).matchAll(/(-?[\d.]+),(-?[\d.]+)/g),
  ].map((match) => [Number(match[1]), Number(match[2])] as Vertex);
/** The direction from the tip back to the middle of the wings, i.e. back along the flow. */
const backAngle = (head: Element) => {
  const [wing, tip, other] = vertices(head) as [Vertex, Vertex, Vertex];
  return Math.atan2((wing[1] + other[1]) / 2 - tip[1], (wing[0] + other[0]) / 2 - tip[0]);
};
const reconnect = (end: 'source' | 'target') =>
  document.querySelector(`[data-bpmn-reconnect="${end}"]`) as SVGCircleElement;

// Docks a quarter of the way down the facing sides, not at their centers.
const OFF_CENTER = [
  { x: 100, y: 20 },
  { x: 160, y: 20 },
  { x: 160, y: 60 },
  { x: 220, y: 60 },
];

beforeEach(() => {
  setWaypoints.mockReset();
});

it.each([
  ['a sequence flow', BpmnSequenceFlowEdge, {}, '[data-bpmn-arrow="filled"]', true],
  ['a message flow', BpmnMessageFlowEdge, {}, '[data-bpmn-arrow="hollow"]', false],
  [
    'an association',
    BpmnAssociationEdge,
    { associationDirection: 'one' },
    '[data-bpmn-open-arrow]',
    false,
  ],
] as const)('ends %s on an arrowhead 8 long and 12 wide, with round 2px corners', (_, Flow, data, selector, filled) => {
  render(tree(edgeProps(data), { Flow }));

  const head = document.querySelector(selector)!;
  expect(vertices(head)).toEqual([
    [212, 34],
    [220, 40],
    [212, 46],
  ]);
  expect(path().getAttribute('d')).toMatch(/220[ ,]40$/);
  expect(head).toHaveAttribute('stroke-width', '2');
  expect(head).toHaveAttribute('stroke-linejoin', 'round');
  expect(head).toHaveAttribute('stroke-linecap', 'round');
  expect(head.getAttribute('fill') === head.getAttribute('stroke')).toBe(filled);
});

it('dashes a message flow 10 on, 11 off, as BPMN draws it today', () => {
  render(tree(edgeProps(), { Flow: BpmnMessageFlowEdge }));

  expect(path().style.strokeDasharray).toBe('10,11');
});

describe('BPMN sequence flow', () => {
  it('sets its stroke width inline, so a host stylesheet rule on the path cannot thin it', () => {
    const { rerender } = render(tree(edgeProps()));
    expect(path().style.strokeWidth).toBe('2');

    rerender(tree(edgeProps({}, { selected: true })));
    expect(path().style.strokeWidth).toBe('4');
  });

  it('fades when dimmed, leaving the pointer and dropping its toolbar', () => {
    const { rerender } = render(tree(edgeProps({}, { selected: true })));
    expect(document.querySelector('[data-dimmed]')).toBeNull();
    expect(screen.getByTestId('edge-toolbar')).toBeInTheDocument();

    rerender(tree(edgeProps({ dimmed: true, label: 'Yes' }, { selected: true })));
    const group = document.querySelector('g[data-dimmed]')!;
    expect(group.getAttribute('class')).toContain('opacity-30');
    expect(group.getAttribute('class')).toContain('pointer-events-none');
    expect(screen.queryByTestId('edge-toolbar')).toBeNull();
    expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-dimmed', 'true');
  });

  describe('label', () => {
    const vertical = {
      sourceX: 100,
      sourceY: 40,
      sourcePosition: Position.Bottom,
      targetX: 100,
      targetY: 200,
      targetPosition: Position.Top,
    };

    it('sits at the middle of the path by default', () => {
      render(tree(edgeProps({ label: 'Yes' })));

      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-x', '160');
      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-y', '40');
    });

    // Unmeasured in jsdom, the label is 48 by 20; its near edge sits 10px off the path.
    it('moves below a horizontal path while the flow is selected', () => {
      render(tree(edgeProps({ label: 'Yes' }, { selected: true })));

      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-x', '160');
      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-y', '60');
    });

    it('moves left of a vertical path while the flow is selected', () => {
      render(tree(edgeProps({ label: 'Yes' }, { ...vertical, selected: true })));

      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-x', '66');
      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-y', '120');
    });

    it('sits at data.labelPosition when given', () => {
      render(tree(edgeProps({ label: 'Yes', labelPosition: { x: 130, y: 12 } })));

      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-x', '130');
      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-y', '12');
    });

    // Its center may stray 40px from the path, whatever the label's size.
    it('holds a dragged label within reach of a horizontal path', () => {
      render(tree(edgeProps({ label: 'Yes' }, { selected: true })));

      expect(constrainLabel?.({ x: 160, y: 70 })).toEqual({ x: 160, y: 70 });
      expect(constrainLabel?.({ x: 150, y: 200 })).toEqual({ x: 150, y: 80 });
      expect(constrainLabel?.({ x: 150, y: -200 })).toEqual({ x: 150, y: 0 });
      // Past the end, towards the nearest end of the path.
      expect(constrainLabel?.({ x: 400, y: 40 })).toEqual({ x: 260, y: 40 });
    });

    it('holds a dragged label within reach of a vertical path', () => {
      render(tree(edgeProps({ label: 'Yes' }, { ...vertical, selected: true })));

      expect(constrainLabel?.({ x: 0, y: 120 })).toEqual({ x: 60, y: 120 });
      expect(constrainLabel?.({ x: 130, y: 80 })).toEqual({ x: 130, y: 80 });
    });
  });

  describe('host-edited label', () => {
    it('leaves the label read-only unless the host renames or moves labels', () => {
      render(tree(edgeProps({ label: 'Yes' }, { selected: true })));

      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-editable', 'false');
    });

    it.each([
      'renameEdge',
      'moveEdgeLabel',
    ] as const)('makes the label editable with %s', (name) => {
      render(
        tree(edgeProps({ label: 'Yes', labelPosition: { x: 130, y: 12 } }), {
          actions: { ...baseActions, [name]: vi.fn() },
        })
      );

      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-editable', 'true');
    });

    it('offers a placeholder on a selected flow with no label only when the host renames', () => {
      const renaming = { actions: { ...baseActions, renameEdge: vi.fn() } };
      const { rerender } = render(tree(edgeProps(), renaming));
      expect(screen.queryByTestId('bpmn-edge-label')).not.toBeInTheDocument();

      rerender(tree(edgeProps({}, { selected: true }), renaming));
      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-x', '160');

      rerender(
        tree(edgeProps({}, { selected: true }), {
          actions: { ...baseActions, moveEdgeLabel: vi.fn() },
        })
      );
      expect(screen.queryByTestId('bpmn-edge-label')).not.toBeInTheDocument();
    });
  });

  describe('stored route', () => {
    it('runs between the handle anchors when nothing is stored', () => {
      render(tree(edgeProps()));

      expect(path().getAttribute('d')).toBe('M 100 40 L 220 40');
      expect(vertices(arrow())[1]).toEqual([220, 40]);
    });

    it('passes through the stored vertices in order, off-center docks included', () => {
      render(tree(edgeProps({ waypoints: OFF_CENTER })));

      const d = path().getAttribute('d')!;
      expect(d).toMatch(/^M 100 20 L /);
      expect(d).toMatch(/ L 220 60$/);
      // Each bend is the control point of its rounded corner.
      expect(d).toContain('Q 160 20 ');
      expect(d).toContain('Q 160 60 ');
      expect(d.match(/Q /g)).toHaveLength(2);
      expect(vertices(arrow())[1]).toEqual([220, 60]);
    });

    it('keeps a stored route that is not orthogonal, and points the arrow along it', () => {
      const waypoints = [
        { x: 100, y: 20 },
        { x: 220, y: 60 },
      ];
      render(tree(edgeProps({ waypoints })));

      expect(path().getAttribute('d')).toBe('M 100 20 L 220 60');
      expect(vertices(arrow())[1]).toEqual([220, 60]);
      expect(backAngle(arrow())).toBeCloseTo(Math.atan2(20 - 60, 100 - 220));
    });

    it('starts the source marker along the first stored segment', () => {
      const waypoints = [
        { x: 60, y: 80 },
        { x: 60, y: 140 },
        { x: 220, y: 140 },
      ];
      render(tree(edgeProps({ waypoints, conditionExpression: 'x' })));

      // The conditional diamond leaves the dock downwards, not to the handle's right.
      const marker = document.querySelector('polygon')!.getAttribute('points')!;
      expect(marker.split(' ')[0]).toBe('60,80');
      expect(marker.split(' ')[2]).toBe('60,94');
    });

    it('moves a dock with its node until the host stores the next route', () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));

      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { sourceX: 110, sourceY: 45 })));

      expect(path().getAttribute('d')).toMatch(/^M 110 25 L /);
    });

    it('stores the whole polyline, docks included, when a bend is removed', () => {
      render(tree(edgeProps({ waypoints: OFF_CENTER }, { selected: true })));

      // The first circle drawn is the first bend's handle.
      fireEvent.doubleClick(document.querySelector('circle')!);

      expect(setWaypoints).toHaveBeenCalledTimes(1);
      const [edgeId, stored] = setWaypoints.mock.calls[0]!;
      expect(edgeId).toBe('flow');
      expect(stored[0]).toEqual({ x: 100, y: 20 });
      expect(stored[stored.length - 1]).toEqual({ x: 220, y: 60 });
      expect(stored.length).toBeGreaterThan(2);
    });

    it('stores the route again once a connected node stops being dragged', () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));

      drag('a', true);
      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { sourceX: 100, sourceY: 70 })));
      expect(setWaypoints).not.toHaveBeenCalled();

      drag('a', false);
      expect(setWaypoints).toHaveBeenCalledTimes(1);
      const stored = setWaypoints.mock.calls[0]![1];
      expect(stored[0]).toEqual({ x: 100, y: 50 });
      expect(stored[stored.length - 1]).toEqual({ x: 220, y: 60 });
    });

    it('stores the route once a parent of an end stops being dragged', () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));

      drag('pool', true, ['a']);
      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { sourceX: 100, sourceY: 70 })));
      expect(setWaypoints).not.toHaveBeenCalled();

      drag('pool', false, ['a']);
      expect(setWaypoints).toHaveBeenCalledTimes(1);
      expect(setWaypoints.mock.calls[0]![1][0]).toEqual({ x: 100, y: 50 });
    });

    it('moves the whole route with a pool that holds both ends', () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));

      drag('pool', true, ['a', 'b']);
      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { sourceY: 70, targetY: 70 })));
      drag('pool', false, ['a', 'b']);

      expect(setWaypoints).toHaveBeenCalledTimes(1);
      expect(setWaypoints.mock.calls[0]![1]).toEqual(
        OFF_CENTER.map(({ x, y }) => ({ x, y: y + 30 }))
      );
    });

    it('moves a diagonal route with its pool as it is, adding no elbows', () => {
      const diagonal = [
        { x: 100, y: 20 },
        { x: 160, y: 50 },
        { x: 220, y: 60 },
      ];
      const { rerender } = render(tree(edgeProps({ waypoints: diagonal })));

      drag('pool', true, ['a', 'b']);
      rerender(tree(edgeProps({ waypoints: diagonal }, { sourceY: 70, targetY: 70 })));
      const d = path().getAttribute('d')!;
      expect(d).toMatch(/^M 100 50 L /);
      expect(d).toMatch(/ L 220 90$/);
      // One corner, at the moved bend: routed orthogonally it would turn at three.
      expect(d.match(/Q /g)).toHaveLength(1);
      expect(d).toContain('Q 160 80 ');
      drag('pool', false, ['a', 'b']);

      expect(setWaypoints).toHaveBeenCalledTimes(1);
      expect(setWaypoints.mock.calls[0]![1]).toEqual(
        diagonal.map(({ x, y }) => ({ x, y: y + 30 }))
      );
    });

    it('stores the route when an end moves without a drag, as a keyboard nudge does', () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));

      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { sourceX: 100, sourceY: 70 })));

      expect(setWaypoints).toHaveBeenCalledTimes(1);
      expect(setWaypoints.mock.calls[0]![1][0]).toEqual({ x: 100, y: 50 });
    });

    it('stores a moved route once, while the host has yet to apply it', () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));
      const moved = edgeProps({ waypoints: OFF_CENTER }, { sourceX: 100, sourceY: 70 });

      rerender(tree(moved));
      rerender(tree({ ...moved }));

      expect(setWaypoints).toHaveBeenCalledTimes(1);
    });

    it('stores a repeated move again once the host applied and undid the first', () => {
      const moved = { sourceX: 100, sourceY: 70 };
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));
      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, moved)));
      const applied = setWaypoints.mock.calls[0]![1];

      // The host applies the route, then undoes both the move and the route.
      rerender(tree(edgeProps({ waypoints: applied }, moved)));
      rerender(tree(edgeProps({ waypoints: OFF_CENTER })));
      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, moved)));

      expect(setWaypoints).toHaveBeenCalledTimes(2);
    });

    it('draws a moved route through fresh docks, not the stale stored bends', () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));

      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { sourceX: 100, sourceY: 70 })));

      // Verbatim, it would run diagonally from the moved dock to the stored first bend.
      expect(path().getAttribute('d')).toMatch(/^M 100 50 L [\d.]+ 50 /);
    });

    describe('for a selected flow with bends', () => {
      const dragSource = (to: { sourceX: number; sourceY: number }) => {
        const route = { waypoints: OFF_CENTER };
        const { rerender } = render(tree(edgeProps(route, { selected: true })));
        drag('a', true);
        rerender(tree(edgeProps(route, { selected: true, ...to })));
        drag('a', false);
      };

      it('stores the final dock when the drag ends with one last move', () => {
        const route = { waypoints: OFF_CENTER };
        const { rerender } = render(tree(edgeProps(route, { selected: true })));
        drag('a', true);
        rerender(tree(edgeProps(route, { selected: true, sourceX: 100, sourceY: 70 })));
        // As a host that applies its last move and the drop together, such as a snap on drop.
        act(() => {
          store.setState({ nodeLookup: new Map([['a', { dragging: false }]]) as never });
          rerender(tree(edgeProps(route, { selected: true, sourceX: 130, sourceY: 110 })));
        });

        expect(setWaypoints).toHaveBeenCalledTimes(1);
        const stored = setWaypoints.mock.calls[0]![1];
        // The dock keeps its 20px offset above the anchor, as `OFF_CENTER`'s does.
        expect(stored[0]).toEqual({ x: 130, y: 90 });
        // The first bend follows the final dock, not the last drag frame's.
        expect(stored).toContainEqual({ x: 160, y: 90 });
        expect(stored).not.toContainEqual({ x: 160, y: 50 });
      });

      it('moves a diagonal route as it is when both ends are dragged together', () => {
        const route = {
          waypoints: [
            { x: 100, y: 20 },
            { x: 160, y: 50 },
            { x: 220, y: 60 },
          ],
        };
        const dragBoth = (dragging: boolean) =>
          act(() =>
            store.setState({
              nodeLookup: new Map([
                ['a', { dragging }],
                ['b', { dragging }],
              ]) as never,
            })
          );
        const { rerender } = render(tree(edgeProps(route, { selected: true })));

        dragBoth(true);
        rerender(tree(edgeProps(route, { selected: true, sourceY: 70, targetY: 70 })));
        const d = path().getAttribute('d')!;
        // One corner, at the moved bend: routed orthogonally it would turn at three.
        expect(d.match(/Q /g)).toHaveLength(1);
        expect(d).toContain('Q 160 80 ');
        dragBoth(false);

        expect(setWaypoints).toHaveBeenCalledTimes(1);
        expect(setWaypoints.mock.calls[0]![1]).toEqual(
          route.waypoints.map(({ x, y }) => ({ x, y: y + 30 }))
        );
      });

      it('stores the moved dock when the drag leaves the bends where they are', () => {
        // Along the right-hand dock's own axis, so the bends do not follow.
        dragSource({ sourceX: 130, sourceY: 40 });

        expect(setWaypoints).toHaveBeenCalledTimes(1);
        const stored = setWaypoints.mock.calls[0]![1];
        expect(stored[0]).toEqual({ x: 130, y: 20 });
        expect(stored).toContainEqual({ x: 160, y: 20 });
        expect(stored[stored.length - 1]).toEqual({ x: 220, y: 60 });
      });

      it('stores the bends that followed the node once, and nothing over them', () => {
        // Across the dock's axis, so the first bend follows the node down.
        dragSource({ sourceX: 100, sourceY: 70 });

        expect(setWaypoints).toHaveBeenCalledTimes(1);
        const stored = setWaypoints.mock.calls[0]![1];
        expect(stored[0]).toEqual({ x: 100, y: 50 });
        expect(stored).toContainEqual({ x: 160, y: 50 });
      });
    });
  });

  describe('undo steps', () => {
    const sources = () => setWaypoints.mock.calls.map((call) => call[2]?.source);
    const bend = () => document.querySelector('circle') as SVGCircleElement;
    const frame = () => act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    const move = async (x: number, y: number) => {
      fireEvent.mouseMove(window, { clientX: x, clientY: y });
      await frame();
    };

    it('marks a removed bend as an edit', () => {
      render(tree(edgeProps({ waypoints: OFF_CENTER }, { selected: true })));

      fireEvent.doubleClick(bend());

      expect(sources()).toEqual(['edit']);
    });

    it('marks every frame of a bend drag, then its end', async () => {
      render(tree(edgeProps({ waypoints: OFF_CENTER }, { selected: true })));

      fireEvent.mouseDown(bend(), { clientX: 160, clientY: 20 });
      await move(200, 20);
      await move(240, 20);
      fireEvent.mouseUp(window);

      expect(sources()).toEqual(['drag', 'drag', 'drag-end']);
    });

    it('sends nothing for a press that never moves the route', async () => {
      render(tree(edgeProps({ waypoints: OFF_CENTER }, { selected: true })));

      fireEvent.mouseDown(bend(), { clientX: 160, clientY: 20 });
      fireEvent.mouseUp(window);

      expect(setWaypoints).not.toHaveBeenCalled();
    });

    it('ends the drag even when its last frame already stored the final route', async () => {
      render(tree(edgeProps({ waypoints: OFF_CENTER }, { selected: true })));

      fireEvent.mouseDown(bend(), { clientX: 160, clientY: 20 });
      await move(240, 20);
      fireEvent.mouseUp(window);

      const [lastFrame, end] = setWaypoints.mock.calls.slice(-2);
      expect([lastFrame![2], end![2]]).toEqual([{ source: 'drag' }, { source: 'drag-end' }]);
      expect(end![1]).toEqual(lastFrame![1]);
    });

    it('ends a drag cut short by the flow being deselected', async () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER }, { selected: true })));

      fireEvent.mouseDown(bend(), { clientX: 160, clientY: 20 });
      await move(240, 20);
      rerender(tree(edgeProps({ waypoints: OFF_CENTER })));

      expect(sources()).toEqual(['drag', 'drag-end']);
    });

    it.each([
      ['an unselected flow', false],
      ['a selected flow, whose bends follow', true],
    ])('marks the route stored after a node drag on %s as a node move', (_, selected) => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER }, { selected })));

      drag('a', true);
      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { selected, sourceY: 70 })));
      drag('a', false);

      expect(sources()).toEqual(['node-move']);
    });

    it('marks the route stored after a keyboard nudge as a node move', () => {
      const { rerender } = render(tree(edgeProps({ waypoints: OFF_CENTER })));

      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { sourceY: 70 })));

      expect(sources()).toEqual(['node-move']);
    });
  });

  describe('selected with other elements', () => {
    // Selects this flow in the store, as a canvas does, along with the other element.
    const others = (other: 'node' | 'flow') =>
      act(() => {
        const self = { id: 'flow', source: 'a', target: 'b', selected: true };
        store.setState(
          other === 'node'
            ? {
                edges: [self],
                nodes: [{ id: 'a', position: { x: 0, y: 0 }, data: {}, selected: true }],
              }
            : { edges: [self, { ...self, id: 'other' }] }
        );
      });
    // The bend and segment handles; the reconnect handles are checked on their own.
    const pathHandles = () => document.querySelectorAll('g .nopan:not([data-bpmn-reconnect])');

    it.each(['node', 'flow'] as const)('leaves its edit mode alongside a selected %s', (other) => {
      const renaming = {
        actions: { ...baseActions, renameEdge: vi.fn(), startReconnect: vi.fn() },
      };
      const { rerender } = render(
        tree(edgeProps({ label: 'Yes', waypoints: OFF_CENTER }, { selected: true }), renaming)
      );
      expect(screen.getByTestId('edge-toolbar')).toBeInTheDocument();
      expect(pathHandles().length).toBeGreaterThan(0);
      expect(reconnect('source')).not.toBeNull();
      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-selected', 'true');

      others(other);
      expect(path().style.strokeWidth).toBe('4');
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();
      expect(pathHandles()).toHaveLength(0);
      expect(reconnect('source')).toBeNull();
      const label = screen.getByTestId('bpmn-edge-label');
      expect(label).toHaveAttribute('data-selected', 'false');
      // On the path, as at rest.
      expect(label).toHaveAttribute('data-y', '40');

      rerender(tree(edgeProps({ waypoints: OFF_CENTER }, { selected: true }), renaming));
      expect(screen.queryByTestId('bpmn-edge-label')).not.toBeInTheDocument();
    });

    it('still moves its bends with a dragged end, and stores them on drop', () => {
      const route = { waypoints: OFF_CENTER };
      const { rerender } = render(tree(edgeProps(route, { selected: true })));
      others('node');
      drag('a', true);
      rerender(tree(edgeProps(route, { selected: true, sourceX: 100, sourceY: 70 })));
      drag('a', false);

      expect(setWaypoints).toHaveBeenCalledTimes(1);
      const stored = setWaypoints.mock.calls[0]![1];
      expect(stored[0]).toEqual({ x: 100, y: 50 });
      // The first bend followed the node down rather than staying where it was.
      expect(stored).toContainEqual({ x: 160, y: 50 });
      expect(stored).not.toContainEqual({ x: 160, y: 20 });
    });

    it('still shows its toolbar on hover when it is not selected', () => {
      render(tree(edgeProps()));
      act(() =>
        store.setState({
          edges: ['x', 'y'].map((id) => ({ id, source: 'a', target: 'b', selected: true })),
        })
      );

      fireEvent.mouseEnter(path().closest('g')!);
      expect(screen.getByTestId('edge-toolbar')).toBeInTheDocument();
    });
  });

  describe('reconnect handles', () => {
    it('are left out unless the host can reconnect and the flow is selected', () => {
      const { rerender } = render(tree(edgeProps({}, { selected: true })));
      expect(reconnect('source')).toBeNull();

      rerender(tree(edgeProps(), { actions: { ...baseActions, startReconnect: vi.fn() } }));
      expect(reconnect('source')).toBeNull();
    });

    it('sit on both ends and hand the press to the host', () => {
      const startReconnect = vi.fn();
      const onMouseDown = vi.fn();
      render(
        <div onMouseDown={onMouseDown}>
          {tree(edgeProps({ waypoints: OFF_CENTER }, { selected: true }), {
            actions: { ...baseActions, startReconnect },
          })}
        </div>
      );

      expect(reconnect('source')).toHaveAttribute('cx', '100');
      expect(reconnect('source')).toHaveAttribute('cy', '20');
      expect(reconnect('target')).toHaveAttribute('cx', '220');
      expect(reconnect('target')).toHaveClass('nodrag', 'nopan');

      fireEvent.mouseDown(reconnect('target'));
      expect(startReconnect).toHaveBeenCalledWith('flow', 'target', expect.anything());
      expect(onMouseDown).not.toHaveBeenCalled();
    });
  });

  describe('toolbar placement', () => {
    const toolbar = () => screen.getByTestId('edge-toolbar');
    const at = () => [Number(toolbar().dataset.x), Number(toolbar().dataset.y)];
    afterEach(() => {
      labelSize = undefined;
    });

    it('sits above the path midpoint with no label, bridged down to the path', () => {
      render(tree(edgeProps({}, { selected: true })));

      expect(at()).toEqual([160, 10]);
      expect(toolbar().dataset.bridge).toBe('bottom 8');
    });

    it('stays above the path, clear of a label in its default spot below', () => {
      labelSize = { width: 40, height: 20 };
      render(tree(edgeProps({ label: 'Yes' }, { selected: true })));

      expect(at()).toEqual([160, 10]);
    });

    it('moves just above a label that would sit under it', () => {
      labelSize = { width: 40, height: 20 };
      render(
        tree(edgeProps({ label: 'Yes', labelPosition: { x: 160, y: 40 } }, { selected: true }))
      );

      // Label center 40, top 30; 4px gap; half the 40px toolbar.
      expect(at()).toEqual([160, 6]);
      expect(toolbar().dataset.bridge).toBe('bottom 8');
    });

    it('rises with a label that runs to several lines', () => {
      labelSize = { width: 40, height: 52 };
      render(
        tree(
          edgeProps(
            { label: 'Approved\nby manager', labelPosition: { x: 160, y: 40 } },
            { selected: true }
          )
        )
      );

      expect(at()).toEqual([160, -10]);
    });

    it('stacks beside a vertical run, and lays out a row once moved above its label', () => {
      const vertical = {
        sourceX: 100,
        sourceY: 40,
        sourcePosition: Position.Bottom,
        targetX: 100,
        targetY: 200,
        targetPosition: Position.Top,
        selected: true,
      };
      const { unmount } = render(tree(edgeProps({}, vertical)));
      expect(at()).toEqual([130, 120]);
      expect(toolbar().dataset.layout).toBe('column');
      unmount();

      labelSize = { width: 48, height: 20 };
      render(tree(edgeProps({ label: 'Yes', labelPosition: { x: 100, y: 120 } }, vertical)));
      // Above the label at the midpoint, so a row, not the column a vertical run gets.
      expect(at()).toEqual([100, 86]);
      expect(toolbar().dataset.layout).toBe('row');
    });

    it('stays on the path when the label was moved out of its way', () => {
      labelSize = { width: 40, height: 20 };
      render(
        tree(edgeProps({ label: 'Yes', labelPosition: { x: 160, y: 120 } }, { selected: true }))
      );

      expect(at()).toEqual([160, 10]);
    });
  });

  describe('toolbar', () => {
    it('renders none unless the host builds one', () => {
      const { edgeToolbar: _, ...withoutToolbar } = baseActions;
      render(tree(edgeProps({}, { selected: true }), { actions: withoutToolbar }));

      expect(screen.queryByTestId('edge-toolbar')).toBeNull();
    });

    it('draws its actions in one bar, as the node toolbar', () => {
      render(tree(edgeProps({}, { selected: true })));

      expect(screen.getByTestId('edge-toolbar')).toHaveAttribute('data-variant', 'bar');
    });

    it("shows the host's toolbar in view mode too", () => {
      render(
        <BaseCanvasModeProvider mode="view">
          {tree(edgeProps({}, { selected: true }))}
        </BaseCanvasModeProvider>
      );

      expect(screen.getByTestId('edge-toolbar')).toBeInTheDocument();
    });

    it("runs the host's action for the flow", () => {
      render(tree(edgeProps({}, { selected: true })));

      fireEvent.click(screen.getByTestId('toolbar-item-delete'));

      expect(deleteFlow).toHaveBeenCalledWith('flow');
    });

    describe('from the host', () => {
      const annotate = {
        id: 'bpmn:TextAnnotation',
        icon: 'message-square-text',
        label: 'Add text annotation',
        onAction: vi.fn(),
      };

      it('builds the toolbar, given the flow', () => {
        const edgeToolbar = vi.fn(() => [annotate]);
        render(
          tree(edgeProps({ label: 'Yes' }, { selected: true, type: 'bpmn:SequenceFlow' }), {
            actions: { ...baseActions, edgeToolbar },
          })
        );

        expect(screen.getByTestId('edge-toolbar')).toHaveTextContent('Add text annotation');
        expect(edgeToolbar).toHaveBeenCalledWith({
          id: 'flow',
          type: 'bpmn:SequenceFlow',
          data: { label: 'Yes' },
        });
      });

      it('shows no toolbar for an empty list', () => {
        render(
          tree(edgeProps({}, { selected: true }), {
            actions: { ...baseActions, edgeToolbar: () => [] },
          })
        );

        expect(screen.queryByTestId('edge-toolbar')).toBeNull();
      });
    });
  });

  describe('hidden', () => {
    const shown = () => document.querySelector('path');

    it('draws nothing, label and toolbar included, while it is hidden', () => {
      const props = (hidden?: boolean) => edgeProps({ label: 'Yes', hidden }, { selected: true });
      const { rerender } = render(tree(props(true)));

      expect(shown()).toBeNull();
      expect(screen.queryByTestId('bpmn-edge-label')).toBeNull();
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();

      rerender(tree(props()));
      expect(shown()).not.toBeNull();
      expect(screen.getByTestId('bpmn-edge-label')).toBeInTheDocument();
    });

    it('stays mounted, keeping its state', () => {
      const { rerender } = render(tree(edgeProps()));
      fireEvent.mouseEnter(shown()!.closest('g')!);
      expect(document.querySelector('[data-edge-hovered]')).not.toBeNull();

      rerender(tree(edgeProps({ hidden: true })));
      rerender(tree(edgeProps()));

      expect(document.querySelector('[data-edge-hovered]')).not.toBeNull();
    });
  });

  describe('preview', () => {
    it('draws dashed and primary, off the pointer, with no toolbar or label edits', () => {
      render(
        tree(edgeProps({ label: 'Yes', preview: true }, { selected: true }), {
          actions: { ...baseActions, renameEdge: vi.fn(), moveEdgeLabel: vi.fn() },
        })
      );
      expect(path().style.strokeDasharray).toBe('10,11');
      expect(path().closest('[data-edge-hovered], g')!.getAttribute('class')).toContain(
        'pointer-events-none'
      );
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();
      expect(screen.getByTestId('bpmn-edge-label')).toHaveAttribute('data-editable', 'false');
    });

    it.each([
      ['an association', BpmnAssociationEdge],
      ['a data flow', BpmnDataAssociationEdge],
    ])('keeps %s dotted, so its kind still reads', (_, Flow) => {
      render(tree(edgeProps({ preview: true }), { Flow }));

      expect(path().style.strokeDasharray).toBe('2,5');
    });

    it("takes a modification's color, and keeps its label and controls off the pointer", () => {
      render(
        tree(
          edgeProps({
            label: 'Yes',
            preview: true,
            modification: 'add',
            pathControl: { content: <button type="button">Toggle</button> },
          })
        )
      );

      // A drafted flow, say, shows its modification as any flow does.
      expect(path().style.stroke).toBe(EDGE_COLORS.diffAdded);
      expect(screen.getByTestId('bpmn-edge-label')).toHaveClass('pointer-events-none');
      expect(screen.queryByRole('button', { name: 'Toggle' })).toBeNull();
    });
  });

  describe('path control', () => {
    const control = () => document.querySelector('[data-bpmn-path-control]') as HTMLElement;
    const at = () => control().style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/)!;

    it('centers the host control on the middle of the path', () => {
      render(tree(edgeProps({ pathControl: { content: <button type="button">Toggle</button> } })));

      expect(screen.getByRole('button', { name: 'Toggle' })).toBeInTheDocument();
      expect([at()[1], at()[2]]).toEqual(['160', '40']);
      expect(control()).toHaveClass('nodrag', 'nopan', 'pointer-events-auto');
    });

    it('places it the given fraction along the drawn path, bends included', () => {
      render(tree(edgeProps({ waypoints: OFF_CENTER, pathControl: { content: 'x', at: 0.25 } })));

      // A 160 long route: 60 across, 40 down, 60 across, so a quarter is 40 along the first run.
      expect([at()[1], at()[2]]).toEqual(['140', '20']);
    });

    it('keeps its clicks from the flow, which would select it', () => {
      const onToggle = vi.fn();
      const onFlowClick = vi.fn();
      render(
        <div onClick={onFlowClick} onDoubleClick={onFlowClick}>
          {tree(
            edgeProps({
              pathControl: {
                content: (
                  <button type="button" onClick={onToggle}>
                    Toggle
                  </button>
                ),
              },
            })
          )}
        </div>
      );

      fireEvent.click(screen.getByRole('button', { name: 'Toggle' }));
      fireEvent.doubleClick(screen.getByRole('button', { name: 'Toggle' }));
      expect(onToggle).toHaveBeenCalled();
      expect(onFlowClick).not.toHaveBeenCalled();
    });

    it('leaves the control as the host renders it on a dimmed flow', () => {
      render(tree(edgeProps({ dimmed: true, pathControl: { content: 'x' } })));

      expect(control()).toHaveClass('pointer-events-auto');
      expect(control()).not.toHaveClass('pointer-events-none');
      expect(control()).not.toHaveClass('opacity-30');
    });

    it('renders nothing without one', () => {
      render(tree(edgeProps()));

      expect(control()).toBeNull();
    });
  });

  describe('run state', () => {
    const outline = () => document.querySelector('.react-flow__edge-outline');
    const dot = () => document.querySelector('circle animateMotion');

    it('takes its execution status color, along with its arrowhead', () => {
      render(tree(edgeProps({ executionStatus: ElementStatusValues.Completed })));

      expect(path().style.stroke).toBe('var(--canvas-success-icon)');
      expect(arrow()).toHaveAttribute('fill', 'var(--canvas-success-icon)');
      expect(dot()).toBeNull();
    });

    it('keeps its status color when selected or hovered, with the selection halo', () => {
      const { rerender } = render(
        tree(edgeProps({ executionStatus: ElementStatusValues.Failed }, { selected: true }))
      );
      expect(path().style.stroke).toBe('var(--canvas-error-icon)');
      expect(outline()).not.toBeNull();

      rerender(tree(edgeProps({ executionStatus: ElementStatusValues.Failed })));
      fireEvent.mouseEnter(path().closest('g')!);
      expect(path().closest('g')).toHaveAttribute('data-edge-hovered', 'true');
      expect(path().style.stroke).toBe('var(--canvas-error-icon)');
    });

    it('takes a validation color when it has no execution status', () => {
      const { rerender } = render(
        tree(edgeProps({ validationStatus: ValidationErrorSeverity.ERROR }))
      );
      expect(path().style.stroke).toBe('var(--canvas-error-icon)');

      rerender(
        tree(
          edgeProps({
            validationStatus: ValidationErrorSeverity.ERROR,
            executionStatus: ElementStatusValues.Completed,
          })
        )
      );
      expect(path().style.stroke).toBe('var(--canvas-success-icon)');
    });

    it.each([
      ['an info validation', { validationStatus: ValidationErrorSeverity.INFO }],
      ['no execution', { executionStatus: ElementStatusValues.None }],
    ])('rests as before for %s', (_, data) => {
      render(tree(edgeProps(data)));

      expect(path().style.stroke).toBe('var(--foreground-muted)');
    });

    it('runs a dot along its path while in progress', () => {
      render(tree(edgeProps({ executionStatus: ElementStatusValues.InProgress })));

      expect(path().style.stroke).toBe('var(--canvas-info-icon)');
      expect(dot()).toHaveAttribute('path', path().getAttribute('d'));
    });

    it('shows as an insert target in primary, thick and haloed, over its status', () => {
      render(
        tree(edgeProps({ insertTarget: true, executionStatus: ElementStatusValues.Completed }))
      );

      expect(path().style.stroke).toBe(EDGE_COLORS.selected);
      expect(path().style.strokeWidth).toBe('4');
      expect(outline()).not.toBeNull();
    });

    it('draws thick when emphasized, without the selection halo', () => {
      render(tree(edgeProps({ emphasized: true })));

      expect(path().style.strokeWidth).toBe('4');
      expect(outline()).toBeNull();
      expect(path().style.stroke).toBe('var(--foreground-muted)');
    });
  });
});

describe('BPMN association', () => {
  const chevrons = () => [...document.querySelectorAll('[data-bpmn-open-arrow]')];
  const tips = () => chevrons().map((chevron) => vertices(chevron)[1]);
  const association = (data: BpmnEdgeData) =>
    render(tree(edgeProps(data), { Flow: BpmnAssociationEdge }));

  it('has no arrowhead by default', () => {
    association({});
    expect(chevrons()).toEqual([]);
  });

  it('points an open chevron at the target for one direction', () => {
    association({ associationDirection: 'one' });
    expect(tips()).toEqual([[220, 40]]);
  });

  it('points one at each end for both directions', () => {
    association({ associationDirection: 'both' });
    expect(tips()).toEqual([
      [220, 40],
      [100, 40],
    ]);
  });

  it('aims each end of a bent association along the segment that meets it', () => {
    association({
      associationDirection: 'both',
      waypoints: [
        { x: 100, y: 40 },
        { x: 160, y: 0 },
        { x: 220, y: 40 },
      ],
    });

    // Target end: back towards the bend, up and left. Source end: towards the bend, up and right.
    const [target, source] = chevrons().map(backAngle);
    expect(target).toBeCloseTo(Math.atan2(-40, -60));
    expect(source).toBeCloseTo(Math.atan2(-40, 60));
  });

  it('draws an association through its stored docks and bends', () => {
    association({
      waypoints: [
        { x: 100, y: 30 },
        { x: 160, y: 10 },
        { x: 220, y: 50 },
      ],
    });

    expect(path().getAttribute('d')).toBe('M100,30 L160,10 L220,50');
  });
});
