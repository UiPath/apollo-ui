import type { Meta, StoryObj } from '@storybook/react';
import { type Node, ReactFlowProvider } from '@uipath/apollo-react/canvas/xyflow/react';
import { useMemo } from 'react';
import { NodeRegistryProvider } from '../../../core';
import { ExecutionStatusContext } from '../../../hooks';
import type { NodeManifest } from '../../../schema';
import { StoryInfoPanel, useCanvasStory } from '../../../storybook-utils';
import { alignNodes, distributeNodes } from '../../../utils/arrange-nodes';
import { BaseCanvas } from '../../BaseCanvas';
import type { BaseNodeData } from '../../BaseNode/BaseNode.types';
import { SelectionToolbar } from './SelectionToolbar';
import type { SelectionToolbarAction } from './SelectionToolbar.types';

const demoManifest: NodeManifest = {
  nodeType: 'selectionDemo',
  version: '1.0.0',
  category: 'demo',
  description: 'Node for the selection toolbar demo',
  tags: ['demo'],
  sortOrder: 0,
  display: { label: 'Step', icon: 'square', shape: 'rectangle' },
  handleConfiguration: [],
};

const meta: Meta = {
  title: 'Components/Controls/SelectionToolbar',
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => {
      const executions = useMemo(
        () => ({ getNodeExecutionState: () => undefined, getEdgeExecutionState: () => undefined }),
        []
      );
      const manifest = useMemo(
        () => ({ version: '1.0.0', categories: [], nodes: [demoManifest] }),
        []
      );
      return (
        <ExecutionStatusContext.Provider value={executions}>
          <ReactFlowProvider>
            <NodeRegistryProvider manifest={manifest}>
              <div style={{ height: '100vh', width: '100vw' }}>
                <Story />
              </div>
            </NodeRegistryProvider>
          </ReactFlowProvider>
        </ExecutionStatusContext.Provider>
      );
    },
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

const INITIAL_NODES: Node<BaseNodeData>[] = [
  { x: 120, y: 160 },
  { x: 460, y: 260 },
  { x: 860, y: 120 },
].map((position, index) => ({
  id: `step-${index + 1}`,
  type: 'selectionDemo',
  position,
  selected: true,
  data: {
    nodeType: 'selectionDemo',
    version: '1.0.0',
    display: { label: `Step ${index + 1}` },
  },
}));

function DefaultStory() {
  const { canvasProps, nodes, setNodes } = useCanvasStory({ initialNodes: INITIAL_NODES });
  const nodeIds = useMemo(
    () => nodes.filter((node) => node.selected).map((node) => node.id),
    [nodes]
  );

  const actions = useMemo<SelectionToolbarAction[]>(() => {
    const arrange = (arranged: (selected: Node[]) => Node[]) => () =>
      setNodes((current) => {
        const moved = new Map(
          arranged(current.filter((node) => node.selected)).map((node) => [node.id, node])
        );
        return current.map((node) => moved.get(node.id) ?? node);
      });
    return [
      {
        id: 'align-top',
        icon: 'align-vertical-justify-start',
        label: 'Align top',
        onAction: arrange((s) => alignNodes(s, 'top')),
      },
      {
        id: 'align-left',
        icon: 'align-horizontal-justify-start',
        label: 'Align left',
        onAction: arrange((s) => alignNodes(s, 'left')),
      },
      {
        id: 'distribute-horizontal',
        icon: 'align-horizontal-space-around',
        label: 'Distribute horizontally',
        disabled: nodeIds.length < 3,
        onAction: arrange((s) => distributeNodes(s, 'horizontal')),
      },
    ];
  }, [setNodes, nodeIds.length]);

  const overflowActions = useMemo<SelectionToolbarAction[]>(
    () => [
      { id: 'copy', icon: 'copy', label: 'Copy', onAction: () => {} },
      {
        id: 'delete',
        icon: 'trash-2',
        label: 'Delete',
        onAction: (ids) => setNodes((current) => current.filter((node) => !ids.includes(node.id))),
      },
    ],
    [setNodes]
  );

  return (
    <BaseCanvas {...canvasProps} mode="design" selectionOnDrag>
      <SelectionToolbar nodeIds={nodeIds} actions={actions} overflowActions={overflowActions} />
      <StoryInfoPanel
        title="Selection toolbar"
        description="Select two or more nodes. The toolbar sits above the selection and keeps one size at any zoom. Align and distribute use alignNodes and distributeNodes."
      />
    </BaseCanvas>
  );
}

export const Default: Story = {
  name: 'Default',
  render: () => <DefaultStory />,
};
