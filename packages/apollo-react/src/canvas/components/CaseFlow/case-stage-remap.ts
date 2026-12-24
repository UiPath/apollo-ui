import type {
  CaseStageCondition,
  CaseStageInputs,
  CaseStageRule,
  CaseStageTask,
} from './case-stage-projection';

/**
 * Fresh ids for a pasted stage or for pasted tasks, so the copy keeps its sequence and rules but
 * shares no id with the original. Like PO.Frontend's stage paste: every task, condition and rule
 * that has an id gets a new one, a task's `elementId` too, and `selectedTasksIds` follow the new
 * task ids. A `selectedTasksIds` entry naming a task that was not copied is kept as stored.
 */

/** What a new id names. `element` is a task's `elementId`. */
export type StageIdKind = 'task' | 'condition' | 'rule' | 'element';

export interface RemapStageIdsOptions {
  /** A new id, unique in the case, for the task, condition, rule or element that had `oldId`. */
  newId: (kind: StageIdKind, oldId: string) => string;
}

export interface RemappedStageTasks {
  tasks: CaseStageTask[][];
  /** Old task id → new task id. */
  taskIds: Record<string, string>;
}

export interface RemappedStageInputs {
  inputs: CaseStageInputs;
  /** Old task id → new task id. */
  taskIds: Record<string, string>;
}

function remapRule(
  rule: CaseStageRule,
  taskIds: Record<string, string>,
  { newId }: RemapStageIdsOptions
): CaseStageRule {
  const copy: CaseStageRule = { ...rule };
  if (typeof rule.id === 'string') copy.id = newId('rule', rule.id);
  if (Array.isArray(rule.selectedTasksIds)) {
    copy.selectedTasksIds = rule.selectedTasksIds.map((id) => taskIds[id] ?? id);
  }
  return copy;
}

function remapConditions(
  conditions: CaseStageCondition[] | undefined,
  taskIds: Record<string, string>,
  options: RemapStageIdsOptions
): CaseStageCondition[] | undefined {
  return conditions?.map((condition) => {
    const copy: CaseStageCondition = { ...condition };
    if (typeof condition.id === 'string') copy.id = options.newId('condition', condition.id);
    if (condition.rules) {
      copy.rules = condition.rules.map((group) =>
        group.map((rule) => remapRule(rule, taskIds, options))
      );
    }
    return copy;
  });
}

/** Ids for every task first, so a rule can name a task that comes later in the stage. */
function taskIdMap(sets: CaseStageTask[][], { newId }: RemapStageIdsOptions) {
  const taskIds: Record<string, string> = {};
  for (const task of sets.flat()) {
    if (typeof task?.id === 'string' && !(task.id in taskIds)) {
      taskIds[task.id] = newId('task', task.id);
    }
  }
  return taskIds;
}

function remapTasks(
  sets: CaseStageTask[][],
  taskIds: Record<string, string>,
  options: RemapStageIdsOptions
): CaseStageTask[][] {
  return sets.map((set) =>
    set.map((task) => {
      if (typeof task?.id !== 'string') return task;
      const copy: CaseStageTask = { ...task, id: taskIds[task.id] ?? task.id };
      if (typeof task.elementId === 'string') {
        copy.elementId = options.newId('element', task.elementId);
      }
      if (task.entryConditions) {
        copy.entryConditions = remapConditions(task.entryConditions, taskIds, options);
      }
      return copy;
    })
  );
}

/** New ids for pasted task sets and their entry rules, for a paste into a stage. */
export function remapStageTasks(
  sets: CaseStageTask[][],
  options: RemapStageIdsOptions
): RemappedStageTasks {
  const taskIds = taskIdMap(sets, options);
  return { tasks: remapTasks(sets, taskIds, options), taskIds };
}

/** New ids for a pasted stage's tasks and every rule in it, stage entry and exit rules included. */
export function remapStageIds(
  inputs: CaseStageInputs,
  options: RemapStageIdsOptions
): RemappedStageInputs {
  const taskIds = taskIdMap(inputs.tasks ?? [], options);
  const copy: CaseStageInputs = { ...inputs };
  if (inputs.tasks) copy.tasks = remapTasks(inputs.tasks, taskIds, options);
  if (inputs.entryConditions) {
    copy.entryConditions = remapConditions(inputs.entryConditions, taskIds, options);
  }
  if (inputs.exitConditions) {
    copy.exitConditions = remapConditions(inputs.exitConditions, taskIds, options);
  }
  return { inputs: copy, taskIds };
}
