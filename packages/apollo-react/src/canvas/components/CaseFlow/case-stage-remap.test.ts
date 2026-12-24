import { describe, expect, it } from 'vitest';
import type { CaseStageInputs } from './case-stage-projection';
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
      { id: 'm', rules: [[{ rule: 'selected-tasks-completed', selectedTasksIds: ['a-copy'] }]] },
    ]);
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

    expect(pasted.nodes.map((node) => node.id)).toEqual(
      drawn.nodes.map((node) => node.id).map(rename)
    );
    expect(
      pasted.edges.map(({ source, target, targetHandle }) => [source, target, targetHandle])
    ).toEqual(
      drawn.edges.map(({ source, target, targetHandle }) => [
        rename(source),
        rename(target),
        targetHandle,
      ])
    );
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
