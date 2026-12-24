import type { Meta, StoryObj } from '@storybook/react-vite';
import type { Connection, Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { useReactFlow } from '@uipath/apollo-react/canvas/xyflow/react';
import { Button } from '@uipath/apollo-wind';
import { useCallback, useMemo, useRef } from 'react';
import { NodeRegistryProvider } from '../../core';
import { createNode, useCanvasStory, withCanvasProviders } from '../../storybook-utils';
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
  type CaseStageNodeLike,
  childrenToStage,
  type ResolveStageTask,
  stageToChildren,
  wouldMixTaskRules,
} from './case-stage-projection';
import { remapStageIds } from './case-stage-remap';

const STAGE_TYPE = caseManagementStageManifest.nodeType;
const STAGE_ID = 'review';
const DELETE_KEYS = ['Backspace', 'Delete'];
const SEQUENTIAL = [{ rules: [[{ rule: 'runs-sequentially' }]] }];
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
            type: 'rpa',
            displayName: 'Check coverage',
            entryConditions: SEQUENTIAL,
          },
        ],
        [
          {
            id: 'assess-damage',
            type: 'agent',
            displayName: 'Assess damage',
            entryConditions: SEQUENTIAL,
          },
        ],
        [
          {
            id: 'approve-claim',
            type: 'action',
            displayName: 'Approve claim',
            entryConditions: SEQUENTIAL,
          },
        ],
        [
          {
            id: 'request-documents',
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
                id: 'approved',
                rule: 'selected-tasks-completed',
                selectedTasksIds: ['check-coverage', 'assess-damage', 'approve-claim'],
              },
            ],
          ],
        },
      ],
    },
  },
  style: { width: 816, height: 464 },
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
const resolveTask: ResolveStageTask = (task) => ({
  type: CASE_STAGE_TASK_NODE_TYPE,
  data: {
    nodeType: CASE_STAGE_TASK_NODE_TYPE,
    version: '1.0.0',
    display: { label: task.displayName, icon: ICONS[String(task.type)] },
  },
});

const ExpandedStageStory = () => {
  const children = useMemo(() => stageToChildren(STAGE, { resolveTask }), []);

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
      {
        ...createNode({
          id: 'sla-breached',
          type: CASE_STAGE_EVENT_NODE_TYPE,
          position: { x: 560, y: 320 },
          data: {
            nodeType: CASE_STAGE_EVENT_NODE_TYPE,
            version: '1.0.0',
            display: { label: 'SLA breached', icon: 'timer' },
          },
        }),
        parentId: STAGE_ID,
        extent: 'parent' as const,
      },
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
      {
        id: 'sla-exit',
        source: 'sla-breached',
        sourceHandle: 'output',
        target: STAGE_ID,
        targetHandle: IDS.exit,
      },
    ],
    [children]
  );

  const { canvasProps, nodes, edges } = useCanvasStory({ initialNodes, initialEdges });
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

const STAGE_GAP = 64;

/** Pastes copies of the first stage: remapStageIds gives the copy new ids, then it is projected. */
const CopyPasteStory = () => {
  const initialNodes = useMemo<Node[]>(
    () => [STAGE, ...stageToChildren(STAGE, { resolveTask }).nodes],
    []
  );
  const initialEdges = useMemo(() => stageToChildren(STAGE, { resolveTask }).edges, []);
  const { canvasProps, nodes, edges, setNodes, setEdges } = useCanvasStory({
    initialNodes,
    initialEdges,
  });
  const { fitView } = useReactFlow();
  const pastes = useRef(0);
  const stages = nodes.filter((node) => node.type === STAGE_TYPE) as Array<
    Node & CaseStageNodeLike
  >;
  const isValidConnection = useCallback(
    (connection: Edge | Connection) =>
      validateStageConnection(connection, (id) => nodes.find((node) => node.id === id), {
        edges,
        mixesRules: (added) => {
          const parentId = nodes.find((node) => node.id === added.target)?.parentId;
          const stage = stages.find((node) => node.id === parentId);
          return !!stage && wouldMixTaskRules(stage, nodes, edges, added, { resolveTask });
        },
      })?.valid ?? true,
    [nodes, edges, stages]
  );

  const paste = () => {
    const source = stages[0];
    if (!source) return;
    pastes.current += 1;
    const n = pastes.current;
    const suffix = n === 1 ? '-copy' : `-copy${n}`;
    const { inputs } = remapStageIds(childrenToStage(source, nodes, edges), {
      newId: (_kind, oldId) => `${oldId}${suffix}`,
    });
    const pasted: Node = {
      ...STAGE,
      id: `${source.id}${suffix}`,
      position: {
        x: STAGE.position.x,
        y: STAGE.position.y + n * (Number(STAGE.style?.height) + STAGE_GAP),
      },
      data: { ...STAGE.data, display: { label: `Review (copy ${n})` }, inputs },
    };
    const children = stageToChildren(pasted, { resolveTask });
    setNodes((current) => [...current, pasted, ...children.nodes]);
    setEdges((current) => [...current, ...children.edges]);
    setTimeout(() => fitView({ duration: 400, padding: 0.1 }), 200);
  };

  return (
    <div className="flex h-full w-full">
      <div className="relative min-w-0 flex-1">
        <BaseCanvas
          {...canvasProps}
          deleteKeyCode={DELETE_KEYS}
          isValidConnection={isValidConnection}
          mode="design"
        />
        <Button className="absolute left-4 top-4" data-testid="paste-stage" onClick={paste}>
          Copy and paste the stage
        </Button>
      </div>
      <pre
        data-testid="written-stage"
        className="m-0 w-96 shrink-0 overflow-auto whitespace-pre-wrap border-l border-border bg-background p-4 font-mono text-xs leading-5 text-foreground"
      >
        {stages
          .flatMap((stage) => [
            `Stage ${stage.id} (childrenToStage)`,
            '',
            ...summarize(childrenToStage(stage, nodes, edges)),
            '',
          ])
          .join('\n')}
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
          'A case stage drawn on ContainerNode. The tasks and their edges come from the stage data through stageToChildren: Start leads to the first task, each task to the next, and the selected tasks into Complete. Complete names three tasks, but only Approve claim gets an edge, since it runs after the other two. Request documents has its own entry rule, drawn as an edge from Check coverage. The panel shows the stage data that childrenToStage writes back as you edit. Outer handles connect stages: entry on the left, completed and exited on the right. New connections go through validateStageConnection, so a task connects only inside its stage or to another stage, a connection that would close a loop in the stage is refused, and so is one that would give a task in the sequence its own start rule too.',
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

export const CopyAndPaste: Story = {
  decorators: Default.decorators,
  parameters: {
    docs: {
      description: {
        story:
          'Copy and paste the stage. remapStageIds gives every task, condition and rule of the copy a new id, and the rules follow the new task ids, so the copy draws the same sequence and Complete edges. The panel lists each stage with its ids.',
      },
    },
  },
  render: () => <CopyPasteStory />,
};
