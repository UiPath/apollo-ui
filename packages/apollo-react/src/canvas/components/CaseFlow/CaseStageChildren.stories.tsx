import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Edge } from '@uipath/apollo-react/canvas/xyflow/react';
import { useMemo } from 'react';
import { NodeRegistryProvider } from '../../core';
import { createNode, useCanvasStory, withCanvasProviders } from '../../storybook-utils';
import { BaseCanvas } from '../BaseCanvas';
import { caseFlowCategories } from './case-flow.manifest';
import {
  CASE_STAGE_EVENT_NODE_TYPE,
  CASE_STAGE_TASK_NODE_TYPE,
  caseStageChildManifests,
} from './case-stage-children.manifest';

const manifest = {
  version: '1.0.0',
  categories: caseFlowCategories,
  nodes: caseStageChildManifests,
};

const TASKS = [
  { id: 'check-coverage', label: 'Check coverage', icon: 'shield-check' },
  { id: 'assess-damage', label: 'Assess damage', icon: 'bot' },
  { id: 'approve-claim', label: 'Approve claim', icon: 'user-check' },
];

const EVENTS = [
  { id: 'sla-breached', label: 'SLA breached', icon: 'timer' },
  { id: 'claim-withdrawn', label: 'Claim withdrawn', icon: 'webhook' },
];

const StageChildrenStory = () => {
  const initialNodes = useMemo(
    () => [
      ...TASKS.map((task, index) =>
        createNode({
          id: task.id,
          type: CASE_STAGE_TASK_NODE_TYPE,
          position: { x: 96 + index * 192, y: 96 },
          data: {
            nodeType: CASE_STAGE_TASK_NODE_TYPE,
            version: '1.0.0',
            display: { label: task.label, icon: task.icon },
          },
        })
      ),
      ...EVENTS.map((event, index) =>
        createNode({
          id: event.id,
          type: CASE_STAGE_EVENT_NODE_TYPE,
          position: { x: 96 + index * 192, y: 288 },
          data: {
            nodeType: CASE_STAGE_EVENT_NODE_TYPE,
            version: '1.0.0',
            display: { label: event.label, icon: event.icon },
          },
        })
      ),
    ],
    []
  );

  const initialEdges = useMemo<Edge[]>(
    () =>
      TASKS.slice(1).map((task, index) => ({
        id: `${TASKS[index]?.id}-${task.id}`,
        source: TASKS[index]?.id ?? '',
        sourceHandle: 'output',
        target: task.id,
        targetHandle: 'input',
      })),
    []
  );

  const { canvasProps } = useCanvasStory({ initialNodes, initialEdges });

  return <BaseCanvas {...canvasProps} mode="design" />;
};

const meta = {
  title: 'Components/CaseFlow/Stage children',
  component: BaseCanvas,
  decorators: [withCanvasProviders()],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Task and event nodes drawn inside an expanded case stage. Tasks are squares with an input and an output. Events are circles with an output only, and lead only into a stage. The host sets each label and icon through data.display.',
      },
    },
  },
} satisfies Meta<typeof BaseCanvas>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  decorators: [
    (Story) => (
      <NodeRegistryProvider manifest={manifest}>
        <Story />
      </NodeRegistryProvider>
    ),
  ],
  render: () => <StageChildrenStory />,
};
