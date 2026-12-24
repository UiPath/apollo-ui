import type {
  CaseStageCondition,
  CaseStageInputs,
  CaseStageRule,
  CaseStageTask,
} from './case-stage-projection';

/**
 * Fresh ids for a pasted stage or for pasted tasks, so the copy keeps its sequence and rules but
 * does not reuse the original's ids. Like PO.Frontend's stage paste: every task, condition, rule,
 * SLA and escalation that has an id gets a new one, so does a task's `elementId` and any
 * `entryPointId`, and `selectedTasksIds` and `slaId` / `escalationId` follow the new ids. A
 * reference to something that was not copied is kept as stored. The copy is a deep clone.
 *
 * Left to the host, which has the whole case: display names, the stage node id, stage references
 * (`selectedStageId`) and task variable ids.
 */

/** What a new id names. `element` is a task's `elementId`. */
export type StageIdKind =
  | 'task'
  | 'condition'
  | 'rule'
  | 'element'
  | 'entryPoint'
  | 'sla'
  | 'escalation';

export interface RemapStageIdsOptions {
  /** A new id, unique in the case, for the thing of this kind that had `oldId`. */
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

type IdMap = Map<string, string>;
/** Old → new ids of the copied tasks, and of the copied SLAs and escalations. */
type IdMaps = { tasks: IdMap; slas: IdMap };

/** Payloads PO.Frontend's paste leaves as stored: request bodies and JSON schemas. */
const OPAQUE_KEYS = new Set(['body', '_jsonSchema', 'properties']);

function remapRule(rule: CaseStageRule, ids: IdMaps, newId: RemapStageIdsOptions['newId']) {
  if (typeof rule.id === 'string') rule.id = newId('rule', rule.id);
  if (Array.isArray(rule.selectedTasksIds)) {
    rule.selectedTasksIds = rule.selectedTasksIds.map((id) => ids.tasks.get(id) ?? id);
  }
  for (const key of ['slaId', 'escalationId'] as const) {
    const id = rule[key];
    if (typeof id === 'string') rule[key] = ids.slas.get(id) ?? id;
  }
}

function remapConditions(
  conditions: CaseStageCondition[] | undefined,
  ids: IdMaps,
  newId: RemapStageIdsOptions['newId']
) {
  for (const condition of conditions ?? []) {
    if (typeof condition.id === 'string') condition.id = newId('condition', condition.id);
    for (const rule of condition.rules?.flat() ?? []) remapRule(rule, ids, newId);
  }
}

/** Ids for every task first, so a rule can name a task that comes later in the stage. */
function mapTaskIds(sets: CaseStageTask[][], ids: IdMap, newId: RemapStageIdsOptions['newId']) {
  for (const task of sets.flat()) {
    if (typeof task?.id === 'string' && !ids.has(task.id)) ids.set(task.id, newId('task', task.id));
  }
}

function remapEntryPoints(value: unknown, newId: RemapStageIdsOptions['newId']): void {
  if (Array.isArray(value)) {
    for (const item of value) remapEntryPoints(item, newId);
    return;
  }
  if (!value || typeof value !== 'object') return;
  const record = value as Record<string, unknown>;
  for (const [key, item] of Object.entries(record)) {
    if (OPAQUE_KEYS.has(key)) continue;
    if (key === 'entryPointId' && typeof item === 'string') record[key] = newId('entryPoint', item);
    else remapEntryPoints(item, newId);
  }
}

function remapTasks(sets: CaseStageTask[][], ids: IdMaps, newId: RemapStageIdsOptions['newId']) {
  for (const task of sets.flat()) {
    if (typeof task?.id !== 'string') continue;
    remapEntryPoints(task, newId);
    task.id = ids.tasks.get(task.id) ?? task.id;
    if (typeof task.elementId === 'string') task.elementId = newId('element', task.elementId);
    remapConditions(task.entryConditions, ids, newId);
  }
}

/** The stage's SLAs and their escalations. */
function mapSlaIds(slaRules: unknown, ids: IdMap, newId: RemapStageIdsOptions['newId']) {
  if (!Array.isArray(slaRules)) return;
  for (const sla of slaRules) {
    if (typeof sla?.id === 'string') {
      const id = newId('sla', sla.id);
      ids.set(sla.id, id);
      sla.id = id;
    }
    for (const escalation of Array.isArray(sla?.escalationRule) ? sla.escalationRule : []) {
      if (typeof escalation?.id === 'string') {
        const id = newId('escalation', escalation.id);
        ids.set(escalation.id, id);
        escalation.id = id;
      }
    }
  }
}

const taskIdRecord = (sets: CaseStageTask[][], ids: IdMap) =>
  Object.fromEntries(
    sets
      .flat()
      .filter((task) => typeof task?.id === 'string')
      .map((task) => [task.id, ids.get(task.id) as string])
  );

/** New ids for task sets pasted into a stage, and for their entry rules. */
export function remapStageTasks(
  sets: CaseStageTask[][],
  { newId }: RemapStageIdsOptions
): RemappedStageTasks {
  const tasks = structuredClone(sets);
  const ids: IdMaps = { tasks: new Map(), slas: new Map() };
  mapTaskIds(sets, ids.tasks, newId);
  remapTasks(tasks, ids, newId);
  return { tasks, taskIds: taskIdRecord(sets, ids.tasks) };
}

/** New ids for a pasted stage: its tasks, SLAs and every rule, stage entry and exit rules included. */
export function remapStageIds(
  inputs: CaseStageInputs,
  { newId }: RemapStageIdsOptions
): RemappedStageInputs {
  const copy = structuredClone(inputs);
  const ids: IdMaps = { tasks: new Map(), slas: new Map() };
  mapTaskIds(inputs.tasks ?? [], ids.tasks, newId);
  mapSlaIds(copy.slaRules, ids.slas, newId);
  remapTasks(copy.tasks ?? [], ids, newId);
  remapConditions(copy.entryConditions, ids, newId);
  remapConditions(copy.exitConditions, ids, newId);
  return { inputs: copy, taskIds: taskIdRecord(inputs.tasks ?? [], ids.tasks) };
}
