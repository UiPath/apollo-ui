import type { CaseStageCondition, CaseStageInputs, CaseStageTask } from './case-stage-projection';

/**
 * Fresh ids for a pasted stage or for pasted tasks, so the copy keeps its sequence and rules but
 * does not reuse the original's ids. Like PO.Frontend's stage paste: every task, condition, rule,
 * milestone, SLA and escalation that has an id gets a new one, so does a task's `elementId` and
 * any `entryPointId`. References follow the new ids: `selectedTasksIds`, `selectedMilestoneIds`,
 * `slaId` / `escalationId`, every `elementId` that names a copied task or its element, and a
 * `referencedTaskId` context entry. With `stageId`, a task's element is `<new stage id>-<new task
 * id>` as in PO.Frontend, and stage references to the copied stage (`selectedStageId`,
 * `selectedStageIds`, `exitToStageId`, `attachedToStageId`) follow it. A reference to something
 * that was not copied is kept as stored. The copy is a deep copy of the plain objects and arrays
 * in the stage. Unlike PO.Frontend, a task with no id is left without one.
 *
 * Left to the host, which has the whole case: display names, the stage node id itself and task
 * variable ids.
 */

/** What a new id names. `element` is a task's `elementId`. */
export type StageIdKind =
  | 'task'
  | 'condition'
  | 'rule'
  | 'element'
  | 'milestone'
  | 'entryPoint'
  | 'sla'
  | 'escalation';

export interface RemapStageIdsOptions {
  /** A new id, unique in the case, for the thing of this kind that had `oldId`. */
  newId: (kind: StageIdKind, oldId: string) => string;
  /**
   * The stage node's old and new id, for a pasted stage: an `elementId` such as
   * `<stage id>-<task id>` then follows both. Give it whenever element ids carry the stage id, as
   * PO.Frontend's do.
   */
  stageId?: { from: string; to: string };
  /**
   * Old → new ids of what was pasted with this stage (other stages and their tasks, elements,
   * milestones, and edges), so references between them follow, as PO.Frontend's paste maps them
   * across the selection. On a stage paste an `edgeIds` entry not in it is dropped, as there; a
   * task paste keeps it.
   *
   * For stages that refer to each other, give each stage a `newId` that returns the same id for
   * the same kind and old id within that stage (keyed by stage, not across the paste), remap each
   * stage once to collect the returned maps, then remap each again with them: the second pass
   * gets the same ids and follows every reference.
   */
  copiedIds?: Readonly<Record<string, string>>;
  /** The same for SLAs and escalations, by kind: their ids are renewed per kind. */
  copiedSlaIds?: Readonly<Record<'sla' | 'escalation', Readonly<Record<string, string>>>>;
}

/**
 * Options of a task paste. With `stageId`, `stageTaskIds` is required: every task id of the stage
 * the tasks come from. An element of a task that was not pasted (`<stage>-<task>`, or built on it)
 * then keeps its id even when a pasted task's id is a prefix of that task's.
 */
export type RemapStageTasksOptions = RemapStageIdsOptions &
  ({ stageId?: undefined } | { stageId: StageMove; stageTaskIds: readonly string[] });

export interface RemappedStageTasks {
  tasks: CaseStageTask[][];
  /** Old task id → new task id. */
  taskIds: Record<string, string>;
  /** Old task `elementId` → new one. */
  elementIds: Record<string, string>;
  /** Old → new entry point ids. */
  entryPointIds: Record<string, string>;
}

export interface RemappedStageInputs {
  inputs: CaseStageInputs;
  /** Old task id → new task id. */
  taskIds: Record<string, string>;
  /** Old task `elementId` → new one. */
  elementIds: Record<string, string>;
  /** Old → new milestone, SLA and escalation ids, for `copiedIds` of another pasted stage. */
  milestoneIds: Record<string, string>;
  slaIds: Record<string, string>;
  escalationIds: Record<string, string>;
  /** Old → new entry point ids: one new id per old one, wherever it is held. */
  entryPointIds: Record<string, string>;
}

type IdMap = Map<string, string>;
type StageMove = NonNullable<RemapStageIdsOptions['stageId']>;

/** Keys that name a stage. */
const STAGE_REFERENCE_KEYS = new Set(['selectedStageId', 'exitToStageId', 'attachedToStageId']);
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
  // An array keeps its length, holes at the end included.
  const copy: Record<string, unknown> | unknown[] = Array.isArray(value)
    ? new Array<unknown>(value.length)
    : {};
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

/** The old → new ids that references follow. */
interface StageIdMaps {
  /** This stage's tasks, and anything else pasted with it. */
  tasks: IdMap;
  /** For `elementId` prefixes: the stage node, when the host gave its new id, and the rest pasted. */
  stage: IdMap;
  /** For stage references: the same, but not the stage node for a task paste. */
  stageRefs: IdMap;
  /** This stage's old id, when given. */
  from?: string;
  /** Everything else pasted with the stage, edges included. */
  others: IdMap;
  /** A stage paste drops edge ids that were not pasted; a task paste keeps them. */
  dropEdges: boolean;
  elements: IdMap;
  milestones: IdMap;
  sla: IdMap;
  escalation: IdMap;
  /** Entry points renewed so far: each old id gets one new id. */
  entryPoints: IdMap;
  /** The source stage's tasks that were not pasted. */
  uncopied: ReadonlySet<string>;
}

/**
 * An `elementId` reference, as PO.Frontend's `remapCaseManagementElementReference` maps it: a
 * copied element, task or stage itself; else `<stage>-<copied task>`; else built on a copied
 * element or task (`<element>-out`); else `<prefix>-<suffix>` with the prefix renewed and the
 * suffix too if it is a task; else the longest copied id it starts with, followed by `-`. Unlike
 * PO.Frontend, anything else under this stage's old id was not copied and is kept as stored, and
 * so is a renewed task under a prefix with no known new id: `<old stage>-<new task>` would name
 * nothing.
 */
function remapElementId(id: string, maps: StageIdMaps): string {
  const exact = maps.elements.get(id) ?? maps.tasks.get(id) ?? maps.stageRefs.get(id);
  if (exact) return exact;
  // `<stage>-<copied task>`, and what is built on it: for ids that hold a dash themselves, and a
  // task whose element was not stored.
  // The longest stage id first: `review-followup-check` is under `review-followup`, not `review`.
  for (const [stage, newStage] of [...maps.stage].sort(([a], [b]) => b.length - a.length)) {
    if (!id.startsWith(`${stage}-`)) continue;
    const rest = id.slice(stage.length + 1);
    const task = maps.tasks.get(rest);
    if (task) return `${newStage}-${task}`;
    // An element of a task that was not pasted stays as stored.
    if (maps.uncopied.has(rest)) return id;
    const longestIn = (ids: Iterable<string>) =>
      [...ids].sort((a, b) => b.length - a.length).find((old) => rest.startsWith(`${old}-`));
    const start = longestIn(maps.tasks.keys());
    const other = longestIn(maps.uncopied);
    if (other && (!start || other.length > start.length)) return id;
    if (start) return `${newStage}-${maps.tasks.get(start)}${rest.slice(start.length)}`;
  }
  const longest = (ids: IdMap) => {
    const start = [...ids.keys()]
      .sort((a, b) => b.length - a.length)
      .find((old) => id.startsWith(`${old}-`));
    return start ? `${ids.get(start)}${id.slice(start.length)}` : undefined;
  };
  const built = longest(new Map([...maps.tasks, ...maps.elements]));
  if (built) return built;
  if (maps.from !== undefined && id.startsWith(`${maps.from}-`)) return id;
  const dash = id.lastIndexOf('-');
  if (dash > 0) {
    const newPrefix = maps.stageRefs.get(id.slice(0, dash));
    if (newPrefix) return `${newPrefix}-${id.slice(dash + 1)}`;
  }
  return longest(maps.stageRefs) ?? id;
}

/**
 * Maps a copied id list in place, so a list several rules share stays shared; once per list and
 * map, so a list met again is not mapped twice.
 */
const mapIds = (item: unknown[], map: IdMap, mapped: WeakMap<unknown[], Set<IdMap>>) => {
  const done = mapped.get(item) ?? new Set<IdMap>();
  if (done.has(map)) return item;
  done.add(map);
  mapped.set(item, done);
  for (let index = 0; index < item.length; index += 1) {
    const id = item[index];
    if (typeof id === 'string') item[index] = map.get(id) ?? id;
  }
  return item;
};

/**
 * Points references at the copies, anywhere in the stage as PO.Frontend does, and makes every
 * `entryPointId` new.
 */
function remapReferences(
  value: unknown,
  maps: StageIdMaps,
  newId: NewId,
  seen = new WeakSet<object>(),
  mapped = new WeakMap<unknown[], Set<IdMap>>()
): void {
  if (!Array.isArray(value) && !isPlainObject(value)) return;
  if (seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) remapReferences(item, maps, newId, seen, mapped);
    return;
  }
  // A context entry of an Update or Delete record task names the task it acts on.
  if (value.name === 'referencedTaskId' && typeof value.value === 'string') {
    value.value = maps.tasks.get(value.value) ?? value.value;
  }
  for (const [key, item] of Object.entries(value)) {
    if (OPAQUE_KEYS.has(key)) continue;
    if (key === 'entryPointId' && typeof item === 'string') {
      const id = maps.entryPoints.get(item) ?? newId('entryPoint', item);
      maps.entryPoints.set(item, id);
      value[key] = id;
    } else if (key === 'elementId' && typeof item === 'string')
      value[key] = remapElementId(item, maps);
    else if (key === 'selectedTasksIds' && Array.isArray(item))
      value[key] = mapIds(item, maps.tasks, mapped);
    else if (key === 'edgeIds' && Array.isArray(item)) {
      const edges = item.flatMap((edge) =>
        typeof edge === 'string' && maps.others.has(edge)
          ? [maps.others.get(edge)]
          : maps.dropEdges
            ? []
            : [edge]
      );
      if (edges.length > 0) value[key] = edges;
      else delete value[key];
    } else if (STAGE_REFERENCE_KEYS.has(key) && typeof item === 'string') {
      value[key] = maps.stageRefs.get(item) ?? item;
    } else if (key === 'selectedStageIds' && Array.isArray(item)) {
      value[key] = mapIds(item, maps.stageRefs, mapped);
    } else if (key === 'selectedMilestoneIds' && Array.isArray(item)) {
      value[key] = mapIds(item, maps.milestones, mapped);
    } else if (key === 'slaId' && typeof item === 'string') {
      value[key] = maps.sla.get(item) ?? item;
    } else if (key === 'escalationId' && typeof item === 'string') {
      value[key] = maps.escalation.get(item) ?? item;
    } else remapReferences(item, maps, newId, seen, mapped);
  }
}

/** New condition (or milestone) and rule ids; a milestone's old → new id goes in `ids`. */
function remapConditions(
  conditions: CaseStageCondition[] | undefined,
  renew: Renewer,
  ids?: IdMap
) {
  for (const condition of Array.isArray(conditions) ? conditions : []) {
    if (!isPlainObject(condition) || !renew.first(condition)) continue;
    if (typeof condition.id === 'string') {
      const id = ids
        ? (ids.get(condition.id) ?? renew.newId('milestone', condition.id))
        : renew.newId('condition', condition.id);
      ids?.set(condition.id, id);
      condition.id = id;
    }
    for (const rule of Array.isArray(condition.rules) ? condition.rules.flat() : []) {
      if (isPlainObject(rule) && renew.first(rule) && typeof rule.id === 'string') {
        rule.id = renew.newId('rule', rule.id);
      }
    }
  }
}

/**
 * Ids for every task and its element first, so a rule can name a task that comes later in the
 * stage. A task's own `elementId` then follows like any other `elementId` reference.
 */
function mapTaskIds(sets: CaseStageTask[][], newId: NewId, stageId: StageMove | undefined) {
  const tasks: IdMap = new Map();
  const elements: IdMap = new Map();
  for (const task of sets.flat()) {
    // Only a task that is copied, so renewed: `remapTasks` skips the others.
    if (!isPlainObject(task)) continue;
    if (typeof task.id === 'string' && !tasks.has(task.id))
      tasks.set(task.id, newId('task', task.id));
    if (typeof task.elementId === 'string' && !elements.has(task.elementId)) {
      const id = typeof task.id === 'string' ? tasks.get(task.id) : undefined;
      elements.set(
        task.elementId,
        stageId && id ? `${stageId.to}-${id}` : newId('element', task.elementId)
      );
    }
  }
  return { tasks, elements };
}

function remapTasks(sets: CaseStageTask[][], ids: IdMap, renew: Renewer) {
  for (const task of sets.flat()) {
    if (!isPlainObject(task) || !renew.first(task)) continue;
    if (typeof task.id === 'string') task.id = ids.get(task.id) ?? task.id;
    remapConditions(task.entryConditions, renew);
  }
}

/**
 * A task with no element gets one in the new stage, as PO.Frontend's paste gives it. After the
 * references, so the new id is not read as an old one.
 */
function addElements(sets: CaseStageTask[][], stageId: StageMove | undefined) {
  if (!stageId) return;
  for (const task of sets.flat()) {
    if (isPlainObject(task) && task.elementId == null && typeof task.id === 'string') {
      task.elementId = `${stageId.to}-${task.id}`;
    }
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
    // Not copied, so its escalations are the original's: leave them.
    if (!isPlainObject(sla)) continue;
    renewId(sla, 'sla');
    for (const escalation of Array.isArray(sla?.escalationRule) ? sla.escalationRule : []) {
      renewId(escalation, 'escalation');
    }
  }
  return ids;
}

/** The maps references follow, with what else was pasted. */
function referenceMaps(
  ids: { tasks: IdMap; elements: IdMap },
  { stageId, copiedIds }: RemapStageIdsOptions,
  stageRefs: boolean
): Omit<StageIdMaps, 'milestones' | 'sla' | 'escalation' | 'entryPoints' | 'uncopied'> {
  const others: IdMap = new Map(Object.entries(copiedIds ?? {}));
  // This stage's own id is `stageId`, not something else pasted with it.
  if (stageId) others.delete(stageId.from);
  const stage: IdMap = new Map([...others, ...(stageId ? [[stageId.from, stageId.to]] : [])] as [
    string,
    string,
  ][]);
  return {
    tasks: new Map([...others, ...ids.tasks]),
    elements: ids.elements,
    stage,
    // A pasted task's rule that names its old stage still means that stage.
    stageRefs: stageRefs ? stage : others,
    from: stageId?.from,
    others,
    dropEdges: stageRefs,
  };
}

/**
 * New ids for task sets pasted into a stage, and for their entry rules. `stageId` names the
 * stage they come from and the one they go to, for their element ids; their stage references
 * are kept.
 */
export function remapStageTasks(
  sets: CaseStageTask[][],
  options: RemapStageTasksOptions
): RemappedStageTasks {
  const { newId, stageId } = options;
  const stageTaskIds = stageId ? options.stageTaskIds : [];
  if (!Array.isArray(stageTaskIds)) {
    throw new Error('stageTaskIds is required for a task paste with stageId.');
  }
  const tasks = clone(sets);
  const ids = mapTaskIds(sets, newId, stageId);
  remapTasks(tasks, ids.tasks, new Renewer(newId));
  const entryPoints: IdMap = new Map();
  const others: IdMap = new Map(Object.entries(options.copiedIds ?? {}));
  remapReferences(
    tasks,
    {
      ...referenceMaps(ids, options, false),
      milestones: others,
      sla: new Map(Object.entries(options.copiedSlaIds?.sla ?? {})),
      escalation: new Map(Object.entries(options.copiedSlaIds?.escalation ?? {})),
      entryPoints,
      uncopied: new Set(stageTaskIds.filter((id) => !ids.tasks.has(id))),
    },
    newId
  );
  addElements(tasks, stageId);
  return {
    tasks,
    taskIds: Object.fromEntries(ids.tasks),
    elementIds: Object.fromEntries(ids.elements),
    entryPointIds: Object.fromEntries(entryPoints),
  };
}

/** The connector tasks a stage holds outside its task sets, as PO.Frontend's paste renews them. */
const embeddedTasks = (inputs: CaseStageInputs): CaseStageTask[] =>
  [
    (inputs.adhocOrchestrationData as { adhocConnectorTask?: unknown } | undefined)
      ?.adhocConnectorTask,
    (inputs.adhocCaseEndData as { endCaseConnectorTask?: unknown } | undefined)
      ?.endCaseConnectorTask,
  ].filter(isPlainObject) as CaseStageTask[];

/**
 * New ids for a pasted stage: its tasks (connector tasks included), milestones, SLAs and every
 * rule, stage entry and exit rules included.
 */
export function remapStageIds(
  inputs: CaseStageInputs,
  options: RemapStageIdsOptions
): RemappedStageInputs {
  const { newId, stageId } = options;
  // A stage that is not a plain object (a class instance) is not copied by clone: copy its fields.
  const copy = clone(
    isPlainObject(inputs) ? inputs : ({ ...(inputs as object) } as CaseStageInputs)
  );
  const ids = mapTaskIds([...(inputs.tasks ?? []), embeddedTasks(inputs)], newId, stageId);
  const renew = new Renewer(newId);
  // Milestones first: a condition object held there too gets its milestone id.
  const milestones: IdMap = new Map();
  remapConditions(copy.milestones as CaseStageCondition[] | undefined, renew, milestones);
  const slaIds = remapSlas(copy.slaRules, renew);
  const sets = [...(copy.tasks ?? []), embeddedTasks(copy)];
  remapTasks(sets, ids.tasks, renew);
  remapConditions(copy.entryConditions, renew);
  remapConditions(copy.exitConditions, renew);
  const entryPoints: IdMap = new Map();
  const withOthers = (map: IdMap, copied?: Readonly<Record<string, string>>): IdMap =>
    new Map([...Object.entries(copied ?? {}), ...map]);
  remapReferences(
    copy,
    {
      ...referenceMaps(ids, options, true),
      milestones: withOthers(milestones, options.copiedIds),
      sla: withOthers(slaIds.sla, options.copiedSlaIds?.sla),
      escalation: withOthers(slaIds.escalation, options.copiedSlaIds?.escalation),
      entryPoints,
      uncopied: new Set(),
    },
    newId
  );
  addElements(sets, stageId);
  return {
    inputs: copy,
    taskIds: Object.fromEntries(ids.tasks),
    elementIds: Object.fromEntries(ids.elements),
    milestoneIds: Object.fromEntries(milestones),
    slaIds: Object.fromEntries(slaIds.sla),
    escalationIds: Object.fromEntries(slaIds.escalation),
    entryPointIds: Object.fromEntries(entryPoints),
  };
}
