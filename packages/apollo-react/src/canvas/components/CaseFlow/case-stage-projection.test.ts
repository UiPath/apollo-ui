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
  inSequence,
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

describe('inSequence', () => {
  const own = adhocTask('x').entryConditions!;
  it('counts a condition with an empty rules list as a turn', () => {
    expect(inSequence({ id: 'e', entryConditions: [{ id: 'c', rules: [] }] })).toBe(true);
  });
  it("counts a sequence-only group beside the task's own rules", () => {
    expect(inSequence({ id: 'm', entryConditions: [...SEQ, ...own] })).toBe(true);
    expect(
      inSequence({
        id: 'g',
        entryConditions: [
          { id: 'c', rules: [[{ rule: 'runs-sequentially' }], [{ rule: 'adhoc' }]] },
        ],
      })
    ).toBe(true);
  });
  it('does not count runs-sequentially paired with another rule in one group', () => {
    expect(
      inSequence({
        id: 'p',
        entryConditions: [{ id: 'c', rules: [[{ rule: 'runs-sequentially' }, { rule: 'adhoc' }]] }],
      })
    ).toBe(false);
    expect(inSequence(adhocTask('x'))).toBe(false);
    expect(inSequence({ id: 'n' })).toBe(false);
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

  it('draws the tasks a rule names before a task without handles', () => {
    const inputs: CaseStageInputs = {
      tasks: [[seqTask('a')], [seqTask('b')]],
      exitConditions: [
        {
          id: 'c',
          marksStageComplete: true,
          rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['a', 'b'] }]],
        },
      ],
    };
    const resolveTask = (task: CaseStageTask) =>
      task.id === 'b' ? { type: 'uipath.note', taskHandles: false } : undefined;
    const { edges } = stageToChildren(stage(inputs), { resolveTask });
    expect(edges.filter((e) => e.target === 'S').map((e) => e.source)).toEqual(['a']);
  });

  it('draws each task once, and one edge for a task a rule names twice', () => {
    const inputs = {
      tasks: [[seqTask('a')], null, [seqTask('a'), { id: 'd' }]],
      exitConditions: [
        {
          id: 'c',
          type: 'exit-only',
          rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['d', 'd'] }]],
        },
      ],
    } as unknown as CaseStageInputs;
    const { nodes, edges } = stageToChildren(stage(inputs));
    expect(nodes.map((n) => n.id)).toEqual(['a', 'd']);
    expect(edges.filter((e) => e.source === 'd')).toHaveLength(1);
  });

  it('draws nothing for a stage with no inputs', () => {
    expect(stageToChildren({ id: 'S' })).toEqual({ nodes: [], edges: [] });
  });
});

describe('tasks with a sequence rule and their own rules', () => {
  it('draws them outside the sequence, as PO.Frontend runs them', () => {
    const mixed: CaseStageTask = {
      ...seqTask('b'),
      entryConditions: [...SEQ, { id: 'e', rules: [[{ id: 'r', rule: 'current-stage-entered' }]] }],
    };
    const s = stage({
      tasks: [[seqTask('a')], [mixed], [seqTask('c')]],
      exitConditions: [
        {
          id: 'x',
          marksStageComplete: true,
          rules: [
            [{ id: 'y', rule: 'selected-tasks-completed', selectedTasksIds: ['a', 'b', 'c'] }],
          ],
        },
      ],
    });
    const { edges } = stageToChildren(s);
    expect(
      edges.map((e) => `${e.source}:${e.sourceHandle}>${e.target}:${e.targetHandle}`).sort()
    ).toEqual(
      [
        `S:${IDS.start}>a:input`,
        `S:${IDS.start}>b:input`,
        'a:output>c:input',
        `b:output>S:${IDS.complete}`,
        `c:output>S:${IDS.complete}`,
      ].sort()
    );
  });

  it('does not draw a condition that starts with runs-sequentially, as PO.Frontend ignores it', () => {
    const mixed: CaseStageTask = {
      ...seqTask('b'),
      entryConditions: [
        {
          id: 'e',
          rules: [[{ rule: 'runs-sequentially' }], [{ rule: 'current-stage-entered' }]],
        },
      ],
    };
    const s = stage({ tasks: [[seqTask('a')], [mixed], [seqTask('c')]] });
    expect(edgeKeys(stageToChildren(s).edges)).toEqual(
      [`S:${IDS.start}>a:input`, 'a:output>c:input'].sort()
    );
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

  it('draws a task whose condition has a skip expression beside a group without one', () => {
    // Chained conditions in PO.Frontend still skip it on the expression.
    const b: CaseStageTask = {
      id: 'b',
      entryConditions: [
        {
          rules: [
            [{ rule: 'runs-sequentially' }],
            [{ rule: 'runs-sequentially', conditionExpression: '=js:x' }],
          ],
        },
      ],
    };
    const s = stage({ ...CHAIN.data?.inputs, tasks: [[seqTask('a')], [b], [seqTask('c')]] });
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
  const projected = stageToChildren(ENTRY);

  it('draws selected-tasks, task-exited and stage-entered rules as edges into the task', () => {
    expect(hasEntryRules(ENTRY.data!.inputs!.tasks![2]![0]!)).toBe(true);
    expect(into(projected.edges, 'x')).toEqual(['b:selected-tasks-completed']);
    expect(into(projected.edges, 'y')).toEqual(['S:current-stage-entered']);
    expect(into(projected.edges, 'z')).toEqual(['x:task-exited']);
  });
});
