import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  type Connection,
  type Edge,
  type IsValidConnection,
  type OnConnectEnd,
  Panel,
  type Position,
  useConnection,
  useReactFlow,
  useStoreApi,
  type XYPosition,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NodeRegistryProvider } from '../../core';
import { useCanvasEvent } from '../../hooks';
import type { NodeManifest } from '../../schema/node-definition';
import {
  createNode,
  StoryInfoPanel,
  useCanvasStory,
  withCanvasProviders,
} from '../../storybook-utils';
import type { CanvasHandleActionEvent } from '../../utils/CanvasEventBus';
import { showPreviewGraph } from '../../utils/createPreviewGraph';
import { AddNodeManager } from '../AddNodePanel';
import { BaseCanvas } from '../BaseCanvas';
import {
  DMN_ICON,
  DMN_REQUIREMENT_SOURCE_HANDLE,
  DMN_REQUIREMENT_TARGET_HANDLE,
  type DmnRequirementKind,
  dmnFlowManifest,
} from './dmn-flow.manifest';

/**
 * A small decision requirements diagram: inputs on the base row, knowledge above them, decisions
 * on top. Each element draws at the width a DRD gives it (decision 288, input data 240, knowledge
 * model and knowledge source 224). Text annotations are left out: consumers draw them with their
 * own node component.
 */
const ORIGIN = { x: 48, y: 48 };
const NODES: Array<{
  id: string;
  type: string;
  label: string;
  x: number;
  y: number;
  width?: number;
  icon?: string;
}> = [
  { id: 'approval', type: 'dmn:decision', label: 'Loan approval', x: 352, y: 0 },
  {
    id: 'grade',
    type: 'dmn:decision',
    label: 'Risk grade',
    x: 32,
    y: 0,
    icon: DMN_ICON.decisionExpression,
  },
  {
    id: 'policy',
    type: 'dmn:knowledgeSource',
    label: 'Lending policy',
    x: 608,
    y: 208,
    width: 224,
  },
  {
    id: 'bands',
    type: 'dmn:businessKnowledgeModel',
    label: 'Risk bands',
    x: 352,
    y: 208,
    width: 224,
  },
  { id: 'income', type: 'dmn:inputData', label: 'Income', x: 32, y: 416, width: 240 },
  { id: 'score', type: 'dmn:inputData', label: 'Credit score', x: 304, y: 416, width: 240 },
  { id: 'amount', type: 'dmn:inputData', label: 'Loan amount', x: 576, y: 416, width: 240 },
];

const requirement = (source: string, target: string, kind: DmnRequirementKind): Edge => ({
  id: `${source}-${target}`,
  source,
  target,
  sourceHandle: DMN_REQUIREMENT_SOURCE_HANDLE,
  targetHandle: DMN_REQUIREMENT_TARGET_HANDLE[kind],
});

const EDGES: Edge[] = [
  requirement('grade', 'approval', 'informationRequirement'),
  requirement('income', 'grade', 'informationRequirement'),
  requirement('score', 'approval', 'informationRequirement'),
  requirement('amount', 'approval', 'informationRequirement'),
  requirement('bands', 'approval', 'knowledgeRequirement'),
  requirement('policy', 'approval', 'authorityRequirement'),
];

/** How far apart the rows of `NODES` are. */
const NODE_ROW_STEP = 208;

/** The story's cards, with their rows `rowStep` apart. */
const toCanvasNodes = (rowStep = NODE_ROW_STEP) =>
  NODES.map((node) => ({
    ...createNode({
      id: node.id,
      type: node.type,
      position: { x: ORIGIN.x + node.x, y: ORIGIN.y + (node.y / NODE_ROW_STEP) * rowStep },
      data: {
        nodeType: node.type,
        version: '1.0.0',
        display: { label: node.label, ...(node.icon ? { icon: node.icon } : {}) },
      },
    }),
    ...(node.width ? { width: node.width } : {}),
  }));

const DmnFlowStory = () => {
  const initialNodes = useMemo(() => toCanvasNodes(), []);

  const { canvasProps } = useCanvasStory({ initialNodes, initialEdges: EDGES });

  return <BaseCanvas {...canvasProps} mode="design" />;
};

const meta = {
  title: 'Components/DmnFlow/Decision Requirements',
  component: BaseCanvas,
  decorators: [withCanvasProviders()],
  parameters: {
    layout: 'fullscreen',
  },
} satisfies Meta<typeof BaseCanvas>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  // Story-level decorator wraps innermost, so `dmnFlowManifest` is the registry under test.
  decorators: [
    (Story) => (
      <NodeRegistryProvider manifest={dmnFlowManifest}>
        <Story />
      </NodeRegistryProvider>
    ),
  ],
  render: () => <DmnFlowStory />,
};

// ============================================================================
// Add above and below
// ============================================================================

/** The one target handle each card that can be fed draws in this story, in place of one per kind. */
const REQUIREMENT_IN = 'requirement-in';

/**
 * Every card gets a "+" on its top (source) handle, and a card that can be fed gets one target
 * handle on its bottom, with its own "+" (`incomingAddButton`). Input data is fed by nothing, so it
 * keeps only the top one.
 */
const addAboveAndBelowManifest = {
  ...dmnFlowManifest,
  nodes: dmnFlowManifest.nodes.map(
    (manifest): NodeManifest => ({
      ...manifest,
      handleConfiguration: manifest.handleConfiguration.map((group) =>
        group.position === 'top'
          ? { ...group, handles: group.handles.map((handle) => ({ ...handle, showButton: true })) }
          : {
              ...group,
              handles: [
                {
                  id: REQUIREMENT_IN,
                  type: 'target' as const,
                  handleType: 'input' as const,
                  incomingAddButton: true,
                  // A text annotation is not a requirement, so the "+" does not offer it.
                  constraints: { forbiddenSources: [{ nodeType: 'dmn:textAnnotation' }] },
                },
              ],
            }
      ),
    })
  ),
};

const ADD_NODES: typeof NODES = [
  { id: 'approval', type: 'dmn:decision', label: 'Loan approval', x: 240, y: 64 },
  { id: 'score', type: 'dmn:inputData', label: 'Credit score', x: 0, y: 304, width: 240 },
  {
    id: 'bands',
    type: 'dmn:businessKnowledgeModel',
    label: 'Risk bands',
    x: 560,
    y: 304,
    width: 224,
  },
];

const ADD_EDGES: Edge[] = ['score', 'bands'].map((source) => ({
  id: `${source}-approval`,
  source,
  target: 'approval',
  sourceHandle: DMN_REQUIREMENT_SOURCE_HANDLE,
  targetHandle: REQUIREMENT_IN,
}));

/**
 * Opens the add flow from either "+". The bottom one is a target handle's, so the event carries
 * `type: 'target'`: the preview lands below and its edge runs from the new node into this one.
 */
const AddFromHandles = () => {
  const reactFlowInstance = useReactFlow();
  useCanvasEvent('handle:action', (event: CanvasHandleActionEvent) => {
    showPreviewGraph({
      source: { nodeId: event.nodeId, handleId: event.handleId },
      reactFlowInstance,
      sourceHandleType: event.type ?? 'source',
      handlePosition: event.position as Position,
    });
  });
  return <AddNodeManager />;
};

const AddAboveAndBelowStory = () => {
  const initialNodes = useMemo(
    () =>
      ADD_NODES.map((node) => ({
        ...createNode({
          id: node.id,
          type: node.type,
          position: { x: ORIGIN.x + node.x, y: ORIGIN.y + node.y },
          data: { nodeType: node.type, version: '1.0.0', display: { label: node.label } },
        }),
        ...(node.width ? { width: node.width } : {}),
      })),
    []
  );

  const { canvasProps } = useCanvasStory({ initialNodes, initialEdges: ADD_EDGES });

  return (
    <BaseCanvas {...canvasProps} mode="design">
      <AddFromHandles />
    </BaseCanvas>
  );
};

/**
 * Hover or select a card: the "+" above adds an element that uses this one, the "+" below adds
 * one this card needs. Both open the Add node panel. The "+" below sits on the card's target
 * handle, opted in with `incomingAddButton`, and adds the new element as the line's source.
 */
export const AddAboveAndBelow: Story = {
  decorators: [
    (Story) => (
      <NodeRegistryProvider manifest={addAboveAndBelowManifest}>
        <Story />
      </NodeRegistryProvider>
    ),
  ],
  render: () => <AddAboveAndBelowStory />,
};

// ============================================================================
// Connect anywhere
// ============================================================================

/**
 * The DRD manifests: the "Add above and below" cards, each handle also set to `connectAnywhere`.
 * No dots, so a line dropped on any part of a card connects, and a line dragged from a card's
 * bottom "+" can end on the card it needs. Clicking either "+" still opens the add flow.
 */
const connectAnywhereManifest = {
  ...addAboveAndBelowManifest,
  nodes: addAboveAndBelowManifest.nodes.map(
    (manifest): NodeManifest => ({
      ...manifest,
      handleConfiguration: manifest.handleConfiguration.map((group) => ({
        ...group,
        handles: group.handles.map((handle) => ({ ...handle, connectAnywhere: true })),
      })),
    })
  ),
};

/**
 * Why `user` can't need `needed` under DMN's requirement rules, or null when it can: what a host
 * such as the DMN editor works out from the two node types. Input data needs nothing, so it has
 * no target handle and never takes a drop as the user.
 */
const whyNot = (user: string | undefined, needed: string | undefined): string | null => {
  if (needed === 'dmn:textAnnotation') return 'A text annotation isn\u2019t a requirement';
  if (
    user === 'dmn:businessKnowledgeModel' &&
    needed !== user &&
    needed !== 'dmn:knowledgeSource'
  ) {
    return 'Knowledge models only use models and sources';
  }
  if (user === 'dmn:knowledgeSource' && needed === 'dmn:businessKnowledgeModel') {
    return 'Sources can\u2019t use knowledge models';
  }
  return null;
};

/** Whether following `edges` from `from` reaches `to`, so a line from `to` to `from` closes a loop. */
const reaches = (edges: Edge[], from: string, to: string): boolean => {
  const seen = new Set<string>();
  const next = [from];
  while (next.length) {
    const id = next.pop() as string;
    if (id === to) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const edge of edges) if (edge.source === id) next.push(edge.target);
  }
  return false;
};

/** The requirement edges to start from; the rest are left to connect. */
const CONNECT_ANYWHERE_EDGES: Edge[] = [
  { id: 'grade-approval', source: 'grade', target: 'approval' },
  { id: 'income-grade', source: 'income', target: 'grade' },
].map((edge) => ({
  ...edge,
  sourceHandle: DMN_REQUIREMENT_SOURCE_HANDLE,
  targetHandle: REQUIREMENT_IN,
}));

/** The connection a line makes: dragged from a target handle, the card it ends on is the source. */
const endpoints = (
  from: { node: string; handle: string | null; type: 'source' | 'target' },
  to: { node: string; handle: string | null }
): Connection =>
  from.type === 'source'
    ? { source: from.node, sourceHandle: from.handle, target: to.node, targetHandle: to.handle }
    : { source: to.node, sourceHandle: to.handle, target: from.node, targetHandle: from.handle };

type ReasonFor = (connection: Connection) => string | null;

/** A line being dragged, or just dropped, as React Flow reports it. */
type Line = {
  fromNode: { id: string };
  fromHandle: { id?: string | null; type: 'source' | 'target' };
  toNode: { id: string; type?: string } | null;
  toHandle: { id?: string | null } | null;
  /** Where the pointer is, in pixels from the canvas's top left. */
  pointer: XYPosition;
};
type ReasonForLine = (line: Line) => string | null;

/** Why a line is refused: live while it is over a card, then for a moment after the drop. */
const Refusal = ({
  reasonForLine,
  afterDrop,
}: {
  reasonForLine: ReasonForLine;
  afterDrop: string | null;
}) => {
  const live = useConnection((connection) =>
    // Refused is anything but `true`: xyflow leaves it `null` away from the handle itself.
    connection.inProgress && connection.isValid !== true ? reasonForLine(connection) : null
  );
  const dragging = useConnection((connection) => connection.inProgress);
  const text = dragging ? live : afterDrop;
  if (!text) return null;
  return (
    <Panel position="top-center">
      <output className="block rounded-md border border-border bg-surface-overlay px-3 py-1.5 text-sm text-foreground shadow-md">
        {text}
      </output>
    </Panel>
  );
};

const ConnectAnywhereStory = () => {
  // Rows further apart: a hovered card's toolbar sits above its top "+", which would otherwise
  // cover the bottom "+" of the card above.
  const initialNodes = useMemo(() => toCanvasNodes(240), []);
  const { canvasProps } = useCanvasStory({
    initialNodes,
    initialEdges: CONNECT_ANYWHERE_EDGES,
  });
  const { nodes, edges } = canvasProps;
  const store = useStoreApi();

  const reasonFor = useCallback<ReasonFor>(
    (connection) => {
      // In Loose mode a line can also end on another card's top +, joining two sources.
      if (
        connection.sourceHandle !== DMN_REQUIREMENT_SOURCE_HANDLE ||
        connection.targetHandle !== REQUIREMENT_IN
      ) {
        return 'Drop on the card itself';
      }
      const typeOf = (id: string) => nodes.find((node) => node.id === id)?.type;
      const rule = whyNot(typeOf(connection.target), typeOf(connection.source));
      if (rule) return rule;
      if (reaches(edges, connection.target, connection.source)) return 'Would make a loop';
      return null;
    },
    [nodes, edges]
  );

  /** The card under `pointer`, in pixels from the canvas's top left. */
  const cardAt = useCallback(
    (pointer: XYPosition) => {
      const { transform, nodeLookup } = store.getState();
      const [panX, panY, zoom] = transform;
      const x = (pointer.x - panX) / zoom;
      const y = (pointer.y - panY) / zoom;
      for (const node of nodeLookup.values()) {
        const { x: left, y: top } = node.internals.positionAbsolute;
        const { width = 0, height = 0 } = node.measured;
        if (x >= left && x <= left + width && y >= top && y <= top + height) return node;
      }
      return undefined;
    },
    [store]
  );

  const reasonForLine = useCallback<ReasonForLine>(
    (line) => {
      // Input data needs nothing, so it has no target handle: React Flow sees a line from a top +
      // over its card as over empty space, or snaps it to the card's own +. Name the card instead.
      if (line.fromHandle.type === 'source') {
        const card = line.toNode ?? cardAt(line.pointer);
        if (card && card.id !== line.fromNode.id && card.type === 'dmn:inputData') {
          return 'Input data needs nothing';
        }
      }
      if (!line.toNode) return null;
      return reasonFor(
        endpoints(
          {
            node: line.fromNode.id,
            handle: line.fromHandle.id ?? null,
            type: line.fromHandle.type,
          },
          { node: line.toNode.id, handle: line.toHandle?.id ?? null }
        )
      );
    },
    [reasonFor, cardAt]
  );

  const isValidConnection = useCallback<IsValidConnection>(
    (connection) =>
      reasonFor({
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle ?? null,
        targetHandle: connection.targetHandle ?? null,
      }) === null,
    [reasonFor]
  );

  const [refused, setRefused] = useState<string | null>(null);
  useEffect(() => {
    if (!refused) return;
    const timer = setTimeout(() => setRefused(null), 2500);
    return () => clearTimeout(timer);
  }, [refused]);
  const onConnectEnd = useCallback<OnConnectEnd>(
    (_event, state) => {
      const { fromNode, fromHandle } = state;
      if (state.isValid === true || !fromNode || !fromHandle) {
        setRefused(null);
        return;
      }
      setRefused(reasonForLine({ ...state, fromNode, fromHandle }));
    },
    [reasonForLine]
  );

  return (
    <BaseCanvas
      {...canvasProps}
      mode="design"
      isValidConnection={isValidConnection}
      onConnectEnd={onConnectEnd}
    >
      <AddFromHandles />
      <StoryInfoPanel
        title="Connect anywhere"
        position="bottom-left"
        description="No dots on the cards. Drag a card's top + onto any part of a card that uses it, or its bottom + down onto a card it needs. Click either + to add a new card instead. A pair DMN doesn't allow, or a line that would make a loop, is refused with the reason."
      />
      <Refusal reasonForLine={reasonForLine} afterDrop={refused} />
    </BaseCanvas>
  );
};

/**
 * A DRD whose cards have no dots: the "Add above and below" cards with each handle also set to
 * `connectAnywhere`, so a line dropped anywhere on a card connects to its one bottom handle (or,
 * dragged from a bottom "+", its top one), and both "+" still open the add flow. The host refuses
 * pairs DMN doesn't allow, and loops, through `isValidConnection` and says why.
 */
export const ConnectAnywhere: Story = {
  decorators: [
    (Story) => (
      <NodeRegistryProvider manifest={connectAnywhereManifest}>
        <Story />
      </NodeRegistryProvider>
    ),
  ],
  render: () => <ConnectAnywhereStory />,
};
