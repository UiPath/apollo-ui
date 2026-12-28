import userEvent from '@testing-library/user-event';
import type { NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import {
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { useMemo } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ValidationErrorSeverity } from '../../types/validation';
import { canvasEventBus } from '../../utils/CanvasEventBus';
import { act, fireEvent, render, screen, waitFor } from '../../utils/testing';
import { BaseCanvasModeProvider } from '../BaseCanvas';
import type { ToolbarActionItem } from '../Toolbar/shared/toolbar.types';
import {
  type BpmnActions,
  BpmnActionsProvider,
  BpmnActivityNode,
  BpmnDataNode,
  type BpmnEdge,
  BpmnEventNode,
  BpmnGatewayNode,
  BpmnGroupNode,
  type BpmnNode,
  type BpmnNodeData,
  BpmnOverlayProvider,
  BpmnStatusBadge,
  BpmnStringsProvider,
  BpmnSwimlaneNode,
  BpmnTextAnnotationNode,
  bpmnEdgeTypes,
  bpmnHandleId,
  bpmnHandleSide,
  bpmnNodeTypes,
  useBpmnFocus,
  useBpmnLabelEditing,
} from '.';
import { dataStore } from './bpmn.outlines';

// The shared setup mocks XYFlow; these components are checked against the real one.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

// A host's node toolbar, as the tests need one: Duplicate and Delete, with their test ids.
const hostToolbarItem = (id: string, label: string): ToolbarActionItem => ({
  id,
  icon: 'play',
  label,
  testId: `toolbar-item-${id}`,
  onAction: vi.fn(),
});
const hostNodeToolbar = () => [
  hostToolbarItem('duplicate', 'Duplicate'),
  hostToolbarItem('delete', 'Delete'),
];

// Every action handled, the node toolbar with the one above; flows get none.
const actions = new Proxy(
  {},
  {
    get: (_, key) =>
      key === 'nodeToolbar' ? hostNodeToolbar : key === 'edgeToolbar' ? undefined : vi.fn(),
  }
) as BpmnActions;

// Without layout in happy-dom a node is never measured, so fixed dimensions make it visible.
const node = (id: string, type: string, x: number, data: BpmnNodeData = {}): BpmnNode => ({
  id,
  type,
  position: { x, y: 0 },
  width: 100,
  height: 80,
  data,
});

let store: ReturnType<typeof useStoreApi>;
function StoreProbe() {
  store = useStoreApi();
  return null;
}

let startLabelEdit: (elementId: string) => boolean;
function EditProbe() {
  startLabelEdit = useBpmnLabelEditing().startLabelEdit;
  return null;
}

type NodeOptions = {
  Component?: React.ComponentType<NodeProps<BpmnNode>>;
  type?: string;
  data?: BpmnNodeData;
  selected?: boolean;
  value?: BpmnActions;
  strings?: React.ComponentProps<typeof BpmnStringsProvider>['strings'];
  mode?: React.ComponentProps<typeof BaseCanvasModeProvider>['mode'];
};

/** One element, `task`, outside a ReactFlow; an activity unless another `Component` is given. */
const nodeTree = ({
  Component = BpmnActivityNode,
  type = 'bpmn:UserTask',
  data = {},
  selected = false,
  value = actions,
  strings,
  mode,
}: NodeOptions = {}) => {
  const element = (
    <BpmnStringsProvider strings={strings}>
      <BpmnActionsProvider value={value}>
        <Component
          {...({ id: 'task', type, data, selected, width: 100, height: 80 } as NodeProps<BpmnNode>)}
        />
      </BpmnActionsProvider>
    </BpmnStringsProvider>
  );
  return (
    <ReactFlowProvider>
      <StoreProbe />
      <EditProbe />
      {mode ? <BaseCanvasModeProvider mode={mode}>{element}</BaseCanvasModeProvider> : element}
    </ReactFlowProvider>
  );
};

/** Renders {@link nodeTree}; `rerender` merges new options over the first ones. */
const renderNode = (options: NodeOptions = {}) => {
  const result = render(nodeTree(options));
  return {
    ...result,
    rerender: (next: NodeOptions) => result.rerender(nodeTree({ ...options, ...next })),
  };
};

const renderFlow = (
  nodes: BpmnNode[],
  {
    edges,
    overlay = null,
    flowProps,
    actions: value = actions,
  }: {
    edges?: BpmnEdge[];
    overlay?: { zIndex: number } | null;
    actions?: BpmnActions;
    flowProps?: Partial<React.ComponentProps<typeof ReactFlow<BpmnNode, BpmnEdge>>>;
  } = {}
) =>
  render(
    <div style={{ width: 800, height: 600 }}>
      <BpmnOverlayProvider value={overlay}>
        <BpmnActionsProvider value={value}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={bpmnNodeTypes}
            edgeTypes={bpmnEdgeTypes}
            {...flowProps}
          />
        </BpmnActionsProvider>
      </BpmnOverlayProvider>
    </div>
  );

const rename = vi.fn();
const minimalActions = {
  addAfter: vi.fn(),
  rename,
  setWaypoints: vi.fn(),
} satisfies BpmnActions;
const requiredActions = { ...minimalActions, nodeToolbar: hostNodeToolbar } satisfies BpmnActions;

beforeEach(() => {
  rename.mockReset();
});

const toolbarButtons = () =>
  screen
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label'))
    .filter((name) => name && name !== 'Add node');

const handle = (kind: 'source' | 'target', side: Position) =>
  document.querySelector(`[data-handleid="${bpmnHandleId('task', kind, side)}"]`) as HTMLElement;

describe('BPMN element family', () => {
  it('renders in a plain ReactFlow, with no canvas mode provider', () => {
    renderFlow(
      [
        node('start', 'bpmn:StartEvent', 0),
        node('task', 'bpmn:UserTask', 200, { label: 'Review' }),
        node('gateway', 'bpmn:ExclusiveGateway', 400),
      ],
      {
        edges: [
          {
            id: 'flow',
            type: 'bpmn:SequenceFlow',
            source: 'start',
            sourceHandle: bpmnHandleId('start', 'source', Position.Right),
            target: 'task',
            targetHandle: bpmnHandleId('task', 'target', Position.Left),
          },
        ],
      }
    );

    expect(screen.getByText('Review')).toBeInTheDocument();
    expect(document.querySelectorAll('.react-flow__node')).toHaveLength(3);
  });

  describe('flow label on a canvas', () => {
    const labeled = (selected = false): BpmnEdge => ({
      id: 'flow',
      type: 'bpmn:SequenceFlow',
      source: 'start',
      sourceHandle: bpmnHandleId('start', 'source', Position.Right),
      target: 'task',
      targetHandle: bpmnHandleId('task', 'target', Position.Left),
      selected,
      data: { label: 'Yes' },
    });
    // Declared handles, as for server rendering: happy-dom never measures the nodes' own.
    const withHandle = (n: BpmnNode, type: 'source' | 'target', position: Position): BpmnNode => ({
      ...n,
      handles: [
        { id: bpmnHandleId(n.id, type, position), type, position, x: 0, y: 0, width: 1, height: 1 },
      ],
    });
    const flowNodes = [
      withHandle(node('start', 'bpmn:StartEvent', 0), 'source', Position.Right),
      withHandle(node('task', 'bpmn:UserTask', 200), 'target', Position.Left),
    ];
    const flowLabel = () => document.querySelector('[data-edge-label="flow"]') as HTMLElement;

    it("selects its flow once and calls the host's edge click, as a click on the path does", () => {
      const onEdgeClick = vi.fn();
      const onEdgesChange = vi.fn();
      renderFlow(flowNodes, { edges: [labeled()], flowProps: { onEdgeClick, onEdgesChange } });

      fireEvent.click(flowLabel());

      expect(onEdgesChange).toHaveBeenCalledTimes(1);
      expect(onEdgeClick).toHaveBeenCalledTimes(1);
      expect(onEdgeClick.mock.calls[0]?.[1]).toMatchObject({ id: 'flow' });
    });

    it("keeps a rename's clicks from the flow's own handlers", () => {
      const onEdgeDoubleClick = vi.fn();
      const onEdgesChange = vi.fn();
      render(
        <div style={{ width: 800, height: 600 }}>
          <BpmnActionsProvider value={{ ...minimalActions, renameEdge: vi.fn() }}>
            <ReactFlow
              nodes={flowNodes}
              edges={[labeled(true)]}
              nodeTypes={bpmnNodeTypes}
              edgeTypes={bpmnEdgeTypes}
              onEdgeDoubleClick={onEdgeDoubleClick}
              onEdgesChange={onEdgesChange}
            />
          </BpmnActionsProvider>
        </div>
      );

      fireEvent.doubleClick(flowLabel());
      const editor = screen.getByLabelText('Edit label');
      // Placing the caret and selecting a word in the editor.
      fireEvent.click(editor);
      fireEvent.doubleClick(editor);

      expect(screen.getByLabelText('Edit label')).toBeInTheDocument();
      expect(onEdgeDoubleClick).not.toHaveBeenCalled();
      expect(onEdgesChange).not.toHaveBeenCalled();
    });
  });

  it('offers a "+" named after the node and the side on hover, with no mode provider', async () => {
    const user = userEvent.setup();
    renderNode({ data: { label: 'Review' } });

    await user.hover(screen.getByText('Review'));

    for (const side of ['top', 'right', 'bottom']) {
      expect(screen.getByTestId(`quick-add-handle-task-${side}`)).toHaveAttribute(
        'aria-label',
        'Add node'
      );
    }
    expect(screen.queryByTestId('quick-add-handle-task-left')).not.toBeInTheDocument();
  });

  const addSidesShown = () =>
    ['top', 'right', 'bottom', 'left'].filter((side) =>
      screen.queryByTestId(`quick-add-handle-task-${side}`)
    );

  it.each([
    ['an end event', 'bpmn:EndEvent', undefined],
    ['a link throw event', 'bpmn:IntermediateThrowEvent', 'link'],
  ] as const)('offers %s no "+", since nothing follows it', (_, type, eventDefinition) => {
    renderNode({ Component: BpmnEventNode, type, data: { eventDefinition }, selected: true });

    expect(addSidesShown()).toEqual([]);
  });

  it.each([
    ['a link catch', 'bpmn:IntermediateCatchEvent', 'link'],
    ['a message throw', 'bpmn:IntermediateThrowEvent', 'message'],
  ] as const)('still offers %s event a "+"', (_, type, eventDefinition) => {
    renderNode({ Component: BpmnEventNode, type, data: { eventDefinition }, selected: true });

    expect(addSidesShown()).toEqual(['top', 'right', 'bottom']);
  });

  it.each([
    ['a task', BpmnActivityNode, 'bpmn:Task', [Position.Right], ['right']],
    ['a task', BpmnActivityNode, 'bpmn:Task', [], []],
    ['an end event', BpmnEventNode, 'bpmn:EndEvent', [Position.Left], ['left']],
  ] as const)("takes the host's sides on %s, %j", (_, Component, type, addSides, shown) => {
    renderNode({ Component, type, data: { addSides: [...addSides] }, selected: true });

    expect(addSidesShown()).toEqual(shown);
  });

  it('offers a start event a "+" on its right only', () => {
    renderNode({ Component: BpmnEventNode, type: 'bpmn:StartEvent', selected: true });

    expect(screen.getByTestId('quick-add-handle-task-right')).toBeInTheDocument();
    for (const side of ['top', 'bottom', 'left']) {
      expect(screen.queryByTestId(`quick-add-handle-task-${side}`)).not.toBeInTheDocument();
    }
  });

  describe('selection', () => {
    const halo = () => document.querySelector('[data-bpmn-selection-halo]');
    const root = () => document.querySelector('.group\\/bpmn-node') as HTMLElement;

    it('haloes a selected element and draws its border, label and glyphs in primary', () => {
      const { rerender } = renderNode({ data: { label: 'Review' } });
      expect(halo()).toBeNull();

      rerender({ selected: true });
      expect(halo()).toHaveClass(
        '-z-20',
        'outline-6',
        'outline-(--canvas-secondary-pressed)',
        'in-[.future-light]:outline-(--canvas-border-subtle)'
      );
      expect(root().className).toContain('[--bpmn-element-foreground:var(--canvas-primary)]');
      expect(screen.getByTestId('base-container').style.borderColor).toBe(
        'var(--bpmn-element-border)'
      );
      // In place of the container's own ring.
      expect(screen.getByTestId('base-container')).not.toHaveClass('outline-2');
    });

    it('keeps a status its own border color while selected', () => {
      renderNode({ data: { executionStatus: 'Failed' }, selected: true });

      expect(halo()).not.toBeNull();
      expect(root().className).not.toContain('--canvas-primary)]');
      expect(screen.getByTestId('base-container').style.borderColor).toBe('');
    });

    it("turns the gateway's halo with its diamond", () => {
      renderNode({ Component: BpmnGatewayNode, type: 'bpmn:ExclusiveGateway', selected: true });

      expect(halo()).toHaveClass('rotate-45', 'rounded-[8px]');
    });

    it.each([
      ['a text annotation', BpmnTextAnnotationNode, 'bpmn:TextAnnotation', 'inset-0'],
      ['a group', BpmnGroupNode, 'bpmn:Group', 'rounded-lg'],
    ] as const)('haloes %s in place of an outline', (_, Component, type, shape) => {
      const { rerender } = renderNode({ Component, type, value: minimalActions });
      expect(halo()).toBeNull();

      rerender({ selected: true });
      expect(halo()).toHaveClass('outline-6', shape);
      expect(document.querySelector('.outline-2')).toBeNull();
    });
  });

  it('draws an event sub-process with a 2px dashed border', () => {
    renderNode({ type: 'bpmn:SubProcess', data: { triggeredByEvent: true } });

    expect(screen.getByTestId('base-container')).toHaveClass('border-dashed');
    expect(screen.getByTestId('base-container').style.borderWidth).toBe('2px');
  });

  it('strokes a data object 2px wide', () => {
    renderNode({ Component: BpmnDataNode, type: 'bpmn:DataObjectReference' });

    expect(
      screen.getByTestId('base-node-outline').querySelector('path')?.getAttribute('stroke-width')
    ).toBe('2');
  });

  it('outlines the "+" of a selected node in the primary color', async () => {
    const user = userEvent.setup();
    const { rerender } = renderNode({ data: { label: 'Review' } });
    await user.hover(screen.getByText('Review'));
    expect(screen.getByTestId('quick-add-handle-task-top').className).not.toContain(
      '--canvas-primary)!'
    );

    rerender({ selected: true });
    expect(screen.getByTestId('quick-add-handle-task-top')).toHaveClass(
      'border-(color:--canvas-primary)!'
    );
  });

  it('gives an empty editable label somewhere to double-click', () => {
    renderNode({ selected: true });

    const text = document.querySelector('[data-node-part="label"]')!.firstElementChild!;
    expect(text.className).toContain('min-w-12');
    fireEvent.doubleClick(text);
    expect(screen.getByLabelText('Edit label')).toBeInTheDocument();
  });

  it('outlines a data object and a data store differently', () => {
    const outline = () =>
      screen.getByTestId('base-node-outline').querySelector('path')?.getAttribute('d');
    const { rerender } = renderNode({ Component: BpmnDataNode, type: 'bpmn:DataObjectReference' });
    const dataObject = outline();

    rerender({ type: 'bpmn:DataStoreReference' });

    expect(dataObject).toBeTruthy();
    expect(outline()).toBeTruthy();
    expect(outline()).not.toBe(dataObject);
  });

  it('draws a data store as a square as wide as the node, past a shorter box', () => {
    // A 32x27 store, as BPMN files have them: the 32px square reaches 2.5px past each side.
    const d = dataStore(32, 27);
    expect(d.startsWith(`M1 ${-2.5 + 32 * 0.18} `)).toBe(true);
    expect(d).toContain(`V${-2.5 + 32 * 0.81} `);

    renderNode({ Component: BpmnDataNode, type: 'bpmn:DataStoreReference' });
    expect(screen.getByTestId('base-node-outline')).toHaveClass('overflow-visible');
  });

  describe('glyphs', () => {
    const badge = () => document.querySelector('[data-testid="host-icon"]');

    it("shows data.icon in place of the task type's own glyph", () => {
      const { container, rerender } = renderNode({ data: { label: 'Review' } });
      const glyphCount = container.querySelectorAll('svg').length;
      expect(badge()).toBeNull();
      expect(glyphCount).toBeGreaterThan(0);

      rerender({ data: { label: 'Review', icon: <span data-testid="host-icon" /> } });

      expect(badge()).not.toBeNull();
      expect(container.querySelectorAll('svg')).toHaveLength(glyphCount - 1);
    });

    it.each([
      ['a message start event', 'bpmn:StartEvent'],
      ['an intermediate catch event', 'bpmn:IntermediateCatchEvent'],
    ] as const)("shows data.icon on %s in place of its definition's glyph", (_, type) => {
      const options = { Component: BpmnEventNode, type };
      const { container, rerender } = renderNode({
        ...options,
        data: { eventDefinition: 'message' },
      });
      const glyphCount = container.querySelectorAll('svg').length;

      rerender({
        ...options,
        data: { eventDefinition: 'message', icon: <span data-testid="host-icon" /> },
      });

      expect(badge()).not.toBeNull();
      expect(container.querySelectorAll('svg')).toHaveLength(glyphCount - 1);
    });

    it('shows data.icon on a task type that has no glyph', () => {
      renderNode({
        type: 'bpmn:Task',
        data: { label: 'Review', icon: <span data-testid="host-icon" /> },
      });

      expect(badge()).not.toBeNull();
    });

    it.each([
      ['bpmn:ExclusiveGateway', '18'],
      ['bpmn:ParallelGateway', '20'],
    ])('draws the %s glyph at %spx', (type, size) => {
      renderNode({ Component: BpmnGatewayNode, type });

      expect(screen.getByTestId('base-container').querySelector('svg[width]')).toHaveAttribute(
        'width',
        size
      );
    });

    it('renders an event whose definition has no glyph instead of throwing', () => {
      expect(() =>
        renderNode({
          Component: BpmnEventNode,
          type: 'bpmn:StartEvent',
          data: { eventDefinition: 'cancel' as never },
        })
      ).not.toThrow();
    });
  });

  describe('handles', () => {
    it('starts connections only from source handles and ends them only on targets, on every side', () => {
      renderNode();

      for (const side of [Position.Top, Position.Right, Position.Bottom, Position.Left]) {
        expect(handle('source', side)).toHaveClass('connectablestart');
        expect(handle('source', side)).not.toHaveClass('connectableend');
        expect(handle('target', side)).toHaveClass('connectableend');
        expect(handle('target', side)).not.toHaveClass('connectablestart');
        // Inert until a connection is in progress, so the body stays draggable.
        expect(handle('target', side)).not.toHaveClass('connectionindicator');
      }
    });

    it('draws no new flows on a canvas that turns connecting off, and keeps the "+"', () => {
      renderFlow([{ ...node('task', 'bpmn:UserTask', 0, { label: 'Review' }), selected: true }], {
        flowProps: { nodesConnectable: false },
      });

      for (const side of [Position.Top, Position.Right, Position.Bottom, Position.Left]) {
        expect(handle('source', side)).not.toHaveClass('connectablestart');
        expect(handle('target', side)).not.toHaveClass('connectableend');
      }
      expect(screen.getByTestId(`quick-add-handle-task-${Position.Right}`)).toBeInTheDocument();
    });

    it('draws no new flows on a node marked not connectable, and keeps the "+"', () => {
      renderFlow([
        {
          ...node('task', 'bpmn:UserTask', 0, { label: 'Review' }),
          selected: true,
          connectable: false,
        },
      ]);

      for (const side of [Position.Top, Position.Right, Position.Bottom, Position.Left]) {
        expect(handle('source', side)).not.toHaveClass('connectablestart');
        expect(handle('target', side)).not.toHaveClass('connectableend');
      }
      expect(screen.getByTestId(`quick-add-handle-task-${Position.Right}`)).toBeInTheDocument();
    });

    it('keeps the "+" off the shared canvas event bus', () => {
      const addAfter = vi.fn();
      const busSpy = vi.fn();
      const unsubscribe = canvasEventBus.on('handle:action', busSpy);
      renderNode({ selected: true, value: { ...minimalActions, addAfter } });

      fireEvent.click(screen.getByTestId(`quick-add-handle-task-${Position.Right}`));
      unsubscribe();

      expect(addAfter).toHaveBeenCalledTimes(1);
      expect(busSpy).not.toHaveBeenCalled();
    });

    it('draws no new flows outside design mode, even with connecting on', () => {
      renderNode({ mode: 'view' });

      for (const side of [Position.Top, Position.Right, Position.Bottom, Position.Left]) {
        expect(handle('source', side)).not.toHaveClass('connectablestart');
        expect(handle('target', side)).not.toHaveClass('connectableend');
      }
    });

    it('keeps a text annotation’s handles as anchors that never show or start a connection', () => {
      renderNode({
        Component: BpmnTextAnnotationNode,
        type: 'bpmn:TextAnnotation',
        selected: true,
      });

      for (const side of [Position.Top, Position.Right, Position.Bottom, Position.Left]) {
        expect(handle('source', side)).not.toHaveClass('connectablestart');
        expect(handle('source', side)).toHaveClass('pointer-events-none!');
        expect(handle('target', side)).toHaveClass('connectableend');
        const visuals = document.querySelector(
          `[data-handle-visuals="${bpmnHandleId('task', 'source', side)}"]`
        );
        expect(visuals).toHaveClass('opacity-0');
      }
    });

    it('reads the side of a handle whose node id contains the separator', () => {
      expect(bpmnHandleSide(bpmnHandleId('Task____1', 'source', Position.Right))).toBe(
        Position.Right
      );
    });
  });

  describe('add menu', () => {
    it('draws the "+" whose menu is open pressed, and only that one', () => {
      renderNode({ selected: true, data: { label: 'Review', addMenuSide: Position.Right } });

      const right = screen.getByTestId('quick-add-handle-task-right');
      expect(right).toHaveAttribute('aria-expanded', 'true');
      expect(right.className).toContain('bg-(--canvas-primary)!');
      expect(screen.getByTestId('quick-add-handle-task-top')).not.toHaveAttribute('aria-expanded');
    });
  });

  describe('toolbar', () => {
    it('hides every toolbar and handle while several nodes are selected, in a plain ReactFlow', () => {
      const task = (id: string, x: number, selected: boolean) => ({
        ...node(id, 'bpmn:UserTask', x, { label: id }),
        selected,
      });
      const { rerender } = renderFlow([task('a', 0, true), task('b', 200, false)]);
      expect(screen.queryAllByRole('toolbar')).toHaveLength(1);

      rerender(
        <div style={{ width: 800, height: 600 }}>
          <BpmnActionsProvider value={actions}>
            <ReactFlow
              nodes={[task('a', 0, true), task('b', 200, true)]}
              nodeTypes={bpmnNodeTypes}
            />
          </BpmnActionsProvider>
        </div>
      );
      expect(screen.queryAllByRole('toolbar')).toHaveLength(0);
      for (const id of ['a', 'b']) {
        const visuals = document.querySelector(
          `[data-handle-visuals="${bpmnHandleId(id, 'source', Position.Right)}"]`
        );
        expect(visuals).toHaveClass('opacity-0');
      }
    });

    it('hides the toolbar and handles of a node selected along with a flow', () => {
      const nodes = [
        { ...node('a', 'bpmn:UserTask', 0, { label: 'a' }), selected: true },
        node('b', 'bpmn:UserTask', 200, { label: 'b' }),
      ];
      const flow = { id: 'flow', source: 'a', target: 'b', type: 'bpmn:SequenceFlow' };
      const { rerender } = renderFlow(nodes, { edges: [flow] });
      expect(screen.queryAllByRole('toolbar')).toHaveLength(1);

      rerender(
        <div style={{ width: 800, height: 600 }}>
          <BpmnActionsProvider value={actions}>
            <ReactFlow
              nodes={nodes}
              edges={[{ ...flow, selected: true }]}
              nodeTypes={bpmnNodeTypes}
              edgeTypes={bpmnEdgeTypes}
            />
          </BpmnActionsProvider>
        </div>
      );
      expect(screen.queryAllByRole('toolbar')).toHaveLength(0);
      const visuals = document.querySelector(
        `[data-handle-visuals="${bpmnHandleId('a', 'source', Position.Right)}"]`
      );
      expect(visuals).toHaveClass('opacity-0');
    });

    it.each([
      ['a task', BpmnActivityNode, 'bpmn:UserTask'],
      ['a group', BpmnGroupNode, 'bpmn:Group'],
    ] as const)('renders no toolbar on %s unless the host builds one', (_, Component, type) => {
      renderNode({ Component, type, selected: true, value: minimalActions });

      expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    });

    it.each([
      'view',
      'readonly',
    ] as const)("shows the host's toolbar in %s mode, but no add buttons", (mode) => {
      renderNode({ data: { label: 'Review' }, selected: true, mode });

      expect(screen.getByRole('toolbar')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Add node' })).not.toBeInTheDocument();
    });

    describe('from the host', () => {
      const host = (nodeToolbar: BpmnActions['nodeToolbar']) =>
        ({ ...minimalActions, nodeToolbar }) satisfies BpmnActions;
      const action = (
        label: string,
        extra: Partial<ToolbarActionItem> = {}
      ): ToolbarActionItem => ({
        id: label,
        icon: 'play',
        label,
        onAction: vi.fn(),
        ...extra,
      });

      it('builds the toolbar, given the node', () => {
        const nodeToolbar = vi.fn(() => [action('Simulate'), action('Delete')]);
        renderNode({ data: { label: 'Review' }, selected: true, value: host(nodeToolbar) });

        expect(toolbarButtons()).toEqual(['Simulate', 'Delete']);
        expect(nodeToolbar).toHaveBeenCalledWith({
          id: 'task',
          type: 'bpmn:UserTask',
          data: { label: 'Review' },
        });
      });

      it('builds it only once it can first show, and keeps it after', async () => {
        const user = userEvent.setup();
        const nodeToolbar = vi.fn(() => [action('Delete')]);
        const data = { label: 'Review' };
        const { rerender } = renderNode({ data, value: host(nodeToolbar) });
        expect(nodeToolbar).not.toHaveBeenCalled();

        await user.hover(screen.getByText('Review'));
        expect(nodeToolbar).toHaveBeenCalledTimes(1);

        await user.unhover(screen.getByText('Review'));
        rerender({ data, selected: true, value: host(nodeToolbar) });
        expect(nodeToolbar).toHaveBeenCalledTimes(1);
        expect(toolbarButtons()).toEqual(['Delete']);
      });

      it('builds none on hover for an element whose toolbar shows only when selected', async () => {
        const user = userEvent.setup();
        const nodeToolbar = vi.fn(() => [action('Delete')]);
        renderNode({
          Component: BpmnSwimlaneNode,
          type: 'bpmn:Participant',
          data: { label: 'Customer' },
          value: host(nodeToolbar),
        });

        await user.hover(screen.getByText('Customer'));

        expect(nodeToolbar).not.toHaveBeenCalled();
      });

      it('builds it in view mode too, with the actions the host picks for it', () => {
        const nodeToolbar = vi.fn(() => [action('View logs')]);
        renderNode({ mode: 'view', selected: true, value: host(nodeToolbar) });

        expect(toolbarButtons()).toEqual(['View logs']);
      });

      it('hands an action the button pressed, and marks an open panel expanded', () => {
        const onAction = vi.fn();
        renderNode({
          selected: true,
          value: host(() => [action('Change element', { isExpanded: true, onAction })]),
        });
        const button = screen.getByRole('button', { name: 'Change element' });

        expect(button).toHaveAttribute('aria-expanded', 'true');
        fireEvent.click(button);
        expect(onAction).toHaveBeenCalledWith('task', button);
      });

      it('shows no toolbar for an empty list', () => {
        renderNode({ selected: true, value: host(() => []) });

        expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
      });

      it('builds it again when the callback changes', () => {
        const { rerender } = renderNode({ selected: true, value: host(() => [action('Debug')]) });

        rerender({ value: host(() => [action('Simulate')]) });

        expect(toolbarButtons()).toEqual(['Simulate']);
      });

      it.each([
        ['a lane', BpmnSwimlaneNode, 'bpmn:Lane'],
        ['a group', BpmnGroupNode, 'bpmn:Group'],
      ] as const)('builds it for %s too, separators included', (_, Component, type) => {
        renderNode({
          Component,
          type,
          selected: true,
          value: host(() => [action('Add lane above'), { id: 'separator' }, action('Delete')]),
        });

        expect(toolbarButtons()).toEqual(['Add lane above', 'Delete']);
        expect(screen.getByTestId('node-toolbar').children).toHaveLength(3);
      });
    });

    it('draws a transaction as a sub-process: "View" collapsed, resizable expanded', () => {
      renderFlow(
        [
          node('t', 'bpmn:Transaction', 0, { label: 'Pay' }),
          {
            ...node('x', 'bpmn:Transaction', 200, { label: 'Refund', isExpanded: true }),
            selected: true,
          },
        ],
        { actions: { ...requiredActions, view: vi.fn(), resize: vi.fn() } }
      );

      expect(screen.getByTestId('drill-down-button-t')).toHaveAccessibleName('View Pay');
      expect(document.querySelectorAll('.react-flow__resize-control').length).toBeGreaterThan(0);
    });

    it('offers "View" on a collapsed sub-process only when the host can drill in', () => {
      const options = { type: 'bpmn:SubProcess', data: { label: 'Ship' } };
      const { rerender } = renderNode({ ...options, value: requiredActions });
      expect(screen.queryByRole('button', { name: 'View Ship' })).not.toBeInTheDocument();

      const view = vi.fn();
      rerender({ value: { ...requiredActions, view } });
      expect(screen.getByTestId('drill-down-button-task')).toHaveAccessibleName('View Ship');
      fireEvent.click(screen.getByTestId('drill-down-button-task'));
      expect(view).toHaveBeenCalledWith('task');
    });

    it('clears the expanded top "+", and sits close to a node with no handles', () => {
      const offset = () =>
        (
          screen.getByTestId('node-toolbar').closest('[style*="--toolbar-offset"]') as HTMLElement
        ).style.getPropertyValue('--toolbar-offset');

      const { unmount } = renderNode({ data: { label: 'Review' }, selected: true });
      // 2px above the expanded "+", which reaches 28px out.
      expect(offset()).toBe('18px');
      unmount();

      renderNode({ Component: BpmnGroupNode, type: 'bpmn:Group', selected: true });
      expect(offset()).toBe('-8px');
    });

    it('scales a selected node\'s toolbar and "+" against the zoom, up to 3x', () => {
      const { rerender } = renderNode({ data: { label: 'Review' }, selected: true });
      const toolbarScale = () =>
        (screen.getByTestId('node-toolbar').closest('[style*="scale"]') as HTMLElement).style.scale;

      act(() => store.setState({ transform: [0, 0, 0.5] }));
      rerender({ selected: true });
      expect(toolbarScale()).toBe('2');

      act(() => store.setState({ transform: [0, 0, 0.1] }));
      rerender({ selected: true });
      expect(toolbarScale()).toBe('3');
      expect(
        (screen.getByTestId('quick-add-handle-task-top').parentElement as HTMLElement).style.scale
      ).toBe('3');
    });
  });

  describe('toolbar keyboard', () => {
    const keyboardActions = requiredActions satisfies BpmnActions;
    let focusElement: (id: string) => boolean;
    function FocusApi() {
      ({ focusElement } = useBpmnFocus());
      return null;
    }
    function KeyboardFlow({
      overlay,
      focusable = true,
    }: {
      overlay: { zIndex: number } | null;
      focusable?: boolean;
    }) {
      const [nodes, setNodes, onNodesChange] = useNodesState<BpmnNode>([
        // Selected up front where the keyboard cannot select it.
        { ...node('a', 'bpmn:Task', 0), selected: !focusable },
        node('b', 'bpmn:Task', 200),
      ]);
      // As a host's add: the new node takes the selection, so the "+" pressed goes away.
      const actions = useMemo<BpmnActions>(
        () => ({
          ...keyboardActions,
          addAfter: () =>
            setNodes((list) => [
              ...list.map((item) => ({ ...item, selected: false })),
              { ...node('c', 'bpmn:Task', 400), selected: true },
            ]),
        }),
        [setNodes]
      );
      return (
        <div style={{ width: 800, height: 600 }}>
          <BpmnOverlayProvider value={overlay}>
            <BpmnActionsProvider value={actions}>
              <ReactFlow
                nodes={nodes}
                onNodesChange={onNodesChange}
                nodeTypes={bpmnNodeTypes}
                nodesFocusable={focusable}
              >
                <FocusApi />
              </ReactFlow>
            </BpmnActionsProvider>
          </BpmnOverlayProvider>
        </div>
      );
    }
    const wrapper = (id: string) =>
      document.querySelector(`.react-flow__node[data-id="${id}"]`) as HTMLElement;
    const focused = () => document.activeElement as HTMLElement;
    /** Focuses node `a` and selects it from the keyboard, as Enter does. */
    const selectA = () => {
      act(() => wrapper('a').focus());
      fireEvent.keyDown(wrapper('a'), { key: 'Enter' });
    };

    describe.each([
      ['in the node', null],
      ['in the overlay', { zIndex: 5 }],
    ])('with the toolbar %s', (_, overlay) => {
      it('leaves focus on the node when it is selected from the keyboard', () => {
        render(<KeyboardFlow overlay={overlay} />);

        selectA();

        expect(wrapper('a')).toHaveClass('selected');
        expect(focused()).toBe(wrapper('a'));
      });

      it('goes from the node to its toolbar on Tab, and back on Shift+Tab', () => {
        render(<KeyboardFlow overlay={overlay} />);
        selectA();

        fireEvent.keyDown(wrapper('a'), { key: 'Tab' });
        expect(focused()).toHaveAttribute('data-testid', 'toolbar-item-duplicate');

        fireEvent.keyDown(focused(), { key: 'Tab', shiftKey: true });
        expect(focused()).toBe(wrapper('a'));
      });

      it('returns to the node on Escape, which leaves it selected', () => {
        render(<KeyboardFlow overlay={overlay} />);
        selectA();
        fireEvent.keyDown(wrapper('a'), { key: 'Tab' });

        fireEvent.keyDown(focused(), { key: 'Escape' });

        expect(focused()).toBe(wrapper('a'));
        expect(wrapper('a')).toHaveClass('selected');
      });

      it('goes from the last button through the "+", clockwise, and on to the next node', () => {
        render(<KeyboardFlow overlay={overlay} />);
        selectA();
        act(() => screen.getByTestId('toolbar-item-delete').focus());

        const reached = ['top', 'right', 'bottom'].map(() => {
          fireEvent.keyDown(focused(), { key: 'Tab' });
          return focused().dataset.testid;
        });
        expect(reached).toEqual([
          'quick-add-handle-a-top',
          'quick-add-handle-a-right',
          'quick-add-handle-a-bottom',
        ]);

        fireEvent.keyDown(focused(), { key: 'Tab' });
        expect(focused()).toBe(wrapper('b'));
      });

      it('goes back from the first "+" to the last button, and to the node on Escape', () => {
        render(<KeyboardFlow overlay={overlay} />);
        selectA();
        act(() => screen.getByTestId('quick-add-handle-a-top').focus());

        fireEvent.keyDown(focused(), { key: 'Tab', shiftKey: true });
        expect(focused()).toHaveAttribute('data-testid', 'toolbar-item-delete');

        act(() => screen.getByTestId('quick-add-handle-a-right').focus());
        fireEvent.keyDown(focused(), { key: 'Escape' });
        expect(focused()).toBe(wrapper('a'));
      });
    });

    describe.each([
      ['in the node', null],
      ['in the overlay', { zIndex: 5 }],
    ])('with the controls %s', (_, overlay) => {
      it('hands focus back to the node when the "+" pressed goes away', async () => {
        render(<KeyboardFlow overlay={overlay} />);
        selectA();
        act(() => screen.getByTestId('quick-add-handle-a-right').focus());

        fireEvent.click(focused());

        await waitFor(() => expect(wrapper('a')).not.toHaveClass('selected'));
        await waitFor(() => expect(focused()).toBe(wrapper('a')));
      });
    });

    it('hands focus back to the node when the focused "+" is pressed with the pointer', async () => {
      render(<KeyboardFlow overlay={null} />);
      selectA();
      act(() => screen.getByTestId('quick-add-handle-a-right').focus());

      fireEvent.pointerDown(focused());
      fireEvent.click(focused());

      await waitFor(() => expect(wrapper('a')).not.toHaveClass('selected'));
      await waitFor(() => expect(focused()).toBe(wrapper('a')));
    });

    it('leaves focus where a press put it when a control goes away', async () => {
      render(<KeyboardFlow overlay={null} />);
      selectA();
      act(() => screen.getByTestId('quick-add-handle-a-right').focus());

      fireEvent.pointerDown(document.body);
      fireEvent.click(focused());

      await waitFor(() => expect(wrapper('a')).not.toHaveClass('selected'));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(focused()).toBe(document.body);
    });

    describe('focusElement', () => {
      it('focuses a node by id', () => {
        render(<KeyboardFlow overlay={null} />);

        let moved = false;
        act(() => {
          moved = focusElement('b');
        });

        expect(moved).toBe(true);
        expect(focused()).toBe(wrapper('b'));
      });

      it('returns false for an element not rendered, or that cannot take focus', () => {
        const { unmount } = render(<KeyboardFlow overlay={null} />);
        expect(focusElement('missing')).toBe(false);
        unmount();

        render(<KeyboardFlow overlay={null} focusable={false} />);
        expect(focusElement('b')).toBe(false);
      });
    });

    it('rings a node focused from the keyboard until focus leaves it', () => {
      render(<KeyboardFlow overlay={null} />);
      const ring = (id: string) => wrapper(id).querySelector('[data-bpmn-focus-ring]');

      act(() => wrapper('a').focus());
      expect(ring('a')).toBeInTheDocument();

      act(() => wrapper('b').focus());
      expect(ring('a')).not.toBeInTheDocument();
      expect(ring('b')).toBeInTheDocument();
    });

    it('leaves focus on a node selected with the pointer', () => {
      render(<KeyboardFlow overlay={null} />);
      act(() => wrapper('a').focus());

      fireEvent.click(wrapper('a'));

      expect(wrapper('a')).toHaveClass('selected');
      expect(focused()).toBe(wrapper('a'));
    });

    it('leaves Tab and Shift+Tab to the browser when nodes cannot take focus', () => {
      render(<KeyboardFlow overlay={null} focusable={false} />);
      act(() => screen.getByTestId('toolbar-item-duplicate').focus());
      expect(fireEvent.keyDown(focused(), { key: 'Tab', shiftKey: true })).toBe(true);

      act(() => screen.getByTestId('quick-add-handle-a-bottom').focus());
      expect(fireEvent.keyDown(focused(), { key: 'Tab' })).toBe(true);
    });

    it('leaves Tab alone on a node with no toolbar showing', () => {
      render(<KeyboardFlow overlay={null} />);
      act(() => wrapper('a').focus());

      expect(fireEvent.keyDown(wrapper('a'), { key: 'Tab' })).toBe(true);
      expect(focused()).toBe(wrapper('a'));
    });
  });

  describe('click-to-connect', () => {
    it("hands a press on a source handle to the host's startConnection", () => {
      const startConnection = vi.fn();
      renderNode({ value: { ...requiredActions, startConnection } });

      fireEvent.pointerDown(handle('source', Position.Bottom));
      expect(startConnection).toHaveBeenCalledWith('task', Position.Bottom, expect.anything());

      fireEvent.pointerDown(handle('target', Position.Bottom));
      expect(startConnection).toHaveBeenCalledTimes(1);
    });

    it('hands over a press on the notch too', async () => {
      const user = userEvent.setup();
      const startConnection = vi.fn();
      renderNode({ data: { label: 'Review' }, value: { ...requiredActions, startConnection } });

      // The left side has no "+", so it shows its notch once the node is hovered.
      await user.hover(screen.getByText('Review'));
      const notch = document.querySelector(
        `[data-handle-grab-zone][data-handleid="${bpmnHandleId('task', 'source', Position.Left)}"]`
      ) as HTMLElement;
      fireEvent.pointerDown(notch);

      expect(startConnection).toHaveBeenCalledWith('task', Position.Left, expect.anything());
    });

    it("leaves the host's startConnection alone outside design mode", () => {
      const startConnection = vi.fn();
      renderNode({ mode: 'view', value: { ...requiredActions, startConnection } });

      fireEvent.pointerDown(handle('source', Position.Bottom));
      expect(startConnection).not.toHaveBeenCalled();
    });
  });

  describe('strings', () => {
    it("uses the host's strings and keeps English for the rest", () => {
      renderNode({
        type: 'bpmn:SubProcess',
        data: { label: 'Ship' },
        selected: true,
        value: { ...requiredActions, view: vi.fn() },
        strings: { quickAdd: 'Knoten hinzufügen' },
      });

      expect(screen.getAllByRole('button', { name: 'Knoten hinzufügen' })).not.toHaveLength(0);
      expect(screen.getByRole('button', { name: 'View Ship' })).toBeInTheDocument();
    });

    it('translates the sub-process "View" button', () => {
      renderNode({ type: 'bpmn:SubProcess', data: { label: 'Ship' }, strings: { view: 'Öffnen' } });

      expect(screen.getByRole('button', { name: 'Öffnen Ship' })).toHaveTextContent('Öffnen');
    });

    it('translates the label editor', () => {
      renderNode({
        data: { label: 'Review' },
        selected: true,
        strings: { editLabel: 'Namen bearbeiten' },
      });

      fireEvent.doubleClick(screen.getByText('Review'));

      expect(screen.getByLabelText('Namen bearbeiten')).toBeInTheDocument();
    });

    it('translates the accessible name of the "+"', async () => {
      const user = userEvent.setup();
      renderNode({ data: { label: 'Review' }, strings: { quickAdd: 'Knoten hinzufügen' } });

      await user.hover(screen.getByText('Review'));
      expect(screen.getAllByRole('button', { name: 'Knoten hinzufügen' }).length).toBeGreaterThan(
        0
      );
      expect(screen.queryByRole('button', { name: 'Add node' })).toBeNull();
    });
  });

  describe('resize', () => {
    const controls = () => document.querySelectorAll('.react-flow__resize-control');

    it('renders no resize controls unless the host handles resize', () => {
      renderNode({ Component: BpmnGroupNode, selected: true, value: requiredActions });

      expect(controls()).toHaveLength(0);
    });

    it.each([
      ['group', BpmnGroupNode, 'bpmn:Group'],
      ['text annotation', BpmnTextAnnotationNode, 'bpmn:TextAnnotation'],
    ] as const)('renders them on a selected %s when it does', (_, Component, type) => {
      renderNode({
        Component,
        type,
        selected: true,
        value: { ...minimalActions, resize: vi.fn() },
      });

      expect(controls().length).toBeGreaterThan(0);
    });

    describe('a drag', () => {
      const group = (data: BpmnNodeData = {}) => [
        {
          ...node('g', 'bpmn:Group', 0, data),
          selected: true,
          width: 200,
          height: 120,
          // As xyflow would measure it, which happy-dom never does.
          measured: { width: 200, height: 120 },
        },
      ];
      const corner = (position: string) =>
        document.querySelector(`.react-flow__resize-control.${position}`) as HTMLElement;
      const drag = (position: string, by: { x: number; y: number }) => {
        fireEvent.mouseDown(corner(position), { clientX: 0, clientY: 0, view: window });
        fireEvent.mouseMove(window, { clientX: by.x, clientY: by.y, view: window });
        fireEvent.mouseUp(window, { clientX: by.x, clientY: by.y, view: window });
      };
      const hosting = (extra: Partial<BpmnActions> = {}) => ({
        ...minimalActions,
        resize: vi.fn(),
        resizeStart: vi.fn(),
        resizeEnd: vi.fn(),
        ...extra,
      });

      it('reports its start, each step with the new position, and its end', () => {
        const value = hosting();
        renderFlow(group(), { actions: value });

        drag('top.left', { x: -20, y: -10 });

        expect(value.resizeStart).toHaveBeenCalledWith('g', {
          x: 0,
          y: 0,
          width: 200,
          height: 120,
        });
        expect(value.resize).toHaveBeenLastCalledWith('g', {
          x: -20,
          y: -10,
          width: 220,
          height: 130,
        });
        expect(value.resizeEnd).toHaveBeenCalledWith('g', {
          x: -20,
          y: -10,
          width: 220,
          height: 130,
        });
      });

      it('skips a step the host vetoes', () => {
        const value = hosting({ canResize: () => false });
        renderFlow(group(), { actions: value });

        drag('bottom.right', { x: 30, y: 30 });

        expect(value.resize).not.toHaveBeenCalled();
      });

      it("holds the element's own minimum size", () => {
        const value = hosting();
        renderFlow(group({ minSize: { width: 180, height: 100 } }), { actions: value });

        drag('bottom.right', { x: -100, y: -100 });

        expect(value.resize).toHaveBeenLastCalledWith(
          'g',
          expect.objectContaining({ width: 180, height: 100 })
        );
      });
    });

    it('hides them on every element of a multi-selection', () => {
      const group = (id: string, x: number) => ({ ...node(id, 'bpmn:Group', x), selected: true });
      renderFlow([group('a', 0), group('b', 200)]);

      expect(controls()).toHaveLength(0);
    });
  });

  describe('text annotation', () => {
    const annotation = (options: NodeOptions = {}) =>
      renderNode({
        Component: BpmnTextAnnotationNode,
        value: minimalActions,
        selected: true,
        ...options,
      });

    it('draws a square 2px bracket, a fifth of its width up to 12px', () => {
      annotation({ selected: false });

      expect(document.querySelector('.border-l-2')).toHaveClass(
        'w-[min(20%,12px)]',
        'border-y-2',
        'inset-y-0'
      );
      expect(document.querySelector('.border-l-2')).not.toHaveClass('rounded-l-sm');
    });

    it('shows a placeholder for an empty label, which the host can translate', () => {
      annotation({ selected: false, strings: { annotationPlaceholder: 'Text hinzufügen' } });

      expect(screen.getByText('Text hinzufügen')).toHaveClass('text-foreground-muted');
    });

    it('shows the label unclamped, in place of the placeholder', () => {
      annotation({ data: { label: 'One\nTwo' } });

      expect(screen.queryByText('Add text')).not.toBeInTheDocument();
      expect(document.querySelector('[data-node-part="label"] div')).toHaveClass(
        'whitespace-pre-wrap'
      );
      expect(document.querySelector('.line-clamp-3')).toBeNull();
    });

    const editAnnotation = (label?: string) => {
      annotation({ data: { label } });
      fireEvent.doubleClick(screen.getByText(label ?? 'Add text'));
      return screen.getByLabelText('Edit label') as HTMLTextAreaElement;
    };

    it('stores on Enter, with Shift or not, rather than adding a line', () => {
      const editor = editAnnotation();

      fireEvent.change(editor, { target: { value: 'A note' } });
      // Canceled, so the textarea never adds the line.
      expect(fireEvent.keyDown(editor, { key: 'Enter', shiftKey: true })).toBe(false);

      expect(rename).toHaveBeenCalledWith('task', 'A note');
      expect(screen.queryByLabelText('Edit label')).not.toBeInTheDocument();
    });

    it('stores on blur', () => {
      const editor = editAnnotation();

      fireEvent.change(editor, { target: { value: 'A note' } });
      fireEvent.blur(screen.getByLabelText('Edit label'));

      expect(rename).toHaveBeenCalledWith('task', 'A note');
    });

    it('keeps a context menu on the editor from reaching the node', () => {
      const onContextMenu = vi.fn();
      render(
        <div onContextMenu={onContextMenu}>
          {nodeTree({
            Component: BpmnTextAnnotationNode,
            value: minimalActions,
            selected: true,
            data: { label: 'Note' },
          })}
        </div>
      );

      fireEvent.contextMenu(screen.getByText('Note'));
      expect(onContextMenu).toHaveBeenCalledTimes(1);

      fireEvent.doubleClick(screen.getByText('Note'));
      fireEvent.contextMenu(screen.getByLabelText('Edit label'));
      expect(onContextMenu).toHaveBeenCalledTimes(1);
    });

    it("keeps a double-click in the editor from reaching a host's node handler", () => {
      const onDoubleClick = vi.fn();
      render(
        <div onDoubleClick={onDoubleClick}>
          {nodeTree({
            Component: BpmnTextAnnotationNode,
            value: minimalActions,
            selected: true,
            data: { label: 'Note' },
          })}
        </div>
      );

      fireEvent.doubleClick(screen.getByText('Note'));
      fireEvent.doubleClick(screen.getByLabelText('Edit label'));
      expect(onDoubleClick).not.toHaveBeenCalled();
    });

    it('ends editing on Escape without storing', () => {
      annotation({ data: { label: 'Note' } });

      fireEvent.doubleClick(screen.getByText('Note'));
      fireEvent.change(screen.getByLabelText('Edit label'), { target: { value: 'Changed' } });
      fireEvent.keyDown(screen.getByLabelText('Edit label'), { key: 'Escape' });

      expect(rename).not.toHaveBeenCalled();
      expect(screen.getByText('Note')).toBeInTheDocument();
    });
  });

  describe('host-started label editing', () => {
    const editor = () => screen.queryByLabelText('Edit label') as HTMLTextAreaElement | null;
    const renderEditing = (options: NodeOptions = {}) =>
      renderNode({ value: minimalActions, data: { label: 'Review' }, selected: true, ...options });
    const start = (id = 'task') => {
      let opened = false;
      act(() => {
        opened = startLabelEdit(id);
      });
      return opened;
    };

    it('opens the editor, focused on the whole label, when the host starts an edit', () => {
      renderEditing();

      expect(start()).toBe(true);

      expect(editor()).toHaveFocus();
      expect(editor()).toHaveValue('Review');
      expect([editor()!.selectionStart, editor()!.selectionEnd]).toEqual([0, 6]);
    });

    it('reports that nothing opened for an element with no label editor yet', () => {
      renderEditing();

      expect(start('elsewhere')).toBe(false);
    });

    it('opens nothing outside design mode', () => {
      renderEditing({ mode: 'view' });

      expect(start()).toBe(false);
      expect(editor()).toBeNull();
    });

    it('opens nothing on an element that is not selected', () => {
      renderEditing({ selected: false });

      expect(start()).toBe(false);
      expect(editor()).toBeNull();
    });

    it('stores on Enter, and ends with a deselection as an edit started by double-click does', () => {
      const { rerender } = renderEditing();
      start();
      fireEvent.change(editor()!, { target: { value: 'Approve' } });
      fireEvent.keyDown(editor()!, { key: 'Enter' });
      expect(rename).toHaveBeenCalledWith('task', 'Approve');
      expect(editor()).toBeNull();

      start();
      rerender({ selected: false });
      expect(editor()).toBeNull();
    });

    it.each([
      ['an event', BpmnEventNode, 'bpmn:StartEvent'],
      ['a lane', BpmnSwimlaneNode, 'bpmn:Lane'],
      ['a group', BpmnGroupNode, 'bpmn:Group'],
    ] as const)('opens on %s too', (_, Component, type) => {
      renderEditing({ Component, type });
      start();

      expect(editor()).toHaveValue('Review');
    });

    describe('on a canvas', () => {
      const flow = {
        id: 'f',
        type: 'bpmn:SequenceFlow',
        source: 'a',
        sourceHandle: bpmnHandleId('a', 'source', Position.Right),
        target: 'b',
        targetHandle: bpmnHandleId('b', 'target', Position.Left),
      };
      // Declared handles, as happy-dom never measures the nodes' own.
      const handle = (id: string, type: 'source' | 'target', position: Position) => ({
        handles: [
          { id: bpmnHandleId(id, type, position), type, position, x: 0, y: 0, width: 1, height: 1 },
        ],
      });
      /** A canvas with `selected` the one element selected, as a host's Rename command needs. */
      const canvas = (
        selected: string,
        {
          overlay = null,
          label = 'Yes',
        }: { overlay?: { zIndex: number } | null; label?: string } = {}
      ) =>
        renderFlow(
          [
            {
              ...node('a', 'bpmn:StartEvent', 0, { label: 'Go' }),
              ...handle('a', 'source', Position.Right),
              selected: selected === 'a',
            },
            {
              ...node('b', 'bpmn:Task', 200, { label: 'Review' }),
              ...handle('b', 'target', Position.Left),
              selected: selected === 'b',
            },
          ],
          {
            edges: [{ ...flow, data: { label }, selected: selected === 'f' }],
            overlay,
            flowProps: { children: <EditProbe /> },
          }
        );

      it('focuses an outside label drawn in the overlay', async () => {
        canvas('a', { overlay: { zIndex: 5 } });

        start('a');

        await waitFor(() =>
          expect(
            document.querySelector(
              '[data-bpmn-label-overlay="a"] textarea[aria-label="Edit label"]'
            )
          ).toHaveFocus()
        );
      });

      it.each(['Enter', 'Escape'])('hands focus back to the node on %s', (key) => {
        canvas('b');
        start('b');

        fireEvent.keyDown(editor()!, { key });

        expect(editor()).toBeNull();
        expect(document.activeElement).toBe(
          document.querySelector('.react-flow__node[data-id="b"]')
        );
      });

      it('leaves Tab to the browser', () => {
        canvas('b');
        start('b');

        expect(fireEvent.keyDown(editor()!, { key: 'Tab' })).toBe(true);
      });

      it('keeps the draft when the host starts the edit again', () => {
        canvas('b');
        start('b');
        fireEvent.change(editor()!, { target: { value: 'Reviewed' } });

        expect(start('b')).toBe(true);
        expect(editor()).toHaveValue('Reviewed');
      });

      it('opens on a selected flow with no label, and hands focus back to the flow on Enter', () => {
        canvas('f', { label: '' });

        expect(start('f')).toBe(true);
        expect(editor()).toHaveFocus();

        fireEvent.keyDown(editor()!, { key: 'Enter' });
        expect(editor()).toBeNull();
        expect(document.activeElement).toBe(
          document.querySelector('.react-flow__edge[data-id="f"]')
        );
      });

      it('opens nothing on a flow that is not selected', () => {
        canvas('b');

        expect(start('f')).toBe(false);
        expect(editor()).toBeNull();
      });

      it('keeps a flow label draft when the host starts the edit again', () => {
        canvas('f');
        start('f');
        fireEvent.change(editor()!, { target: { value: 'No' } });

        expect(start('f')).toBe(true);
        expect(editor()).toHaveValue('No');
      });
    });
  });

  describe('overlay', () => {
    const OVERLAY = { zIndex: 2000 };
    const nodes = [
      { ...node('task', 'bpmn:UserTask', 40, { label: 'Review' }), selected: true },
      { ...node('end', 'bpmn:EndEvent', 300, { label: 'Done' }), width: 36, height: 36 },
    ];
    const nodeElement = (id: string) =>
      document.querySelector(`.react-flow__node[data-id="${id}"]`) as HTMLElement;
    const overlayOf = (id: string) =>
      document.querySelector(`[data-bpmn-node-overlay="${id}"]`) as HTMLElement | null;

    it('keeps the toolbar, the handle visuals and the labels in the node by default', () => {
      renderFlow(nodes);

      expect(overlayOf('task')).toBeNull();
      expect(nodeElement('task').querySelector('[role="toolbar"]')).not.toBeNull();
      expect(nodeElement('task').querySelector('[data-handle-visuals]')).not.toBeNull();
      expect(document.querySelector('[data-bpmn-label-overlay]')).toBeNull();
    });

    it("draws a box at the node's position and size in the viewport portal, at the given z-index", () => {
      renderFlow(nodes, { overlay: OVERLAY });

      const box = overlayOf('task')!;
      expect(box.closest('.react-flow__viewport-portal')).not.toBeNull();
      expect(box.style.zIndex).toBe('2000');
      expect(box.style.left).toBe('40px');
      expect(box.style.top).toBe('0px');
      expect(box.style.width).toBe('100px');
      expect(box.style.height).toBe('80px');
    });

    it('tints the box of a selected node, for the labels lifted into it', () => {
      renderFlow(nodes, { overlay: OVERLAY });

      expect(overlayOf('task')?.className).toContain(
        '[--bpmn-element-foreground:var(--canvas-primary)]'
      );
      expect(overlayOf('end')?.className).not.toContain('--canvas-primary)]');
    });

    it('marks the box with whether its node is selected', () => {
      renderFlow(nodes, { overlay: OVERLAY });

      expect(overlayOf('task')).toHaveAttribute('data-node-selected', 'true');
      expect(overlayOf('end')).toHaveAttribute('data-node-selected', 'false');
      expect(
        document.querySelector('[data-node-selected="true"] [data-testid="node-toolbar"]')
      ).not.toBeNull();
    });

    it('moves the toolbar and the handle visuals there, and leaves the handles in the node', () => {
      renderFlow(nodes, { overlay: OVERLAY });

      const box = overlayOf('task')!;
      expect(box.querySelector('[role="toolbar"]')).not.toBeNull();
      expect(box.querySelectorAll('[data-handle-visuals]')).toHaveLength(8);
      expect(nodeElement('task').querySelector('[role="toolbar"]')).toBeNull();
      expect(nodeElement('task').querySelector('[data-handle-visuals]')).toBeNull();
      expect(nodeElement('task').querySelectorAll('.react-flow__handle')).toHaveLength(8);
    });

    it('draws a label outside the element there, and keeps the one in the node to click', () => {
      renderFlow(nodes, { overlay: OVERLAY });

      const drawn = overlayOf('end')!.querySelector('[data-bpmn-label-overlay]')!;
      expect(drawn).toHaveTextContent('Done');
      expect(drawn).toHaveAttribute('aria-hidden', 'true');
      const inNode = nodeElement('end').querySelector('[data-node-part="label"]')!;
      expect(inNode).toHaveTextContent('Done');
      // A label inside its element is not lifted.
      expect(overlayOf('task')!.querySelector('[data-bpmn-label-overlay]')).toBeNull();
      expect(nodeElement('task').querySelector('[data-node-part="label"]')).toHaveTextContent(
        'Review'
      );
    });

    it('edits a lifted label in the overlay from a double-click on the one in the node', () => {
      renderFlow([{ ...nodes[1]!, selected: true }], { overlay: OVERLAY });

      fireEvent.doubleClick(
        nodeElement('end').querySelector('[data-node-part="label"]')!.firstElementChild!
      );

      expect(overlayOf('end')!.querySelector('textarea')).toHaveValue('Done');
    });

    it('carries the connection state to the box, where the outside label is drawn', () => {
      renderFlow(
        [
          {
            ...node('end', 'bpmn:EndEvent', 300, { label: 'Done', connectionState: 'unavailable' }),
            width: 36,
            height: 36,
          },
        ],
        { overlay: OVERLAY }
      );

      const box = overlayOf('end')!;
      expect(box).toHaveAttribute('data-connection-state', 'unavailable');
      expect(box.className).toContain('opacity-30');
      expect(box.querySelector('[data-bpmn-label-overlay]')).not.toBeNull();
      // The rule that takes xyflow's wrapper off the pointer matches it as the direct parent.
      const element = document.querySelector(
        '[data-connection-state]:not([data-bpmn-node-overlay])'
      );
      expect(element!.parentElement).toHaveAttribute('data-id', 'end');
      expect(box.parentElement).not.toHaveAttribute('data-id');
    });
  });

  describe('status and modification', () => {
    const root = () => document.querySelector('.group\\/bpmn-node') as HTMLElement;
    // A card-less element is its own first child of the node.
    const band = () => root().firstElementChild as HTMLElement;

    // The status icon is the host's, placed where it wants it.
    const withStatus = (data: BpmnNodeData, slot: 'inside' | 'outside' = 'inside') => ({
      ...data,
      adornments: { [slot]: { topRight: <BpmnStatusBadge data={data} /> } },
    });

    it("pulses a status with a thinner, fainter ring than Flow's", () => {
      renderNode({ data: { executionStatus: 'Failed' } });

      expect(screen.getByTestId('base-container')).toHaveClass('animate-glow-ring');
      expect(root()).toHaveClass('[--glow-spread:4px]', '[--glow-strength:25%]');
    });

    it.each([
      ['an activity', BpmnActivityNode, 'bpmn:UserTask'],
      ['an event', BpmnEventNode, 'bpmn:StartEvent'],
      ['a gateway', BpmnGatewayNode, 'bpmn:ExclusiveGateway'],
    ] as const)('draws no status icon of its own on %s, only the border', (_, Component, type) => {
      renderNode({ Component, type, data: { executionStatus: 'Completed' } });

      expect(screen.queryByRole('img', { name: 'Completed' })).toBeNull();
      expect(screen.getByTestId('base-container')).toHaveAttribute('data-execution-status');
    });

    describe('adornments', () => {
      const badge = (testId: string) => <span data-testid={testId}>{testId}</span>;
      const corners = (prefix: string) => ({
        topLeft: badge(`${prefix}-tl`),
        topRight: badge(`${prefix}-tr`),
        bottomLeft: badge(`${prefix}-bl`),
        bottomRight: badge(`${prefix}-br`),
      });
      const slot = (testId: string) => screen.getByTestId(testId).parentElement!;

      it("draws an activity's inside corners in a 20px box 2px in, the glyph top-left by default", () => {
        const { container, rerender } = renderNode({ data: { label: 'Review' } });
        const svgs = container.querySelectorAll('svg').length;

        rerender({ data: { label: 'Review', adornments: { inside: corners('in') } } });

        expect(slot('in-tl').style).toMatchObject({
          top: '2px',
          left: '2px',
          height: '20px',
          minWidth: '20px',
        });
        expect(slot('in-br').style).toMatchObject({ bottom: '2px', right: '2px' });
        // The host's top-left stands in for the task glyph.
        expect(container.querySelectorAll('svg')).toHaveLength(svgs - 1);
      });

      it.each([
        ['an activity', BpmnActivityNode, 'bpmn:UserTask'],
        ['an event', BpmnEventNode, 'bpmn:StartEvent'],
        ['a gateway', BpmnGatewayNode, 'bpmn:ExclusiveGateway'],
      ] as const)('draws the outside corners 8px out on %s, and left beside it', (_, Component, type) => {
        renderNode({
          Component,
          type,
          data: { adornments: { outside: { ...corners('out'), left: badge('out-left') } } },
        });

        expect(slot('out-tl')).toHaveClass('-top-2', '-left-2', 'z-30');
        expect(slot('out-tr')).toHaveClass('-top-2', '-right-2');
        expect(slot('out-bl')).toHaveClass('-bottom-2', '-left-2');
        expect(slot('out-br')).toHaveClass('-bottom-2', '-right-2');
        expect(slot('out-left')).toHaveClass('right-[calc(100%+6px)]', 'top-1/2');
      });

      it.each([
        ['an event', BpmnEventNode, 'bpmn:StartEvent'],
        ['a gateway', BpmnGatewayNode, 'bpmn:ExclusiveGateway'],
      ] as const)('draws no inside corners on %s, too small to hold them', (_, Component, type) => {
        renderNode({ Component, type, data: { adornments: { inside: corners('in') } } });

        expect(screen.queryByTestId('in-tl')).toBeNull();
      });

      it('takes the pointer, for its tooltip, and counts as the node for hover', async () => {
        const user = userEvent.setup();
        renderNode({
          data: { label: 'Review', adornments: { outside: { bottomLeft: badge('out-bl') } } },
        });
        expect(slot('out-bl')).toHaveClass('pointer-events-auto');

        await user.hover(screen.getByTestId('out-bl'));

        expect(screen.getByTestId('quick-add-handle-task-right')).toBeInTheDocument();
      });
    });

    it('names the status icon for assistive tech, in the host strings', () => {
      const { rerender } = renderNode({
        data: withStatus({ validationStatus: ValidationErrorSeverity.WARNING }),
      });
      expect(screen.getByRole('img', { name: 'warning' })).toBeInTheDocument();

      rerender({
        data: withStatus({ executionStatus: 'Failed' }),
        strings: { statusFailed: 'Fehlgeschlagen' },
      });
      expect(screen.getByRole('img', { name: 'Fehlgeschlagen' })).toBeInTheDocument();
    });

    it('badges no INFO validation, and shows the execution status past it', () => {
      const options = { Component: BpmnGatewayNode, type: 'bpmn:ExclusiveGateway' } as const;
      const { rerender } = renderNode({
        ...options,
        data: withStatus({ validationStatus: ValidationErrorSeverity.INFO }, 'outside'),
      });
      expect(screen.queryByRole('img')).toBeNull();

      rerender({
        data: withStatus(
          { validationStatus: ValidationErrorSeverity.INFO, executionStatus: 'Completed' },
          'outside'
        ),
      });
      expect(screen.getByRole('img', { name: 'Completed' })).toBeInTheDocument();
    });

    it('borders an activity by its execution status past an INFO validation, as its badge shows', () => {
      renderNode({
        data: withStatus({
          validationStatus: ValidationErrorSeverity.INFO,
          executionStatus: 'Completed',
        }),
      });

      expect(screen.getByTestId('base-container')).toHaveClass('border-success');
      expect(screen.getByRole('img', { name: 'Completed' })).toBeInTheDocument();
    });

    it('keeps the fill of a modified group under a drop onto its border', () => {
      renderNode({
        Component: BpmnGroupNode,
        type: 'bpmn:Group',
        data: { modification: 'add', dropState: 'valid-border' },
      });

      expect(band()).toHaveClass('bg-(--bpmn-element-fill)');
    });

    it('gives data elements no status icon, only the outline color', () => {
      renderNode({
        Component: BpmnDataNode,
        type: 'bpmn:DataObjectReference',
        data: { modification: 'add' },
      });

      expect(screen.queryByRole('img')).toBeNull();
      expect(screen.getByTestId('base-container')).toHaveAttribute('data-suggestion-type', 'add');
    });

    it.each([
      ['a text annotation', BpmnTextAnnotationNode, 'bpmn:TextAnnotation'],
      ['a group', BpmnGroupNode, 'bpmn:Group'],
    ] as const)('tints the border and fills %s for a modification', (_, Component, type) => {
      const { rerender } = renderNode({ Component, type });
      expect(document.querySelector('.bg-\\(--bpmn-element-fill\\)')).toBeNull();

      rerender({ data: { modification: 'delete' } });
      expect(root().className).toContain('--canvas-error-icon');
      expect(document.querySelector('.bg-\\(--bpmn-element-fill\\)')).not.toBeNull();
    });

    it.each([
      'bpmn:Participant',
      'bpmn:Lane',
    ])('outlines a modified %s at twice the width, with no fill and no marker of its own', (type) => {
      const { rerender } = renderNode({
        Component: BpmnSwimlaneNode,
        type,
        data: { modification: 'update' },
      });

      expect(root().className).toContain('--canvas-warning-icon');
      expect(band()).toHaveClass('border-2');
      expect(document.querySelector('.bg-\\(--bpmn-element-fill\\)')).toBeNull();
      expect(screen.queryByRole('img')).toBeNull();

      // The host places the marker, as on any element.
      rerender({ data: withStatus({ modification: 'update' }, 'outside') });
      expect(screen.getByRole('img', { name: 'Updated' })).toBeInTheDocument();
    });

    it('names the modification markers, in the host strings', () => {
      const { rerender } = renderNode({ data: withStatus({ modification: 'add' }) });
      expect(screen.getByRole('img', { name: 'Added' })).toBeInTheDocument();

      rerender({
        data: withStatus({ modification: 'delete' }),
        strings: { modificationDelete: 'Gelöscht' },
      });
      expect(screen.getByRole('img', { name: 'Gelöscht' })).toBeInTheDocument();
    });

    it('takes a None execution status for no status', () => {
      const { rerender } = renderNode({
        Component: BpmnEventNode,
        type: 'bpmn:StartEvent',
        data: withStatus({ executionStatus: 'None' }, 'outside'),
      });
      expect(screen.queryByRole('img')).toBeNull();

      rerender({ data: { executionStatus: 'None' }, selected: true });
      expect(root().className).toContain('[--bpmn-element-foreground:var(--canvas-primary)]');
    });

    it("keeps a valid drop's fill over a modification, and the modification's border", () => {
      renderNode({
        Component: BpmnGroupNode,
        type: 'bpmn:Group',
        data: { modification: 'delete', dropState: 'valid' },
      });

      expect(root().className).toContain('[--bpmn-element-border:var(--canvas-error-icon)]');
      expect(root().className).not.toContain('var(--canvas-error-icon)_10%');
      expect(root().className).toContain('var(--canvas-primary)_10%,transparent');
    });

    it('lets a connection state win over a modification on an element with no card', () => {
      renderNode({
        Component: BpmnSwimlaneNode,
        type: 'bpmn:Participant',
        data: { modification: 'add', connectionState: 'target' },
      });

      expect(root().className).not.toContain('--canvas-success-icon');
      expect(band()).not.toHaveClass('border-2');
    });
  });

  describe('connection and drop states', () => {
    const root = () => document.querySelector('.group\\/bpmn-node') as HTMLElement;
    const container = () => screen.getByTestId('base-container');

    it('leaves an element with no state as it is', () => {
      renderNode({ data: { label: 'Review', backgroundColor: 'rgb(1, 2, 3)' } });

      expect(root()).not.toHaveAttribute('data-connection-state');
      expect(root()).not.toHaveAttribute('data-drop-state');
      expect(container().style.borderColor).toBe('');
      expect(container().style.background).toBe('rgb(1, 2, 3)');
    });

    it.each([
      ['connectionState', 'target', 'data-connection-state'],
      ['connectionState', 'target-picked', 'data-connection-state'],
      ['dropState', 'invalid', 'data-drop-state'],
    ] as const)('tints the border and fill for %s "%s", over a custom background', (key, value, attribute) => {
      renderNode({ data: { label: 'Review', backgroundColor: 'rgb(1, 2, 3)', [key]: value } });

      expect(root()).toHaveAttribute(attribute, value);
      expect(container().style.borderColor).toBe('var(--bpmn-element-border)');
      expect(container().style.background).toBe('var(--bpmn-element-fill)');
    });

    it('strokes and fills the outline of an outline-drawn element', () => {
      renderNode({
        Component: BpmnGatewayNode,
        type: 'bpmn:ExclusiveGateway',
        selected: true,
        data: { connectionState: 'target' },
      });

      const outline = screen.getByTestId('base-node-outline').querySelector('path')!;
      expect(outline.style.stroke).toBe('var(--bpmn-element-border)');
      expect(outline.style.fill).toBe('var(--bpmn-element-fill)');
    });

    it('stands in for the status colors while the border is tinted', () => {
      renderNode({ data: { executionStatus: 'Failed', dropState: 'invalid' } });

      expect(container()).not.toHaveAttribute('data-execution-status');
    });

    it('lets a drop state win over a connection state', () => {
      renderNode({ data: { connectionState: 'unavailable', dropState: 'invalid' } });

      expect(root().className).not.toContain('opacity-30');
      expect(container().style.borderColor).toBe('var(--bpmn-element-border)');
    });

    it('fades an unavailable element and takes it off the pointer', () => {
      renderNode({ data: { connectionState: 'unavailable' } });

      expect(root().className).toContain('opacity-30');
      expect(root().className).toContain('pointer-events-none');
      // On xyflow's node wrapper too, which would otherwise still select and drag it.
      expect(root().className).toContain('[[data-id]:has(>&)]:pointer-events-none!');
      expect(container().style.borderColor).toBe('');
    });

    it('keeps the colors of the anchor, but not its toolbar, "+" or notches', () => {
      renderNode({ data: { connectionState: 'anchor' }, selected: true });

      // The selection's border, with no state's tint.
      expect(container().style.borderColor).toBe('var(--bpmn-element-border)');
      expect(container().style.background).not.toBe('var(--bpmn-element-fill)');
      expect(screen.queryByRole('toolbar')).toBeNull();
      expect(document.querySelector('[data-testid^="quick-add-handle-"]')).toBeNull();
      expect(notchesShown()).toBe(false);
    });

    it.each([
      'target',
      'target-picked',
      'unavailable',
    ] as const)('hides the toolbar and "+" of a selected %s', (connectionState) => {
      renderNode({ data: { connectionState }, selected: true });

      expect(screen.queryAllByRole('button')).toEqual([]);
      expect(document.querySelector('[data-testid^="quick-add-handle-"]')).toBeNull();
    });

    it('washes a valid drop target and keeps its border', () => {
      renderNode({ data: { dropState: 'valid' } });

      expect(container().style.background).toBe('var(--bpmn-element-fill)');
      expect(container().style.borderColor).toBe('');
    });

    it('rings a drop onto the border and keeps the fill', () => {
      renderNode({ data: { dropState: 'valid-border', backgroundColor: 'rgb(1, 2, 3)' } });

      expect(document.querySelector('[data-bpmn-drop-ring]')).not.toBeNull();
      expect(container().style.borderColor).toBe('var(--bpmn-element-border)');
      expect(container().style.background).toBe('rgb(1, 2, 3)');
    });

    it('fills an element with no card only while a state is on', () => {
      const { rerender } = renderNode({ Component: BpmnSwimlaneNode, type: 'bpmn:Lane' });
      expect(document.querySelector('.bg-\\(--bpmn-element-fill\\)')).toBeNull();

      rerender({ data: { dropState: 'valid' } });
      expect(document.querySelector('.bg-\\(--bpmn-element-fill\\)')).not.toBeNull();
    });

    it('keeps a selected lane its selection fill while a state sets no fill', () => {
      renderNode({
        Component: BpmnSwimlaneNode,
        type: 'bpmn:Lane',
        selected: true,
        data: { connectionState: 'unavailable' },
      });

      expect(document.querySelector('[class*="transparent_95%"]')).not.toBeNull();
    });

    const notchOn = (side: Position) =>
      document.querySelector(
        `[data-handle-visuals="${bpmnHandleId('task', 'source', side)}"] .border-2:not(.bg-transparent)`
      );

    it("enlarges the notch on the side the host's own connection is over", () => {
      renderNode({ data: { connectionState: 'target-picked', connectionSide: Position.Right } });

      expect(notchOn(Position.Right)).toHaveClass('size-3');
      expect(notchOn(Position.Left)).toHaveClass('size-2.5');
    });

    it('enlarges the notch on the side a dragged connection would end on', () => {
      renderNode();
      expect(notchOn(Position.Top)).toBeNull();
      // The pointer is over it, as it is when a connection would end there.
      fireEvent.mouseEnter(root());

      const connect = (isValid: boolean) =>
        act(() =>
          store.setState({
            connection: {
              ...store.getState().connection,
              inProgress: true,
              isValid,
              toHandle: {
                id: bpmnHandleId('task', 'target', Position.Top),
                nodeId: 'task',
                type: 'target',
                position: Position.Top,
                x: 0,
                y: 0,
                width: 100,
                height: 80,
              },
            } as never,
          })
        );
      connect(true);
      expect(notchOn(Position.Top)).toHaveClass('size-3');
      expect(notchOn(Position.Bottom)).toHaveClass('size-2.5');

      connect(false);
      expect(notchOn(Position.Top)).toHaveClass('size-2.5');
    });

    // The handles fade in and out as one, notch and all.
    const notchesShown = () =>
      document
        .querySelector(`[data-handle-visuals="${bpmnHandleId('task', 'source', Position.Left)}"]`)
        ?.classList.contains('opacity-100');
    const startConnection = (fromNodeId: string) =>
      act(() =>
        store.setState({
          connection: {
            ...store.getState().connection,
            inProgress: true,
            isValid: null,
            fromNode: { id: fromNodeId },
            toHandle: null,
          } as never,
        })
      );

    it('shows notches while connecting only on the node under the pointer', () => {
      renderNode();
      startConnection('other');
      expect(notchesShown()).toBe(false);

      fireEvent.mouseEnter(root());
      expect(notchesShown()).toBe(true);
    });

    it('hides the notches and toolbar of the node a connection starts from, hovered or not', async () => {
      renderNode({ selected: true });
      fireEvent.mouseEnter(root());
      expect(screen.getByRole('toolbar')).toBeInTheDocument();
      startConnection('task');

      expect(notchesShown()).toBe(false);
      await waitFor(() => expect(screen.queryByRole('toolbar')).not.toBeInTheDocument());
    });

    it("shows a host connection's target notches only under the pointer", () => {
      renderNode({ data: { connectionState: 'target' } });
      expect(notchesShown()).toBe(false);

      fireEvent.mouseEnter(root());
      expect(notchesShown()).toBe(true);
    });
  });
});
