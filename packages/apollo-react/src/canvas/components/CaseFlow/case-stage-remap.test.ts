import { describe, expect, it } from 'vitest';
import type { CaseStageInputs, CaseStageTask } from './case-stage-projection';
import { stageToChildren } from './case-stage-projection';
import { remapStageIds, remapStageTasks, type StageIdKind } from './case-stage-remap';

const SEQUENTIAL = [{ rules: [[{ rule: 'runs-sequentially' }]] }];

const newIds = () => {
  const seen: Array<[StageIdKind, string]> = [];
  return {
    seen,
    newId: (kind: StageIdKind, oldId: string) => {
      seen.push([kind, oldId]);
      return `${oldId}-copy`;
    },
  };
};

const inputs = (): CaseStageInputs => ({
  tasks: [
    [{ id: 'a', displayName: 'A', entryConditions: SEQUENTIAL, elementId: 'stage-a' }],
    [
      { id: 'b', displayName: 'B', entryConditions: SEQUENTIAL },
      {
        id: 'c',
        type: 'api',
        data: { url: 'x' },
        entryConditions: [
          {
            id: 'after-d',
            displayName: 'After D',
            rules: [[{ id: 'd-done', rule: 'selected-tasks-completed', selectedTasksIds: ['d'] }]],
          },
        ],
      },
    ],
    [{ id: 'd', entryConditions: SEQUENTIAL }],
  ],
  entryConditions: [
    {
      id: 'enter',
      rules: [[{ id: 'prev', rule: 'selected-stage-completed', selectedStageId: 's0' }]],
    },
  ],
  exitConditions: [
    {
      id: 'done',
      marksStageComplete: true,
      rules: [[{ id: 'all', rule: 'selected-tasks-completed', selectedTasksIds: ['b', 'd'] }]],
    },
    { id: 'sla', rules: [[{ id: 'late', rule: 'sla-status-change', slaId: 'sla-1' }]] },
  ],
  slaRules: [{ id: 'sla-1' }],
});

describe('remapStageIds', () => {
  it('gives tasks, conditions, rules and elements new ids, and selectedTasksIds follow', () => {
    const { newId } = newIds();
    const { inputs: copy, taskIds } = remapStageIds(inputs(), { newId });

    expect(taskIds).toEqual({ a: 'a-copy', b: 'b-copy', c: 'c-copy', d: 'd-copy' });
    expect(copy.tasks?.map((set) => set.map((task) => task.id))).toEqual([
      ['a-copy'],
      ['b-copy', 'c-copy'],
      ['d-copy'],
    ]);
    expect(copy.tasks?.[0]?.[0]?.elementId).toBe('stage-a-copy');
    // c's rule names d, which comes later in the stage.
    expect(copy.tasks?.[1]?.[1]?.entryConditions).toEqual([
      {
        id: 'after-d-copy',
        displayName: 'After D',
        rules: [
          [{ id: 'd-done-copy', rule: 'selected-tasks-completed', selectedTasksIds: ['d-copy'] }],
        ],
      },
    ]);
    expect(copy.exitConditions?.[0]).toEqual({
      id: 'done-copy',
      marksStageComplete: true,
      rules: [
        [
          {
            id: 'all-copy',
            rule: 'selected-tasks-completed',
            selectedTasksIds: ['b-copy', 'd-copy'],
          },
        ],
      ],
    });
  });

  it('keeps rule settings, task data and stage references', () => {
    const { inputs: copy } = remapStageIds(inputs(), newIds());

    expect(copy.tasks?.[1]?.[1]).toMatchObject({ type: 'api', data: { url: 'x' } });
    expect(copy.tasks?.[0]?.[0]?.entryConditions).toEqual(SEQUENTIAL);
    expect(copy.entryConditions?.[0]?.rules?.[0]?.[0]).toEqual({
      id: 'prev-copy',
      rule: 'selected-stage-completed',
      selectedStageId: 's0',
    });
  });

  it('gives the stage SLAs and escalations new ids, and SLA rules follow them', () => {
    const { inputs: copy } = remapStageIds(
      {
        slaRules: [{ id: 'sla-1', escalationRule: [{ id: 'esc-1' }] }],
        exitConditions: [
          {
            id: 'late',
            rules: [
              [{ id: 'r', rule: 'sla-status-change', slaId: 'sla-1', escalationId: 'esc-1' }],
              [{ id: 'q', rule: 'sla-status-change', slaId: 'case-sla' }],
            ],
          },
        ],
      },
      newIds()
    );

    expect(copy.slaRules).toEqual([{ id: 'sla-1-copy', escalationRule: [{ id: 'esc-1-copy' }] }]);
    expect(copy.exitConditions?.[0]?.rules).toEqual([
      [
        {
          id: 'r-copy',
          rule: 'sla-status-change',
          slaId: 'sla-1-copy',
          escalationId: 'esc-1-copy',
        },
      ],
      [{ id: 'q-copy', rule: 'sla-status-change', slaId: 'case-sla' }],
    ]);
  });

  it('gives entry points new ids, outside request bodies and schemas', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [
          [
            {
              id: 'a',
              data: { entryPointId: 'ep-1', body: { entryPointId: 'ep-body' } },
            },
          ],
        ],
      },
      newIds()
    );

    expect(copy.tasks?.[0]?.[0]?.data).toEqual({
      entryPointId: 'ep-1-copy',
      body: { entryPointId: 'ep-body' },
    });
  });

  it('remaps references outside the rules, in stage-level embedded tasks too', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 'a' }]],
        slaRules: [{ id: 'sla-1' }],
        adhocOrchestrationData: { adhocConnectorTask: { entryPointId: 'ep-2', slaId: 'sla-1' } },
        milestones: [
          { id: 'm', rules: [[{ rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]] },
        ],
      },
      newIds()
    );

    expect(copy.adhocOrchestrationData).toEqual({
      adhocConnectorTask: { entryPointId: 'ep-2-copy', slaId: 'sla-1-copy' },
    });
    expect(copy.milestones).toEqual([
      {
        id: 'm-copy',
        rules: [[{ rule: 'selected-tasks-completed', selectedTasksIds: ['a-copy'] }]],
      },
    ]);
  });

  it('gives milestones and their rules new ids, and selectedMilestoneIds follow', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 'a' }]],
        milestones: [{ id: 'm1', rules: [[{ id: 'r9', rule: 'selected-tasks-completed' }]] }],
        exitConditions: [
          {
            id: 'done',
            rules: [
              [{ id: 'r', rule: 'milestones-recorded', selectedMilestoneIds: ['m1', 'other'] }],
            ],
          },
        ],
      },
      newIds()
    );
    expect(copy.milestones).toEqual([
      { id: 'm1-copy', rules: [[{ id: 'r9-copy', rule: 'selected-tasks-completed' }]] },
    ]);
    expect(copy.exitConditions?.[0]?.rules?.[0]?.[0]?.selectedMilestoneIds).toEqual([
      'm1-copy',
      'other',
    ]);
  });

  it('points element references and a referenced task at the copies', () => {
    const { inputs: copy, elementIds } = remapStageIds(
      {
        tasks: [
          [
            { id: 't1', elementId: 'Stage_1-t1', data: { binding: { elementId: 'Stage_1-t1' } } },
            {
              id: 't2',
              data: {
                context: [
                  { name: 'referencedTaskId', type: 'string', value: 't1' },
                  { name: 'referencedTaskId', type: 'string', value: 'elsewhere' },
                ],
                other: { elementId: 'Stage_1-t2' },
                output: { elementId: 't1-out' },
              },
            },
          ],
        ],
      },
      { ...newIds(), stageId: { from: 'Stage_1', to: 'Stage_2' } }
    );
    const [t1, t2] = copy.tasks?.[0] ?? [];
    expect(elementIds).toEqual({ 'Stage_1-t1': 'Stage_2-t1-copy' });
    expect(t1).toMatchObject({
      elementId: 'Stage_2-t1-copy',
      data: { binding: { elementId: 'Stage_2-t1-copy' } },
    });
    expect(t2?.elementId).toBe('Stage_2-t2-copy');
    expect(t2?.data).toEqual({
      context: [
        { name: 'referencedTaskId', type: 'string', value: 't1-copy' },
        { name: 'referencedTaskId', type: 'string', value: 'elsewhere' },
      ],
      other: { elementId: 'Stage_2-t2-copy' },
      output: { elementId: 't1-copy-out' },
    });
  });

  it('points references to the copied stage at the new stage', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [],
        exitConditions: [
          {
            id: 'x',
            exitToStageId: 'Stage_1',
            rules: [[{ id: 'r', rule: 'selected-stage-completed', selectedStageId: 'Stage_0' }]],
          },
          {
            id: 'y',
            rules: [
              [
                {
                  id: 's',
                  rule: 'selected-stage-exited',
                  selectedStageIds: ['Stage_1', 'Stage_0'],
                },
              ],
            ],
          },
        ],
      },
      { ...newIds(), stageId: { from: 'Stage_1', to: 'Stage_2' } }
    );
    expect(copy.exitConditions?.[0]).toMatchObject({
      exitToStageId: 'Stage_2',
      rules: [[{ selectedStageId: 'Stage_0' }]],
    });
    expect(copy.exitConditions?.[1]?.rules?.[0]?.[0]?.selectedStageIds).toEqual([
      'Stage_2',
      'Stage_0',
    ]);
  });

  it('gives a task with no element one in the new stage, once', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 'check-coverage' }]],
        exitConditions: [{ id: 'x', rules: [], ref: { elementId: 'review-check-coverage' } }],
      },
      { ...newIds(), stageId: { from: 'review', to: 'review-copy' } }
    );
    expect(copy.tasks?.[0]?.[0]?.elementId).toBe('review-copy-check-coverage-copy');
    expect(copy.exitConditions?.[0]?.ref).toEqual({
      elementId: 'review-copy-check-coverage-copy',
    });
  });

  it('follows what else was pasted, and drops edge ids that were not', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 'a' }]],
        entryConditions: [{ id: 'in', edgeIds: ['e1'], rules: [] }],
        exitConditions: [
          {
            id: 'x',
            exitToStageId: 'B',
            edgeIds: ['e2', 'e3'],
            rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['b1'] }]],
          },
        ],
      },
      { ...newIds(), copiedIds: { B: 'B2', b1: 'b1-2', e2: 'e2-2' } }
    );
    expect(copy.entryConditions?.[0]).toEqual({ id: 'in-copy', rules: [] });
    expect(copy.exitConditions?.[0]).toMatchObject({
      exitToStageId: 'B2',
      edgeIds: ['e2-2'],
      rules: [[{ selectedTasksIds: ['b1-2'] }]],
    });
  });

  it('keeps the stage references of tasks pasted into another stage', () => {
    const { tasks } = remapStageTasks(
      [
        [
          {
            id: 't',
            entryConditions: [
              {
                id: 'c',
                rules: [[{ id: 'r', rule: 'selected-stage-completed', selectedStageId: 'S1' }]],
              },
            ],
          },
        ],
      ],
      { ...newIds(), stageId: { from: 'S1', to: 'S2' }, stageTaskIds: ['t'] }
    );
    expect(tasks[0]?.[0]).toMatchObject({
      elementId: 'S2-t-copy',
      entryConditions: [{ rules: [[{ selectedStageId: 'S1' }]] }],
    });
  });

  it('keeps an element reference to what stayed in the source stage', () => {
    const { tasks } = remapStageTasks(
      [
        [
          {
            id: 't',
            elementId: 'S1-t',
            data: {
              a: { elementId: 'S1-d' },
              b: { elementId: 'S1-t' },
              c: { elementId: 'S1-t-1' },
            },
          },
        ],
      ],
      { ...newIds(), stageId: { from: 'S1', to: 'S2' }, stageTaskIds: ['t'] }
    );
    expect(tasks[0]?.[0]?.data).toEqual({
      a: { elementId: 'S1-d' },
      b: { elementId: 'S2-t-copy' },
      // Built on the copied element, as PO.Frontend reads it.
      c: { elementId: 'S2-t-copy-1' },
    });
  });

  it('points an element reference to the copied stage at the new stage', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [],
        exitConditions: [{ id: 'x', rules: [[{ id: 'r', rule: 'r', elementId: 'Stage_1' }]] }],
      },
      { ...newIds(), stageId: { from: 'Stage_1', to: 'Stage_2' } }
    );
    expect(copy.exitConditions?.[0]?.rules?.[0]?.[0]?.elementId).toBe('Stage_2');
  });

  it('follows references built on elements and tasks, of this stage or pasted with it', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 't1', elementId: 'Stage_1-t1' }]],
        exitConditions: [
          {
            id: 'x',
            rules: [],
            refs: [
              { elementId: 'Stage_1-t1-out' },
              { elementId: 'a1-out' },
              { elementId: 'review-copy-check' },
            ],
          },
        ],
      },
      { ...newIds(), stageId: { from: 'review', to: 'review-copy2' }, copiedIds: { a1: 'a1-2' } }
    );
    expect(copy.exitConditions?.[0]?.refs).toEqual([
      { elementId: 'review-copy2-t1-copy-out' },
      { elementId: 'a1-2-out' },
      { elementId: 'review-copy-check' },
    ]);
  });

  it('follows a reference that starts with a renewed element', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 't', elementId: 'Element_ab12' }]],
        exitConditions: [{ id: 'x', rules: [], ref: { elementId: 'Element_ab12-out-1' } }],
      },
      newIds()
    );
    expect(copy.exitConditions?.[0]?.ref).toEqual({ elementId: 'Element_ab12-copy-out-1' });
  });

  it('uses the longest copied stage prefix for an element reference', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 'followup-check' }]],
        exitConditions: [{ rules: [], ref: { elementId: 'review-followup-check' } }],
      },
      {
        ...newIds(),
        copiedIds: {
          review: 'review-copy',
          'review-followup': 'review-followup-copy',
          check: 'check-copy',
        },
      }
    );
    expect(copy.exitConditions?.[0]?.ref).toEqual({
      elementId: 'review-followup-copy-check-copy',
    });
  });

  it('requires the source task ids for a task paste that moves stage', () => {
    const ids = newIds();
    expect(() =>
      remapStageTasks([[{ id: 'a' }]], {
        ...ids,
        stageId: { from: 'S1', to: 'S2' },
      } as Parameters<typeof remapStageTasks>[1])
    ).toThrow('stageTaskIds is required for a task paste with stageId.');
    expect(ids.seen).toEqual([]);
  });

  it('keeps the element of a task that was not pasted when a pasted task id is its prefix', () => {
    const { tasks } = remapStageTasks(
      [
        [
          {
            id: 'a',
            entryConditions: [
              { rules: [], refs: [{ elementId: 'S-a-b' }, { elementId: 'S-a-b-out' }] },
            ],
          },
        ],
      ],
      { ...newIds(), stageId: { from: 'S', to: 'S' }, stageTaskIds: ['a', 'a-b'] }
    );
    expect(tasks[0]?.[0]?.entryConditions?.[0]).toMatchObject({
      refs: [{ elementId: 'S-a-b' }, { elementId: 'S-a-b-out' }],
    });
  });

  it('gives a task with a null element one in the new stage', () => {
    const { inputs: copy } = remapStageIds(
      { tasks: [[{ id: 't', elementId: null } as unknown as CaseStageTask]] },
      { ...newIds(), stageId: { from: 'S', to: 'S2' } }
    );
    expect(copy.tasks?.[0]?.[0]?.elementId).toBe('S2-t-copy');
  });

  it('keeps the length of a copied array with holes at its end', () => {
    const body: unknown[] = [1];
    body.length = 3;
    const { inputs: copy } = remapStageIds(
      { tasks: [[{ id: 't', data: { body } } as unknown as CaseStageTask]] },
      newIds()
    );
    const copied = (copy.tasks?.[0]?.[0] as unknown as { data: { body: unknown[] } }).data.body;
    expect(copied).not.toBe(body);
    expect(copied).toHaveLength(3);
  });

  it('keeps a task id list that two rules share shared, and maps it once', () => {
    const shared = ['a'];
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 'a' }, { id: 'a-copy' }]],
        exitConditions: [
          {
            id: 'c1',
            rules: [[{ id: 'r1', rule: 'selected-tasks-completed', selectedTasksIds: shared }]],
          },
          {
            id: 'c2',
            rules: [[{ id: 'r2', rule: 'selected-tasks-completed', selectedTasksIds: shared }]],
          },
        ],
      },
      newIds()
    );
    const lists = copy.exitConditions?.map((c) => c.rules?.[0]?.[0]?.selectedTasksIds);
    expect(lists?.[0]).toEqual(['a-copy']);
    expect(lists?.[0]).toBe(lists?.[1]);
    expect(shared).toEqual(['a']);
  });

  it('leaves a stage that is a class instance untouched', () => {
    class Inputs {
      tasks = [[{ id: 'a', entryConditions: [{ id: 'c', rules: [] }] }]];
    }
    const original = new Inputs();
    const { inputs: copy } = remapStageIds(original as unknown as CaseStageInputs, newIds());
    expect(copy.tasks?.[0]?.[0]?.id).toBe('a-copy');
    expect(original.tasks[0]?.[0]).toEqual({ id: 'a', entryConditions: [{ id: 'c', rules: [] }] });
  });

  it('keeps a stage-prefixed element reference when the new stage id is not given', () => {
    const { inputs: copy } = remapStageIds(
      {
        tasks: [[{ id: 't1' }]],
        exitConditions: [{ id: 'x', rules: [], ref: { elementId: 'review-t1' } }],
      },
      newIds()
    );
    expect(copy.exitConditions?.[0]?.ref).toEqual({ elementId: 'review-t1' });
  });

  it('keeps edge ids on a task paste, and maps milestones and SLAs of other pasted stages', () => {
    const { tasks } = remapStageTasks(
      [[{ id: 't', entryConditions: [{ id: 'c', edgeIds: ['e1'], rules: [] }] }]],
      newIds()
    );
    expect(tasks[0]?.[0]?.entryConditions?.[0]?.edgeIds).toEqual(['e1']);

    const result = remapStageIds(
      {
        tasks: [],
        milestones: [{ id: 'm', rules: [] }],
        slaRules: [{ id: 's', escalationRule: [{ id: 'e' }] }],
        exitConditions: [
          {
            id: 'x',
            rules: [
              [
                { id: 'r', rule: 'milestones-recorded', selectedMilestoneIds: ['m-B'] },
                { id: 'q', rule: 'sla-status-change', slaId: 's-B' },
              ],
            ],
          },
        ],
      },
      {
        ...newIds(),
        copiedIds: { 'm-B': 'm-B2', 's-B': 'wrong' },
        copiedSlaIds: { sla: { 's-B': 's-B2' }, escalation: { 's-B': 'e-B2' } },
      }
    );
    expect(result.inputs.exitConditions?.[0]?.rules?.[0]).toMatchObject([
      { selectedMilestoneIds: ['m-B2'] },
      { slaId: 's-B2' },
    ]);
    expect(result).toMatchObject({
      milestoneIds: { m: 'm-copy' },
      slaIds: { s: 's-copy' },
      escalationIds: { e: 'e-copy' },
    });
  });

  it('remaps stages that refer to each other in two passes', () => {
    const memo = new Map<string, string>();
    const idsFor = (stage: string) => (kind: StageIdKind, old: string) => {
      const key = `${stage}:${kind}:${old}`;
      if (!memo.has(key)) memo.set(key, `${old}-${memo.size}`);
      return memo.get(key) as string;
    };
    const a: CaseStageInputs = {
      tasks: [[{ id: 'ta' }]],
      exitConditions: [
        {
          id: 'xa',
          rules: [[{ id: 'ra', rule: 'selected-tasks-completed', selectedTasksIds: ['tb'] }]],
        },
      ],
    };
    const b: CaseStageInputs = {
      tasks: [[{ id: 'tb' }]],
      exitConditions: [
        {
          id: 'xb',
          rules: [[{ id: 'rb', rule: 'selected-tasks-completed', selectedTasksIds: ['ta'] }]],
        },
      ],
    };
    const stages = { A: a, B: b };
    const first = Object.entries(stages).map(([id, inputs]) =>
      remapStageIds(inputs, { newId: idsFor(id) })
    );
    const copiedIds = Object.assign({}, ...first.map((result) => result.taskIds));
    const [a2, b2] = Object.entries(stages).map(([id, inputs]) =>
      remapStageIds(inputs, { newId: idsFor(id), copiedIds })
    );
    expect(a2?.inputs.exitConditions?.[0]?.rules?.[0]?.[0]?.selectedTasksIds).toEqual([
      b2?.inputs.tasks?.[0]?.[0]?.id,
    ]);
    expect(b2?.inputs.exitConditions?.[0]?.rules?.[0]?.[0]?.selectedTasksIds).toEqual([
      a2?.inputs.tasks?.[0]?.[0]?.id,
    ]);
  });

  it('gives an entry point held twice one new id, and follows a task whose element was not stored', () => {
    let n = 0;
    const result = remapStageIds(
      {
        tasks: [
          [
            {
              id: 't',
              entryPointId: 'ep',
              data: { again: { entryPointId: 'ep' }, ref: { elementId: 'S1-t-out' } },
            },
          ],
        ],
      },
      {
        newId: (kind, old) => `${old}-${kind}-${++n}`,
        stageId: { from: 'S1', to: 'S2' },
        copiedIds: { S1: 'S2' },
      }
    );
    const task = result.inputs.tasks?.[0]?.[0];
    expect(task?.entryPointId).toBe(
      (task?.data as { again: { entryPointId: string } }).again.entryPointId
    );
    expect(result.entryPointIds).toEqual({ ep: task?.entryPointId });
    expect((task?.data as { ref: unknown }).ref).toEqual({ elementId: `S2-${task?.id}-out` });
    expect(task?.elementId).toBe(`S2-${task?.id}`);
  });

  it('renews connector tasks held outside the task sets', () => {
    const { inputs: copy, taskIds } = remapStageIds(
      {
        tasks: [[{ id: 'a' }]],
        adhocOrchestrationData: {
          adhocConnectorTask: {
            id: 'p1',
            elementId: 'Stage_1-p1',
            entryConditions: [{ id: 'c1', rules: [[{ id: 'r1', rule: 'adhoc' }]] }],
          },
        },
      },
      newIds()
    );
    expect(taskIds).toEqual({ a: 'a-copy', p1: 'p1-copy' });
    expect(copy.adhocOrchestrationData).toEqual({
      adhocConnectorTask: {
        id: 'p1-copy',
        elementId: 'Stage_1-p1-copy',
        entryConditions: [{ id: 'c1-copy', rules: [[{ id: 'r1-copy', rule: 'adhoc' }]] }],
      },
    });
  });

  it('maps a milestone held as a condition too by its milestone id', () => {
    const shared = { id: 'm1', rules: [] };
    const { inputs: copy } = remapStageIds(
      {
        tasks: [],
        milestones: [shared],
        exitConditions: [
          shared,
          {
            id: 'x',
            rules: [[{ id: 'r', rule: 'milestones-recorded', selectedMilestoneIds: ['m1'] }]],
          },
        ],
      },
      newIds()
    );
    expect(copy.exitConditions?.[1]?.rules?.[0]?.[0]?.selectedMilestoneIds).toEqual(['m1-copy']);
  });

  it('copies a stage held in a Proxy, such as an Immer draft', () => {
    const draft = new Proxy({ tasks: [[{ id: 'a' }]] } as CaseStageInputs, {
      get: (target, key) => Reflect.get(target, key),
    });

    expect(remapStageIds(draft, newIds()).inputs).toEqual({ tasks: [[{ id: 'a-copy' }]] });
  });

  it('copies a stage that refers to itself, and objects from another realm', () => {
    const looped: CaseStageInputs = { tasks: [[{ id: 'a', data: { entryPointId: 'ep' } }]] };
    looped.self = looped;
    const { inputs: copy } = remapStageIds(looped, newIds());
    expect(copy.self).toBe(copy);
    expect(copy.tasks?.[0]?.[0]).toEqual({ id: 'a-copy', data: { entryPointId: 'ep-copy' } });

    const foreign = Object.setPrototypeOf(
      {
        id: 'c',
        rules: [[{ id: 'r', rule: 'selected-tasks-completed', selectedTasksIds: ['a'] }]],
      },
      Object.create(null)
    );
    const original = { tasks: [[{ id: 'a' }]], exitConditions: [foreign] };
    const pasted = remapStageIds(original, newIds()).inputs;
    expect(pasted.exitConditions?.[0]).toMatchObject({ id: 'c-copy' });
    expect(foreign.id).toBe('c');
  });

  it('copies an object held in several places once, with one set of new ids', () => {
    const shared = { id: 'c', rules: [[{ id: 'r', rule: 'runs-sequentially' }]] };
    const ids = newIds();
    const { inputs: copy } = remapStageIds(
      {
        tasks: [
          [
            { id: 'a', entryConditions: [shared] },
            { id: 'b', entryConditions: [shared] },
          ],
        ],
      },
      ids
    );

    const [first, second] = copy.tasks?.[0] ?? [];
    expect(first?.entryConditions?.[0]).toBe(second?.entryConditions?.[0]);
    expect(first?.entryConditions?.[0]).not.toBe(shared);
    expect(first?.entryConditions?.[0]?.id).toBe('c-copy');
    expect(ids.seen.filter(([kind]) => kind === 'condition' || kind === 'rule')).toEqual([
      ['condition', 'c'],
      ['rule', 'r'],
    ]);
  });

  it('renews an SLA and an escalation that share an id each by its own kind', () => {
    const { inputs: copy } = remapStageIds(
      {
        slaRules: [{ id: 'x', escalationRule: [{ id: 'x' }] }],
        exitConditions: [
          { rules: [[{ rule: 'sla-status-change', slaId: 'x', escalationId: 'x' }]] },
        ],
      },
      { newId: (kind, oldId) => `${kind}-${oldId}` }
    );

    expect(copy.slaRules).toEqual([{ id: 'sla-x', escalationRule: [{ id: 'escalation-x' }] }]);
    expect(copy.exitConditions?.[0]?.rules?.[0]?.[0]).toMatchObject({
      slaId: 'sla-x',
      escalationId: 'escalation-x',
    });
  });

  it('gives an SLA held twice one new id', () => {
    const sla = { id: 's' };
    const { inputs: copy } = remapStageIds(
      {
        slaRules: [sla, { ...sla }],
        exitConditions: [{ rules: [[{ rule: 'sla-status-change', slaId: 's' }]] }],
      },
      newIds()
    );

    expect(copy.slaRules).toEqual([{ id: 's-copy' }, { id: 's-copy' }]);
    expect(copy.exitConditions?.[0]?.rules?.[0]?.[0]?.slaId).toBe('s-copy');
  });

  it('drops a __proto__ key of parsed JSON, except inside a payload', () => {
    const parsed = JSON.parse(
      '{"tasks":[[{"id":"a","__proto__":{"x":1},"data":{"entryPointId":"ep","_jsonSchema":{"properties":{"__proto__":{"type":"string"}}}}}]]}'
    ) as CaseStageInputs;
    const task = remapStageIds(parsed, newIds()).inputs.tasks?.[0]?.[0];
    const schema = (task?.data as { _jsonSchema: { properties: object } })._jsonSchema;

    expect(Object.getPrototypeOf(task)).toBe(Object.prototype);
    expect(Object.hasOwn(task ?? {}, '__proto__')).toBe(false);
    expect(task).toMatchObject({ id: 'a-copy', data: { entryPointId: 'ep-copy' } });
    expect(Object.hasOwn(schema.properties, '__proto__')).toBe(true);
    expect(Object.getPrototypeOf(schema.properties)).toBe(Object.prototype);
  });

  it('handles a task id that names an Object prototype key', () => {
    const { inputs: copy, taskIds } = remapStageIds(
      {
        tasks: [[{ id: 'constructor' }]],
        exitConditions: [
          { rules: [[{ rule: 'selected-tasks-completed', selectedTasksIds: ['constructor'] }]] },
        ],
      },
      newIds()
    );

    expect(taskIds).toEqual({ constructor: 'constructor-copy' });
    expect(copy.tasks?.[0]?.[0]?.id).toBe('constructor-copy');
    expect(copy.exitConditions?.[0]?.rules?.[0]?.[0]?.selectedTasksIds).toEqual([
      'constructor-copy',
    ]);
  });

  it('asks for one id per task and none for a missing id', () => {
    const ids = newIds();
    const { inputs: copy } = remapStageIds(
      { tasks: [[{ id: 'a', entryConditions: [{ rules: [[{ rule: 'runs-sequentially' }]] }] }]] },
      ids
    );

    expect(ids.seen).toEqual([['task', 'a']]);
    expect(copy).toEqual({
      tasks: [[{ id: 'a-copy', entryConditions: [{ rules: [[{ rule: 'runs-sequentially' }]] }] }]],
    });
    expect('entryConditions' in copy).toBe(false);

    const missing = remapStageIds(JSON.parse('{"tasks":[[{}]]}'), ids);
    expect(missing.inputs).toEqual({ tasks: [[{}]] });
    expect(ids.seen).toEqual([['task', 'a']]);
  });

  it('leaves the original untouched and shares nothing with it', () => {
    const original = inputs();
    const before = structuredClone(original);
    const { inputs: copy } = remapStageIds(original, newIds());

    expect(original).toEqual(before);
    expect(copy.tasks?.[0]?.[0]?.entryConditions?.[0]?.rules?.[0]?.[0]).not.toBe(
      original.tasks?.[0]?.[0]?.entryConditions?.[0]?.rules?.[0]?.[0]
    );
    expect(copy.tasks?.[1]?.[1]?.data).not.toBe(original.tasks?.[1]?.[1]?.data);
  });

  it('draws the copy as the original, with the new ids', () => {
    const original = inputs();
    const { inputs: copy, taskIds } = remapStageIds(original, newIds());
    const ids: Record<string, string> = { ...taskIds, s: 's-copy' };
    const rename = (id: string) => ids[id] ?? id;

    const drawn = stageToChildren({ id: 's', data: { inputs: original } });
    const pasted = stageToChildren({ id: 's-copy', data: { inputs: copy } });
    // An event node's id names its renewed condition and rule ids, so it is compared by its rule.
    const isEvent = (id: string) => id.includes(':event:');
    const ruleOf = (id: string, nodes: typeof drawn.nodes) =>
      (nodes.find((node) => node.id === id)?.data as { stageRule?: { rule?: string } })?.stageRule
        ?.rule;
    const shown = (children: typeof drawn, name: (id: string) => string) => ({
      nodes: children.nodes.map((node) =>
        isEvent(node.id) ? `event:${ruleOf(node.id, children.nodes)}` : name(node.id)
      ),
      edges: children.edges.map(({ source, target, targetHandle }) => [
        isEvent(source) ? `event:${ruleOf(source, children.nodes)}` : name(source),
        name(target),
        targetHandle,
      ]),
    });

    expect(shown(pasted, (id) => id)).toEqual(shown(drawn, rename));
  });
});

describe('remapStageTasks', () => {
  it('renames pasted tasks and keeps a reference to a task that was not copied', () => {
    const { tasks, taskIds } = remapStageTasks(
      [
        [
          {
            id: 'c',
            entryConditions: [
              {
                id: 'x',
                rules: [
                  [{ id: 'y', rule: 'selected-tasks-completed', selectedTasksIds: ['d', 'e'] }],
                ],
              },
            ],
          },
          { id: 'e' },
        ],
      ],
      newIds()
    );

    expect(taskIds).toEqual({ c: 'c-copy', e: 'e-copy' });
    expect(tasks[0]?.[0]?.entryConditions?.[0]?.rules?.[0]?.[0]?.selectedTasksIds).toEqual([
      'd',
      'e-copy',
    ]);
  });
});
