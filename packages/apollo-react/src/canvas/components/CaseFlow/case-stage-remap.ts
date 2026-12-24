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
 * held in several places is copied once and stays shared, as in the original (an Immer draft
 * hands out one proxy per place, so there each place gets its own copy and ids). A `__proto__` key
 * of parsed JSON is dropped, so no later merge can turn it into a prototype, except inside request
 * bodies and schemas (`OPAQUE_KEYS`), which are copied exactly.
 */
function clone<T>(
  value: T,
  // One cache for stage data and one for payloads, which keep their `__proto__` keys.
  copies = [new WeakMap<object, unknown>(), new WeakMap<object, unknown>()] as const,
  opaque = false
): T {
  if (!Array.isArray(value) && !isPlainObject(value)) return value;
  const cache = copies[opaque ? 1 : 0];
  if (cache.has(value)) return cache.get(value) as T;
  const copy: Record<string, unknown> | unknown[] = Array.isArray(value) ? [] : {};
  cache.set(value, copy);
  for (const [key, item] of Object.entries(value)) {
    if (key === '__proto__' && !opaque) continue;
    // An own property, also for a `__proto__` key kept in a payload: assigning would set the prototype.
    Object.defineProperty(copy, key, {
      value: clone(item, copies, opaque || OPAQUE_KEYS.has(key)),
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }
  return copy as T;
}

/** Renews ids in place, once per object even when the copy holds it in several places. */
class Renewer {
  private readonly done = new WeakSet<object>();
  constructor(readonly newId: NewId) {}

  /** `true` the first time an object is met. */
  first(value: object): boolean {
    if (this.done.has(value)) return false;
    this.done.add(value);
    return true;
  }
}

/**
 * Points references at the copies, anywhere in the stage as PO.Frontend does: `selectedTasksIds`
 * at the copied tasks, `slaId` / `escalationId` at the copied SLAs, and every `entryPointId` new.
 */
function remapReferences(
  value: unknown,
  tasks: IdMap,
  slas: Record<'sla' | 'escalation', IdMap>,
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
    } else if (key === 'slaId' && typeof item === 'string') {
      value[key] = slas.sla.get(item) ?? item;
    } else if (key === 'escalationId' && typeof item === 'string') {
      value[key] = slas.escalation.get(item) ?? item;
    } else remapReferences(item, tasks, slas, newId, seen);
  }
}

function remapConditions(conditions: CaseStageCondition[] | undefined, renew: Renewer) {
  for (const condition of Array.isArray(conditions) ? conditions : []) {
    if (!isPlainObject(condition) || !renew.first(condition)) continue;
    if (typeof condition.id === 'string') condition.id = renew.newId('condition', condition.id);
    for (const rule of Array.isArray(condition.rules) ? condition.rules.flat() : []) {
      if (isPlainObject(rule) && renew.first(rule) && typeof rule.id === 'string') {
        rule.id = renew.newId('rule', rule.id);
      }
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

function remapTasks(sets: CaseStageTask[][], ids: IdMap, renew: Renewer) {
  for (const task of sets.flat()) {
    if (!isPlainObject(task) || !renew.first(task)) continue;
    if (typeof task.id === 'string') task.id = ids.get(task.id) ?? task.id;
    if (typeof task.elementId === 'string') {
      task.elementId = renew.newId('element', task.elementId);
    }
    remapConditions(task.entryConditions, renew);
  }
}

/** New ids for the stage's SLAs and their escalations: one per old id of each kind. */
function remapSlas(slaRules: unknown, renew: Renewer): Record<'sla' | 'escalation', IdMap> {
  const ids = { sla: new Map<string, string>(), escalation: new Map<string, string>() };
  const renewId = (item: unknown, kind: 'sla' | 'escalation') => {
    if (!isPlainObject(item) || !renew.first(item) || typeof item.id !== 'string') return;
    const id = ids[kind].get(item.id) ?? renew.newId(kind, item.id);
    ids[kind].set(item.id, id);
    item.id = id;
  };
  for (const sla of Array.isArray(slaRules) ? slaRules : []) {
    renewId(sla, 'sla');
    for (const escalation of Array.isArray(sla?.escalationRule) ? sla.escalationRule : []) {
      renewId(escalation, 'escalation');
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
  remapTasks(tasks, taskIds, new Renewer(newId));
  remapReferences(tasks, taskIds, { sla: new Map(), escalation: new Map() }, newId);
  return { tasks, taskIds: Object.fromEntries(taskIds) };
}

/** New ids for a pasted stage: its tasks, SLAs and every rule, stage entry and exit rules included. */
export function remapStageIds(
  inputs: CaseStageInputs,
  { newId }: RemapStageIdsOptions
): RemappedStageInputs {
  const copy = clone(inputs);
  const taskIds = mapTaskIds(inputs.tasks ?? [], newId);
  const renew = new Renewer(newId);
  const slaIds = remapSlas(copy.slaRules, renew);
  remapTasks(copy.tasks ?? [], taskIds, renew);
  remapConditions(copy.entryConditions, renew);
  remapConditions(copy.exitConditions, renew);
  remapReferences(copy, taskIds, slaIds, newId);
  return { inputs: copy, taskIds: Object.fromEntries(taskIds) };
}
