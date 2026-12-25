import type { Edge } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import {
  CASE_STAGE_TASK_NODE_TYPE,
  CASE_STAGE_CONTAINER_HANDLE_IDS as IDS,
} from './case-flow.manifest';
import {
  type CaseStageInputs,
  type CaseStageNodeLike,
  type CaseStageRule,
  type CaseStageTask,
  hasEntryRules,
  isSequentialTask,
  stageSequenceEdgeId,
  stageStartEdgeId,
  stageToChildren,
} from './case-stage-projection';

const SEQ = [{ id: 'seq', rules: [[{ rule: 'runs-sequentially' }]] }];
const seqTask = (id: string): CaseStageTask => ({
  id,
  displayName: id.toUpperCase(),
  entryConditions: SEQ,
});
const adhocTask = (id: string): CaseStageTask => ({
  id,
  displayName: id.toUpperCase(),
  entryConditions: [{ id: `adhoc-${id}`, rules: [[{ rule: 'adhoc' }]] }],
});

const stage = (inputs: CaseStageInputs): CaseStageNodeLike => ({ id: 'S', data: { inputs } });

const STAGE = stage({
  stageType: 'primary',
  tasks: [[seqTask('a'), adhocTask('x')], [seqTask('b'), seqTask('c')], [seqTask('d')]],
  exitConditions: [
    {
      id: 'c1',
      marksStageComplete: true,
      rules: [[{ id: 'r1', rule: 'selected-tasks-completed', selectedTasksIds: ['d'] }]],
    },
    {
      id: 'c2',
      type: 'exit-only',
      rules: [
        [{ id: 'r2', rule: 'selected-tasks-completed', selectedTasksIds: ['b', 'x'] }],
        [{ id: 'r3', rule: 'sla-status-change', slaId: 'sla1' }],
      ],
    },
  ],
});

const ids = (items: { id: string }[]) => items.map((item) => item.id).sort();
const edgeKeys = (edges: Edge[]) =>
  edges.map((e) => `${e.source}:${e.sourceHandle}>${e.target}:${e.targetHandle}`).sort();

describe('isSequentialTask', () => {
  it('needs every entry condition to hold only runs-sequentially rules', () => {
    expect(isSequentialTask(seqTask('a'))).toBe(true);
    expect(isSequentialTask(adhocTask('x'))).toBe(false);
    expect(isSequentialTask({ id: 'n' })).toBe(false);
    expect(
      isSequentialTask({ id: 'm', entryConditions: [...SEQ, ...adhocTask('x').entryConditions!] })
    ).toBe(false);
  });
});

describe('stageToChildren', () => {
  const { nodes, edges } = stageToChildren(STAGE);

  it('draws every task as a child of the stage, id = task id', () => {
    expect(ids(nodes)).toEqual(['a', 'b', 'c', 'd', 'x']);
    for (const node of nodes) {
      expect(node.parentId).toBe('S');
      expect(node.type).toBe(CASE_STAGE_TASK_NODE_TYPE);
    }
    expect(nodes.find((n) => n.id === 'b')?.data).toMatchObject({ display: { label: 'B' } });
  });

  it('lays out sequential sets as columns and other tasks in a row below', () => {
    const at = (id: string) => nodes.find((n) => n.id === id)?.position;
    expect(at('b')?.x).toBe(at('c')?.x);
    expect(at('a')!.x).toBeLessThan(at('b')!.x);
    expect(at('b')!.x).toBeLessThan(at('d')!.x);
    expect(at('x')!.y).toBeGreaterThan(at('c')!.y);
  });

  it('draws Start to the first set, each set to the next, and selected tasks to Complete or Exit', () => {
    expect(edgeKeys(edges)).toEqual(
      [
        `S:${IDS.start}>a:input`,
        'a:output>b:input',
        'a:output>c:input',
        'b:output>d:input',
        'c:output>d:input',
        `d:output>S:${IDS.complete}`,
        `b:output>S:${IDS.exit}`,
        `x:output>S:${IDS.exit}`,
      ].sort()
    );
    expect(edges.map((e) => e.id)).toContain(stageStartEdgeId('S', 'a'));
    expect(edges.map((e) => e.id)).toContain(stageSequenceEdgeId('a', 'b'));
  });

  it('lets the host pick the node for a task', () => {
    const resolved = stageToChildren(STAGE, {
      resolveTask: (task) =>
        task.id === 'b' ? { type: 'uipath.agent', data: { label: 'agent' } } : undefined,
    }).nodes;
    expect(resolved.find((n) => n.id === 'b')).toMatchObject({
      type: 'uipath.agent',
      data: { label: 'agent' },
    });
    expect(resolved.find((n) => n.id === 'a')?.type).toBe(CASE_STAGE_TASK_NODE_TYPE);
  });

  it('draws no edges at a host node without task handles', () => {
    const resolveTask = (task: CaseStageTask) =>
      task.id === 'b' ? { type: 'uipath.note', taskHandles: false } : undefined;
    const { edges } = stageToChildren(STAGE, { resolveTask });
    expect(edges.filter((e) => e.source === 'b' || e.target === 'b')).toEqual([]);
    expect(edges.length).toBeGreaterThan(0);
  });

  it('draws nothing for a stage with no inputs', () => {
    expect(stageToChildren({ id: 'S' })).toEqual({ nodes: [], edges: [] });
  });
});

describe('implied rule tasks', () => {
  const skippable = (id: string): CaseStageTask => ({
    id,
    displayName: id.toUpperCase(),
    entryConditions: [{ rules: [[{ rule: 'runs-sequentially', conditionExpression: '=js:x' }]] }],
  });
  const CHAIN = stage({
    tasks: [[seqTask('a')], [seqTask('b'), seqTask('p')], [seqTask('c')], [adhocTask('x')]],
    exitConditions: [
      {
        id: 'c1',
        marksStageComplete: true,
        rules: [
          [
            {
              id: 'r1',
              rule: 'selected-tasks-completed',
              selectedTasksIds: ['a', 'b', 'c', 'x', 'gone'],
            },
          ],
        ],
      },
    ],
  });
  const ruleEdgeSources = (edges: Edge[]) =>
    edges
      .filter((e) => e.target === 'S')
      .map((e) => e.source)
      .sort();

  it('draws only the tasks no later task of the rule implies', () => {
    expect(ruleEdgeSources(stageToChildren(CHAIN).edges)).toEqual(['c', 'x']);
  });

  it('draws a task that can be skipped', () => {
    const s = stage({
      ...CHAIN.data?.inputs,
      tasks: [[seqTask('a')], [skippable('b')], [seqTask('c')]],
    });
    expect(ruleEdgeSources(stageToChildren(s).edges)).toEqual(['b', 'c']);
  });
});

describe('task entry rules', () => {
  const ruled = (id: string, rules: CaseStageRule[][]): CaseStageTask => ({
    id,
    displayName: id.toUpperCase(),
    entryConditions: [{ id: `e-${id}`, rules }],
  });
  const ENTRY = stage({
    tasks: [
      [seqTask('a')],
      [seqTask('b')],
      [
        ruled('x', [
          [{ id: 'rx', rule: 'selected-tasks-completed', selectedTasksIds: ['a', 'b'] }],
          [{ id: 'ry', rule: 'wait-for-connector' }],
        ]),
        ruled('y', [[{ id: 'rs', rule: 'current-stage-entered' }]]),
        ruled('z', [[{ id: 'rt', rule: 'task-exited', selectedTasksIds: ['x'] }]]),
      ],
    ],
  });
  const into = (edges: Edge[], target: string) =>
    edges
      .filter((e) => e.target === target)
      .map((e) => `${e.source}:${(e.data as { rule?: string } | undefined)?.rule}`)
      .sort();
  const _byId = (inputs: CaseStageInputs, id: string) =>
    inputs.tasks?.flat().find((t) => t.id === id);
  const projected = stageToChildren(ENTRY);

  it('draws selected-tasks, task-exited and stage-entered rules as edges into the task', () => {
    expect(hasEntryRules(ENTRY.data!.inputs!.tasks![2]![0]!)).toBe(true);
    expect(into(projected.edges, 'x')).toEqual(['b:selected-tasks-completed']);
    expect(into(projected.edges, 'y')).toEqual(['S:current-stage-entered']);
    expect(into(projected.edges, 'z')).toEqual(['x:task-exited']);
  });
});
