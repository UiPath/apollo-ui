import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Connection, Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { useCallback, useMemo } from 'react';
import { NodeRegistryProvider } from '../../core';
import { createNode, useCanvasStory, withCanvasProviders } from '../../storybook-utils';
import { ensureContainersFitChildren, getContainerFitGeometry } from '../../utils/container';
import { BaseCanvas } from '../BaseCanvas';
import {
  CASE_STAGE_EVENT_NODE_TYPE,
  CASE_STAGE_TASK_NODE_TYPE,
  caseFlowManifest,
  caseManagementStageManifest,
  caseManagementTriggerManifest,
  CASE_STAGE_CONTAINER_HANDLE_IDS as IDS,
} from './case-flow.manifest';
import { validateStageConnection } from './case-stage-connection';
import {
  type CaseStageCondition,
  type CaseStageInputs,
  type CaseStageTask,
  childrenToStage,
  stageToChildren,
  wouldMixTaskRules,
} from './case-stage-projection';

const STAGE_TYPE = caseManagementStageManifest.nodeType;
const STAGE_ID = 'review';
const DELETE_KEYS = ['Backspace', 'Delete'];
const SEQUENTIAL = [{ rules: [[{ rule: 'runs-sequentially' }]] }];
const EVENT_LABELS: Record<string, string> = { 'sla-status-change': 'SLA breached' };
const ICONS: Record<string, string> = {
  rpa: 'shield-check',
  agent: 'bot',
  action: 'user-check',
  api: 'send',
};

/** The stage as a host stores it: tasks and rules in case JSON `inputs`. */
const STAGE: Node = {
  id: STAGE_ID,
  type: STAGE_TYPE,
  position: { x: 192, y: 64 },
  data: {
    display: { label: 'Review' },
    inputs: {
      tasks: [
        [
          {
            id: 'check-coverage',
            isRequired: true,
            type: 'rpa',
            displayName: 'Check coverage',
            entryConditions: SEQUENTIAL,
          },
        ],
        [
          {
            id: 'assess-damage',
            isRequired: true,
            type: 'agent',
            displayName: 'Assess damage',
            entryConditions: SEQUENTIAL,
          },
        ],
        [
          {
            id: 'approve-claim',
            isRequired: true,
            type: 'action',
            displayName: 'Approve claim',
            entryConditions: SEQUENTIAL,
          },
        ],
        [
          {
            id: 'request-documents',
            isRequired: true,
            type: 'api',
            displayName: 'Request documents',
            entryConditions: [
              {
                id: 'needs-docs',
                rules: [
                  [
                    {
                      id: 'coverage-checked',
                      rule: 'selected-tasks-completed',
                      selectedTasksIds: ['check-coverage'],
                    },
                  ],
                ],
              },
            ],
          },
        ],
      ],
      exitConditions: [
        {
          id: 'done',
          marksStageComplete: true,
          rules: [
            [
              {
                id: 'required-done',
                rule: 'required-tasks-completed',
              },
            ],
          ],
        },
        {
          id: 'escalate',
          type: 'exit-only',
          rules: [[{ id: 'sla-breached', rule: 'sla-status-change', slaId: 'review-sla' }]],
        },
      ],
    },
  },
  style: { width: 816, height: 640 },
};

const conditionText = (condition: CaseStageCondition) =>
  (condition.rules ?? [])
    .map((group) =>
      group
        .map((rule) =>
          rule.selectedTasksIds ? `${rule.rule} [${rule.selectedTasksIds.join(', ')}]` : rule.rule
        )
        .join(' and ')
    )
    .join(' or ');

/** The stage data written back by childrenToStage, in short form. */
const summarize = (inputs: CaseStageInputs) => [
  'Task sets',
  ...(inputs.tasks ?? []).map((set, i) => `  ${i + 1}. ${set.map((task) => task.id).join(', ')}`),
  '',
  `Required tasks: ${
    (inputs.tasks ?? [])
      .flat()
      .filter((task) => task.isRequired === true)
      .map((task) => task.id)
      .join(', ') || 'none'
  }`,
  '',
  'Task entry conditions',
  ...(inputs.tasks ?? [])
    .flat()
    .flatMap((task) =>
      (task.entryConditions ?? []).map((condition) => `  ${task.id}: ${conditionText(condition)}`)
    ),
  '',
  'Stage exit conditions',
  ...(inputs.exitConditions ?? []).map(
    (condition) =>
      `  ${condition.marksStageComplete ? 'Complete' : 'Exit'}: ${conditionText(condition)}`
  ),
];

// Given to both stageToChildren and childrenToStage, so the write-back knows what was drawn.
const resolveTask = (task: CaseStageTask) => ({
  type: CASE_STAGE_TASK_NODE_TYPE,
  data: {
    nodeType: CASE_STAGE_TASK_NODE_TYPE,
    version: '1.0.0',
    display: { label: task.displayName, icon: ICONS[String(task.type)] },
  },
});

const ExpandedStageStory = () => {
  const children = useMemo(
    () =>
      stageToChildren(STAGE, {
        resolveTask,
        resolveEvent: (rule) => ({
          type: CASE_STAGE_EVENT_NODE_TYPE,
          data: {
            nodeType: CASE_STAGE_EVENT_NODE_TYPE,
            version: '1.0.0',
            display: { label: EVENT_LABELS[rule.rule] ?? rule.rule, icon: 'timer' },
          },
        }),
      }),
    []
  );

  const initialNodes = useMemo<Node[]>(
    () => [
      createNode({
        id: 'trigger',
        type: caseManagementTriggerManifest.nodeType,
        position: { x: 0, y: 240 },
        data: { nodeType: caseManagementTriggerManifest.nodeType, version: '1.0.0' },
      }),
      STAGE,
      ...children.nodes,
    ],
    [children]
  );

  const initialEdges = useMemo<Edge[]>(
    () => [
      {
        id: 'trigger-review',
        source: 'trigger',
        sourceHandle: 'output',
        target: STAGE_ID,
        targetHandle: IDS.entry,
      },
      ...children.edges,
    ],
    [children]
  );

  // The projected tasks keep to the stage, so the stage grows to fit them first.
  const fittedNodes = useMemo(
    () =>
      ensureContainersFitChildren(initialNodes, {
        containerIds: [STAGE_ID],
        getContainerFitGeometry,
      }).nodes,
    [initialNodes]
  );
  const { canvasProps, nodes, edges } = useCanvasStory({ initialNodes: fittedNodes, initialEdges });
  const written = useMemo(
    () => childrenToStage(STAGE, nodes, edges, { resolveTask }),
    [nodes, edges]
  );
  const isValidConnection = useCallback(
    (connection: Edge | Connection) =>
      validateStageConnection(connection, (id) => nodes.find((node) => node.id === id), {
        edges,
        mixesRules: (added) => wouldMixTaskRules(STAGE, nodes, edges, added, { resolveTask }),
      })?.valid ?? true,
    [nodes, edges]
  );

  return (
    <div className="flex h-full w-full">
      <div className="min-w-0 flex-1">
        <BaseCanvas
          {...canvasProps}
          deleteKeyCode={DELETE_KEYS}
          isValidConnection={isValidConnection}
          mode="design"
        />
      </div>
      <pre
        data-testid="written-stage"
        className="m-0 w-96 shrink-0 overflow-auto whitespace-pre-wrap border-l border-border bg-background p-4 font-mono text-xs leading-5 text-foreground"
      >
        {['Saved stage data (childrenToStage)', '', ...summarize(written)].join('\n')}
      </pre>
    </div>
  );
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
          'A case stage drawn on ContainerNode. The tasks and their edges come from the stage data through stageToChildren: Start leads to the first task, each task to the next, and the required tasks into Complete. Complete waits for the required tasks (required-tasks-completed). All four tasks are required, but only Approve claim and Request documents get an edge, since Approve claim runs after the other two. Deleting a required edge makes that task optional. The SLA rule on Exit is drawn as an event node: move or delete its edge, or delete the node, to change the rule. Request documents has its own entry rule, drawn as an edge from Check coverage. The panel shows the stage data that childrenToStage writes back as you edit. Outer handles connect stages: entry on the left, completed and exited on the right. New connections go through validateStageConnection, so a task connects only inside its stage or to another stage, a connection that would close a loop in the stage is refused, and so is one that would give a task in the sequence its own start rule too.',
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
