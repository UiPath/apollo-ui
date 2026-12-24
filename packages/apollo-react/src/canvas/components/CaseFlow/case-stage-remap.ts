import type { CaseStageCondition, CaseStageInputs, CaseStageTask } from './case-stage-projection';

/**
 * Fresh ids for a pasted stage or for pasted tasks, so the copy keeps its sequence and rules but
 * does not reuse the original's ids. Like PO.Frontend's stage paste: every task, condition, rule,
 * SLA and escalation that has an id gets a new one, so does a task's `elementId` and any
 * `entryPointId`, and `selectedTasksIds` and `slaId` / `escalationId` follow the new ids. A
 * reference to something that was not copied is kept as stored. The copy is a deep copy of the
 * plain objects and arrays in the stage.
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
type NewId = RemapStageIdsOptions['newId'];

/** Payloads PO.Frontend's paste leaves as stored: request bodies and JSON schemas. */
const OPAQUE_KEYS = new Set(['body', '_jsonSchema', 'properties']);

/** A JSON-like object, from any realm (an iframe's objects too). */
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  Object.prototype.toString.call(value) === '[object Object]' &&
  (Object.getPrototypeOf(value) === null ||
    Object.getPrototypeOf(Object.getPrototypeOf(value)) === null);

/**
 * A deep copy of the arrays and plain objects (not `structuredClone`, which throws on an Immer
 * draft). Anything else, such as a class instance, is shared and never written to here. An object
 * held in two places is copied twice, so each copy gets its own ids; only a cycle reuses its copy.
 */
function clone<T>(value: T, path = new Map<object, unknown>()): T {
  if (!Array.isArray(value) && !isPlainObject(value)) return value;
  if (path.has(value)) return path.get(value) as T;
  const copy: Record<string, unknown> | unknown[] = Array.isArray(value) ? [] : {};
  path.set(value, copy);
  for (const [key, item] of Object.entries(value)) {
    // An own property, also for a `__proto__` key from parsed JSON: assigning it sets the prototype.
    Object.defineProperty(copy, key, {
      value: clone(item, path),
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  path.delete(value);
  return copy as T;
}

/**
 * Points references at the copies, anywhere in the stage as PO.Frontend does: `selectedTasksIds`
 * at the copied tasks, `slaId` / `escalationId` at the copied SLAs, and every `entryPointId` new.
 */
function remapReferences(
  value: unknown,
  tasks: IdMap,
  slas: IdMap,
  newId: NewId,
  seen = new WeakSet<object>()
): void {
  if (!Array.isArray(value) && !isPlainObject(value)) return;
  if (seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) remapReferences(item, tasks, slas, newId, seen);
    return;
  }
  for (const [key, item] of Object.entries(value)) {
    if (OPAQUE_KEYS.has(key)) continue;
    if (key === 'entryPointId' && typeof item === 'string') value[key] = newId('entryPoint', item);
    else if (key === 'selectedTasksIds' && Array.isArray(item)) {
      value[key] = item.map((id) => (typeof id === 'string' ? (tasks.get(id) ?? id) : id));
    } else if ((key === 'slaId' || key === 'escalationId') && typeof item === 'string') {
      value[key] = slas.get(item) ?? item;
    } else remapReferences(item, tasks, slas, newId, seen);
  }
}

function remapConditions(conditions: CaseStageCondition[] | undefined, newId: NewId) {
  for (const condition of Array.isArray(conditions) ? conditions : []) {
    if (!isPlainObject(condition)) continue;
    if (typeof condition.id === 'string') condition.id = newId('condition', condition.id);
    for (const rule of Array.isArray(condition.rules) ? condition.rules.flat() : []) {
      if (isPlainObject(rule) && typeof rule.id === 'string') rule.id = newId('rule', rule.id);
    }
  }
}

/** Ids for every task first, so a rule can name a task that comes later in the stage. */
function mapTaskIds(sets: CaseStageTask[][], newId: NewId): IdMap {
  const ids: IdMap = new Map();
  for (const task of sets.flat()) {
    if (typeof task?.id === 'string' && !ids.has(task.id)) ids.set(task.id, newId('task', task.id));
  }
  return ids;
}

function remapTasks(sets: CaseStageTask[][], ids: IdMap, newId: NewId) {
  for (const task of sets.flat()) {
    if (!isPlainObject(task)) continue;
    if (typeof task.id === 'string') task.id = ids.get(task.id) ?? task.id;
    if (typeof task.elementId === 'string') task.elementId = newId('element', task.elementId);
    remapConditions(task.entryConditions, newId);
  }
}

/** New ids for the stage's SLAs and their escalations. */
function remapSlas(slaRules: unknown, newId: NewId): IdMap {
  const ids: IdMap = new Map();
  const renew = (item: unknown, kind: 'sla' | 'escalation') => {
    if (!isPlainObject(item) || typeof item.id !== 'string') return;
    const id = newId(kind, item.id);
    ids.set(item.id, id);
    item.id = id;
  };
  for (const sla of Array.isArray(slaRules) ? slaRules : []) {
    renew(sla, 'sla');
    for (const escalation of Array.isArray(sla?.escalationRule) ? sla.escalationRule : []) {
      renew(escalation, 'escalation');
    }
  }
  return ids;
}

/** New ids for task sets pasted into a stage, and for their entry rules. */
export function remapStageTasks(
  sets: CaseStageTask[][],
  { newId }: RemapStageIdsOptions
): RemappedStageTasks {
  const tasks = clone(sets);
  const taskIds = mapTaskIds(sets, newId);
  remapTasks(tasks, taskIds, newId);
  remapReferences(tasks, taskIds, new Map(), newId);
  return { tasks, taskIds: Object.fromEntries(taskIds) };
}

/** New ids for a pasted stage: its tasks, SLAs and every rule, stage entry and exit rules included. */
export function remapStageIds(
  inputs: CaseStageInputs,
  { newId }: RemapStageIdsOptions
): RemappedStageInputs {
  const copy = clone(inputs);
  const taskIds = mapTaskIds(inputs.tasks ?? [], newId);
  const slaIds = remapSlas(copy.slaRules, newId);
  remapTasks(copy.tasks ?? [], taskIds, newId);
  remapConditions(copy.entryConditions, newId);
  remapConditions(copy.exitConditions, newId);
  remapReferences(copy, taskIds, slaIds, newId);
  return { inputs: copy, taskIds: Object.fromEntries(taskIds) };
}
