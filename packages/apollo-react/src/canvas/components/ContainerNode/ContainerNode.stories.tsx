import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
  Panel,
  type Position,
  useReactFlow,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { NodeRegistryProvider } from '../../core';
import { ExecutionStatusContext, useAddNodeOnConnectEnd, useCanvasEvent } from '../../hooks';
import type { HandleNotchStyle, NodeManifest } from '../../schema/node-definition';
import {
  createNode,
  StoryInfoPanel,
  useCanvasStory,
  withCanvasProviders,
} from '../../storybook-utils';
import { defaultWorkflowManifest } from '../../storybook-utils/manifests';
import { DefaultCanvasTranslations } from '../../types';
import type { ExecutionState } from '../../types/execution';
import { removePreviewFromReactFlow } from '../../utils/createPreviewNode';
import { CanvasIcon } from '../../utils/icon-registry';
import { AddNodeManager, createAddNodePreview } from '../AddNodePanel';
import { BaseCanvas } from '../BaseCanvas';
import { BaseNode } from '../BaseNode';
import type { BaseNodeData } from '../BaseNode/BaseNode.types';
import { BaseNodeOverrideConfigProvider } from '../BaseNode/BaseNodeConfigContext';
import { CanvasPositionControls } from '../CanvasPositionControls';
import { FloatingCanvasPanel } from '../FloatingCanvasPanel';
import { LoopNode } from '../LoopNode/LoopNode';
import { type ListItem, Toolbox } from '../Toolbox';
import { ContainerBadge } from './ContainerBadge';
import { ContainerNode } from './ContainerNode';
import {
  addCollapsedRow,
  type CollapseContainerOptions,
  type ContainerExpandedLayout,
  collapseContainer,
  expandContainer,
  relayoutCollapsedContainer,
  replaceCollapsedRow,
  resolveCollapsedRowDrop,
} from './ContainerNode.collapse';
import type { ContainerNodeData } from './ContainerNode.types';

const LOOP_TYPE = 'uipath.control-flow.foreach';
const ERROR_HANDLER_TYPE = 'story.container.error-handler';
const GROUP_TYPE = 'story.container.group';
const SCOPE_TYPE = 'story.container.scope';
const ACTIVITY_TYPE = 'uipath.blank-node';
const CUSTOM_HANDLES_TYPE = 'story.container.custom-handles';

const outerHandles: NodeManifest['handleConfiguration'] = [
  { position: 'left', handles: [{ id: 'input', type: 'target', handleType: 'input' }] },
  { position: 'right', handles: [{ id: 'success', type: 'source', handleType: 'output' }] },
];

/** An inner entry handle only: the add-first-step button still shows. */
const entryOnlyInnerHandles: NodeManifest['handleConfiguration'] = [
  {
    position: 'left',
    boundary: 'inner',
    handles: [{ id: 'entry', label: 'Start', type: 'source', handleType: 'output' }],
  },
];

const innerSequenceHandles: NodeManifest['handleConfiguration'] = [
  ...entryOnlyInnerHandles,
  {
    position: 'right',
    boundary: 'inner',
    handles: [{ id: 'done', label: 'Done', type: 'target', handleType: 'input' }],
  },
];

const notchHandle = (id: string, type: 'source' | 'target', notch: HandleNotchStyle) =>
  ({
    id,
    type,
    handleType: type === 'source' ? 'output' : 'input',
    notch,
    handleVisibility: 'always',
  }) as const;

/**
 * Outer handles with a styled `notch` (one per icon and colour) and `handleVisibility: 'always'`, each paired
 * with a labelled inner handle (default notch) so other nodes connect outside and children
 * connect inside.
 */
const customHandles: NodeManifest['handleConfiguration'] = [
  { position: 'left', handles: [notchHandle('in', 'target', { icon: 'dot' })] },
  {
    position: 'left',
    boundary: 'inner',
    handles: [{ id: 'in-inner', type: 'source', handleType: 'output', label: 'Default' }],
  },
  {
    position: 'right',
    handles: [
      notchHandle('success-out', 'source', { icon: 'dot', color: 'success' }),
      notchHandle('warning-out', 'source', { icon: 'dot', color: 'warning' }),
      notchHandle('error-out', 'source', { icon: 'cross', color: 'error' }),
    ],
  },
  {
    position: 'right',
    boundary: 'inner',
    handles: [
      { id: 'success', type: 'target', handleType: 'input', label: 'Success' },
      { id: 'warning', type: 'target', handleType: 'input', label: 'Warning' },
      { id: 'error', type: 'target', handleType: 'input', label: 'Error' },
    ],
  },
];

const storyContainerManifests: NodeManifest[] = [
  {
    nodeType: CUSTOM_HANDLES_TYPE,
    version: '1',
    category: 'control-flow',
    tags: ['control-flow'],
    sortOrder: 93,
    display: {
      label: 'Container',
      icon: 'layers',
      shape: 'container',
      container: { kind: 'group', badge: false, bodyFrame: 'none' },
    },
    handleConfiguration: customHandles,
  },
  {
    nodeType: ERROR_HANDLER_TYPE,
    version: '1',
    category: 'control-flow',
    tags: ['control-flow', 'error'],
    sortOrder: 90,
    display: {
      label: 'Error handler',
      icon: 'triangle-alert',
      shape: 'container',
      container: {
        kind: 'error-handler',
        badge: false,
        subtitle: 'Runs on any unhandled error, from any entry point',
        emptyStateLabel: 'Add a step to run on error',
        borderStyle: 'dashed',
        accent: 'warning',
        bodyFrame: 'dashed',
      },
    },
    handleConfiguration: entryOnlyInnerHandles,
  },
  {
    nodeType: GROUP_TYPE,
    version: '1',
    category: 'control-flow',
    tags: ['control-flow', 'group'],
    sortOrder: 91,
    display: {
      label: 'Group',
      icon: 'group',
      shape: 'container',
      container: {
        kind: 'group',
        badge: false,
        emptyStateLabel: 'Add a step to the group',
        bodyFrame: 'solid',
      },
    },
    handleConfiguration: [...outerHandles, ...innerSequenceHandles],
  },
  {
    nodeType: SCOPE_TYPE,
    version: '1',
    category: 'control-flow',
    tags: ['control-flow', 'scope'],
    sortOrder: 92,
    display: {
      label: 'Try',
      icon: 'shield-check',
      shape: 'container',
      container: {
        kind: 'try-catch',
        badge: 'Catch',
        accent: 'info',
        radius: 'xl',
      },
    },
    handleConfiguration: [...outerHandles, ...innerSequenceHandles],
  },
];

const SLOT_TYPES = [
  'story.slot.subtitle',
  'story.slot.header',
  'story.slot.empty-state',
  'story.slot.label',
] as const;

// Slot demos pass props from their node component, so their manifests only
// opt out of the loop preset.
const slotManifests: NodeManifest[] = SLOT_TYPES.map((nodeType, index) => ({
  nodeType,
  version: '1',
  category: 'control-flow',
  tags: ['story'],
  sortOrder: 100 + index,
  display: { label: 'Container', icon: 'box', shape: 'container', container: {} },
  handleConfiguration: [...outerHandles, ...innerSequenceHandles],
}));

const EDITABLE_TYPE = 'story.container.editable';

// Inline editing is opt-in. This manifest turns it on for every node of its type.
const editableManifest: NodeManifest = {
  nodeType: EDITABLE_TYPE,
  version: '1',
  category: 'control-flow',
  tags: ['story'],
  sortOrder: 110,
  display: {
    label: 'Error handler',
    icon: 'triangle-alert',
    shape: 'container',
    container: {
      kind: 'error-handler',
      badge: false,
      subtitle: 'Runs on any unhandled error, from any entry point',
      borderStyle: 'dashed',
      accent: 'warning',
      labelEditable: true,
    },
  },
  handleConfiguration: entryOnlyInnerHandles,
};

const COLLAPSIBLE_TYPE = 'story.container.collapsible';
const ADDABLE_TYPE = 'story.container.addable';
const REPLACEABLE_TASK_TYPE = 'story.container.replaceable-task';

// Same handles as "Custom handles": collapsing keeps the outer ones and hides the inner ones.
const collapsibleManifest: NodeManifest = {
  nodeType: COLLAPSIBLE_TYPE,
  version: '1',
  category: 'control-flow',
  tags: ['story'],
  sortOrder: 112,
  display: {
    label: 'Collapsible',
    icon: 'layers',
    shape: 'container',
    container: { kind: 'group', badge: false, bodyFrame: 'none' },
  },
  handleConfiguration: customHandles,
};

const ADD_CHILD_TYPE = 'story.container.add-child';
const PANEL_ADD_TYPE = 'story.container.panel-add';

// No custom node component: ContainerCanvasNode reads `addChild` and opens the add-node panel.
const panelAddManifest: NodeManifest = {
  ...collapsibleManifest,
  nodeType: PANEL_ADD_TYPE,
  sortOrder: 116,
  display: {
    ...collapsibleManifest.display,
    label: 'Add from panel',
    container: {
      kind: 'group',
      badge: false,
      bodyFrame: 'none',
      addChild: true,
      addChildLabel: 'Add task',
    },
  },
};

const storyManifest = {
  ...defaultWorkflowManifest,
  nodes: [
    ...defaultWorkflowManifest.nodes,
    ...storyContainerManifests,
    ...slotManifests,
    editableManifest,
    collapsibleManifest,
    { ...collapsibleManifest, nodeType: ADDABLE_TYPE, sortOrder: 113 },
    {
      ...(defaultWorkflowManifest.nodes.find(
        (node) => node.nodeType === ACTIVITY_TYPE
      ) as NodeManifest),
      nodeType: REPLACEABLE_TASK_TYPE,
      sortOrder: 114,
    },
    { ...collapsibleManifest, nodeType: ADD_CHILD_TYPE, sortOrder: 115 },
    panelAddManifest,
    {
      ...(defaultWorkflowManifest.nodes.find(
        (node) => node.nodeType === LOOP_TYPE
      ) as NodeManifest),
      nodeType: 'story.editable.loop',
      sortOrder: 111,
    },
  ],
};

const meta: Meta = {
  title: 'Components/Nodes/ContainerNode',
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <NodeRegistryProvider manifest={storyManifest}>
        <Story />
      </NodeRegistryProvider>
    ),
    withCanvasProviders(),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

function createContainer(
  id: string,
  type: string,
  position: { x: number; y: number },
  size: { width: number; height: number },
  data: ContainerNodeData = {}
): Node<ContainerNodeData> {
  return {
    id,
    type,
    position,
    data: { ...data, display: { ...data.display, shape: 'container' } },
    style: { width: size.width, height: size.height },
  };
}

function createChild(
  id: string,
  label: string,
  position: { x: number; y: number },
  parentId: string
): Node {
  return {
    ...createNode({ id, type: ACTIVITY_TYPE, position, display: { label } }),
    parentId,
    extent: 'parent' as const,
  };
}

interface ContainerCanvasStoryProps {
  initialNodes: Node[];
  initialEdges?: Edge[];
  additionalNodeTypes?: NodeTypes;
  title: string;
  description: string;
  onNodeDragStop?: (event: React.MouseEvent, node: Node, nodes: Node[]) => void;
  /** Drawn inside the canvas, such as a host's floating panel. */
  children?: ReactNode;
}

function ContainerCanvasStory({
  initialNodes,
  initialEdges = [],
  additionalNodeTypes,
  title,
  description,
  onNodeDragStop,
  children,
}: ContainerCanvasStoryProps) {
  const reactFlow = useReactFlow();
  const handleAddNodeOnConnectEnd = useAddNodeOnConnectEnd();
  const { canvasProps, nodeTypeRegistry } = useCanvasStory({
    initialNodes,
    initialEdges,
    additionalNodeTypes,
  });
  // The "+" on a handle only emits `handle:action`; the host opens the add-node preview.
  useCanvasEvent('handle:action', ({ handleId, nodeId, position, handleType }) => {
    if (!handleId || !nodeId) return;
    createAddNodePreview(
      nodeId,
      handleId,
      reactFlow,
      position as Position,
      handleType === 'input' ? 'target' : 'source',
      [],
      {
        getManifestForNode: (node) =>
          node.type ? nodeTypeRegistry.getManifest(node.type) : undefined,
      }
    );
  });
  const handlePaneClick = useCallback(() => removePreviewFromReactFlow(reactFlow), [reactFlow]);

  return (
    <BaseCanvas
      {...canvasProps}
      mode="design"
      deleteKeyCode={['Backspace', 'Delete']}
      onConnectEnd={handleAddNodeOnConnectEnd}
      onPaneClick={handlePaneClick}
      onNodeDragStop={onNodeDragStop}
    >
      <AddNodeManager />
      <Panel position="bottom-right">
        <CanvasPositionControls translations={DefaultCanvasTranslations} />
      </Panel>
      <StoryInfoPanel title={title} description={description} />
      {children}
    </BaseCanvas>
  );
}

function PresetsStory() {
  const initialNodes = useMemo<Node[]>(
    () => [
      createContainer(
        'loop',
        LOOP_TYPE,
        { x: 32, y: 128 },
        { width: 560, height: 288 },
        {
          display: { label: 'For Each claim' },
        }
      ),
      createChild('loop-child', 'Analyze claim', { x: 224, y: 128 }, 'loop'),
      createContainer(
        'error-handler',
        ERROR_HANDLER_TYPE,
        { x: 656, y: 128 },
        { width: 560, height: 288 }
      ),
      createContainer('group', GROUP_TYPE, { x: 32, y: 464 }, { width: 560, height: 288 }),
      createContainer('scope', SCOPE_TYPE, { x: 656, y: 464 }, { width: 560, height: 288 }),
    ],
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      title="Container presets"
      description="Loop keeps its mode pill. Error handler: dashed warning frame, no badge, entry-only inner handle. Group: no badge, solid body. Try: a text badge from the manifest, info accent, xl radius."
    />
  );
}

export const Presets: Story = {
  name: 'Presets',
  render: () => <PresetsStory />,
};

function ErrorHandlerStory() {
  const initialNodes = useMemo<Node[]>(
    () => [
      createContainer(
        'error-handler',
        ERROR_HANDLER_TYPE,
        { x: 96, y: 160 },
        { width: 640, height: 352 }
      ),
    ],
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      title="Error handler"
      description="Configured only through display.container in the manifest. It has an inner entry handle and no return handle, so the + button adds a first step with no return edge."
    />
  );
}

export const ErrorHandler: Story = {
  name: 'Error handler',
  render: () => <ErrorHandlerStory />,
};

function CustomHandlesStory() {
  const initialNodes = useMemo<Node[]>(
    () => [
      createContainer(
        'container',
        CUSTOM_HANDLES_TYPE,
        { x: 96, y: 160 },
        { width: 720, height: 352 }
      ),
      createChild('child', 'Activity', { x: 304, y: 128 }, 'container'),
    ],
    []
  );
  const initialEdges = useMemo<Edge[]>(
    () => [
      {
        id: 'e-in',
        source: 'container',
        sourceHandle: 'in-inner',
        target: 'child',
        targetHandle: 'input',
      },
      {
        id: 'e-success',
        source: 'child',
        sourceHandle: 'output',
        target: 'container',
        targetHandle: 'success',
      },
    ],
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      initialEdges={initialEdges}
      title="Custom handles"
      description="Outer handles can style their notch with an icon (dot or cross) and a colour, and stay visible at rest with handleVisibility set to always. Each pairs with a labelled inner handle, so other nodes connect outside and children inside."
    />
  );
}

export const CustomHandles: Story = {
  name: 'Custom handles',
  render: () => <CustomHandlesStory />,
};

function GroupStory() {
  const initialNodes = useMemo<Node[]>(
    () => [
      createContainer(
        'group',
        GROUP_TYPE,
        { x: 96, y: 160 },
        { width: 640, height: 352 },
        {
          display: {
            subLabel: 'Checks the request body\nRejects unknown fields\nLogs every rejection',
          },
        }
      ),
      createChild('group-child', 'Validate input', { x: 256, y: 128 }, 'group'),
    ],
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      title="Group"
      description="A container with no badge and a solid body frame. Its description keeps its line breaks and shows at most two lines."
    />
  );
}

export const Group: Story = {
  name: 'Group',
  render: () => <GroupStory />,
};

// Slot demos render ContainerNode directly so its props can be passed.
function SubtitleAndEndNode(props: NodeProps<Node<ContainerNodeData>>) {
  return (
    <ContainerNode
      {...props}
      kind="scope"
      subtitle="Commits all steps or none"
      headerEnd={<span className="text-xs text-foreground-muted">3 steps</span>}
      headerBadges={<ContainerBadge>Transaction</ContainerBadge>}
    />
  );
}

function CustomHeaderNode(props: NodeProps<Node<ContainerNodeData>>) {
  return (
    <ContainerNode
      {...props}
      kind="parallel"
      headerBadges={<ContainerBadge>3 branches</ContainerBadge>}
      renderHeader={({ icon, title, badges }) => (
        <div className="flex w-full min-w-0 items-center gap-2.5">
          {icon}
          {title}
          <span className="ml-auto">{badges}</span>
        </div>
      )}
    />
  );
}

function CustomEmptyStateNode(props: NodeProps<Node<ContainerNodeData>>) {
  return (
    <ContainerNode
      {...props}
      kind="scope"
      headerBadges={null}
      appearance={{ borderStyle: 'dashed' }}
      bodyFrame="none"
      onAddFirstChild={() => undefined}
      renderEmptyState={({ onAddFirstChild }) => (
        <button
          type="button"
          onClick={onAddFirstChild}
          className="nodrag nopan flex items-center gap-2 rounded-xl border border-border bg-surface-overlay px-3 py-2 text-sm text-foreground hover:border-brand"
        >
          <CanvasIcon icon="plus" size={14} />
          Add the first step
        </button>
      )}
    />
  );
}

function CustomLabelNode(props: NodeProps<Node<ContainerNodeData>>) {
  return (
    <ContainerNode
      {...props}
      kind="scope"
      emptyStateLabel="Add a step to retry"
      onAddFirstChild={() => undefined}
    />
  );
}

const slotNodeTypes: NodeTypes = {
  [SLOT_TYPES[0]]: SubtitleAndEndNode,
  [SLOT_TYPES[1]]: CustomHeaderNode,
  [SLOT_TYPES[2]]: CustomEmptyStateNode,
  [SLOT_TYPES[3]]: CustomLabelNode,
};

function SlotsStory() {
  const initialNodes = useMemo<Node[]>(
    () => [
      createContainer(
        'subtitle',
        'story.slot.subtitle',
        { x: 32, y: 128 },
        { width: 560, height: 288 },
        { display: { label: 'subtitle, headerEnd, headerBadges' } }
      ),
      createContainer(
        'header',
        'story.slot.header',
        { x: 656, y: 128 },
        { width: 560, height: 288 },
        { display: { label: 'renderHeader' } }
      ),
      createContainer(
        'empty',
        'story.slot.empty-state',
        { x: 32, y: 464 },
        { width: 560, height: 288 },
        { display: { label: 'renderEmptyState' } }
      ),
      createContainer(
        'label',
        'story.slot.label',
        { x: 656, y: 464 },
        { width: 560, height: 288 },
        { display: { label: 'emptyStateLabel' } }
      ),
    ],
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      additionalNodeTypes={slotNodeTypes}
      title="Slots"
      description="Each container shows one set of ContainerNode props. Hover the + button on the last one to see the custom empty-state label."
    />
  );
}

export const Slots: Story = {
  name: 'Slots',
  render: () => <SlotsStory />,
};

function EditableLoopNode(props: NodeProps<Node<ContainerNodeData>>) {
  return <LoopNode {...props} labelEditable />;
}

const editableNodeTypes: NodeTypes = { 'story.editable.loop': EditableLoopNode };

function InlineEditingStory() {
  const initialNodes = useMemo<Node[]>(
    () => [
      createContainer('editable', EDITABLE_TYPE, { x: 32, y: 128 }, { width: 560, height: 288 }),
      createContainer(
        'editable-loop',
        'story.editable.loop',
        { x: 656, y: 128 },
        { width: 560, height: 288 },
        { display: { label: 'For Each claim' } }
      ),
    ],
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      additionalNodeTypes={editableNodeTypes}
      title="Inline editing"
      description="Select a container, then double-click its title or subtitle to rename it. Enter saves, Escape cancels. Off by default: the left container turns it on with labelEditable in its manifest, the loop with the labelEditable prop."
    />
  );
}

export const InlineEditing: Story = {
  name: 'Inline editing',
  render: () => <InlineEditingStory />,
};

/** Sections and a parallel group, read from each task's data, as a case stage host would pass. */
const SECTION_OPTIONS: CollapseContainerOptions = {
  sections: [
    { id: 'sequential', label: 'Sequential tasks' },
    { id: 'event-driven', label: 'Event-triggered tasks' },
    { id: 'adhoc', label: 'Manually triggered tasks' },
  ],
  sectionOf: (node) => (node.data as { section?: string }).section,
  groupOf: (node) => (node.data as { group?: string }).group,
  groupLabel: 'Parallel',
  rowsDraggable: true,
};

/**
 * The host's side of collapsing: `collapseContainer` lists the children as rows and saves the
 * expanded layout in the container's data, and `expandContainer` puts it back.
 */
function CollapsibleContainerNode(props: NodeProps<Node<ContainerNodeData>>) {
  const { id, data } = props;
  const { getNodes, getEdges, setNodes, setEdges } = useReactFlow();
  const collapsed = (data as { collapsed?: boolean }).collapsed === true;
  const handleToggle = useCallback(() => {
    const graph = { nodes: getNodes(), edges: getEdges() };
    const next = collapsed
      ? expandContainer(graph, id)
      : collapseContainer(graph, id, SECTION_OPTIONS);
    setNodes(next.nodes);
    setEdges(next.edges);
  }, [collapsed, id, getNodes, getEdges, setNodes, setEdges]);

  return <ContainerNode {...props} collapsed={collapsed} onToggleCollapsed={handleToggle} />;
}

const collapsibleNodeTypes: NodeTypes = { [COLLAPSIBLE_TYPE]: CollapsibleContainerNode };

const COLLAPSIBLE_TASKS = [
  { label: 'Review application', icon: 'user', color: 'var(--color-primary)', x: 64, y: 96 },
  { label: 'Run credit check', icon: 'bot', color: 'var(--color-success-icon)', x: 224, y: 96 },
  { label: 'Score risk', icon: 'sparkles', color: 'var(--color-warning-icon)', x: 64, y: 224 },
  { label: 'Send decision', icon: 'mail', color: 'var(--color-info-icon)', x: 224, y: 224 },
];

function createTasks(parentId: string): Node[] {
  return COLLAPSIBLE_TASKS.map(({ label, icon, color, x, y }, index) => ({
    ...createNode({
      id: `${parentId}-task-${index}`,
      type: ACTIVITY_TYPE,
      position: { x, y },
      display: { label, icon, color },
    }),
    parentId,
    extent: 'parent' as const,
  }));
}

function CollapsedStory() {
  const handleNodeDragStop = useCollapsedRowDrop();
  const initialNodes = useMemo<Node[]>(
    () =>
      collapseContainer(
        {
          nodes: [
            createContainer(
              'expanded',
              COLLAPSIBLE_TYPE,
              { x: 96, y: 128 },
              { width: 400, height: 352 },
              { display: { label: 'Starts expanded' } }
            ),
            ...createTasks('expanded'),
            createContainer(
              'collapsed',
              COLLAPSIBLE_TYPE,
              { x: 592, y: 128 },
              { width: 400, height: 352 },
              { display: { label: 'Starts collapsed' } }
            ),
            ...createTasks('collapsed'),
          ],
          edges: [],
        },
        'collapsed'
      ).nodes,
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      additionalNodeTypes={collapsibleNodeTypes}
      onNodeDragStop={handleNodeDragStop}
      title="Collapsed"
      description="Click the button in the header to collapse or expand. Collapsed, a container is a list card like a stage: its children become rows, top to bottom. Expanding puts them back where they were."
    />
  );
}

export const Collapsed: Story = {
  name: 'Collapsed',
  render: () => <CollapsedStory />,
};

const SECTIONED_TASKS = [
  {
    label: 'Review application',
    icon: 'user',
    color: 'var(--color-primary)',
    x: 48,
    y: 96,
    section: 'sequential',
  },
  {
    label: 'Run credit check',
    icon: 'bot',
    color: 'var(--color-success-icon)',
    x: 192,
    y: 96,
    section: 'sequential',
    group: 'checks',
  },
  {
    label: 'Verify identity',
    icon: 'shield',
    color: 'var(--color-success-icon)',
    x: 336,
    y: 96,
    section: 'sequential',
    group: 'checks',
  },
  {
    label: 'Send decision',
    icon: 'mail',
    color: 'var(--color-info-icon)',
    x: 48,
    y: 224,
    section: 'sequential',
  },
  {
    label: 'Handle appeal',
    icon: 'zap',
    color: 'var(--color-warning-icon)',
    x: 192,
    y: 224,
    section: 'event-driven',
  },
  {
    label: 'Manual review',
    icon: 'hand',
    color: 'var(--color-primary)',
    x: 336,
    y: 224,
    section: 'adhoc',
  },
];

/**
 * Gives the rows in `order` the saved expanded positions those rows hold, in reading order, so
 * the new order survives expanding and collapsing again. A real host keeps the order in its own
 * task data instead and draws the expanded layout from that.
 */
function reorderExpandedLayout(container: Node, order: string[]): Node {
  const saved = (container.data as ContainerNodeData).expandedLayout as
    | ContainerExpandedLayout
    | undefined;
  if (!saved) return container;
  const children = { ...saved.children };
  const ids = order.filter((id) => Object.hasOwn(children, id));
  const slots = ids.map((id) => children[id]!.position).sort((a, b) => a.y - b.y || a.x - b.x);
  ids.forEach((id, index) => {
    children[id] = { ...children[id]!, position: slots[index]! };
  });
  return {
    ...container,
    data: { ...container.data, expandedLayout: { ...saved, children } },
  };
}

/**
 * The host's side of dragging a row: read the drop, write the group change into the task data,
 * then snap the rows back into a list in the new order and keep that order for expanding.
 */
function useCollapsedRowDrop() {
  const { getNodes, getEdges, setNodes } = useReactFlow();
  return useCallback(
    (_event: React.MouseEvent, dragged: Node, draggedNodes: Node[] = [dragged]) => {
      // Every row of a multi-selection drag is read from where it was dropped, before any snaps.
      const dropped = { nodes: getNodes(), edges: getEdges() };
      let graph = dropped;
      // Top to bottom, so the result never depends on the order the rows were selected in.
      const movedIds = new Set(draggedNodes.map((node) => node.id));
      const movedRows = dropped.nodes
        .filter((node) => movedIds.has(node.id))
        .sort((a, b) => a.position.y - b.position.y);
      for (const moved of movedRows) {
        const parentId = moved.parentId;
        if (!parentId) continue;
        const drop = resolveCollapsedRowDrop(dropped, parentId, moved.id, SECTION_OPTIONS);
        if (!drop) continue;
        const target = drop.groupWith
          ? graph.nodes.find((node) => node.id === drop.groupWith)
          : undefined;
        const group = target ? groupToJoin(graph.nodes, target) : undefined;
        const nodes = graph.nodes.map((node) => {
          if (node.id === moved.id || (target && node.id === target.id)) {
            return { ...node, data: { ...node.data, group } };
          }
          return node.id === parentId ? reorderExpandedLayout(node, drop.order) : node;
        });
        graph = relayoutCollapsedContainer(
          { nodes, edges: graph.edges },
          parentId,
          SECTION_OPTIONS,
          drop.order
        );
      }
      if (graph !== dropped) setNodes(graph.nodes);
    },
    [getNodes, getEdges, setNodes]
  );
}

/** The target's group, or a new key no row holds yet, so a new group never absorbs old rows. */
function groupToJoin(nodes: Node[], target: Node): string {
  const own = (target.data as { group?: string }).group;
  if (own !== undefined) return own;
  const taken = new Set(nodes.map((node) => (node.data as { group?: string }).group));
  let key = `group-${target.id}`;
  for (let n = 1; taken.has(key); n++) key = `group-${target.id}-${n}`;
  return key;
}

function CollapsedSectionsStory() {
  const handleNodeDragStop = useCollapsedRowDrop();
  const initialNodes = useMemo<Node[]>(() => {
    const tasks = (parentId: string): Node[] =>
      SECTIONED_TASKS.map(({ label, icon, color, x, y, section, group }, index) => {
        const node = createNode({
          id: `${parentId}-task-${index}`,
          type: ACTIVITY_TYPE,
          position: { x, y },
          display: { label, icon, color },
        });
        return {
          ...node,
          data: { ...node.data, section, group },
          parentId,
          extent: 'parent' as const,
        };
      });
    return collapseContainer(
      {
        nodes: [
          createContainer(
            'expanded',
            COLLAPSIBLE_TYPE,
            { x: 96, y: 128 },
            { width: 480, height: 352 },
            { display: { label: 'Starts expanded' } }
          ),
          ...tasks('expanded'),
          createContainer(
            'collapsed',
            COLLAPSIBLE_TYPE,
            { x: 672, y: 128 },
            { width: 480, height: 352 },
            { display: { label: 'Starts collapsed' } }
          ),
          ...tasks('collapsed'),
        ],
        edges: [],
      },
      'collapsed',
      SECTION_OPTIONS
    ).nodes;
  }, []);

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      additionalNodeTypes={collapsibleNodeTypes}
      title="Collapsed with sections"
      description="The host can sort rows into titled sections and bracket a group of rows, like a stage's sequential, event-triggered and manually triggered tasks, with a parallel group. Drag a row to reorder it within its section; drop it indented to join the group of the row above. Expanding drops the titles and brackets."
      onNodeDragStop={handleNodeDragStop}
    />
  );
}

/**
 * The host's side of the header "+": it would open its own picker; here it adds a blank task with no
 * edges. Expanded, the task goes in the next free cell. Collapsed, the host expands, adds and
 * collapses again, so the new task is listed as the last row.
 */
function AddChildContainerNode(props: NodeProps<Node<ContainerNodeData>>) {
  const { id, data } = props;
  const { getNodes, getEdges, setNodes, setEdges } = useReactFlow();
  const collapsed = (data as { collapsed?: boolean }).collapsed === true;
  const handleToggle = useCallback(() => {
    const graph = { nodes: getNodes(), edges: getEdges() };
    const next = collapsed ? expandContainer(graph, id) : collapseContainer(graph, id);
    setNodes(next.nodes);
    setEdges(next.edges);
  }, [collapsed, id, getNodes, getEdges, setNodes, setEdges]);

  const handleAddChild = useCallback(() => {
    const graph = collapsed
      ? expandContainer({ nodes: getNodes(), edges: getEdges() }, id)
      : { nodes: getNodes(), edges: getEdges() };
    const index = graph.nodes.filter((node) => node.parentId === id).length;
    const position = { x: 64 + (index % 2) * 160, y: 96 + Math.floor(index / 2) * 128 };
    const child = createChild(`${id}-added-${Date.now()}`, `Task ${index + 1}`, position, id);
    const next = { nodes: [...graph.nodes, child], edges: graph.edges };
    const result = collapsed ? collapseContainer(next, id) : next;
    setNodes(result.nodes);
    setEdges(result.edges);
  }, [collapsed, id, getNodes, getEdges, setNodes, setEdges]);

  return (
    <ContainerNode
      {...props}
      collapsed={collapsed}
      onToggleCollapsed={handleToggle}
      onAddChild={handleAddChild}
      addChildLabel="Add task"
    />
  );
}

const addChildNodeTypes: NodeTypes = { [ADD_CHILD_TYPE]: AddChildContainerNode };

function HeaderAddButtonStory() {
  const initialNodes = useMemo<Node[]>(
    () =>
      collapseContainer(
        {
          nodes: [
            createContainer(
              'add-expanded',
              ADD_CHILD_TYPE,
              { x: 96, y: 128 },
              { width: 400, height: 352 },
              { display: { label: 'Expanded' } }
            ),
            ...createTasks('add-expanded').slice(0, 2),
            createContainer(
              'add-collapsed',
              ADD_CHILD_TYPE,
              { x: 592, y: 128 },
              { width: 400, height: 352 },
              { display: { label: 'Collapsed' } }
            ),
            ...createTasks('add-collapsed').slice(0, 2),
          ],
          edges: [],
        },
        'add-collapsed'
      ).nodes,
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      additionalNodeTypes={addChildNodeTypes}
      title="Header add button"
      description="With onAddChild, the header shows a + in both states. The host opens its own picker and adds the picked node to the container with no edges, so it is not part of a sequence. Here the host adds a blank task."
    />
  );
}

export const HeaderAddButton: Story = {
  name: 'Header add button',
  render: () => <HeaderAddButtonStory />,
};

function AddFromPanelStory() {
  const initialNodes = useMemo<Node[]>(
    () =>
      collapseContainer(
        {
          nodes: [
            createContainer(
              'panel-expanded',
              PANEL_ADD_TYPE,
              { x: 96, y: 128 },
              { width: 400, height: 352 },
              { display: { label: 'Expanded' } }
            ),
            ...createTasks('panel-expanded').slice(0, 2),
            createContainer(
              'panel-collapsed',
              PANEL_ADD_TYPE,
              { x: 592, y: 128 },
              { width: 400, height: 352 },
              { display: { label: 'Collapsed' } }
            ),
            ...createTasks('panel-collapsed').slice(0, 2),
          ],
          edges: [],
        },
        'panel-collapsed'
      ).nodes,
    []
  );

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      title="Add from the panel"
      description="With addChild in the manifest's container display, the header + opens the add-node panel. The picked node is added with no edges: expanded, below the other children, and collapsed, as the last row."
    />
  );
}

export const AddFromPanel: Story = {
  name: 'Add from the panel',
  render: () => <AddFromPanelStory />,
};

export const CollapsedWithSections: Story = {
  name: 'Collapsed with sections',
  render: () => <CollapsedSectionsStory />,
};

const RUN_STATES: Record<string, ExecutionState> = {
  'run-task-0': 'Completed',
  'run-task-1': 'Completed',
  'run-task-2': { status: 'Failed', count: 2 },
  'run-task-3': { status: 'None', debug: true },
  'run-task-4': 'InProgress',
};

const RUN_EXECUTION_STATE = {
  getNodeExecutionState: (nodeId: string) => RUN_STATES[nodeId],
  getEdgeExecutionState: () => undefined,
};

function CollapsedRunStatusStory() {
  const handleNodeDragStop = useCollapsedRowDrop();
  const initialNodes = useMemo<Node[]>(() => {
    const tasks: Node[] = SECTIONED_TASKS.map(
      ({ label, icon, color, x, y, section, group }, index) => {
        const node = createNode({
          id: `run-task-${index}`,
          type: ACTIVITY_TYPE,
          position: { x, y },
          display: { label, icon, color },
        });
        return {
          ...node,
          data: { ...node.data, section, group },
          parentId: 'run',
          extent: 'parent' as const,
        };
      }
    );
    return collapseContainer(
      {
        nodes: [
          createContainer(
            'run',
            COLLAPSIBLE_TYPE,
            { x: 96, y: 128 },
            { width: 480, height: 352 },
            { display: { label: 'Loan review' } }
          ),
          ...tasks,
        ],
        edges: [],
      },
      'run',
      SECTION_OPTIONS
    ).nodes;
  }, []);

  return (
    <ContainerCanvasStory
      initialNodes={initialNodes}
      additionalNodeTypes={collapsibleNodeTypes}
      title="Collapsed rows with run status"
      description="Rows keep what a node shows: the run status colors the border and shows its icon, a breakpoint sits on the left edge, a double-click renames the row, and the menu button lists the node toolbar actions."
      onNodeDragStop={handleNodeDragStop}
    />
  );
}

export const CollapsedRunStatus: Story = {
  name: 'Collapsed rows with run status',
  decorators: [
    (Story) => (
      <ExecutionStatusContext.Provider value={RUN_EXECUTION_STATE}>
        <Story />
      </ExecutionStatusContext.Provider>
    ),
  ],
  render: () => <CollapsedRunStatusStory />,
};

// Rows stay put: this story has no drop handler to reorder them.
const ADD_OPTIONS: CollapseContainerOptions = {};

const TASK_OPTIONS: ListItem<{ icon: string; color: string }>[] = [
  { id: 'human', name: 'Human task', data: { icon: 'user', color: 'var(--color-primary)' } },
  { id: 'robot', name: 'Robot task', data: { icon: 'bot', color: 'var(--color-success-icon)' } },
  {
    id: 'agent',
    name: 'Agent task',
    data: { icon: 'sparkles', color: 'var(--color-warning-icon)' },
  },
  { id: 'email', name: 'Send email', data: { icon: 'mail', color: 'var(--color-info-icon)' } },
];

type TaskToolboxTarget = { containerId: string; replaceRowId?: string };

/** Opens the host's task toolbox, to add a row or to replace one. */
const TaskToolboxContext = createContext<(target: TaskToolboxTarget) => void>(() => {});

/** The host's container: collapses, and adds a task from the toolbox with the header's "+". */
function AddableContainerNode(props: NodeProps<Node<ContainerNodeData>>) {
  const { id, data } = props;
  const openToolbox = useContext(TaskToolboxContext);
  const { getNodes, getEdges, setNodes, setEdges } = useReactFlow();
  const collapsed = (data as { collapsed?: boolean }).collapsed === true;
  const handleToggle = useCallback(() => {
    const graph = { nodes: getNodes(), edges: getEdges() };
    const next = collapsed ? expandContainer(graph, id) : collapseContainer(graph, id, ADD_OPTIONS);
    setNodes(next.nodes);
    setEdges(next.edges);
  }, [collapsed, id, getNodes, getEdges, setNodes, setEdges]);
  const handleAddChild = useCallback(() => openToolbox({ containerId: id }), [id, openToolbox]);

  return (
    <ContainerNode
      {...props}
      collapsed={collapsed}
      onToggleCollapsed={handleToggle}
      onAddChild={collapsed ? handleAddChild : undefined}
      addChildLabel="Add task"
    />
  );
}

/**
 * The host's task: while it is a row, its menu offers "Replace", which opens the toolbox for that
 * row. replaceCollapsedRow only replaces rows, so an expanded task has no menu.
 */
function ReplaceableTaskNode(props: NodeProps<Node<BaseNodeData>>) {
  const { parentId } = props;
  const isRow = (props.data as { layout?: unknown }).layout === 'row';
  const openToolbox = useContext(TaskToolboxContext);
  const config = useMemo(
    () => ({
      toolbarConfig: isRow
        ? {
            actions: [
              {
                id: 'replace',
                icon: 'replace',
                label: 'Replace task',
                onAction: (nodeId: string) =>
                  parentId && openToolbox({ containerId: parentId, replaceRowId: nodeId }),
              },
            ],
          }
        : null,
    }),
    [isRow, openToolbox, parentId]
  );
  return (
    <BaseNodeOverrideConfigProvider value={config}>
      <BaseNode {...props} />
    </BaseNodeOverrideConfigProvider>
  );
}

const addableNodeTypes: NodeTypes = {
  [ADDABLE_TYPE]: AddableContainerNode,
  [REPLACEABLE_TASK_TYPE]: ReplaceableTaskNode,
};

function TaskToolbox({ target, onClose }: { target: TaskToolboxTarget; onClose: () => void }) {
  const { getNodes, getEdges, setNodes, setEdges } = useReactFlow();
  const handleSelect = useCallback(
    (item: ListItem<{ icon: string; color: string }>) => {
      const graph = { nodes: getNodes(), edges: getEdges() };
      const display = { label: item.name, icon: item.data.icon, color: item.data.color };
      const next = target.replaceRowId
        ? replaceCollapsedRow(graph, target.containerId, target.replaceRowId, {
            ...(graph.nodes.find((node) => node.id === target.replaceRowId) as Node),
            data: { display },
          })
        : addCollapsedRow(
            graph,
            target.containerId,
            createNode({
              id: `task-${Date.now()}`,
              type: REPLACEABLE_TASK_TYPE,
              position: { x: 0, y: 0 },
              display,
            }),
            ADD_OPTIONS
          );
      setNodes(next.nodes);
      setEdges(next.edges);
      onClose();
    },
    [target, getNodes, getEdges, setNodes, setEdges, onClose]
  );
  return (
    <FloatingCanvasPanel nodeId={target.containerId} offset={15}>
      <Toolbox
        title={target.replaceRowId ? 'Replace task' : 'Add task'}
        initialItems={TASK_OPTIONS}
        onClose={onClose}
        onItemSelect={handleSelect}
      />
    </FloatingCanvasPanel>
  );
}

function CollapsedAddReplaceStory() {
  const [target, setTarget] = useState<TaskToolboxTarget>();
  const close = useCallback(() => setTarget(undefined), []);
  const initialNodes = useMemo<Node[]>(() => {
    const tasks: Node[] = COLLAPSIBLE_TASKS.slice(0, 2).map(
      ({ label, icon, color, x, y }, index) => ({
        ...createNode({
          id: `addable-task-${index}`,
          type: REPLACEABLE_TASK_TYPE,
          position: { x, y },
          display: { label, icon, color },
        }),
        parentId: 'addable',
        extent: 'parent' as const,
      })
    );
    return collapseContainer(
      {
        nodes: [
          createContainer(
            'addable',
            ADDABLE_TYPE,
            { x: 160, y: 224 },
            { width: 480, height: 256 },
            { display: { label: 'Underwriting' } }
          ),
          ...tasks,
        ],
        edges: [],
      },
      'addable',
      ADD_OPTIONS
    ).nodes;
  }, []);

  return (
    <TaskToolboxContext.Provider value={setTarget}>
      <ContainerCanvasStory
        initialNodes={initialNodes}
        additionalNodeTypes={addableNodeTypes}
        title="Collapsed add and replace"
        description="The host passes onAddChild while collapsed, so the header shows a +, and puts a Replace action in each row's menu. Both open its toolbox. addCollapsedRow lists the picked task at the end, and replaceCollapsedRow swaps it into a row's place. Expand to see the added task below the others."
      >
        {target && (
          <TaskToolbox key={target.replaceRowId ?? 'add'} target={target} onClose={close} />
        )}
      </ContainerCanvasStory>
    </TaskToolboxContext.Provider>
  );
}

export const CollapsedAddReplace: Story = {
  name: 'Collapsed add and replace',
  render: () => <CollapsedAddReplaceStory />,
};
