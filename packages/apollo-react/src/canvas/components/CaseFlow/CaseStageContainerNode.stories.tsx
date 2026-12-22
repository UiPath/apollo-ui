import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { useMemo } from 'react';
import { NodeRegistryProvider } from '../../core';
import { createNode, useCanvasStory, withCanvasProviders } from '../../storybook-utils';
import { BaseCanvas } from '../BaseCanvas';
import { CaseStageContainerNode } from './CaseStageContainerNode';
import {
  CASE_STAGE_EVENT_NODE_TYPE,
  CASE_STAGE_TASK_NODE_TYPE,
  caseFlowManifest,
  caseManagementStageManifest,
  caseManagementTriggerManifest,
  CASE_STAGE_CONTAINER_HANDLE_IDS as IDS,
} from './case-flow.manifest';

const STAGE_TYPE = caseManagementStageManifest.nodeType;
const STAGE_ID = 'review';

const TASKS = [
  { id: 'check-coverage', label: 'Check coverage', icon: 'shield-check' },
  { id: 'assess-damage', label: 'Assess damage', icon: 'bot' },
  { id: 'approve-claim', label: 'Approve claim', icon: 'user-check' },
];

const child = (
  id: string,
  type: string,
  display: { label: string; icon: string },
  position: { x: number; y: number }
): Node => ({
  ...createNode({
    id,
    type,
    position,
    data: { nodeType: type, version: '1.0.0', display },
  }),
  parentId: STAGE_ID,
  extent: 'parent' as const,
});

const edge = (
  source: string,
  sourceHandle: string,
  target: string,
  targetHandle: string
): Edge => ({
  id: `${source}:${sourceHandle}-${target}:${targetHandle}`,
  source,
  sourceHandle,
  target,
  targetHandle,
});

const ExpandedStageStory = () => {
  const initialNodes = useMemo<Node[]>(
    () => [
      createNode({
        id: 'trigger',
        type: caseManagementTriggerManifest.nodeType,
        position: { x: 0, y: 240 },
        data: { nodeType: caseManagementTriggerManifest.nodeType, version: '1.0.0' },
      }),
      {
        id: STAGE_ID,
        type: STAGE_TYPE,
        position: { x: 192, y: 64 },
        data: { display: { label: 'Review' } },
        style: { width: 816, height: 432 },
      },
      ...TASKS.map((task, index) =>
        child(task.id, CASE_STAGE_TASK_NODE_TYPE, task, { x: 144 + index * 208, y: 128 })
      ),
      child(
        'sla-breached',
        CASE_STAGE_EVENT_NODE_TYPE,
        { label: 'SLA breached', icon: 'timer' },
        { x: 560, y: 304 }
      ),
    ],
    []
  );

  const initialEdges = useMemo<Edge[]>(
    () => [
      edge('trigger', 'output', STAGE_ID, IDS.entry),
      edge(STAGE_ID, IDS.start, 'check-coverage', 'input'),
      edge('check-coverage', 'output', 'assess-damage', 'input'),
      edge('assess-damage', 'output', 'approve-claim', 'input'),
      edge('approve-claim', 'output', STAGE_ID, IDS.complete),
      edge('sla-breached', 'output', STAGE_ID, IDS.exit),
    ],
    []
  );

  const additionalNodeTypes = useMemo(() => ({ [STAGE_TYPE]: CaseStageContainerNode }), []);
  const { canvasProps } = useCanvasStory({ initialNodes, initialEdges, additionalNodeTypes });

  return <BaseCanvas {...canvasProps} mode="design" />;
};

const meta = {
  title: 'Components/CaseFlow/Expanded stage',
  component: BaseCanvas,
  decorators: [withCanvasProviders()],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'A case stage drawn on ContainerNode. Outer handles connect stages: entry on the left, completed and exited on the right. Inner handles connect the rules to the stage tasks and events: Start leads to the first task, and tasks and events lead into Complete or Exit.',
      },
    },
  },
} satisfies Meta<typeof BaseCanvas>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  decorators: [
    (Story) => (
      <NodeRegistryProvider manifest={caseFlowManifest}>
        <Story />
      </NodeRegistryProvider>
    ),
  ],
  render: () => <ExpandedStageStory />,
};
