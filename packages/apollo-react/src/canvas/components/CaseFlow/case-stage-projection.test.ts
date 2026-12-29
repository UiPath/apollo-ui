import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import {
  CASE_STAGE_EVENT_NODE_TYPE,
  CASE_STAGE_TASK_NODE_TYPE,
  CASE_STAGE_CONTAINER_HANDLE_IDS as IDS,
} from './case-flow.manifest';
import {
  type CaseStageInputs,
  type CaseStageNodeLike,
  type CaseStageRule,
  type CaseStageTask,
  type ChildrenToStageOptions,
  childrenToStage,
  hasEntryRules,
  inSequence,
  isSequentialTask,
  mixesTaskRules,
  stageEventNodeId,
  stageSequenceEdgeId,
  stageStartEdgeId,
  stageToChildren,
  wouldMixTaskRules,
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
const ev = (owner: string, key: unknown[]) => stageEventNodeId(owner, JSON.stringify(key));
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
    const taskNodes = nodes.filter((n) => n.type === CASE_STAGE_TASK_NODE_TYPE);
    expect(ids(taskNodes)).toEqual(['a', 'b', 'c', 'd', 'x']);
    for (const node of taskNodes) {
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
        `${ev('x', ['adhoc-x', [0, 0]])}:output>x:input`,
        `${ev('S', ['c2', 'r3'])}:output>S:${IDS.exit}`,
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

  it('keeps a task without handles in its rule when a later task leaves it', () => {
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
      task.id === 'a' ? { type: 'uipath.note', taskHandles: false } : undefined;
    const { nodes, edges } = stageToChildren(stage(inputs), { resolveTask });
    const withoutB = edges.filter((e) => !(e.source === 'b' && e.target === 'S'));
    expect(childrenToStage(stage(inputs), nodes, withoutB, { resolveTask }).exitConditions).toEqual(
      [
        {
          id: 'c',
          marksStageComplete: true,
          rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
        },
      ]
    );
  });

  it('keeps a rule that names tasks before a task without handles', () => {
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
    const { nodes, edges } = stageToChildren(stage(inputs), { resolveTask });
    expect(childrenToStage(stage(inputs), nodes, edges, { resolveTask })).toEqual(inputs);
    const withoutA = edges.filter((e) => !(e.source === 'a' && e.target === 'S'));
    expect(childrenToStage(stage(inputs), nodes, withoutA, { resolveTask }).exitConditions).toEqual(
      [
        {
          id: 'c',
          marksStageComplete: true,
          rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['b'] }]],
        },
      ]
    );
  });

  it('draws no edges at a host node without task handles, and keeps its rules on save', () => {
    const resolveTask = (task: CaseStageTask) =>
      task.id === 'b' ? { type: 'uipath.note', taskHandles: false } : undefined;
    const { nodes, edges } = stageToChildren(STAGE, { resolveTask });
    expect(edges.filter((e) => e.source === 'b' || e.target === 'b')).toEqual([]);
    expect(edges.length).toBeGreaterThan(0);
    expect(childrenToStage(STAGE, nodes, edges, { resolveTask })).toEqual(STAGE.data?.inputs);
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

describe('childrenToStage', () => {
  const projected = stageToChildren(STAGE);
  const write = (nodes: Node[], edges: Edge[], options: ChildrenToStageOptions = {}) =>
    childrenToStage(STAGE, nodes, edges, {
      generateId: (prefix: string, taken: ReadonlySet<string>) => {
        let n = 1;
        while (taken.has(`${prefix}${n}`)) n++;
        return `${prefix}${n}`;
      },
      ...options,
    });

  it('keeps the last sequential task in its set when its sequence edge is deleted', () => {
    const s = stage({ tasks: [[seqTask('a')], [seqTask('b')]] });
    const { nodes, edges } = stageToChildren(s);
    const inputs = childrenToStage(
      s,
      nodes,
      edges.filter((e) => e.target !== 'b')
    );
    expect(inputs.tasks).toEqual([[seqTask('a')], [{ id: 'b', displayName: 'B' }]]);
  });

  it('adds no tasks field to a stage stored without one', () => {
    expect(childrenToStage({ id: 'S' }, [], [])).toEqual({});
  });

  it('round-trips the projection unchanged', () => {
    expect(write(projected.nodes, projected.edges)).toEqual(STAGE.data?.inputs);
  });

  it('ignores nodes and edges outside the stage', () => {
    const other: Node = { id: 'o', position: { x: 0, y: 0 }, data: {} };
    const outside: Edge = { id: 'e', source: 'o', target: 'S', targetHandle: IDS.entry };
    expect(write([...projected.nodes, other], [...projected.edges, outside])).toEqual(
      STAGE.data?.inputs
    );
  });

  it('writes a renamed task back as its displayName', () => {
    const nodes = projected.nodes.map((n) =>
      n.id === 'a' ? { ...n, data: { ...n.data, display: { label: 'Renamed' } } } : n
    );
    expect(write(nodes, projected.edges).tasks?.[0]?.[0]).toMatchObject({
      id: 'a',
      displayName: 'Renamed',
    });
  });

  it('keeps the name when a host resolver drew its own label', () => {
    const resolveTask = (task: CaseStageTask) => ({
      type: 'host.rpa',
      data: { display: { label: `RPA: ${task.displayName}` } },
    });
    const drawn = stageToChildren(STAGE, { resolveTask });
    expect(write(drawn.nodes, drawn.edges, { resolveTask })).toEqual(STAGE.data?.inputs);
  });

  it('reads a renamed task through taskName when the host drew its own label', () => {
    const resolveTask = (task: CaseStageTask) => ({
      type: 'host.rpa',
      data: { display: { label: `RPA: ${task.displayName}` } },
    });
    const taskName = (node: Node) =>
      String((node.data as { display: { label: string } }).display.label).replace(/^RPA: /, '');
    const drawn = stageToChildren(STAGE, { resolveTask });
    const nodes = drawn.nodes.map((n) =>
      n.id === 'a' ? { ...n, data: { display: { label: 'RPA: Renamed' } } } : n
    );
    const added: Node = {
      id: 'n',
      parentId: 'S',
      position: { x: 0, y: 0 },
      data: { display: { label: 'RPA: Pay' } },
    };
    const result = write([...nodes, added], drawn.edges, { resolveTask, taskName });
    expect(result.tasks?.[0]?.[0]).toMatchObject({ id: 'a', displayName: 'Renamed' });
    expect(result.tasks?.flat()).toContainEqual({ id: 'n', displayName: 'Pay' });
  });

  it('adds no stage, trigger or sticky note child as a task', () => {
    const child = (id: string, type: string, category?: string): Node => ({
      id,
      type,
      parentId: 'S',
      position: { x: 0, y: 0 },
      data: { category },
    });
    const nodes = [
      ...projected.nodes,
      child('inner', 'uipath.case.stage'),
      child('timer', 'uipath.timer-trigger'),
      child('sched', 'host.schedule', 'trigger'),
      { ...child('top', 'host.cron'), category: 'trigger' } as Node,
      child('note', 'stickyNote'),
    ];
    expect(write(nodes, projected.edges)).toEqual(STAGE.data?.inputs);
  });

  it('removes a deleted task from the sets and from exit rules', () => {
    const nodes = projected.nodes.filter((n) => n.id !== 'b');
    const edges = projected.edges.filter((e) => e.source !== 'b' && e.target !== 'b');
    const result = write(nodes, edges);
    expect(result.tasks?.flat().map((t) => t.id)).not.toContain('b');
    expect(result.exitConditions?.[1]?.rules?.[0]?.[0]?.selectedTasksIds).toEqual(['x']);
  });

  it('adds a new child node as a task', () => {
    const node: Node = {
      id: 'n',
      parentId: 'S',
      position: { x: 0, y: 0 },
      data: { display: { label: 'New' } },
    };
    const result = write([...projected.nodes, node], projected.edges);
    expect(result.tasks?.flat()).toContainEqual({ id: 'n', displayName: 'New' });
  });

  it('uses createTask for a new child node', () => {
    const node: Node = { id: 'n', parentId: 'S', position: { x: 0, y: 0 }, data: {} };
    const result = write([...projected.nodes, node], projected.edges, {
      createTask: (n: Node) => ({ id: n.id, type: 'agent', isRequired: true }),
    });
    expect(result.tasks?.flat()).toContainEqual({ id: 'n', type: 'agent', isRequired: true });
  });

  it('makes a task sequential when an edge leads into it, after its source', () => {
    const n: Node = { id: 'n', parentId: 'S', position: { x: 0, y: 0 }, data: {} };
    const edge: Edge = { id: 'new', source: 'd', target: 'n', sourceHandle: 'output' };
    const result = write([...projected.nodes, n], [...projected.edges, edge]);
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([
      ['a', 'x'],
      ['b', 'c'],
      ['d'],
      ['n'],
    ]);
    expect(isSequentialTask(result.tasks?.[3]?.[0] as CaseStageTask)).toBe(true);
  });

  it('drops runs-sequentially from a task left with no edge into it', () => {
    const edges = projected.edges.filter((e) => e.target !== 'd');
    const result = write(projected.nodes, edges);
    const d = result.tasks?.flat().find((t) => t.id === 'd');
    expect(d?.entryConditions).toBeUndefined();
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([
      ['a', 'x'],
      ['b', 'c'],
      ['d'],
    ]);
  });

  it('keeps the stored grouping of the tasks that remain', () => {
    const s = stage({ tasks: [[seqTask('a'), adhocTask('x')], [seqTask('b')]] });
    const { nodes, edges } = stageToChildren(s);
    const result = childrenToStage(
      s,
      nodes.filter((n) => n.id !== 'b'),
      edges.filter((e) => e.target !== 'b')
    );
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([['a', 'x']]);
  });

  it('leaves event children out of the tasks', () => {
    const event: Node = {
      id: 'sla',
      type: CASE_STAGE_EVENT_NODE_TYPE,
      parentId: 'S',
      position: { x: 0, y: 0 },
      data: {},
    };
    const toExit: Edge = { id: 'ev', source: 'sla', target: 'S', targetHandle: IDS.exit };
    expect(write([...projected.nodes, event], [...projected.edges, toExit])).toEqual(
      STAGE.data?.inputs
    );
  });

  it('adds no exitConditions to a stage that had none', () => {
    const s = stage({ tasks: [[seqTask('a')], [seqTask('b')]] });
    const { nodes, edges } = stageToChildren(s);
    const result = childrenToStage(
      s,
      nodes.filter((n) => n.id !== 'b'),
      edges
    );
    expect(result).not.toHaveProperty('exitConditions');
  });

  it('orders sets by the longest path from Start', () => {
    // Start -> a -> b -> c, plus a -> c: c runs after b.
    const s = stage({ tasks: [[seqTask('a')], [seqTask('b'), seqTask('c')]] });
    const { nodes, edges } = stageToChildren(s);
    const extra: Edge[] = [{ id: 'bc', source: 'b', target: 'c' }];
    const result = childrenToStage(s, nodes, [...edges, ...extra]);
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([['a'], ['b'], ['c']]);
  });

  it('removes a task from its rule when its Complete or Exit edge is deleted', () => {
    const edges = projected.edges.filter((e) => !(e.source === 'x' && e.targetHandle === IDS.exit));
    const result = write(projected.nodes, edges);
    expect(result.exitConditions?.[1]?.rules).toEqual([
      [{ id: 'r2', rule: 'selected-tasks-completed', selectedTasksIds: ['b'] }],
      [{ id: 'r3', rule: 'sla-status-change', slaId: 'sla1' }],
    ]);
  });

  it('drops an emptied rule, then an emptied condition', () => {
    const edges = projected.edges.filter((e) => e.targetHandle !== IDS.complete);
    const result = write(projected.nodes, edges);
    expect(result.exitConditions?.map((c) => c.id)).toEqual(['c2']);
  });

  it('adds a new condition for a new Complete or Exit edge', () => {
    const added: Edge[] = [
      { id: 'n1', source: 'a', sourceHandle: 'output', target: 'S', targetHandle: IDS.complete },
      { id: 'n2', source: 'c', sourceHandle: 'output', target: 'S', targetHandle: IDS.exit },
    ];
    const result = write(projected.nodes, [...projected.edges, ...added]);
    expect(result.exitConditions?.slice(2)).toEqual([
      {
        id: 'c3',
        marksStageComplete: true,
        rules: [[{ id: 'r4', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
      },
      {
        id: 'c4',
        type: 'exit-only',
        rules: [[{ id: 'r5', rule: 'selected-tasks-completed', selectedTasksIds: ['c'] }]],
      },
    ]);
  });

  it('treats a rule edge moved to the other handle as removed and added', () => {
    const edges = projected.edges.map((e) =>
      e.source === 'd' && e.targetHandle === IDS.complete ? { ...e, targetHandle: IDS.exit } : e
    );
    const result = write(projected.nodes, edges);
    expect(result.exitConditions?.map((c) => c.id)).toEqual(['c2', 'c3']);
    expect(result.exitConditions?.[1]).toMatchObject({
      type: 'exit-only',
      rules: [[{ rule: 'selected-tasks-completed', selectedTasksIds: ['d'] }]],
    });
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
  const write = (s: CaseStageNodeLike, nodes: Node[], edges: Edge[]) =>
    childrenToStage(s, nodes, edges);
  const members = (inputs: CaseStageInputs) =>
    inputs.exitConditions?.[0]?.rules?.[0]?.[0]?.selectedTasksIds;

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

  it('round-trips with the implied tasks kept in the rule', () => {
    const { nodes, edges } = stageToChildren(CHAIN);
    expect(write(CHAIN, nodes, edges)).toEqual(CHAIN.data?.inputs);
  });

  it('keeps implied tasks when the sequence changes', () => {
    const { nodes, edges } = stageToChildren(CHAIN);
    const result = write(
      CHAIN,
      nodes,
      edges.filter((e) => e.id !== stageSequenceEdgeId('b', 'c'))
    );
    expect(members(result)).toEqual(['a', 'b', 'c', 'x', 'gone']);
  });

  it('drops the tasks an edge alone implied when the edge is deleted', () => {
    const { nodes, edges } = stageToChildren(CHAIN);
    const result = write(
      CHAIN,
      nodes,
      edges.filter((e) => !(e.source === 'c' && e.target === 'S'))
    );
    expect(members(result)).toEqual(['x', 'gone']);
  });

  it('keeps an implied task that a remaining task still implies', () => {
    const s = stage({
      tasks: [[seqTask('a')], [seqTask('b'), seqTask('c')]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [
            [{ id: 'r1', rule: 'selected-tasks-completed', selectedTasksIds: ['a', 'b', 'c'] }],
          ],
        },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    expect(ruleEdgeSources(edges)).toEqual(['b', 'c']);
    const result = write(
      s,
      nodes,
      edges.filter((e) => !(e.source === 'c' && e.target === 'S'))
    );
    expect(members(result)).toEqual(['a', 'b']);
  });

  it('leaves the implied tasks of a deleted task in the rule', () => {
    const { nodes, edges } = stageToChildren(CHAIN);
    const result = write(
      CHAIN,
      nodes.filter((n) => n.id !== 'c'),
      edges.filter((e) => e.source !== 'c' && e.target !== 'c')
    );
    expect(members(result)).toEqual(['a', 'b', 'x', 'gone']);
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
  const generateId = (prefix: string, taken: ReadonlySet<string>) => {
    let n = 1;
    while (taken.has(`${prefix}${n}`)) n++;
    return `${prefix}${n}`;
  };
  const write = (nodes: Node[], edges: Edge[]) =>
    childrenToStage(ENTRY, nodes, edges, { generateId });
  const into = (edges: Edge[], target: string) =>
    edges
      .filter((e) => e.target === target)
      .map((e) => `${e.source}:${(e.data as { rule?: string } | undefined)?.rule}`)
      .sort();
  const byId = (inputs: CaseStageInputs, id: string) =>
    inputs.tasks?.flat().find((t) => t.id === id);
  const projected = stageToChildren(ENTRY);

  it('draws selected-tasks, task-exited and stage-entered rules as edges into the task', () => {
    expect(hasEntryRules(ENTRY.data!.inputs!.tasks![2]![0]!)).toBe(true);
    expect(into(projected.edges, 'x')).toEqual([
      'b:selected-tasks-completed',
      `${ev('x', ['e-x', 'ry'])}:wait-for-connector`,
    ]);
    expect(into(projected.edges, 'y')).toEqual(['S:current-stage-entered']);
    expect(into(projected.edges, 'z')).toEqual(['x:task-exited']);
  });

  it('round-trips unchanged', () => {
    expect(write(projected.nodes, projected.edges)).toEqual(ENTRY.data?.inputs);
  });

  it('adds a task edge to a task with entry rules as a new condition, keeping its rules', () => {
    const edge: Edge = { id: 'n', source: 'y', target: 'x', sourceHandle: 'output' };
    const x = byId(write(projected.nodes, [...projected.edges, edge]), 'x');
    expect(x?.entryConditions).toEqual([
      ...(byId(ENTRY.data!.inputs!, 'x')?.entryConditions ?? []),
      {
        id: 'c1',
        rules: [[{ id: 'r1', rule: 'selected-tasks-completed', selectedTasksIds: ['y'] }]],
      },
    ]);
  });

  it('adds a Start edge as current-stage-entered', () => {
    const edge: Edge = { id: 'n', source: 'S', sourceHandle: IDS.start, target: 'z' };
    const z = byId(write(projected.nodes, [...projected.edges, edge]), 'z');
    expect(z?.entryConditions?.[1]).toEqual({
      id: 'c1',
      rules: [[{ id: 'r1', rule: 'current-stage-entered' }]],
    });
  });

  it('removes a rule edge from its rule, keeping the other rules', () => {
    const edges = projected.edges.filter((e) => !(e.source === 'b' && e.target === 'x'));
    const x = byId(write(projected.nodes, edges), 'x');
    expect(x?.entryConditions).toEqual([
      { id: 'e-x', rules: [[{ id: 'ry', rule: 'wait-for-connector' }]] },
    ]);
  });

  it('drops a removed stage-entered rule', () => {
    const edges = projected.edges.filter((e) => e.target !== 'y');
    expect(byId(write(projected.nodes, edges), 'y')?.entryConditions).toBeUndefined();
  });

  it('finds an edge that would give a sequential task an entry rule too', () => {
    const { nodes, edges } = projected;
    const mixes = (source: string, target: string, sourceHandle = 'output') =>
      wouldMixTaskRules(ENTRY, nodes, edges, {
        source,
        sourceHandle,
        target,
        targetHandle: 'input',
      });
    // x starts on its own rules, so x → b would be a rule on b, which is in the sequence.
    expect(mixes('x', 'b')).toBe(true);
    expect(mixes('z', 'a')).toBe(true);
    // Into a task with only entry rules, or along the sequence, nothing mixes.
    expect(mixes('a', 'x')).toBe(false);
    expect(mixes('y', 'x')).toBe(false);
    expect(mixes('S', 'b', IDS.start)).toBe(false);
  });

  it('finds an edge that would give a new task both a sequence edge and a rule edge', () => {
    const n: Node = {
      id: 'n',
      type: CASE_STAGE_TASK_NODE_TYPE,
      parentId: 'S',
      position: { x: 0, y: 0 },
      data: {},
    };
    const nodes = [...projected.nodes, n];
    const link = (source: string) => ({
      source,
      sourceHandle: 'output',
      target: 'n',
      targetHandle: 'input',
    });
    // Before n is saved, a → n puts it in the sequence and x → n gives it x's rule: either
    // order mixes them.
    expect(
      wouldMixTaskRules(ENTRY, nodes, [...projected.edges, { id: 'an', ...link('a') }], link('x'))
    ).toBe(true);
    expect(
      wouldMixTaskRules(ENTRY, nodes, [...projected.edges, { id: 'xn', ...link('x') }], link('a'))
    ).toBe(true);
    expect(wouldMixTaskRules(ENTRY, nodes, projected.edges, link('x'))).toBe(false);
    expect(wouldMixTaskRules(ENTRY, nodes, projected.edges, link('a'))).toBe(false);
  });

  it('takes a task out of the sequence when its turn edge goes and a rule edge comes in one save', () => {
    const inputs: CaseStageInputs = {
      tasks: [[seqTask('x'), ruled('y', [[{ id: 'ry', rule: 'current-stage-entered' }]])]],
    };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const kept = edges.filter((e) => e.target !== 'x');
    const yx = { source: 'y', sourceHandle: 'output', target: 'x', targetHandle: 'input' };
    expect(wouldMixTaskRules(stage(inputs), nodes, kept, yx)).toBe(false);
    const result = childrenToStage(stage(inputs), nodes, [...kept, { id: 'yx', ...yx }], {
      generateId,
    });
    expect(byId(result, 'x')?.entryConditions).toEqual([
      {
        id: 'c1',
        rules: [[{ id: 'r1', rule: 'selected-tasks-completed', selectedTasksIds: ['y'] }]],
      },
    ]);
  });

  it('draws a stored task with both rules outside the sequence, and round-trips', () => {
    const mixed = stage({
      tasks: [
        [seqTask('a')],
        [
          {
            ...seqTask('b'),
            entryConditions: [
              ...SEQ,
              {
                id: 'e',
                rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['x'] }]],
              },
            ],
          },
        ],
        [seqTask('c')],
        [adhocTask('x')],
      ],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [[{ id: 'r1', rule: 'selected-tasks-completed', selectedTasksIds: ['a', 'c'] }]],
        },
      ],
    });
    const { nodes, edges } = stageToChildren(mixed);
    expect(mixesTaskRules(mixed.data!.inputs!.tasks![1]![0]!)).toBe(true);
    // As PO.Frontend runs it: b starts on its own rule, and c does not wait for it.
    expect(into(edges, 'b')).toEqual(['x:selected-tasks-completed']);
    expect(into(edges, 'c')).toEqual(['a:undefined']);
    // A stored mix is kept; only a task an edge newly mixes is refused.
    expect(
      wouldMixTaskRules(mixed, nodes, edges, {
        source: 'S',
        sourceHandle: IDS.start,
        target: 'c',
        targetHandle: 'input',
      })
    ).toBe(false);
    // a runs before c, so only c leads into Complete.
    expect(
      edges
        .filter((e) => e.target === 'S')
        .map((e) => e.source)
        .sort()
    ).toEqual(['c']);
    expect(childrenToStage(mixed, nodes, edges)).toEqual(mixed.data?.inputs);
  });

  it('removes a deleted task from the rules that name it', () => {
    const result = write(
      projected.nodes.filter((n) => n.id !== 'x'),
      projected.edges.filter((e) => e.source !== 'x' && e.target !== 'x')
    );
    expect(byId(result, 'z')?.entryConditions).toBeUndefined();
  });
});

describe('sequence edge edits', () => {
  const S2 = stage({ tasks: [[seqTask('a')], [seqTask('b')]] });
  const sets = (inputs: CaseStageInputs) => inputs.tasks?.map((set) => set.map((t) => t.id));

  it('keeps a task with a sequence edge out in the sequence when its Start edge is deleted', () => {
    const { nodes, edges } = stageToChildren(S2);
    const result = childrenToStage(
      S2,
      nodes,
      edges.filter((e) => e.source !== 'S')
    );
    expect(result).toEqual(S2.data?.inputs);
    expect(sets(result)).toEqual([['a'], ['b']]);
  });

  it('chains new tasks joined by an edge', () => {
    const empty = stage({ tasks: [] });
    const n = (id: string): Node => ({ id, parentId: 'S', position: { x: 0, y: 0 }, data: {} });
    const result = childrenToStage(
      empty,
      [n('x'), n('y')],
      [{ id: 'e', source: 'x', sourceHandle: 'output', target: 'y', targetHandle: 'input' }]
    );
    expect(sets(result)).toEqual([['x'], ['y']]);
    expect(result.tasks?.flat().every(isSequentialTask)).toBe(true);
  });

  it('writes a rule edge moved to another task as removed and added', () => {
    const s = stage({
      tasks: [[seqTask('a')], [adhocTask('x'), adhocTask('y')]],
      exitConditions: [],
    });
    const withRule = stage({
      ...s.data?.inputs,
      tasks: [
        [seqTask('a')],
        [
          {
            ...adhocTask('x'),
            entryConditions: [
              {
                id: 'e',
                rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
              },
            ],
          },
          adhocTask('y'),
        ],
      ],
    });
    const { nodes, edges } = stageToChildren(withRule);
    const moved = edges.map((e) => (e.target === 'x' ? { ...e, target: 'y' } : e));
    const result = childrenToStage(withRule, nodes, moved, {
      generateId: (prefix) => `${prefix}9`,
    });
    const byId = (id: string) => result.tasks?.flat().find((t) => t.id === id);
    expect(byId('x')?.entryConditions).toBeUndefined();
    expect(byId('y')?.entryConditions?.at(-1)).toEqual({
      id: 'c9',
      rules: [[{ id: 'r9', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
    });
  });
});

describe('deleted tasks', () => {
  it('leaves every rule that names a deleted task, drawn or not', () => {
    const s = stage({
      tasks: [[seqTask('a')], [seqTask('b')]],
      exitConditions: [
        {
          id: 'c1',
          type: 'exit-only',
          rules: [[{ id: 'r1', rule: 'task-exited', selectedTasksIds: ['a', 'b'] }]],
        },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const result = childrenToStage(
      s,
      nodes.filter((n) => n.id !== 'a'),
      edges.filter((e) => e.source !== 'a' && e.target !== 'a')
    );
    expect(result.exitConditions).toEqual([
      {
        id: 'c1',
        type: 'exit-only',
        rules: [[{ id: 'r1', rule: 'task-exited', selectedTasksIds: ['b'] }]],
      },
    ]);
  });
});

describe('rule edge identity', () => {
  const generateId = (prefix: string, taken: ReadonlySet<string>) => {
    let n = 1;
    while (taken.has(`${prefix}${n}`)) n++;
    return `${prefix}${n}`;
  };
  const write = (s: CaseStageNodeLike, nodes: Node[], edges: Edge[]) =>
    childrenToStage(s, nodes, edges, { generateId });
  const task = (id: string, ...entryConditions: CaseStageTask['entryConditions'] & object) => ({
    id,
    displayName: id.toUpperCase(),
    entryConditions,
  });
  const byId = (inputs: CaseStageInputs, id: string) =>
    inputs.tasks?.flat().find((t) => t.id === id);

  it('draws every task of a task-exited rule and keeps the others when one edge goes', () => {
    const rule = { id: 'rt', rule: 'task-exited', selectedTasksIds: ['a', 'b'] };
    const s = stage({
      tasks: [[seqTask('a')], [seqTask('b')], [task('x', { id: 'e-x', rules: [[rule]] })]],
    });
    const { nodes, edges } = stageToChildren(s);
    expect(
      edges
        .filter((e) => e.target === 'x')
        .map((e) => e.source)
        .sort()
    ).toEqual(['a', 'b']);
    const result = write(
      s,
      nodes,
      edges.filter((e) => !(e.source === 'b' && e.target === 'x'))
    );
    expect(byId(result, 'x')?.entryConditions).toEqual([
      { id: 'e-x', rules: [[{ ...rule, selectedTasksIds: ['a'] }]] },
    ]);
  });

  it('gives a stored condition id and a condition index different edge ids', () => {
    const rule = { rule: 'selected-tasks-completed', selectedTasksIds: ['a'] };
    const s = stage({
      tasks: [[seqTask('a')]],
      exitConditions: [
        { id: '1', marksStageComplete: true, rules: [[rule]] },
        { type: 'exit-only', rules: [[rule]] },
      ],
    });
    const ruleIds = stageToChildren(s)
      .edges.filter((e) => e.target === 'S')
      .map((e) => e.id);
    expect(new Set(ruleIds).size).toBe(2);
  });

  it('keeps the tasks after a cycle after it', () => {
    const s = stage({ tasks: [['a', 'b', 'c', 'd'].map(seqTask)] });
    const { nodes } = stageToChildren(s);
    const edge = (source: string, target: string): Edge => ({
      id: `${source}-${target}`,
      source,
      sourceHandle: source === 'S' ? IDS.start : 'output',
      target,
      targetHandle: 'input',
    });
    const result = write(s, nodes, [
      edge('S', 'a'),
      edge('a', 'b'),
      edge('b', 'c'),
      edge('c', 'b'),
      edge('c', 'd'),
    ]);
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([['a'], ['b', 'c'], ['d']]);
  });

  it('reads an edge that carries its rule as that rule after a reconnect changes its id', () => {
    const selected = {
      id: 'e',
      rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
    };
    const s = stage({
      tasks: [[seqTask('a')], [seqTask('b')], [task('m', ...SEQ, selected)]],
    });
    const { nodes, edges } = stageToChildren(s);
    const reconnected = edges.map((e) =>
      e.source === 'a' && e.target === 'm' ? { ...e, id: 'xy', source: 'b' } : e
    );
    const result = write(s, nodes, reconnected);
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([['a'], ['b'], ['m']]);
    expect(byId(result, 'm')?.entryConditions).toEqual([
      ...SEQ,
      {
        id: 'c1',
        rules: [[{ id: 'r1', rule: 'selected-tasks-completed', selectedTasksIds: ['b'] }]],
      },
    ]);
  });

  it('keeps task-exited when a task-exited edge is reconnected to another task', () => {
    const s = stage({
      tasks: [
        [adhocTask('x'), adhocTask('y')],
        [
          task('z', {
            id: 'e-z',
            rules: [[{ id: 'rt', rule: 'task-exited', selectedTasksIds: ['x'] }]],
          }),
        ],
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const reconnected = edges.map((e) => (e.target === 'z' ? { ...e, id: 'xy', source: 'y' } : e));
    expect(byId(write(s, nodes, reconnected), 'z')?.entryConditions).toEqual([
      { id: 'c1', rules: [[{ id: 'r1', rule: 'task-exited', selectedTasksIds: ['y'] }]] },
    ]);
  });

  it('keeps the rule kind when a reconnect replaces another rule at its connection', () => {
    const s = stage({
      tasks: [
        [adhocTask('x'), adhocTask('y')],
        [
          task(
            'z',
            {
              id: 'e-exited',
              rules: [[{ id: 'r-exited', rule: 'task-exited', selectedTasksIds: ['x'] }]],
            },
            {
              id: 'e-completed',
              rules: [
                [{ id: 'r-done', rule: 'selected-tasks-completed', selectedTasksIds: ['y'] }],
              ],
            }
          ),
        ],
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const reconnected = edges
      .filter((e) => !(e.source === 'y' && e.target === 'z'))
      .map((e) => (e.target === 'z' ? { ...e, id: 'xy', source: 'y' } : e));
    expect(byId(write(s, nodes, reconnected), 'z')?.entryConditions).toEqual([
      { id: 'c1', rules: [[{ id: 'r1', rule: 'task-exited', selectedTasksIds: ['y'] }]] },
    ]);
  });

  it('keeps a cycle that Start leads into in the first set', () => {
    const s = stage({ tasks: [['a', 'b', 'c', 'd'].map(seqTask)] });
    const edge = (source: string, target: string): Edge => ({
      id: `${source}-${target}`,
      source,
      sourceHandle: source === 'S' ? IDS.start : 'output',
      target,
      targetHandle: 'input',
    });
    const result = write(s, stageToChildren(s).nodes, [
      edge('S', 'a'),
      edge('a', 'b'),
      edge('b', 'a'),
      edge('S', 'c'),
      edge('c', 'd'),
    ]);
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([['a', 'b', 'c'], ['d']]);
  });

  it('keeps a rule a plain canvas edge stands for when saved again', () => {
    const s = stage({
      tasks: [
        [adhocTask('x')],
        [
          task('z', {
            id: 'e-z',
            rules: [[{ id: 'rt', rule: 'task-exited', selectedTasksIds: ['x'] }]],
          }),
        ],
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const plain = edges.map((e) =>
      e.target === 'z'
        ? { id: 'xy', source: 'x', sourceHandle: 'output', target: 'z', targetHandle: 'input' }
        : e
    );
    expect(write(s, nodes, plain)).toEqual(s.data?.inputs);
  });

  it('puts a cycle that nothing leads into after the other sets', () => {
    const s = stage({ tasks: [['a', 'b', 'x', 'y'].map(seqTask)] });
    const edge = (source: string, target: string): Edge => ({
      id: `${source}-${target}`,
      source,
      sourceHandle: source === 'S' ? IDS.start : 'output',
      target,
      targetHandle: 'input',
    });
    const result = write(s, stageToChildren(s).nodes, [
      edge('S', 'a'),
      edge('a', 'b'),
      edge('x', 'y'),
      edge('y', 'x'),
    ]);
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([['a'], ['b'], ['x', 'y']]);
  });

  it('writes nothing new on a second save of an edge the canvas drew', () => {
    const { nodes, edges } = stageToChildren(STAGE);
    const drawn: Edge[] = [
      { id: 'xy-1', source: 'a', sourceHandle: 'output', target: 'S', targetHandle: IDS.complete },
      { id: 'xy-2', source: 'c', sourceHandle: 'output', target: 'x', targetHandle: 'input' },
    ];
    const first = write(STAGE, nodes, [...edges, ...drawn]);
    const saved = { ...STAGE, data: { inputs: first } };
    expect(write(saved, nodes, [...edges, ...drawn])).toEqual(first);
  });

  it('keeps the tasks a deleted task implied when another edge of the rule also goes', () => {
    const s = stage({
      tasks: [[seqTask('a')], [seqTask('b')], [seqTask('c')], [adhocTask('x')]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [
            [
              {
                id: 'r1',
                rule: 'selected-tasks-completed',
                selectedTasksIds: ['a', 'b', 'c', 'x'],
              },
            ],
          ],
        },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const result = write(
      s,
      nodes.filter((n) => n.id !== 'c'),
      edges.filter((e) => e.source !== 'c' && e.target !== 'c' && e.source !== 'x')
    );
    expect(result.exitConditions?.[0]?.rules?.[0]?.[0]?.selectedTasksIds).toEqual(['a', 'b']);
  });
});

describe('saves that keep the drawn rules', () => {
  const SEQ_ONLY = [{ rules: [[{ rule: 'runs-sequentially' }]] }];
  const sq = (id: string): CaseStageTask => ({ id, entryConditions: SEQ_ONLY });
  const newNode = (id: string) =>
    ({ id, position: { x: 0, y: 0 }, parentId: 'S', data: {} }) as Node;
  const plain = (source: string, target: string, targetHandle = 'input'): Edge => ({
    id: `${source}-${target}`,
    source,
    sourceHandle: 'output',
    target,
    targetHandle,
  });
  const noIds = (value: unknown) => JSON.stringify(value).replace(/"[cr][A-Za-z0-9]{8}"/g, '"#"');

  it('adds no condition when a kept canvas edge names a task its rule already holds', () => {
    const inputs: CaseStageInputs = {
      tasks: [[sq('a')], [sq('b'), sq('c')]],
      exitConditions: [
        {
          id: 'done',
          marksStageComplete: true,
          rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['b', 'c'] }]],
        },
      ],
    };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const canvas = [...edges, plain('b', 'c')];
    const first = childrenToStage(stage(inputs), nodes, canvas);
    const second = childrenToStage(stage(first), nodes, canvas);

    expect(second.exitConditions).toEqual(inputs.exitConditions);
    expect(second.tasks?.map((set) => set.map((task) => task.id))).toEqual([['a'], ['b'], ['c']]);
  });

  it('closes up the sequence round a deleted task', () => {
    const four: CaseStageInputs = { tasks: ['a', 'b', 'c', 'd'].map((id) => [sq(id)]) };
    const drawn = stageToChildren(stage(four));
    const without = (id: string) => ({
      nodes: drawn.nodes.filter((node) => node.id !== id),
      edges: drawn.edges.filter((edge) => edge.source !== id && edge.target !== id),
    });
    const b = without('b');
    // a keeps its turn: the close-up links it to c, so it is no dead end.
    expect(childrenToStage(stage(four), b.nodes, b.edges).tasks).toEqual([
      [sq('a')],
      [sq('c')],
      [sq('d')],
    ]);

    const d = without('d');
    expect(childrenToStage(stage(four), d.nodes, d.edges).tasks).toEqual([
      [sq('a')],
      [sq('b')],
      [sq('c')],
    ]);
  });

  it('closes up the sequence round two deleted tasks in a row, and at the start', () => {
    const four: CaseStageInputs = { tasks: ['a', 'b', 'c', 'd'].map((id) => [sq(id)]) };
    const { nodes, edges } = stageToChildren(stage(four));
    const gone = new Set(['a', 'b']);
    const result = childrenToStage(
      stage(four),
      nodes.filter((node) => !gone.has(node.id)),
      edges.filter((edge) => !gone.has(edge.source) && !gone.has(edge.target))
    );
    expect(result.tasks).toEqual([[sq('c')], [sq('d')]]);
  });

  it('gives the same rules for x → n1 → n2 in one save as edge by edge', () => {
    const inputs: CaseStageInputs = { tasks: [[adhocTask('x')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const canvasNodes = [...nodes, newNode('n1'), newNode('n2')];
    const together = childrenToStage(stage(inputs), canvasNodes, [
      ...edges,
      plain('x', 'n1'),
      plain('n1', 'n2'),
    ]);
    const first = childrenToStage(stage(inputs), canvasNodes, [...edges, plain('x', 'n1')]);
    const second = childrenToStage(stage(first), canvasNodes, [
      ...stageToChildren(stage(first)).edges,
      plain('n1', 'n2'),
    ]);

    expect(noIds(together)).toEqual(noIds(second));
    expect(together.tasks?.flat().find((task) => task.id === 'n1')?.entryConditions).toEqual([
      {
        id: expect.any(String),
        rules: [
          [{ id: expect.any(String), rule: 'selected-tasks-completed', selectedTasksIds: ['x'] }],
        ],
      },
    ]);
  });

  it('keeps a task with no name unnamed', () => {
    const inputs: CaseStageInputs = { tasks: [[{ id: 'a' }]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    expect(childrenToStage(stage(inputs), nodes, edges).tasks).toEqual([[{ id: 'a' }]]);
  });

  it('draws no edge for a condition that starts with its turn, as PO.Frontend ignores it, and keeps it on save', () => {
    const mixed: CaseStageTask = {
      id: 'b',
      entryConditions: [
        {
          id: 'm',
          rules: [
            [{ rule: 'runs-sequentially' }],
            [{ id: 'q', rule: 'selected-tasks-completed', selectedTasksIds: ['x'] }],
          ],
        },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[sq('a')], [{ id: 'x' }], [mixed]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    expect(edgeKeys(edges)).toEqual([`S:${IDS.start}>a:input`]);
    expect(childrenToStage(stage(inputs), nodes, edges)).toEqual(inputs);
  });

  it('lets a task whose edges to the next set were deleted stop holding that set back', () => {
    const inputs: CaseStageInputs = { tasks: [[sq('b'), sq('c')], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter((edge) => edge.source !== 'c' || edge.target !== 'd')
    );

    expect(result.tasks).toEqual([
      [
        sq('b'),
        {
          id: 'c',
          entryConditions: [
            {
              id: expect.any(String),
              rules: [[{ id: expect.any(String), rule: 'current-stage-entered' }]],
            },
          ],
        },
      ],
      [sq('d')],
    ]);
    // Saving the drawn result again changes nothing.
    const again = stageToChildren(stage(result));
    expect(childrenToStage(stage(result), again.nodes, again.edges)).toEqual(result);
  });

  it('keeps a task in its rule when the canvas kept its edge and the edge implying it went', () => {
    const inputs: CaseStageInputs = {
      tasks: [[sq('a')], [sq('b')]],
      exitConditions: [
        {
          id: 'done',
          marksStageComplete: true,
          rules: [
            [
              { id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['a', 'b'] },
              { id: 'sla', rule: 'sla-status-change', slaId: 's' },
            ],
          ],
        },
      ],
    };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const canvas = [
      ...edges.filter((edge) => edge.source !== 'b' || edge.target !== 'S'),
      plain('a', 'S', IDS.complete),
    ];
    expect(childrenToStage(stage(inputs), nodes, canvas).exitConditions).toEqual([
      {
        id: 'done',
        marksStageComplete: true,
        rules: [
          [
            { id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] },
            { id: 'sla', rule: 'sla-status-change', slaId: 's' },
          ],
        ],
      },
    ]);
  });

  it('keeps a reordered task in the sequence', () => {
    const inputs: CaseStageInputs = { tasks: ['a', 'b', 'c'].map((id) => [sq(id)]) };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const canvas = [
      ...edges.filter((edge) => edge.target !== 'b' && edge.source !== 'b'),
      plain('a', 'c'),
      plain('c', 'b'),
    ];
    expect(childrenToStage(stage(inputs), nodes, canvas).tasks).toEqual([
      [sq('a')],
      [sq('c')],
      [sq('b')],
    ]);
  });

  it('keeps a task that can be skipped in the sequence', () => {
    const skippable: CaseStageTask = {
      id: 'c',
      entryConditions: [
        { rules: [[{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }]] },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[sq('b'), skippable], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter((edge) => edge.source !== 'c' || edge.target !== 'd')
    );
    expect(result.tasks).toEqual(inputs.tasks);
  });

  it('keeps the condition and rule fields of a cut-off task', () => {
    const named: CaseStageTask = {
      id: 'c',
      entryConditions: [
        {
          id: 'k',
          displayName: 'Its turn',
          rules: [[{ id: 'q', rule: 'runs-sequentially', meta: 1 }]],
        },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[sq('b')], [named, sq('e')], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter((edge) => edge.source !== 'c' || edge.target !== 'd')
    );
    expect(result.tasks?.flat().find((task) => task.id === 'c')?.entryConditions).toEqual([
      {
        id: 'k',
        displayName: 'Its turn',
        rules: [[{ id: 'q', rule: 'selected-tasks-completed', selectedTasksIds: ['b'], meta: 1 }]],
      },
    ]);
  });

  it('closes up round a deleted parallel task when the next task kept a stored edge', () => {
    const inputs: CaseStageInputs = { tasks: [[sq('a')], [sq('b1'), sq('b2')], [sq('c')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes.filter((node) => node.id !== 'b1'),
      edges.filter(
        (edge) =>
          edge.source !== 'b1' &&
          edge.target !== 'b1' &&
          !(edge.source === 'a' && edge.target === 'b2')
      )
    );
    expect(result.tasks?.flat().find((task) => task.id === 'a')).toEqual(sq('a'));
    const setOf = (id: string) =>
      result.tasks?.findIndex((set) => set.some((task) => task.id === id)) ?? -1;
    expect(setOf('a')).toBeLessThan(setOf('c'));
  });

  it('closes up round a deleted task and adds a new edge drawn beside a kept one', () => {
    const inputs: CaseStageInputs = {
      tasks: [[sq('a')], [sq('b'), sq('x')], [sq('c')]],
    };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes.filter((node) => node.id !== 'b'),
      edges.filter((edge) => edge.source !== 'b' && edge.target !== 'b')
    );
    const setOf = (id: string) =>
      result.tasks?.findIndex((set) => set.some((task) => task.id === id)) ?? -1;
    expect(setOf('a')).toBeLessThan(setOf('c'));
    expect(setOf('x')).toBeLessThan(setOf('c'));
  });

  it('undoes a deleted edge out of a task that can be skipped, not turns it round', () => {
    const skippable: CaseStageTask = {
      id: 'b',
      entryConditions: [
        { rules: [[{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }]] },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[sq('a')], [skippable], [sq('c')], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter((edge) => edge.source !== 'b' || edge.target !== 'c')
    );
    expect(result.tasks).toEqual(inputs.tasks);
  });

  it('drops an empty group beside a cut-off turn', () => {
    const odd: CaseStageTask = {
      id: 'c',
      entryConditions: [{ rules: [[{ rule: 'runs-sequentially' }], []] }],
    };
    const inputs: CaseStageInputs = { tasks: [[sq('b'), odd], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter((edge) => edge.source !== 'c' || edge.target !== 'd')
    );
    expect(result.tasks?.[0]?.[1]?.entryConditions?.[0]?.rules).toEqual([
      [{ id: expect.any(String), rule: 'current-stage-entered' }],
    ]);
  });

  it('keeps a kept edge in every rule that names it', () => {
    const both = { rule: 'selected-tasks-completed', selectedTasksIds: ['x', 't'] };
    const inputs: CaseStageInputs = {
      tasks: [[sq('x')], [sq('t')]],
      exitConditions: [
        {
          id: 'one',
          marksStageComplete: true,
          rules: [
            [
              { id: 'r1', ...both },
              { id: 'sla', rule: 'sla-status-change', slaId: 's' },
            ],
          ],
        },
        { id: 'two', marksStageComplete: true, rules: [[{ id: 'r2', ...both }]] },
      ],
    };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const canvas = [
      ...edges.filter((edge) => !(edge.source === 't' && edge.target === 'S')),
      plain('x', 'S', IDS.complete),
    ];
    const only = { rule: 'selected-tasks-completed', selectedTasksIds: ['x'] };
    expect(childrenToStage(stage(inputs), nodes, canvas).exitConditions).toEqual([
      {
        id: 'one',
        marksStageComplete: true,
        rules: [
          [
            { id: 'r1', ...only },
            { id: 'sla', rule: 'sla-status-change', slaId: 's' },
          ],
        ],
      },
      { id: 'two', marksStageComplete: true, rules: [[{ id: 'r2', ...only }]] },
    ]);
  });

  it('keeps a Start edge drawn into the next task of a task that can be skipped', () => {
    const skippable: CaseStageTask = {
      id: 's',
      entryConditions: [
        { rules: [[{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }]] },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[skippable], [sq('b')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(stage(inputs), nodes, [
      ...edges.filter((edge) => edge.source !== 's' || edge.target !== 'b'),
      { id: 'sb', source: 'S', sourceHandle: IDS.start, target: 'b', targetHandle: 'input' },
    ]);
    expect(result.tasks).toEqual([[skippable, sq('b')]]);
  });

  it('closes up for the rest of a set when a new edge redraws one of its links', () => {
    const inputs: CaseStageInputs = { tasks: [[sq('a'), sq('e')], [sq('b')], [sq('c')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes.filter((node) => node.id !== 'b'),
      [...edges.filter((edge) => edge.source !== 'b' && edge.target !== 'b'), plain('a', 'c')]
    );
    expect(result.tasks).toEqual([[sq('a'), sq('e')], [sq('c')]]);
  });

  it('keeps a task moved behind a new task in the sequence', () => {
    const inputs: CaseStageInputs = { tasks: ['a', 'b', 'c'].map((id) => [sq(id)]) };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      [...nodes, newNode('d')],
      [
        ...edges.filter((edge) => edge.source !== 'b' && edge.target !== 'b'),
        plain('a', 'c'),
        plain('c', 'd'),
        plain('d', 'b'),
      ]
    );
    expect(result.tasks?.map((set) => set.map((task) => task.id))).toEqual([
      ['a'],
      ['c'],
      ['d'],
      ['b'],
    ]);
    expect(result.tasks?.[3]?.[0]).toEqual(sq('b'));
  });

  it('undoes a deleted edge out of a task that can be skipped beside a deleted task', () => {
    const skippable: CaseStageTask = {
      id: 'x',
      entryConditions: [
        { rules: [[{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }]] },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[skippable, sq('d')], [sq('t')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes.filter((node) => node.id !== 'd'),
      edges.filter((edge) => edge.source !== 'd' && edge.target !== 'd' && edge.source !== 'x')
    );
    expect(result.tasks).toEqual([[skippable], [sq('t')]]);
  });

  it('keeps a task whose only turn can be skipped in the sequence beside another entry rule', () => {
    const skippable: CaseStageTask = {
      id: 'c',
      entryConditions: [
        { rules: [[{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }]] },
        { rules: [[{ rule: 'selected-tasks-completed', selectedTasksIds: ['b'] }]] },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[sq('b'), skippable], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter((edge) => edge.source !== 'c' || edge.target !== 'd')
    );
    expect(result.tasks?.flat().find((task) => task.id === 'c')?.entryConditions).toEqual(
      skippable.entryConditions
    );
  });

  it('keeps a task drawn after a sibling in the sequence', () => {
    const inputs: CaseStageInputs = { tasks: [[sq('a')], [sq('b'), sq('c')], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(stage(inputs), nodes, [
      ...edges.filter((edge) => edge.source !== 'b' || edge.target !== 'd'),
      plain('c', 'b'),
    ]);
    expect(result.tasks).toEqual([[sq('a')], [sq('c')], [sq('d'), sq('b')]]);
  });

  it('does not chain a task that can be skipped back when it was moved', () => {
    const skippable: CaseStageTask = {
      id: 'c',
      entryConditions: [
        { rules: [[{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }]] },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[sq('a')], [sq('b'), skippable], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(stage(inputs), nodes, [
      ...edges.filter((edge) => edge.source !== 'c' && edge.target !== 'c'),
      plain('b', 'c'),
    ]);
    expect(result.tasks).toEqual([[sq('a')], [sq('b')], [sq('d'), skippable]]);
  });

  it('does not cut off a task after a predecessor that can be skipped', () => {
    const skippable: CaseStageTask = {
      id: 'a',
      entryConditions: [
        { rules: [[{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }]] },
      ],
    };
    const inputs: CaseStageInputs = {
      tasks: [[sq('x'), skippable], [sq('b')], [sq('c')], [sq('d')]],
    };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter(
        (edge) =>
          !(edge.source === 'a' && edge.target === 'b') &&
          !(edge.source === 'b' && edge.target === 'c')
      )
    );
    expect(result.tasks).toEqual(inputs.tasks);
  });

  it('does not cut off a task whose drawn predecessor can be skipped', () => {
    const skippable: CaseStageTask = {
      id: 'a',
      entryConditions: [
        { rules: [[{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }]] },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[skippable], [sq('b'), sq('y')], [sq('c')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter((edge) => !(edge.source === 'b' && edge.target === 'c'))
    );
    expect(result.tasks).toEqual(inputs.tasks);
  });

  it('cuts off a task that always runs in one of its turns', () => {
    const either: CaseStageTask = {
      id: 'c',
      entryConditions: [
        {
          rules: [
            [{ rule: 'runs-sequentially', conditionExpression: 'vars.x' }],
            [{ rule: 'runs-sequentially' }],
          ],
        },
      ],
    };
    const inputs: CaseStageInputs = { tasks: [[sq('b'), either], [sq('d')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes,
      edges.filter((edge) => edge.source !== 'c' || edge.target !== 'd')
    );
    expect(result.tasks?.[0]?.[1]?.entryConditions).toEqual([
      {
        id: expect.any(String),
        rules: [[{ id: expect.any(String), rule: 'current-stage-entered' }]],
      },
    ]);
  });

  it('cuts off a task that also gained an edge from its own set or before', () => {
    const inputs: CaseStageInputs = {
      tasks: [[sq('a')], [sq('b')], [sq('c1'), sq('c2')], [sq('d')]],
    };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(stage(inputs), nodes, [
      ...edges.filter((edge) => edge.source !== 'c1' || edge.target !== 'd'),
      plain('a', 'c1'),
    ]);
    const c1 = result.tasks?.flat().find((task) => task.id === 'c1');
    expect(c1?.entryConditions?.[0]?.rules?.[0]?.[0]).toMatchObject({
      rule: 'selected-tasks-completed',
      selectedTasksIds: expect.arrayContaining(['a', 'b']),
    });
  });

  it('closes up only through the deleted task, and not round an edge drawn in the same save', () => {
    const inputs: CaseStageInputs = { tasks: [[sq('a')], [sq('b1'), sq('b2')], [sq('c')]] };
    const { nodes, edges } = stageToChildren(stage(inputs));
    const result = childrenToStage(
      stage(inputs),
      nodes.filter((node) => node.id !== 'b1'),
      edges.filter(
        (edge) =>
          edge.source !== 'b1' &&
          edge.target !== 'b1' &&
          !(edge.source === 'b2' && edge.target === 'c')
      )
    );
    expect(result.tasks?.map((set) => set.map((task) => task.id))).toEqual([['a'], ['b2', 'c']]);

    const chain: CaseStageInputs = { tasks: ['a', 'b', 'c'].map((id) => [sq(id)]) };
    const drawn = stageToChildren(stage(chain));
    const started = childrenToStage(
      stage(chain),
      drawn.nodes.filter((node) => node.id !== 'b'),
      [
        ...drawn.edges.filter((edge) => edge.source !== 'b' && edge.target !== 'b'),
        { id: 'sc', source: 'S', sourceHandle: IDS.start, target: 'c', targetHandle: 'input' },
      ]
    );
    // a no longer holds c back: it starts with the stage, beside c.
    expect(started.tasks?.map((set) => set.map((task) => task.id))).toEqual([['a', 'c']]);
    expect(started.tasks?.[0]?.[0]?.entryConditions?.[0]?.rules).toEqual([
      [{ id: expect.any(String), rule: 'current-stage-entered' }],
    ]);
  });
});

describe('required-tasks-completed', () => {
  const req = (task: CaseStageTask): CaseStageTask => ({ ...task, isRequired: true });
  const REQ = stage({
    tasks: [[req(seqTask('a'))], [req(seqTask('b'))], [seqTask('c')], [req(adhocTask('x'))]],
    exitConditions: [
      {
        id: 'c1',
        marksStageComplete: true,
        rules: [[{ id: 'r1', rule: 'required-tasks-completed' }]],
      },
    ],
  });
  const generateId = (prefix: string, taken: ReadonlySet<string>) => {
    let n = 1;
    while (taken.has(`${prefix}${n}`)) n++;
    return `${prefix}${n}`;
  };
  const write = (s: CaseStageNodeLike, nodes: Node[], edges: Edge[]) =>
    childrenToStage(s, nodes, edges, { generateId });
  const required = (inputs: CaseStageInputs) =>
    inputs.tasks
      ?.flat()
      .filter((t) => t.isRequired === true)
      .map((t) => t.id);
  const toComplete = (edges: Edge[]) =>
    edges
      .filter((e) => e.target === 'S' && e.targetHandle === IDS.complete)
      .map((e) => `${e.source}:${(e.data as { rule?: string } | undefined)?.rule}`)
      .sort();
  const projected = stageToChildren(REQ);

  it('draws an edge from each required task that no later required task implies', () => {
    expect(toComplete(projected.edges)).toEqual([
      'b:required-tasks-completed',
      'x:required-tasks-completed',
    ]);
  });

  it('round-trips unchanged', () => {
    expect(write(REQ, projected.nodes, projected.edges)).toEqual(REQ.data?.inputs);
  });

  it('makes a task optional when its edge is deleted, keeping the rule', () => {
    const result = write(
      REQ,
      projected.nodes,
      projected.edges.filter((e) => !(e.source === 'x' && e.target === 'S'))
    );
    expect(required(result)).toEqual(['a', 'b']);
    expect(result.exitConditions).toEqual(REQ.data?.inputs?.exitConditions);
  });

  it('makes the required tasks an edge alone implied optional with it', () => {
    const result = write(
      REQ,
      projected.nodes,
      projected.edges.filter((e) => !(e.source === 'b' && e.target === 'S'))
    );
    expect(required(result)).toEqual(['x']);
  });

  it('keeps a task required while a deleted required task implied it', () => {
    const s = stage({
      tasks: [[req(seqTask('a'))], [req(seqTask('b')), req(seqTask('d'))]],
      exitConditions: REQ.data?.inputs?.exitConditions,
    });
    const drawn = stageToChildren(s);
    const result = write(
      s,
      drawn.nodes.filter((n) => n.id !== 'd'),
      drawn.edges.filter(
        (e) => e.source !== 'd' && e.target !== 'd' && !(e.source === 'b' && e.target === 'S')
      )
    );
    expect(required(result)).toEqual(['a']);
    expect(result.exitConditions).toEqual(REQ.data?.inputs?.exitConditions);
  });

  it('drops the rule once no task is required', () => {
    const result = write(
      REQ,
      projected.nodes,
      projected.edges.filter((e) => !(e.target === 'S' && e.targetHandle === IDS.complete))
    );
    expect(required(result)).toEqual([]);
    expect(result.exitConditions).toEqual([]);
  });

  it('drops the edited required rule once no task is required, keeping the others', () => {
    const s = stage({
      tasks: [[req(adhocTask('x'))]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [[{ id: 'r1', rule: 'required-tasks-completed' }]],
        },
        { id: 'c2', type: 'exit-only', rules: [[{ id: 'r2', rule: 'required-tasks-completed' }]] },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const result = write(
      s,
      nodes,
      edges.filter((e) => e.targetHandle !== IDS.complete)
    );
    expect(required(result)).toEqual([]);
    expect(result.exitConditions).toEqual([s.data?.inputs?.exitConditions?.[1]]);
  });

  it('keeps a required rule whose only removed edge came from a deleted task', () => {
    const s = stage({
      tasks: [[req(adhocTask('a'))], [req(adhocTask('x'))]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [[{ id: 'r1', rule: 'required-tasks-completed' }]],
        },
        { id: 'c2', type: 'exit-only', rules: [[{ id: 'r2', rule: 'required-tasks-completed' }]] },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const result = write(
      s,
      nodes.filter((n) => n.id !== 'a'),
      edges.filter((e) => e.source !== 'a' && !(e.source === 'x' && e.targetHandle === IDS.exit))
    );
    expect(required(result)).toEqual([]);
    expect(result.exitConditions).toEqual([s.data?.inputs?.exitConditions?.[0]]);
  });

  it('keeps a required rule of a stage that had no required task', () => {
    const s = stage({
      tasks: [[adhocTask('x')]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [[{ id: 'r1', rule: 'required-tasks-completed' }]],
        },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const edge: Edge = {
      id: 'n',
      source: 'x',
      sourceHandle: 'output',
      target: 'S',
      targetHandle: IDS.exit,
    };
    expect(write(s, nodes, [...edges, edge]).exitConditions?.[0]).toEqual(
      s.data?.inputs?.exitConditions?.[0]
    );
  });

  it('keeps the required tasks a deleted task implied', () => {
    const result = write(
      REQ,
      projected.nodes.filter((n) => n.id !== 'b'),
      projected.edges.filter((e) => e.source !== 'b' && e.target !== 'b')
    );
    expect(required(result)).toEqual(['a', 'x']);
    expect(result.exitConditions).toEqual(REQ.data?.inputs?.exitConditions);
  });

  it('keeps the rule when the only required task is deleted', () => {
    const one = stage({
      tasks: [[req(seqTask('a'))], [seqTask('b')]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [[{ id: 'r1', rule: 'required-tasks-completed' }]],
        },
      ],
    });
    const drawn = stageToChildren(one);
    const result = write(
      one,
      drawn.nodes.filter((n) => n.id !== 'a'),
      drawn.edges.filter((e) => e.source !== 'a' && e.target !== 'a')
    );
    expect(required(result)).toEqual([]);
    expect(result.exitConditions).toEqual(one.data?.inputs?.exitConditions);
  });

  it('makes the new task required when a required edge is reconnected', () => {
    const reconnected = projected.edges.map((e) =>
      e.source === 'x' && e.target === 'S' ? { ...e, id: 'xy', source: 'c' } : e
    );
    const result = write(REQ, projected.nodes, reconnected);
    expect(required(result)).toEqual(['a', 'b', 'c']);
    expect(result.exitConditions).toEqual(REQ.data?.inputs?.exitConditions);
    // A canvas that kept its edges saves the same stage again.
    expect(write(stage(result), projected.nodes, reconnected)).toEqual(result);
  });

  it('keeps the required tasks a kept, undrawn edge implies after the later edge goes', () => {
    const reconnected = projected.edges.map((e) =>
      e.source === 'x' && e.target === 'S' ? { ...e, id: 'xy', source: 'c' } : e
    );
    const first = write(REQ, projected.nodes, reconnected);
    const result = write(
      stage(first),
      projected.nodes,
      reconnected.filter((e) => !(e.source === 'c' && e.target === 'S'))
    );
    expect(required(result)).toEqual(['a', 'b']);
    expect(result.exitConditions).toEqual(first.exitConditions);
  });

  it('applies deleting one of two required edges at the same handle', () => {
    const s = stage({
      tasks: [[req(adhocTask('a'))]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [[{ id: 'r1', rule: 'required-tasks-completed' }]],
        },
        {
          id: 'c2',
          marksStageComplete: true,
          rules: [[{ id: 'r2', rule: 'required-tasks-completed' }]],
        },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const ruleEdges = edges.filter((edge) => edge.target === 'S');
    expect(ruleEdges).toHaveLength(2);
    const result = write(
      s,
      nodes,
      edges.filter((edge) => edge.id !== ruleEdges[0]?.id)
    );
    expect(required(result)).toEqual([]);
    expect(result.exitConditions).toEqual([s.data?.inputs?.exitConditions?.[1]]);
  });

  it('makes the new task required when its old task is deleted in the same save', () => {
    const reconnected = projected.edges.map((e) =>
      e.source === 'x' && e.target === 'S' ? { ...e, id: 'xy', source: 'c' } : e
    );
    const result = write(
      REQ,
      projected.nodes.filter((n) => n.id !== 'x'),
      reconnected
    );
    expect(required(result)).toEqual(['a', 'b', 'c']);
    expect(result.exitConditions).toEqual(REQ.data?.inputs?.exitConditions);
  });

  it('does not read a move to the other handle as a reconnect when an edge there went', () => {
    const s = stage({
      tasks: [[req(adhocTask('a')), req(adhocTask('b'))]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [[{ id: 'r1', rule: 'required-tasks-completed' }]],
        },
        { id: 'c2', type: 'exit-only', rules: [[{ id: 'r2', rule: 'required-tasks-completed' }]] },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    // a's Exit edge goes, and b's Complete edge moves to Exit, keeping its id.
    const edited = edges
      .filter((e) => !(e.source === 'a' && e.targetHandle === IDS.exit))
      .map((e) =>
        e.source === 'b' && e.targetHandle === IDS.complete ? { ...e, targetHandle: IDS.exit } : e
      );
    const result = write(s, nodes, edited);
    expect(required(result)).toEqual([]);
    expect(result.exitConditions?.at(-1)?.rules).toEqual([
      [{ id: expect.any(String), rule: 'selected-tasks-completed', selectedTasksIds: ['b'] }],
    ]);
  });

  it('writes a required edge moved to the other handle as a removal plus a new edge', () => {
    const s = stage({
      tasks: [[req(adhocTask('a'))]],
      exitConditions: [
        {
          id: 'c1',
          marksStageComplete: true,
          rules: [[{ id: 'r1', rule: 'required-tasks-completed' }]],
        },
        { id: 'c2', type: 'exit-only', rules: [[{ id: 'r2', rule: 'required-tasks-completed' }]] },
      ],
    });
    const { nodes, edges } = stageToChildren(s);
    const moved = edges.map((e) =>
      e.targetHandle === IDS.complete ? { ...e, targetHandle: IDS.exit } : e
    );
    const result = write(s, nodes, moved);
    expect(required(result)).toEqual([]);
    expect(result.exitConditions).toEqual([
      s.data?.inputs?.exitConditions?.[1],
      {
        id: 'c3',
        type: 'exit-only',
        rules: [[{ id: 'r3', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
      },
    ]);
    const next = stageToChildren({ ...s, data: { ...s.data, inputs: result } });
    expect(next.edges.filter((e) => e.target === 'S').map((e) => e.targetHandle)).toEqual([
      IDS.exit,
    ]);
  });

  it('writes a plain new edge as a new selected-tasks condition', () => {
    const edge: Edge = {
      id: 'n',
      source: 'c',
      sourceHandle: 'output',
      target: 'S',
      targetHandle: IDS.complete,
    };
    const result = write(REQ, projected.nodes, [...projected.edges, edge]);
    expect(required(result)).toEqual(['a', 'b', 'x']);
    expect(result.exitConditions?.at(-1)).toEqual({
      id: 'c2',
      marksStageComplete: true,
      rules: [[{ id: 'r2', rule: 'selected-tasks-completed', selectedTasksIds: ['c'] }]],
    });
  });
});

describe('event rules', () => {
  const sla = { id: 'r-sla', rule: 'sla-status-change', slaId: 'sla1' };
  const EVENTS = stage({
    tasks: [
      [seqTask('a')],
      [
        {
          id: 'x',
          displayName: 'X',
          entryConditions: [{ id: 'e-x', rules: [[{ id: 'r-api', rule: 'api-event' }]] }],
        },
      ],
    ],
    exitConditions: [
      {
        id: 'c-exit',
        type: 'exit-only',
        rules: [[{ id: 'r-a', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }], [sla]],
      },
    ],
  });
  const generateId = (prefix: string, taken: ReadonlySet<string>) => {
    let n = 1;
    while (taken.has(`${prefix}${n}`)) n++;
    return `${prefix}${n}`;
  };
  const write = (nodes: Node[], edges: Edge[]) =>
    childrenToStage(EVENTS, nodes, edges, { generateId });
  const SLA = ev('S', ['c-exit', 'r-sla']);
  const API = ev('x', ['e-x', 'r-api']);
  const projected = stageToChildren(EVENTS);
  const byId = (inputs: CaseStageInputs, id: string) =>
    inputs.tasks?.flat().find((t) => t.id === id);

  it('draws an event node with an edge into what each event rule starts', () => {
    const events = projected.nodes.filter((n) => n.type === CASE_STAGE_EVENT_NODE_TYPE);
    expect(ids(events)).toEqual([API, SLA].sort());
    expect(events.find((n) => n.id === SLA)).toMatchObject({
      parentId: 'S',
      data: { stageRule: sla, display: { label: 'sla-status-change' } },
    });
    expect(edgeKeys(projected.edges)).toEqual(
      expect.arrayContaining([`${SLA}:output>S:${IDS.exit}`, `${API}:output>x:input`])
    );
  });

  it('lets the host pick the node for an event, keeping its rule', () => {
    const { nodes } = stageToChildren(EVENTS, {
      resolveEvent: (rule) => ({ type: 'my.event', data: { label: rule.rule } }),
    });
    const node = nodes.find((n) => n.id === SLA);
    expect(node).toMatchObject({ type: 'my.event', data: { label: 'sla-status-change' } });
    expect(childrenToStage(EVENTS, nodes, projected.edges)).toEqual(EVENTS.data?.inputs);
  });

  it('round-trips unchanged', () => {
    expect(write(projected.nodes, projected.edges)).toEqual(EVENTS.data?.inputs);
  });

  it('finds an event edge that would give a sequential task an event rule too', () => {
    const into = (target: string) => ({
      source: API,
      sourceHandle: 'output',
      target,
      targetHandle: 'input',
    });
    expect(wouldMixTaskRules(EVENTS, projected.nodes, projected.edges, into('a'))).toBe(true);
  });

  it('gives event nodes ids that are safe in a CSS selector', () => {
    for (const node of projected.nodes) expect(node.id).not.toMatch(/["'[\]\\]/);
  });

  it('encodes the owner id of an event node too', () => {
    expect(stageEventNodeId(`t"'1`, 'k')).not.toMatch(/["'[\]\\]/);
  });

  it('reads a node with a stage rule as an event whatever the host isTask says', () => {
    const { nodes } = stageToChildren(EVENTS, {
      resolveEvent: (rule) => ({ type: 'my.event', data: { label: rule.rule } }),
    });
    const result = childrenToStage(EVENTS, nodes, projected.edges, {
      isTask: (n) => n.type !== CASE_STAGE_EVENT_NODE_TYPE,
    });
    expect(result).toEqual(EVENTS.data?.inputs);
  });

  it('leaves out a new event node with no rule, and its edges', () => {
    const loose = {
      id: 'E',
      parentId: 'S',
      type: CASE_STAGE_EVENT_NODE_TYPE,
      position: { x: 0, y: 0 },
      data: {},
    } as Node;
    const n = { id: 'n', parentId: 'S', position: { x: 0, y: 0 }, data: {} } as Node;
    const result = write(
      [...projected.nodes, loose, n],
      [
        ...projected.edges,
        { id: 'en', source: 'E', sourceHandle: 'output', target: 'n', targetHandle: 'input' },
        { id: 'na', source: 'n', sourceHandle: 'output', target: 'x', targetHandle: 'input' },
      ]
    );
    expect(byId(result, 'n')?.entryConditions).toBeUndefined();
  });

  it('leaves out a new generic event node when the host isTask takes every child', () => {
    const loose = {
      id: 'E',
      parentId: 'S',
      type: CASE_STAGE_EVENT_NODE_TYPE,
      position: { x: 0, y: 0 },
      data: {},
    } as Node;
    const result = childrenToStage(EVENTS, [...projected.nodes, loose], projected.edges, {
      isTask: () => true,
    });
    expect(result.tasks?.flat().some((t) => t.id === 'E')).toBe(false);
  });

  it('does not make a task required from an event edge that carries the required rule', () => {
    const edge: Edge = {
      id: 'moved',
      source: SLA,
      sourceHandle: 'output',
      target: 'S',
      targetHandle: IDS.complete,
      data: { rule: 'required-tasks-completed' },
    };
    const result = write(projected.nodes, [...projected.edges, edge]);
    expect(result.tasks?.flat().some((t) => t.isRequired === true)).toBe(false);
  });

  it('removes the rule when its edge is deleted', () => {
    const result = write(
      projected.nodes,
      projected.edges.filter((e) => e.source !== SLA)
    );
    expect(result.exitConditions).toEqual([
      {
        id: 'c-exit',
        type: 'exit-only',
        rules: [[{ id: 'r-a', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
      },
    ]);
  });

  it('removes the rule when its event node is deleted', () => {
    const result = write(
      projected.nodes.filter((n) => n.id !== API),
      projected.edges.filter((e) => e.source !== API)
    );
    expect(byId(result, 'x')?.entryConditions).toBeUndefined();
  });

  it('moves the rule to a new condition when its edge moves to Complete', () => {
    const moved = projected.edges.map((e) =>
      e.source === SLA ? { ...e, id: 'moved', targetHandle: IDS.complete } : e
    );
    const result = write(projected.nodes, moved);
    expect(result.exitConditions).toEqual([
      {
        id: 'c-exit',
        type: 'exit-only',
        rules: [[{ id: 'r-a', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
      },
      { id: 'c1', marksStageComplete: true, rules: [[{ ...sla, id: 'r1' }]] },
    ]);
  });

  it.each([
    ['task to task', API, 'n', 'input'],
    ['task to Exit', API, 'S', IDS.exit],
    ['Exit to task', SLA, 'n', 'input'],
  ])('moves an event rule from %s', (_name, source, target, targetHandle) => {
    const node: Node = { id: 'n', parentId: 'S', position: { x: 0, y: 0 }, data: {} };
    const moved = projected.edges.map((edge) =>
      edge.source === source ? { ...edge, target, targetHandle } : edge
    );
    const result = write([...projected.nodes, node], moved);
    const oldConditions =
      source === API ? byId(result, 'x')?.entryConditions : result.exitConditions;
    const oldRuleId = source === API ? 'r-api' : 'r-sla';
    expect(
      (oldConditions ?? []).flatMap((condition) => condition.rules ?? []).flat()
    ).not.toContainEqual(expect.objectContaining({ id: oldRuleId }));
    const newConditions =
      target === 'S' ? result.exitConditions : byId(result, target)?.entryConditions;
    const rule = source === API ? { rule: 'api-event' } : { rule: sla.rule, slaId: sla.slaId };
    expect(newConditions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          ...(target === 'S' ? { type: 'exit-only' } : {}),
          rules: [[expect.objectContaining(rule)]],
        }),
      ])
    );
  });

  it('ignores a rule-less node with an event-shaped id, and its edges', () => {
    const n: Node = { id: 'n', parentId: 'S', position: { x: 0, y: 0 }, data: {} };
    const loose: Node = {
      id: stageEventNodeId('S', 'new'),
      type: CASE_STAGE_EVENT_NODE_TYPE,
      parentId: 'S',
      position: { x: 0, y: 0 },
      data: {},
    };
    const next: Edge = {
      id: 'na',
      source: 'n',
      sourceHandle: 'output',
      target: 'a',
      targetHandle: 'input',
    };
    const bare: Edge = {
      id: 'en',
      source: loose.id,
      sourceHandle: 'output',
      target: 'n',
      targetHandle: 'input',
    };
    const nodes = [...projected.nodes, n];
    const edges = [...projected.edges, next];
    expect(write([...nodes, loose], [...edges, bare])).toEqual(write(nodes, edges));
  });

  it('adds a condition for a new event node that carries its rule', () => {
    const node: Node = {
      id: 'new-event',
      type: CASE_STAGE_EVENT_NODE_TYPE,
      parentId: 'S',
      position: { x: 0, y: 0 },
      data: { stageRule: { rule: 'wait-for-connector', connectorId: 'k' } },
    };
    const edge: Edge = {
      id: 'n',
      source: 'new-event',
      sourceHandle: 'output',
      target: 'a',
      targetHandle: 'input',
    };
    const result = write([...projected.nodes, node], [...projected.edges, edge]);
    expect(byId(result, 'a')?.entryConditions).toEqual([
      ...SEQ,
      { id: 'c1', rules: [[{ id: 'r1', rule: 'wait-for-connector', connectorId: 'k' }]] },
    ]);
    expect(result.tasks?.map((set) => set.map((t) => t.id))).toEqual([['a'], ['x']]);
  });

  it("reads an event node's own rule before the stored rule its id names", () => {
    const nodes = projected.nodes.map((n) =>
      n.id === SLA ? { ...n, data: { ...n.data, stageRule: { rule: 'timer', id: 't' } } } : n
    );
    const moved = projected.edges.map((e) =>
      e.source === SLA ? { ...e, id: 'moved', targetHandle: IDS.complete } : e
    );
    expect(write(nodes, moved).exitConditions?.at(-1)).toEqual({
      id: 'c1',
      marksStageComplete: true,
      rules: [[{ id: 'r1', rule: 'timer' }]],
    });
  });

  it('adds nothing for an event node without a rule', () => {
    const node: Node = {
      id: 'bare',
      type: CASE_STAGE_EVENT_NODE_TYPE,
      parentId: 'S',
      position: { x: 0, y: 0 },
      data: {},
    };
    const edge: Edge = {
      id: 'n',
      source: 'bare',
      sourceHandle: 'output',
      target: 'S',
      targetHandle: IDS.complete,
    };
    expect(write([...projected.nodes, node], [...projected.edges, edge])).toEqual(
      EVENTS.data?.inputs
    );
  });
});
