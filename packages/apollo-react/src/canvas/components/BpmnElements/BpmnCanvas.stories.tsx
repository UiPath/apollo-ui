/**
 * Every element of a BPMN canvas, rendered from apollo canvas primitives.
 *
 * The node and edge model is BPMN's own (see `bpmn.model.tsx`) and lives in plain React
 * state here, standing in for the host's own store. No manifest, no `BaseNode`, no
 * `CanvasEdge`, and nothing writes the xyflow store.
 */
import type { Meta, StoryObj } from '@storybook/react';
import {
  applyEdgeChanges,
  applyNodeChanges,
  type EdgeChange,
  type NodeChange,
  type NodeProps,
  type NodeTypes,
  Position,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { Toggle } from '@uipath/apollo-wind';
import {
  memo,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { StoryInfoPanel, withCanvasProviders } from '../../storybook-utils';
import { CanvasIcon } from '../../utils/icon-registry';
import { BaseCanvas } from '../BaseCanvas';
import type { Point } from '../Edges/shared/types';
import type { EdgeToolbarActionItem } from '../Toolbar/EdgeToolbar/EdgeToolbar.types';
import type { ToolbarAction, ToolbarActionItem } from '../Toolbar/shared/toolbar.types';
import { bpmnEdgeTypes } from './BpmnEdge';
import { bpmnNodeTypes } from './BpmnNodes';
import { Badge, StatusBadge as BpmnStatusBadge, hasStatus } from './BpmnStatusBadge';
import {
  type Diagram,
  defaultSize,
  elementCatalog,
  exampleDiagram,
  PATH_CONTROL_FLOW_ID,
} from './bpmn.diagram';
import { useBpmnFocus } from './bpmn.focus';
import { BPMN_GATEWAY_TYPES, BPMN_TASK_TYPES } from './bpmn.glyphs';
import { useBpmnLabelEditing } from './bpmn.labelEditing';
import {
  type BpmnActions,
  BpmnActionsProvider,
  type BpmnAdornments,
  type BpmnEdge,
  type BpmnEdgeData,
  type BpmnEventDefinition,
  type BpmnLoop,
  type BpmnNode,
  type BpmnNodeData,
  BpmnStringsProvider,
  type BpmnToolbarElement,
  bpmnHandleId,
  bpmnHandleSide,
} from './bpmn.model';

const STORY_STRINGS = { edgeLabelPlaceholder: 'Double-click to add label' };

const meta: Meta = {
  title: 'Templates/BPMN Elements',
  parameters: { layout: 'fullscreen' },
  decorators: [withCanvasProviders()],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Row heading for the element gallery. */
const HeadingNode = memo(function HeadingNode({ data }: NodeProps<BpmnNode>) {
  return (
    <div className="text-sm font-semibold whitespace-nowrap text-foreground-muted">
      {data.label}
    </div>
  );
});

/** Caption under a catalog item that has no label of its own. */
const CaptionNode = memo(function CaptionNode({ data, width }: NodeProps<BpmnNode>) {
  return (
    <div className="text-center text-xs font-semibold text-foreground" style={{ width }}>
      {data.label}
    </div>
  );
});

const storyNodeTypes: NodeTypes = {
  ...bpmnNodeTypes,
  'story:heading': HeadingNode,
  'story:caption': CaptionNode,
};

const OPPOSITE: Record<Position, Position> = {
  [Position.Left]: Position.Right,
  [Position.Right]: Position.Left,
  [Position.Top]: Position.Bottom,
  [Position.Bottom]: Position.Top,
};
const EVENT_CYCLE: (BpmnEventDefinition | undefined)[] = [
  undefined,
  'message',
  'timer',
  'signal',
  'error',
];
const LOOP_CYCLE: (BpmnLoop | undefined)[] = [undefined, 'loop', 'parallel', 'sequential'];
const DELETE_KEYS = ['Backspace', 'Delete'];

const next = <T,>(cycle: T[], current: T) =>
  cycle[(cycle.indexOf(current) + 1) % cycle.length] as T;
const byId = (nodes: BpmnNode[], id?: string) => nodes.find((node) => node.id === id);

/** Absolute position of a node's own origin, walking up `parentId`. */
function originOf(nodes: BpmnNode[], id?: string): Point {
  let x = 0;
  let y = 0;
  for (let current = byId(nodes, id); current; current = byId(nodes, current.parentId)) {
    x += current.position.x;
    y += current.position.y;
  }
  return { x, y };
}

/** The lane, pool or sub-process a node's siblings live in. A boundary event's parent is its host. */
function containerOf(nodes: BpmnNode[], node: BpmnNode) {
  return node.type === 'bpmn:BoundaryEvent' ? byId(nodes, node.parentId)?.parentId : node.parentId;
}

// Frames the whole diagram on load without enlarging a small one. The extra top padding keeps
// it clear of the info panel.
const FIT_VIEW = {
  padding: { top: '96px', right: '24px', bottom: '24px', left: '24px' },
  maxZoom: 1,
  duration: 0,
} as const;

type StoryCommands = Record<
  | 'addBoundaryEvent'
  | 'changeElement'
  | 'toggleLoop'
  | 'toggleBreakpoint'
  | 'duplicate'
  | 'deleteNode'
  | 'deleteEdge',
  (id: string) => void
> & { insertOnEdge: (edgeId: string, position: Point) => void };

const CONTAINER_TYPES = new Set([
  'bpmn:Participant',
  'bpmn:Lane',
  'bpmn:Group',
  'bpmn:TextAnnotation',
]);
const ACTIVITY_TYPES = new Set([
  ...BPMN_TASK_TYPES,
  'bpmn:SubProcess',
  'bpmn:CallActivity',
  'bpmn:Transaction',
]);

const toolbarItem = (
  id: string,
  icon: string,
  label: string,
  run: (nodeId: string) => void,
  isToggled?: boolean
): ToolbarActionItem => ({
  id,
  icon,
  label,
  isToggled,
  testId: `toolbar-item-${id}`,
  onAction: (nodeId) => run(nodeId),
});

/** A host's node toolbar: every kind can be duplicated and deleted; activities take the most. */
function storyNodeToolbar(
  commands: StoryCommands,
  { type, data }: BpmnToolbarElement<BpmnNodeData>
): ToolbarAction[] {
  const trailing = [
    toolbarItem('duplicate', 'copy', 'Duplicate', commands.duplicate),
    toolbarItem('delete', 'trash-2', 'Delete', commands.deleteNode),
  ];
  if (CONTAINER_TYPES.has(type)) return trailing;
  const activity = ACTIVITY_TYPES.has(type);
  return [
    toolbarItem('change-element', 'replace', 'Change element', commands.changeElement),
    ...(activity
      ? [
          toolbarItem(
            'iteration',
            'repeat',
            'Iteration',
            commands.toggleLoop,
            !!data.loopCharacteristics
          ),
          toolbarItem(
            'boundary-event',
            'circle-dot',
            'Add boundary event',
            commands.addBoundaryEvent
          ),
          toolbarItem(
            'breakpoint',
            'octagon-pause',
            'Toggle breakpoint',
            commands.toggleBreakpoint,
            !!data.breakpoint
          ),
        ]
      : []),
    { id: 'separator' },
    ...trailing,
  ];
}

/**
 * A host's flow toolbar. Linking an annotation to a flow is the host's model, so the story only
 * logs that request.
 */
function storyEdgeToolbar(
  commands: StoryCommands,
  { type }: BpmnToolbarElement<BpmnEdgeData>
): EdgeToolbarActionItem[] {
  return [
    ...(type === 'bpmn:SequenceFlow'
      ? [
          {
            id: 'add-element',
            icon: 'plus',
            label: 'Add element',
            testId: 'toolbar-item-add-element',
            onAction: (edgeId: string, position: Point) => commands.insertOnEdge(edgeId, position),
          },
        ]
      : []),
    ...(type === 'bpmn:Association'
      ? []
      : [
          {
            id: 'bpmn:TextAnnotation',
            icon: 'message-square-text',
            label: 'Add text annotation',
            testId: 'toolbar-item-bpmn:TextAnnotation',
            onAction: (edgeId: string, position: Point) =>
              console.info('Add text annotation', edgeId, position),
            onHoverChange: (edgeId: string, hovered: boolean) => {
              if (hovered) console.info('Hover flow toolbar action', edgeId);
            },
          },
        ]),
    {
      id: 'delete',
      icon: 'trash-2',
      label: 'Delete',
      testId: 'toolbar-item-delete',
      onAction: (edgeId: string) => commands.deleteEdge(edgeId),
    },
  ];
}

const Chip = ({ icon }: { icon: string }) => (
  <span className="inline-flex size-4 items-center justify-center rounded-sm bg-(--canvas-primary) text-primary-foreground">
    <CanvasIcon icon={icon} size={10} />
  </span>
);

// A host's own icon on an event, as for a queue trigger or wait.
const QUEUE_ICON = <CanvasIcon icon="list-ordered" size={16} />;

// None for a set with nothing in it, so an unbadged element keeps its node object.
const anyOf = (slots: object) => Object.values(slots).some(Boolean);

/**
 * The badges this story draws, built as a host would from its own data: the status icon, a
 * breakpoint, a mock or connector marker, a decoration and an entry point.
 */
function storyAdornments({ type = '', data }: BpmnNode): BpmnAdornments | undefined {
  const status = hasStatus(data) ? <BpmnStatusBadge data={data} /> : undefined;
  const decoration = data.decoration ? (
    <Badge label="Decoration" tooltip="Decoration">
      <Chip icon="tag" />
    </Badge>
  ) : undefined;
  if (ACTIVITY_TYPES.has(type)) {
    const mock = data.mocked ? (
      <Badge label="Outputs are mocked" tooltip="Outputs are mocked">
        <CanvasIcon icon="flask-conical" size={14} />
      </Badge>
    ) : undefined;
    const inside = {
      topRight: status,
      bottomLeft: (mock || decoration) && (
        <>
          {mock}
          {decoration}
        </>
      ),
      bottomRight: data.connected ? <CanvasIcon icon="plug" size={14} /> : undefined,
    };
    const outside = {
      topLeft: data.breakpoint ? (
        <span role="img" aria-label="Breakpoint" className="size-2.5 rounded-full bg-error" />
      ) : undefined,
    };
    return anyOf(inside) || anyOf(outside) ? { inside, outside } : undefined;
  }
  // A pool or lane marks only a modification, over its corner as any element.
  if (type === 'bpmn:Participant' || type === 'bpmn:Lane') {
    return data.modification
      ? { outside: { topRight: <BpmnStatusBadge data={data} /> } }
      : undefined;
  }
  if (!type.endsWith('Event') && !type.endsWith('Gateway')) return undefined;
  const outside = {
    topRight: status,
    bottomLeft: decoration,
    left: data.entryPoint ? (
      <Badge label="Entry point" tooltip="Entry point">
        <Chip icon="log-in" />
      </Badge>
    ) : undefined,
  };
  return anyOf(outside) ? { outside } : undefined;
}

/** F2 renames the selected element, standing in for a host's Rename command. */
function RenameOnF2() {
  const { startLabelEdit } = useBpmnLabelEditing();
  const store = useStoreApi();
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'F2') return;
      const { nodes, edges } = store.getState();
      const selected = nodes.find((node) => node.selected) ?? edges.find((edge) => edge.selected);
      if (selected && startLabelEdit(selected.id)) event.preventDefault();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [startLabelEdit, store]);
  return null;
}

/** Focuses the element a "+" added once it renders, as a host would after its own add. */
function FocusAdded({ id, onDone }: { id: string | null; onDone: () => void }) {
  const { focusElement } = useBpmnFocus();
  useEffect(() => {
    if (!id) return;
    let frame = 0;
    // The added node renders a frame or two after the state that holds it.
    const attempt = (left: number) => {
      if (focusElement(id) || left === 0) onDone();
      else frame = requestAnimationFrame(() => attempt(left - 1));
    };
    attempt(10);
    return () => cancelAnimationFrame(frame);
  }, [id, focusElement, onDone]);
  return null;
}

interface BpmnCanvasStoryProps {
  title: string;
  description: ReactNode;
  initial: Diagram;
}

function BpmnCanvasStory({ title, description, initial }: BpmnCanvasStoryProps) {
  const [nodes, setNodes] = useState<BpmnNode[]>(initial.nodes);
  // The badges are drawn from the story's own data, as a host does.
  // Each node keeps its badged copy until a change replaces it, so a drag tick re-renders only
  // the node it moves.
  const badged = useRef(new WeakMap<BpmnNode, BpmnNode>());
  const shownNodes = useMemo(
    () =>
      nodes.map((node) => {
        let shown = badged.current.get(node);
        if (!shown) {
          const adornments = storyAdornments(node);
          const icon = node.data.queue ? QUEUE_ICON : undefined;
          shown =
            adornments || icon
              ? {
                  ...node,
                  data: { ...node.data, ...(adornments && { adornments }), ...(icon && { icon }) },
                }
              : node;
          badged.current.set(node, shown);
        }
        return shown;
      }),
    [nodes]
  );
  const [edges, setEdges] = useState<BpmnEdge[]>(initial.edges);
  // Actions read the latest diagram here rather than closing over state, so their identity, and
  // every node's render, survives a drag tick.
  const latest = useRef<Diagram>(initial);
  useLayoutEffect(() => {
    latest.current = { nodes, edges };
  });
  const counter = useRef(0);
  const newId = useCallback((prefix: string) => `${prefix}_new_${++counter.current}`, []);
  const [added, setAdded] = useState<string | null>(null);
  const clearAdded = useCallback(() => setAdded(null), []);

  const onNodesChange = useCallback(
    (changes: NodeChange<BpmnNode>[]) => setNodes((current) => applyNodeChanges(changes, current)),
    []
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange<BpmnEdge>[]) => setEdges((current) => applyEdgeChanges(changes, current)),
    []
  );

  const patch = useCallback(
    (id: string, change: (node: BpmnNode) => BpmnNode) =>
      setNodes((current) => current.map((node) => (node.id === id ? change(node) : node))),
    []
  );

  const actions = useMemo<BpmnActions>(() => {
    const select = (list: BpmnNode[], added: BpmnNode) => [
      ...list.map((node) => (node.selected ? { ...node, selected: false } : node)),
      { ...added, selected: true },
    ];

    // The story's own edits, which its toolbars run, as a host's toolbars run its commands.
    const commands: StoryCommands = {
      addBoundaryEvent: (nodeId: string) =>
        setNodes((current) => {
          const host = byId(current, nodeId);
          if (!host) return current;
          // A sub-process's own children share the parent, so count only its boundary events.
          const taken = current.filter(
            (node) => node.parentId === nodeId && node.type === 'bpmn:BoundaryEvent'
          ).length;
          const size = defaultSize('bpmn:BoundaryEvent');
          const width = host.width ?? 100;
          const height = host.height ?? 80;
          // Fills the bottom edge, then the top, then starts over, so events stay on the host.
          const perEdge = Math.max(1, Math.floor((width - 16 - size.width) / 44) + 1);
          const onTop = Math.floor(taken / perEdge) % 2 === 1;
          return [
            ...current,
            {
              id: newId('Boundary'),
              type: 'bpmn:BoundaryEvent',
              position: {
                x: 8 + (taken % perEdge) * 44,
                y: (onTop ? 0 : height) - size.height / 2,
              },
              data: { eventDefinition: 'timer' },
              parentId: nodeId,
              ...size,
            },
          ];
        }),

      changeElement: (nodeId: string) =>
        patch(nodeId, (node) => {
          const type = node.type ?? '';
          if (BPMN_TASK_TYPES.includes(type)) return { ...node, type: next(BPMN_TASK_TYPES, type) };
          if (BPMN_GATEWAY_TYPES.includes(type))
            return { ...node, type: next(BPMN_GATEWAY_TYPES, type) };
          if (type.endsWith('Event')) {
            return {
              ...node,
              data: { ...node.data, eventDefinition: next(EVENT_CYCLE, node.data.eventDefinition) },
            };
          }
          return node;
        }),

      toggleLoop: (nodeId: string) =>
        patch(nodeId, (node) => ({
          ...node,
          data: {
            ...node.data,
            loopCharacteristics: next(LOOP_CYCLE, node.data.loopCharacteristics),
          },
        })),

      toggleBreakpoint: (nodeId: string) =>
        patch(nodeId, (node) => ({
          ...node,
          data: { ...node.data, breakpoint: !node.data.breakpoint },
        })),

      duplicate: (nodeId: string) =>
        setNodes((current) => {
          const original = byId(current, nodeId);
          if (!original) return current;
          // Clear of the original, which stays selected under the pointer. Each further copy takes
          // the same step from the last, so repeated duplicates don't stack.
          const dx = (original.width ?? 100) + 20;
          const dy = (original.height ?? 80) / 2 + 20;
          const taken = (x: number, y: number) =>
            current.some(
              (node) =>
                node.parentId === original.parentId &&
                node.position.x === x &&
                node.position.y === y
            );
          let position = { x: original.position.x + dx, y: original.position.y + dy };
          while (taken(position.x, position.y))
            position = { x: position.x + dx, y: position.y + dy };
          return [...current, { ...original, id: newId('Copy'), selected: false, position }];
        }),

      deleteNode: (nodeId: string) => {
        const removed = new Set([nodeId]);
        // Parents precede children, so one pass collects every descendant.
        for (const node of latest.current.nodes)
          if (node.parentId && removed.has(node.parentId)) removed.add(node.id);
        setNodes((current) => current.filter((node) => !removed.has(node.id)));
        setEdges((current) =>
          current.filter((edge) => !removed.has(edge.source) && !removed.has(edge.target))
        );
      },

      insertOnEdge: (edgeId: string, position: Point) => {
        const { nodes, edges } = latest.current;
        const split = edges.find((edge) => edge.id === edgeId);
        const from = byId(nodes, split?.source);
        if (!split || !from) return;
        const id = newId('Activity');
        const parentId = containerOf(nodes, from);
        const container = originOf(nodes, parentId);
        const size = defaultSize('bpmn:Task');
        const enters = OPPOSITE[bpmnHandleSide(split.sourceHandle) ?? Position.Right];
        setNodes((current) =>
          select(current, {
            id,
            type: 'bpmn:Task',
            position: {
              x: position.x - size.width / 2 - container.x,
              y: position.y - size.height / 2 - container.y,
            },
            data: { label: 'New task' },
            parentId,
            ...size,
          })
        );
        setEdges((current) =>
          current.flatMap((edge) =>
            edge.id !== edgeId
              ? [edge]
              : [
                  // The incoming half keeps the id, label and condition, as a BPMN editor's split does.
                  {
                    ...edge,
                    target: id,
                    targetHandle: bpmnHandleId(id, 'target', enters),
                    data: { ...edge.data, waypoints: undefined },
                  },
                  {
                    id: newId('Flow'),
                    type: edge.type,
                    source: id,
                    target: edge.target,
                    sourceHandle: bpmnHandleId(id, 'source', OPPOSITE[enters]),
                    targetHandle: edge.targetHandle,
                    data: {},
                  },
                ]
          )
        );
      },

      deleteEdge: (edgeId: string) =>
        setEdges((current) => current.filter((edge) => edge.id !== edgeId)),
    };

    return {
      // The host builds every toolbar.
      nodeToolbar: (node) => storyNodeToolbar(commands, node),
      edgeToolbar: (edge) => storyEdgeToolbar(commands, edge),
      addAfter: (nodeId, side) => {
        const id = newId('Activity');
        setAdded(id);
        setNodes((current) => {
          const from = byId(current, nodeId);
          if (!from) return current;
          const parentId = containerOf(current, from);
          const base = originOf(current, nodeId);
          const container = originOf(current, parentId);
          const { width = 100, height = 80 } = from;
          const size = defaultSize('bpmn:Task');
          const center = { x: base.x + width / 2, y: base.y + height / 2 };
          const reach = {
            [Position.Right]: { x: width / 2 + 60 + size.width / 2, y: 0 },
            [Position.Left]: { x: -(width / 2 + 60 + size.width / 2), y: 0 },
            [Position.Bottom]: { x: 0, y: height / 2 + 50 + size.height / 2 },
            [Position.Top]: { x: 0, y: -(height / 2 + 50 + size.height / 2) },
          }[side];
          return select(current, {
            id,
            type: 'bpmn:Task',
            position: {
              x: center.x + reach.x - size.width / 2 - container.x,
              y: center.y + reach.y - size.height / 2 - container.y,
            },
            data: { label: 'New task' },
            parentId,
            ...size,
          });
        });
        setEdges((current) => [
          ...current,
          {
            id: newId('Flow'),
            type: 'bpmn:SequenceFlow',
            source: nodeId,
            target: id,
            sourceHandle: bpmnHandleId(nodeId, 'source', side),
            targetHandle: bpmnHandleId(id, 'target', OPPOSITE[side]),
            data: {},
          },
        ]);
      },

      view: (nodeId) => console.info('View', nodeId),
      rename: (nodeId, label) =>
        patch(nodeId, (node) => ({ ...node, data: { ...node.data, label } })),

      // xyflow already reports the new size through onNodesChange.
      resize: () => {},
      resizeEnd: (nodeId, box) => console.info('Resized', nodeId, box),

      setWaypoints: (edgeId, waypoints) =>
        setEdges((current) =>
          current.map((edge) =>
            edge.id === edgeId ? { ...edge, data: { ...edge.data, waypoints } } : edge
          )
        ),

      renameEdge: (edgeId, label) =>
        setEdges((current) =>
          current.map((edge) =>
            edge.id === edgeId ? { ...edge, data: { ...edge.data, label } } : edge
          )
        ),

      moveEdgeLabel: (edgeId, labelPosition) =>
        setEdges((current) =>
          current.map((edge) =>
            edge.id === edgeId ? { ...edge, data: { ...edge.data, labelPosition } } : edge
          )
        ),
    };
  }, [patch, newId]);

  return (
    <BpmnStringsProvider strings={STORY_STRINGS}>
      <BpmnActionsProvider value={actions}>
        <BaseCanvas
          nodes={shownNodes}
          edges={edges}
          nodeTypes={storyNodeTypes}
          edgeTypes={bpmnEdgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          // New connections are not built out yet: the "+" still adds a connected element.
          nodesConnectable={false}
          deleteKeyCode={DELETE_KEYS}
          mode="design"
          fitView
          fitViewOptions={FIT_VIEW}
        >
          <RenameOnF2 />
          <FocusAdded id={added} onDone={clearAdded} />
          <StoryInfoPanel title={title} description={description} collapsible defaultCollapsed />
        </BaseCanvas>
      </BpmnActionsProvider>
    </BpmnStringsProvider>
  );
}

const Code = ({ children }: { children: string }) => (
  <code className="font-mono text-foreground">{children}</code>
);

export const ElementCatalog: Story = {
  name: 'Element catalog',
  render: () => (
    <BpmnCanvasStory
      title="BPMN element catalog"
      description="Element kinds, event definitions, markers, layout and flow variants, one per item. The states grid puts every element against every state, with a cell left empty where the element does not render it. Each is set through node or edge data. The path control row puts a host toggle on a flow through data.pathControl."
      initial={catalogWithControls}
    />
  ),
};

/** A host control on a flow, standing in for the toggle a host draws to pick a simulated path. */
function SimulationPathToggle() {
  const [pressed, setPressed] = useState(true);
  return (
    <Toggle
      variant="outline"
      size="xs"
      pressed={pressed}
      onPressedChange={setPressed}
      aria-label="Simulate this path"
      className="bg-(--canvas-background-raised) px-1"
    >
      <CanvasIcon icon={pressed ? 'eye' : 'eye-off'} size={12} />
    </Toggle>
  );
}

const catalogWithControls: Diagram = {
  ...elementCatalog,
  edges: elementCatalog.edges.map((edge) =>
    edge.id === PATH_CONTROL_FLOW_ID
      ? {
          ...edge,
          data: { ...edge.data, pathControl: { content: <SimulationPathToggle />, at: 0.3 } },
        }
      : edge
  ),
};

export const ExampleDiagram: Story = {
  name: 'Example diagram',
  render: () => (
    <BpmnCanvasStory
      title="BPMN example diagram"
      description={
        <>
          An order process across three pools, with lanes, sub-processes, a boundary event and
          sequence, message, data and association flows. The host keeps nodes and edges in its own
          state and handles every edit through <Code>BpmnActionsProvider</Code>. F2 renames the
          selected element through <Code>useBpmnLabelEditing</Code>, as a host's Rename command
          would. From a focused node, Enter selects it, Tab goes through its toolbar and then its
          "+", and Escape goes back to the node. The element a "+" adds takes focus through{' '}
          <Code>useBpmnFocus</Code>.
        </>
      }
      initial={exampleDiagram}
    />
  ),
};
