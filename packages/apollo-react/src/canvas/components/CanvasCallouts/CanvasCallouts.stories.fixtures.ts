import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { createNode } from '../../storybook-utils';
import {
  stageEdge,
  stageNode,
  task,
  triggerEdge,
  triggerNode,
} from '../../storybook-utils/case-flow';
import { TaskItemTypeValues } from '../TaskIcon';

export interface CalloutDiagram {
  nodes: Node[];
  edges: Edge[];
  /** Node groups for the callouts that the story opens. */
  groups: string[][];
}

const STEPS = [
  ['Receive request', 'Trigger', 'cloud-upload'],
  ['Validate input', 'Rules', 'list-filter'],
  ['Transform data', 'Script', 'settings'],
  ['Call API', 'HTTP', 'globe'],
  ['Merge results', 'Join', 'git-merge'],
  ['Save record', 'Database', 'database'],
  ['Notify owner', 'Email', 'mail'],
] as const;
const LANES = 10;
const GAP = 240;
const LOOP_TYPE = 'uipath.control-flow.foreach';

function flowStep(id: string, x: number, y: number, seed: number): Node {
  const [label, subLabel, icon] = STEPS[seed % STEPS.length] ?? STEPS[0];
  return createNode({
    id,
    type: 'uipath.blank-node',
    position: { x, y },
    display: { label: `${label} ${seed}`, subLabel, icon },
  });
}

/** A large flow: lanes of steps with branches between them, a loop, and edges that cross. */
export function createFlowDiagram(count: number): CalloutDiagram {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const connect = (source: string, target: string, handles: Partial<Edge> = {}) =>
    edges.push({
      id: `${source}-${target}`,
      source,
      target,
      sourceHandle: 'output',
      targetHandle: 'input',
      data: {
        routing: 'waypoint',
        enableExecution: true,
        enableToolbar: false,
        enableLineJumps: true,
        ...(edges.length % 7 === 4 && { label: 'Approved' }),
      },
      ...handles,
    });

  // The loop stands apart above the lanes.
  nodes.push(
    {
      ...createNode({
        id: 'loop',
        type: LOOP_TYPE,
        position: { x: 2 * GAP, y: -320 },
        display: { label: 'For each document' },
      }),
      style: { width: 432, height: 240 },
      width: 432,
      height: 240,
    },
    { ...flowStep('loop-first', 80, 80, 2), parentId: 'loop', extent: 'parent' },
    { ...flowStep('loop-second', 256, 80, 3), parentId: 'loop', extent: 'parent' }
  );
  connect('loop', 'loop-first', { sourceHandle: 'start' });
  connect('loop-first', 'loop-second');
  connect('loop-second', 'loop', { targetHandle: 'continue' });

  const steps = count - nodes.length;
  const at = (lane: number, column: number) => `step-${lane}-${column}`;
  const exists = (lane: number, column: number) => lane < LANES && column * LANES + lane < steps;
  for (let i = 0; i < steps; i++) {
    const lane = i % LANES;
    const column = Math.floor(i / LANES);
    nodes.push(flowStep(at(lane, column), column * GAP, lane * GAP, i));
    if (exists(lane, column + 1)) connect(at(lane, column), at(lane, column + 1));
    if (column % 3 === 1 && exists(lane + 1, column + 1))
      connect(at(lane, column), at(lane + 1, column + 1));
    if (column % 6 === 1 && lane % 4 === 0 && exists(lane + 3, column + 1))
      connect(at(lane, column), at(lane + 3, column + 1));
  }

  const row = (lane: number, column: number) => [0, 1, 2].map((step) => at(lane, column + step));
  return { nodes, edges, groups: [row(1, 0), ['loop'], row(5, 1), row(8, 1), row(3, 12)] };
}

/** A case with twelve stages in two rows. */
export function createCaseDiagram(): CalloutDiagram {
  const nodes: Node[] = [triggerNode(0, 200)];
  const edges: Edge[] = [triggerEdge('stage-0')];
  for (let i = 0; i < 12; i++) {
    const id = `stage-${i}`;
    nodes.push(
      stageNode(id, `Stage ${i + 1}`, 240 + (i % 6) * 480, Math.floor(i / 6) * 640, {
        details: {
          tasks: [
            [task(`${id}-check`, 'Check documents', TaskItemTypeValues.Agent)],
            [task(`${id}-assess`, 'Assess the claim', TaskItemTypeValues.AgenticProcess)],
            [task(`${id}-approve`, 'Approve', TaskItemTypeValues.User)],
          ],
        },
      } as Parameters<typeof stageNode>[4])
    );
    if (i % 6) edges.push(stageEdge(`stage-${i - 1}`, id));
  }
  return {
    nodes,
    edges,
    groups: [['stage-0'], ['stage-2'], ['stage-7'], ['stage-4'], ['stage-10']],
  };
}
