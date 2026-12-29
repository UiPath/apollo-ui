import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import {
  CASE_STAGE_EVENT_NODE_TYPE,
  CASE_STAGE_TASK_NODE_TYPE,
  caseManagementStageManifest,
  CASE_STAGE_CONTAINER_HANDLE_IDS as IDS,
  isCaseStageChildTrigger,
} from './case-flow.manifest';

/**
 * The expanded stage's projection: a stage's stored tasks and rules (case JSON `data.inputs`) drawn
 * as child nodes and edges of the stage, and the edited children written back. Rules are the truth:
 * every edge drawn here is derived from a rule, and `childrenToStage` turns edge edits back into rules.
 *
 * Drawn here: tasks, the `runs-sequentially` chain (Start → first task set → next set …), each
 * exit condition's `selected-tasks-completed` rule and `required-tasks-completed` rule (from every
 * `isRequired` task) as task → Complete or Exit edges, and the entry rules of
 * a task that does not run in the sequence: `selected-tasks-completed` and `task-exited` (task →
 * task) and `current-stage-entered` (Start → task). Every other rule is kept as stored.
 *
 * A rule's task gets no edge when another task of the same rule already implies it: a task that
 * runs after it in the sequence cannot finish first, unless it can be skipped (a `runs-sequentially`
 * rule with a `conditionExpression`). The rule still stores it, so the case editor shows it.
 */

/** A rule inside a condition (case JSON `rules: Rule[][]`). */
export interface CaseStageRule extends Record<string, unknown> {
  id?: string;
  rule: string;
  selectedTasksIds?: string[];
  /** `runs-sequentially` only: the task is skipped when this does not hold. */
  conditionExpression?: string;
}

export interface CaseStageCondition extends Record<string, unknown> {
  id?: string;
  displayName?: string;
  rules?: CaseStageRule[][];
  /** Exit conditions only: `true` draws the condition on Complete, otherwise on Exit. */
  marksStageComplete?: boolean;
}

/** A case JSON task. Fields this file does not read are kept as stored. */
export interface CaseStageTask extends Record<string, unknown> {
  id: string;
  displayName?: string;
  /** Counted by the stage's `required-tasks-completed` rules. */
  isRequired?: boolean;
  entryConditions?: CaseStageCondition[];
}

export interface CaseStageInputs extends Record<string, unknown> {
  /** Task sets: sequential tasks of a set start when the previous set's sequential tasks finish. */
  tasks?: CaseStageTask[][];
  entryConditions?: CaseStageCondition[];
  exitConditions?: CaseStageCondition[];
}

export interface CaseStageNodeLike {
  id: string;
  data?: { inputs?: CaseStageInputs } & Record<string, unknown>;
}

/**
 * The node a host draws for a task: its node type and data. Return `undefined` for the generic task.
 * Projected edges end at the generic task's handle ids, `input` and `output`. Set `taskHandles` to
 * `false` for a node type without them: no edges are drawn at it, and `childrenToStage`, given the
 * same resolver, keeps its rules as stored.
 */
export type ResolveStageTask = (
  task: CaseStageTask
) => { type: string; data?: Record<string, unknown>; taskHandles?: boolean } | undefined;

export interface StageToChildrenOptions {
  resolveTask?: ResolveStageTask;
  /**
   * The node a host draws for an event rule (one of `STAGE_EVENT_RULES`). Return `undefined` for
   * the generic event node, labelled with the rule kind. The rule is kept in `data.stageRule`.
   */
  resolveEvent?: (
    rule: CaseStageRule
  ) => { type: string; data?: Record<string, unknown> } | undefined;
}

export interface StageChildren {
  nodes: Node[];
  edges: Edge[];
}

const TASK_INPUT = 'input';
const TASK_OUTPUT = 'output';
const LAYOUT = { x: 144, y: 128, column: 208, row: 176 } as const;

const RUNS_SEQUENTIALLY = 'runs-sequentially';

// As in PO.Frontend, an empty `rules` list reads as the sequence and a missing one does not.
const isSequenceCondition = (condition: CaseStageCondition): boolean =>
  condition.rules?.flat().every((rule) => rule.rule === RUNS_SEQUENTIALLY) ?? false;

/** A rule group that holds only `runs-sequentially`: the task may start in its turn. */
const isSequenceGroup = (group: CaseStageRule[]): boolean =>
  group.length > 0 && group.every((rule) => rule.rule === RUNS_SEQUENTIALLY);

/** The conditions without their `runs-sequentially` groups; a condition left empty goes. */
function withoutSequence(conditions: CaseStageCondition[]): CaseStageCondition[] {
  return conditions.flatMap((condition) => {
    if (isSequenceCondition(condition)) return [];
    if (!condition.rules?.some(isSequenceGroup)) return [condition];
    const rules = condition.rules.filter((group) => !isSequenceGroup(group));
    return rules.length > 0 ? [{ ...condition, rules }] : [];
  });
}

/** A task runs sequentially when every entry condition holds only `runs-sequentially` rules, as in PO.Frontend. */
export function isSequentialTask(task: CaseStageTask): boolean {
  const conditions = task.entryConditions ?? [];
  return conditions.length > 0 && conditions.every(isSequenceCondition);
}

/**
 * A task with a turn in the sequence: a condition or rule group made only of `runs-sequentially`
 * (a condition with an empty `rules` list counts, as in PO.Frontend), alone or next to its own entry
 * rules. A group that pairs `runs-sequentially` with another rule is not a turn.
 * Only an `isSequentialTask` task is drawn in the sequence, as PO.Frontend runs it: a task with its
 * own entry rules too starts on those, and the next set does not wait for it.
 */
export function inSequence(task: CaseStageTask): boolean {
  return (task.entryConditions ?? []).some(
    (condition) => isSequenceCondition(condition) || !!condition.rules?.some(isSequenceGroup)
  );
}

function stageInputs(stage: CaseStageNodeLike): CaseStageInputs {
  return stage.data?.inputs ?? {};
}

/** The stored task sets, keeping only tasks with an id, each id once. */
function taskSets(inputs: CaseStageInputs): CaseStageTask[][] {
  const seen = new Set<string>();
  return (inputs.tasks ?? []).map((set) =>
    (Array.isArray(set) ? set : []).filter((task) => {
      if (typeof task?.id !== 'string' || seen.has(task.id)) return false;
      seen.add(task.id);
      return true;
    })
  );
}

/** Each set's tasks in the sequence, empty sets dropped: the chain Start → sets[0] → sets[1] … */
function sequentialSets(sets: CaseStageTask[][]): CaseStageTask[][] {
  return sets.map((set) => set.filter(isSequentialTask)).filter((set) => set.length > 0);
}

export const stageStartEdgeId = (stageId: string, taskId: string) =>
  `${stageId}:${IDS.start}->${taskId}`;
export const stageSequenceEdgeId = (fromTaskId: string, toTaskId: string) =>
  `${fromTaskId}->${toTaskId}`;

/**
 * Whether a sequential task always runs once its turn comes: one of its conditions has no rules or
 * no `conditionExpression` in any group. PO.Frontend's chained conditions (without sequential task
 * groups) skip a task on the expressions of a condition even beside a group without one.
 */
function alwaysRuns(task: CaseStageTask): boolean {
  return (task.entryConditions ?? []).some(
    (condition) =>
      !condition.rules?.length ||
      condition.rules.every((group) => group.every((rule) => !rule.conditionExpression))
  );
}

/** `implies(a, b)`: task `b` finishing means task `a` finished first. */
type Implies = (a: string, b: string) => boolean;

/**
 * A task of set i starts only after set i-1 finished or was skipped, so a task that always runs is
 * finished before any task of a later sequential set can finish.
 */
function sequenceImplies(
  sets: CaseStageTask[][],
  /** Tasks drawn without handles: no implication runs to or from them, so each keeps its rule. */
  undrawn: ReadonlySet<string> = new Set()
): Implies {
  const index = new Map<string, number>();
  const runs = new Set<string>();
  sequentialSets(sets).forEach((set, i) => {
    for (const task of set) {
      index.set(task.id, i);
      if (alwaysRuns(task)) runs.add(task.id);
    }
  });
  return (a, b) => {
    if (undrawn.has(a) || undrawn.has(b)) return false;
    const from = index.get(a);
    const to = index.get(b);
    return from !== undefined && to !== undefined && from < to && runs.has(a);
  };
}

/**
 * The rule's tasks that get an edge: known tasks that no other task of the rule implies. Only
 * completion is implied, so every task of a `task-exited` rule is drawn.
 */
function drawnMembers(
  rule: CaseStageRule,
  taskIds: Set<string>,
  implies: Implies,
  requiredIds: readonly string[] = []
): string[] {
  const members = rule.rule === REQUIRED_TASKS ? requiredIds : (rule.selectedTasksIds ?? []);
  const known = [...new Set(members)].filter((id) => taskIds.has(id));
  if (!COMPLETION_RULES.has(rule.rule)) return known;
  return known.filter((id) => !known.some((other) => other !== id && implies(id, other)));
}

/**
 * Rules that wait for something outside the stage's tasks. Each is drawn as an event node with an
 * edge into what it starts: a task (entry rule) or Complete / Exit (exit rule).
 */
export const STAGE_EVENT_RULES: ReadonlySet<string> = new Set([
  'sla-status-change',
  'wait-for-connector',
  'api-event',
  'milestones-recorded',
  'adhoc',
  'timer',
]);

/** Encodes an id part for a CSS selector: `encodeURIComponent` leaves `'` as is. */
const selectorSafe = (part: string) => encodeURIComponent(part).replace(/'/g, '%27');

/**
 * The event node id of an event rule: its owner (task or stage) and the rule's key, both encoded
 * because React Flow puts node ids in CSS selectors, where a quote breaks them.
 */
export const stageEventNodeId = (ownerId: string, ruleKey: string) =>
  `${selectorSafe(ownerId)}:event:${selectorSafe(ruleKey)}`;

/** Completes when every `isRequired` task of the stage has completed; it names no tasks. */
const REQUIRED_TASKS = 'required-tasks-completed';
/** Rules that wait for tasks to complete, so a later sequential task implies an earlier one. */
const COMPLETION_RULES = new Set(['selected-tasks-completed', REQUIRED_TASKS]);
const EXIT_TASK_RULES = new Set(['selected-tasks-completed', REQUIRED_TASKS]);

/** The stage's required task ids, in stored order. */
function requiredTaskIds(sets: CaseStageTask[][]): string[] {
  return sets
    .flat()
    .filter((task) => task.isRequired === true)
    .map((task) => task.id);
}

/** A drawn rule edge, with where its rule sits so a write-back can find it. */
interface RuleEdge {
  edge: Edge;
  condition: number;
  group: number;
  rule: number;
  /** The task the edge comes from, the stage for Start, or the event node of an event rule. */
  source: string;
  /** The stored rule the edge stands for. */
  stored: CaseStageRule;
}

/** Task entry rules drawn as task → task edges. */
const TASK_RULES = new Set(['selected-tasks-completed', 'task-exited']);
/** The task entry rule drawn as Start → task. */
const STAGE_ENTERED = 'current-stage-entered';

/**
 * A task that starts on its own entry rules rather than the sequence. Its incoming edges are those
 * rules: Start for `current-stage-entered`, a task for `selected-tasks-completed` or `task-exited`.
 */
export function hasEntryRules(task: CaseStageTask): boolean {
  return (task.entryConditions?.length ?? 0) > 0 && !isSequentialTask(task);
}

/** The edges a list of conditions draws: `draw` gives the sources of one rule. */
function conditionEdges(
  conditions: CaseStageCondition[] | undefined,
  draw: (rule: CaseStageRule, ruleKey: string) => string[],
  edgeFor: (
    source: string,
    ruleKey: string,
    rule: CaseStageRule,
    condition: CaseStageCondition
  ) => Edge
): RuleEdge[] {
  const result: RuleEdge[] = [];
  (conditions ?? []).forEach((condition, c) =>
    condition.rules?.forEach((group, g) =>
      group.forEach((rule, r) => {
        // JSON keeps a stored id such as '1' apart from the index 1.
        const ruleKey = JSON.stringify([condition.id ?? c, rule.id ?? [g, r]]);
        for (const source of draw(rule, ruleKey)) {
          result.push({
            edge: edgeFor(source, ruleKey, rule, condition),
            condition: c,
            group: g,
            rule: r,
            source,
            stored: rule,
          });
        }
      })
    )
  );
  return result;
}

function exitRuleEdges(
  stageId: string,
  inputs: CaseStageInputs,
  taskIds: Set<string>,
  implies: Implies,
  requiredIds: readonly string[]
): RuleEdge[] {
  return conditionEdges(
    inputs.exitConditions,
    (rule, ruleKey) =>
      EXIT_TASK_RULES.has(rule.rule)
        ? drawnMembers(rule, taskIds, implies, requiredIds)
        : STAGE_EVENT_RULES.has(rule.rule)
          ? [stageEventNodeId(stageId, ruleKey)]
          : [],
    (source, ruleKey, rule, condition) => ({
      id: `${stageId}:${ruleKey}:${source}`,
      source,
      sourceHandle: TASK_OUTPUT,
      target: stageId,
      targetHandle: condition.marksStageComplete ? IDS.complete : IDS.exit,
      data: { rule: rule.rule },
    })
  );
}

/**
 * PO.Frontend ignores a whole entry condition whose first rule is `runs-sequentially`, so none of
 * its rules is drawn. Its rules are emptied rather than dropped, so the other conditions keep their
 * index and are found on write-back.
 */
const drawnEntryCondition = (condition: CaseStageCondition): CaseStageCondition =>
  condition.rules?.[0]?.[0]?.rule === RUNS_SEQUENTIALLY ? { ...condition, rules: [] } : condition;

function entryRuleEdges(
  stageId: string,
  task: CaseStageTask,
  taskIds: Set<string>,
  implies: Implies
): RuleEdge[] {
  if (!hasEntryRules(task)) return [];
  const others = new Set([...taskIds].filter((id) => id !== task.id));
  return conditionEdges(
    task.entryConditions?.map(drawnEntryCondition),
    (rule, ruleKey) =>
      rule.rule === STAGE_ENTERED
        ? [stageId]
        : TASK_RULES.has(rule.rule)
          ? drawnMembers(rule, others, implies)
          : STAGE_EVENT_RULES.has(rule.rule)
            ? [stageEventNodeId(task.id, ruleKey)]
            : [],
    (source, ruleKey, rule) => ({
      id: `${task.id}:${ruleKey}:${source}`,
      source,
      sourceHandle: source === stageId ? IDS.start : TASK_OUTPUT,
      target: task.id,
      targetHandle: TASK_INPUT,
      data: { rule: rule.rule },
    })
  );
}

/**
 * The stage's tasks as child nodes (`parentId` = the stage, node id = task id) and the edges its
 * rules draw. Sequential task sets are laid out as columns; other tasks go in a row below them.
 * The nodes keep to the stage (`extent: 'parent'`), so grow the stage to fit them before they are
 * drawn, for example with `ensureContainersFitChildren` from `utils/container`.
 */
export function stageToChildren(
  stage: CaseStageNodeLike,
  options: StageToChildrenOptions = {}
): StageChildren {
  const inputs = stageInputs(stage);
  const sets = taskSets(inputs);
  const chain = sequentialSets(sets);
  const sequentialIds = new Set(chain.flat().map((task) => task.id));
  const others = sets.flat().filter((task) => !sequentialIds.has(task.id));
  const tallest = Math.max(0, ...chain.map((set) => set.length));

  const toNode = (task: CaseStageTask, position: { x: number; y: number }): Node => {
    const resolved = options.resolveTask?.(task);
    const type = resolved?.type ?? CASE_STAGE_TASK_NODE_TYPE;
    return {
      id: task.id,
      type,
      position,
      parentId: stage.id,
      extent: 'parent',
      data: resolved?.data ?? {
        nodeType: type,
        version: '1.0.0',
        display: { label: task.displayName ?? task.id },
      },
    };
  };

  const nodes = [
    ...chain.flatMap((set, column) =>
      set.map((task, row) =>
        toNode(task, { x: LAYOUT.x + column * LAYOUT.column, y: LAYOUT.y + row * LAYOUT.row })
      )
    ),
    ...others.map((task, column) =>
      toNode(task, { x: LAYOUT.x + column * LAYOUT.column, y: LAYOUT.y + tallest * LAYOUT.row })
    ),
  ];

  const noHandles = withoutTaskHandles(sets, options.resolveTask);
  const edges = stageEdges(stage, noHandles);

  // Event nodes go in a row below the tasks.
  const eventRow = LAYOUT.y + (tallest + (others.length > 0 ? 1 : 0)) * LAYOUT.row;
  stageRuleEntries(stage.id, inputs, sets, noHandles)
    .filter((entry) => STAGE_EVENT_RULES.has(entry.stored.rule))
    .forEach((entry, column) => {
      const resolved = options.resolveEvent?.(entry.stored);
      const type = resolved?.type ?? CASE_STAGE_EVENT_NODE_TYPE;
      nodes.push({
        id: entry.source,
        type,
        position: { x: LAYOUT.x + column * LAYOUT.column, y: eventRow },
        parentId: stage.id,
        extent: 'parent',
        data: {
          ...(resolved?.data ?? {
            nodeType: type,
            version: '1.0.0',
            display: { label: entry.stored.displayName ?? entry.stored.rule },
          }),
          stageRule: entry.stored,
        },
      });
    });
  if (noHandles.size === 0) return { nodes, edges };
  return { nodes, edges: edges.filter((edge) => !touches(edge, noHandles)) };
}

/** The rule edges of the tasks' entry rules and the stage's exit rules, with where each rule sits. */
function stageRuleEntries(
  stageId: string,
  inputs: CaseStageInputs,
  sets: CaseStageTask[][],
  undrawn: ReadonlySet<string>
): RuleEdge[] {
  const taskIds = new Set(sets.flat().map((task) => task.id));
  const implies = sequenceImplies(sets, undrawn);
  return [
    ...sets.flat().flatMap((task) => entryRuleEdges(stageId, task, taskIds, implies)),
    ...exitRuleEdges(stageId, inputs, taskIds, implies, requiredTaskIds(sets)),
  ];
}

/**
 * Every edge the stage's rules draw, including those at `undrawn` tasks (drawn without handles,
 * so they imply nothing). stageToChildren leaves out the edges at `undrawn` tasks.
 */
function stageEdges(stage: CaseStageNodeLike, undrawn: ReadonlySet<string>): Edge[] {
  const inputs = stageInputs(stage);
  const sets = taskSets(inputs);
  const chain = sequentialSets(sets);
  const edges: Edge[] = [
    ...(chain[0] ?? []).map((task) => ({
      id: stageStartEdgeId(stage.id, task.id),
      source: stage.id,
      sourceHandle: IDS.start,
      target: task.id,
      targetHandle: TASK_INPUT,
    })),
    ...chain.slice(1).flatMap((set, i) =>
      (chain[i] ?? []).flatMap((from) =>
        set.map((to) => ({
          id: stageSequenceEdgeId(from.id, to.id),
          source: from.id,
          sourceHandle: TASK_OUTPUT,
          target: to.id,
          targetHandle: TASK_INPUT,
        }))
      )
    ),
  ];
  edges.push(...stageRuleEntries(stage.id, inputs, sets, undrawn).map((entry) => entry.edge));

  return edges;
}

/** The stored tasks the host draws with a node type that has no `input`/`output` handles. */
function withoutTaskHandles(
  sets: CaseStageTask[][],
  resolveTask: ResolveStageTask | undefined
): Set<string> {
  if (!resolveTask) return new Set();
  return new Set(
    sets
      .flat()
      .filter((task) => resolveTask(task)?.taskHandles === false)
      .map((task) => task.id)
  );
}

const touches = (edge: Edge, ids: Set<string>) => ids.has(edge.source) || ids.has(edge.target);

export interface ChildrenToStageOptions {
  /**
   * Whether a child of the stage is a task. Defaults to every child but an event node (the generic
   * event node type, or a node with `data.stageRule`, which stands for its rule), a case stage and
   * a trigger (as validateStageConnection refuses those as children). A host with its own stage
   * type passes this to leave that type out too.
   */
  isTask?: (node: Node) => boolean;
  /**
   * The task name for a new or renamed child. Defaults to its label. A host whose `resolveTask` draws
   * a label other than the name (such as "RPA: Approve") gives this, to read the name back from it.
   */
  taskName?: (node: Node) => string | undefined;
  /**
   * The stored task for a child node the stage does not have yet. Defaults to `{ id, displayName }`.
   * A required task it returns has no edge on the canvas until the children are drawn again.
   */
  createTask?: (node: Node) => CaseStageTask;
  /** A new condition (`'c'`) or rule (`'r'`) id that is not in `taken`. */
  generateId?: (prefix: 'c' | 'r', taken: ReadonlySet<string>) => string;
  /**
   * The resolver given to `stageToChildren`: a task drawn without task handles keeps its edges, and
   * the label it drew is not read as a rename.
   */
  resolveTask?: ResolveStageTask;
}

const ID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function defaultGenerateId(prefix: string, taken: ReadonlySet<string>): string {
  for (;;) {
    let id = prefix;
    for (let i = 0; i < 8; i++) id += ID_CHARS.charAt(Math.floor(Math.random() * ID_CHARS.length));
    if (!taken.has(id)) return id;
  }
}

function isDefaultTask(node: Node): boolean {
  const type = node.type ?? '';
  const category =
    (node as { category?: unknown }).category ??
    (node.data as { category?: unknown } | undefined)?.category;
  return (
    type !== CASE_STAGE_EVENT_NODE_TYPE &&
    (node.data as { stageRule?: unknown } | undefined)?.stageRule === undefined &&
    type !== caseManagementStageManifest.nodeType &&
    type !== 'stickyNote' &&
    !isCaseStageChildTrigger(type) &&
    category !== 'trigger' &&
    category !== 'case-management-trigger'
  );
}

function nodeLabel(node: Node): string | undefined {
  const label = (node.data as { display?: { label?: unknown } } | undefined)?.display?.label;
  return typeof label === 'string' ? label : undefined;
}

function conditionIds(inputs: CaseStageInputs, tasks: CaseStageTask[]): Set<string> {
  const ids = new Set<string>();
  const add = (conditions: CaseStageCondition[] | undefined) => {
    for (const condition of conditions ?? []) {
      if (condition.id) ids.add(condition.id);
      for (const rule of condition.rules?.flat() ?? []) if (rule.id) ids.add(rule.id);
    }
  };
  add(inputs.entryConditions);
  add(inputs.exitConditions);
  for (const task of tasks) add(task.entryConditions);
  return ids;
}

/** Each stored sequence task's predecessors: the stage (Start) or the tasks of the set before. */
function storedSequence(sets: CaseStageTask[][], stageId: string): Map<string, Set<string>> {
  const chain = sequentialSets(sets);
  const before = new Map<string, Set<string>>();
  chain.forEach((set, i) => {
    for (const task of set)
      before.set(task.id, new Set(i === 0 ? [stageId] : (chain[i - 1] ?? []).map((t) => t.id)));
  });
  return before;
}

/**
 * Orders the sequential tasks into sets from the edges: a task's set is the longest path to it
 * from Start. A task with a sequence edge out but none in starts the sequence, so an edge kept
 * after its Start edge was deleted still writes back. Tasks in a cycle share one set, and the
 * tasks after the cycle still come after it. A cycle with no edge into it goes after the others.
 */
function layerSequence(
  starts: Set<string>,
  predecessors: Map<string, Set<string>>,
  order: string[]
): string[][] {
  const sources = new Set([...predecessors.values()].flatMap((set) => [...set]));
  const sequential = order.filter(
    (id) => starts.has(id) || predecessors.has(id) || sources.has(id)
  );
  const component = cycleGroups(sequential, predecessors);
  const parents = new Map<string, Set<string>>();
  for (const id of sequential) {
    const group = component.get(id) as string;
    const linked = parents.get(group) ?? new Set<string>();
    for (const p of predecessors.get(id) ?? []) {
      const parent = component.get(p);
      if (parent !== undefined && parent !== group) linked.add(parent);
    }
    parents.set(group, linked);
  }
  const members = new Map<string, string[]>();
  for (const id of sequential) {
    const group = component.get(id) as string;
    members.set(group, [...(members.get(group) ?? []), id]);
  }
  // A cycle that nothing leads into goes after every set reached from Start, and so does what follows it.
  const afterReached = sequential.length;
  const depth = new Map<string, number>();
  const depthOf = (group: string): number => {
    const known = depth.get(group);
    if (known !== undefined) return known;
    depth.set(group, 0);
    const unreached =
      !parents.get(group)?.size && !members.get(group)?.some((id) => starts.has(id));
    let d = (members.get(group)?.length ?? 0) > 1 && unreached ? afterReached : 0;
    for (const parent of parents.get(group) ?? []) d = Math.max(d, depthOf(parent) + 1);
    depth.set(group, d);
    return d;
  };
  const sets: string[][] = [];
  for (const id of sequential) (sets[depthOf(component.get(id) as string)] ??= []).push(id);
  return sets.filter((set) => set?.length);
}

/** Each task's strongly connected group (Tarjan), named by one of its tasks. */
function cycleGroups(ids: string[], predecessors: Map<string, Set<string>>): Map<string, string> {
  const known = new Set(ids);
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const group = new Map<string, string>();
  const visit = (id: string): void => {
    const i = index.size;
    index.set(id, i);
    low.set(id, i);
    stack.push(id);
    onStack.add(id);
    for (const p of predecessors.get(id) ?? []) {
      if (!known.has(p)) continue;
      if (!index.has(p)) {
        visit(p);
        low.set(id, Math.min(low.get(id) as number, low.get(p) as number));
      } else if (onStack.has(p)) {
        low.set(id, Math.min(low.get(id) as number, index.get(p) as number));
      }
    }
    if (low.get(id) !== i) return;
    for (;;) {
      const member = stack.pop() as string;
      onStack.delete(member);
      group.set(member, id);
      if (member === id) break;
    }
  };
  for (const id of ids) if (!index.has(id)) visit(id);
  return group;
}

/**
 * The task sets as ids, keeping the stored grouping: layer k of the sequence goes in the stored set
 * that held the k-th sequential set (new layers after the stored sets), other stored tasks stay in
 * their set, and new non-sequential tasks get a set each at the end.
 */
function arrangeSets(
  sets: CaseStageTask[][],
  layers: string[][],
  order: string[],
  sequentialIds: Set<string>,
  stored: Map<string, CaseStageTask>
): string[][] {
  const sequentialRows = sets.flatMap((set, row) => (set.some(isSequentialTask) ? [row] : []));
  const target = new Map<string, number>();
  layers.forEach((layer, k) => {
    const row = sequentialRows[k] ?? sets.length + (k - sequentialRows.length);
    for (const id of layer) target.set(id, row);
  });
  sets.forEach((set, row) => {
    for (const task of set)
      if (!sequentialIds.has(task.id) && order.includes(task.id)) target.set(task.id, row);
  });
  const rows: string[][] = [];
  sets.forEach((set, row) => {
    rows[row] = set.map((task) => task.id).filter((id) => target.get(id) === row);
  });
  for (const id of layers.flat()) {
    const row = target.get(id) as number;
    rows[row] ??= [];
    if (!rows[row].includes(id)) rows[row].push(id);
  }
  const added = order.filter((id) => !stored.has(id) && !sequentialIds.has(id)).map((id) => [id]);
  return [...rows.filter((row) => row?.length), ...added];
}

/**
 * Writes a stage's edited children back to its `inputs`: tasks added, removed or renamed, the
 * sequential order from Start and task → task edges, and Complete/Exit edges as exit rules.
 *
 * - An edge into a task is one of its entry rules when it was drawn from one, when the task has
 *   entry rules (`hasEntryRules`), or when its source task has them. These are written the same
 *   way as Complete/Exit edges: a new task edge adds a `selected-tasks-completed` condition, a new
 *   Start edge a `current-stage-entered` one, and the task keeps its other conditions. A task
 *   stored with a `runs-sequentially` rule beside its own entry rules (`mixesTaskRules`) is drawn
 *   and written as a task with entry rules, and keeps that rule as stored. A new edge must not make
 *   one: refuse it with `wouldMixTaskRules`.
 * - Every other Start or task edge is the sequence. A task with one, in or out, joins it with a
 *   `runs-sequentially` condition; a task in the sequence with none loses that condition.
 * - A deleted task's place in the sequence closes up. A sequence task whose edges to the next set
 *   were all deleted leaves the sequence with an entry rule for what it waited for.
 * - A removed Complete/Exit edge removes its task from that rule, with the tasks it alone implied;
 *   an emptied rule, then condition, goes. A deleted task is removed from every rule here that names it.
 * - A new Complete/Exit edge adds a new condition with `selected-tasks-completed` for its task.
 * - A removed `required-tasks-completed` edge sets its task, and the required tasks it alone
 *   implied, to `isRequired: false`; the rule goes once no task is required. A reconnected one
 *   (its `data.rule` says so) makes its new task required.
 *
 * `nodes` and `edges` may be the whole canvas: only the stage's children and their edges are read.
 * Draw the children again after a write that changed what they show (inputs changed anywhere but
 * the canvas, or a required task from `createTask`): an edge the canvas lacks reads as deleted.
 * Malformed stored tasks are not kept: a task with no id, a task whose id repeats an earlier one,
 * and a set that is not a list (stageToChildren draws none of them either).
 */
export function childrenToStage(
  stage: CaseStageNodeLike,
  nodes: readonly Node[],
  edges: readonly Edge[],
  options: ChildrenToStageOptions = {}
): CaseStageInputs {
  const inputs = stageInputs(stage);
  const sets = taskSets(inputs);
  const stored = new Map(sets.flat().map((task) => [task.id, task]));
  const stageRuleOf = (node: Node) =>
    (node.data as { stageRule?: { rule?: unknown } } | undefined)?.stageRule;
  // A node with a stage rule, or the generic event node, is an event whatever the host's `isTask`
  // says.
  const isTask = (node: Node) =>
    stageRuleOf(node) === undefined &&
    node.type !== CASE_STAGE_EVENT_NODE_TYPE &&
    (options.isTask ?? isDefaultTask)(node);
  const noHandles = withoutTaskHandles(sets, options.resolveTask);
  // The event rules stageToChildren drew, by event node id.
  const storedEvents = new Map(
    stageRuleEntries(stage.id, inputs, sets, noHandles)
      .filter((entry) => STAGE_EVENT_RULES.has(entry.stored.rule))
      .map((entry) => [entry.source, entry.stored])
  );
  const children = nodes.filter((node) => node.parentId === stage.id && isTask(node));
  const childIds = new Set(children.map((node) => node.id));
  // Only an event that stands for a rule: its own, or the stored one its projected id names.
  // Another one (a new event node with no rule yet) writes nothing, so its edges are left out.
  const events = new Map(
    nodes
      .filter(
        (node) =>
          node.parentId === stage.id &&
          !isTask(node) &&
          (typeof stageRuleOf(node)?.rule === 'string' || storedEvents.has(node.id))
      )
      .map((node) => [node.id, node])
  );

  const tasks = new Map<string, CaseStageTask>();
  for (const node of children) {
    const existing = stored.get(node.id);
    const label = nodeLabel(node);
    const task = existing ??
      options.createTask?.(node) ?? { id: node.id, displayName: options.taskName?.(node) ?? label };
    // Only a label that differs from the one stageToChildren drew is a rename: a task with no name
    // is drawn with its id, and a host resolver may draw its own label (such as "RPA: Approve").
    const drawn =
      existing &&
      (nodeLabel({ data: options.resolveTask?.(existing)?.data } as Node) ??
        existing.displayName ??
        existing.id);
    const renamed = existing !== undefined && label !== undefined && label !== drawn;
    const name = renamed ? (options.taskName?.(node) ?? label) : undefined;
    tasks.set(node.id, renamed ? { ...existing, displayName: name } : task);
  }

  // A task drawn without task handles has no edges on the canvas: its stored ones stand.
  const withStored =
    noHandles.size === 0
      ? edges
      : [...edges, ...stageEdges(stage, noHandles).filter((edge) => touches(edge, noHandles))];
  const inside = sameIdsAsProjection(stage, withStored, noHandles).filter(
    (edge) =>
      (childIds.has(edge.source) || events.has(edge.source) || edge.source === stage.id) &&
      (childIds.has(edge.target) || edge.target === stage.id)
  );
  const storedIds = new Set(stored.keys());
  const implies = sequenceImplies(sets, noHandles);
  const taken = conditionIds(inputs, [...tasks.values()]);
  const generateId = options.generateId ?? defaultGenerateId;
  const reserve = (prefix: 'c' | 'r') => {
    const id = generateId(prefix, taken);
    taken.add(id);
    return id;
  };
  const context: WriteContext = { childIds, storedIds, implies, reserve };

  // An edge into a task is one of its entry rules when it was drawn from one, when the task has
  // only entry rules, or when it comes from a task with only entry rules. Otherwise it is the
  // sequence.
  const drawnRules = new Map(
    sets.flat().map((task) => [task.id, entryRuleEdges(stage.id, task, storedIds, implies)])
  );
  const drawnRuleIds = new Set([...drawnRules.values()].flat().map((entry) => entry.edge.id));
  // Tasks that start on their own entry rules.
  const ruleOnly = new Set([...tasks.values()].filter(hasEntryRules).map((task) => task.id));
  const isRuleEdge = (edge: Edge): boolean => {
    if (!tasks.has(edge.target)) return false;
    if (drawnRuleIds.has(edge.id) || events.has(edge.source)) return true;
    const rule = (edge.data as { rule?: unknown } | undefined)?.rule;
    if (rule === STAGE_ENTERED || (typeof rule === 'string' && TASK_RULES.has(rule))) return true;
    return ruleOnly.has(edge.target) || ruleOnly.has(edge.source);
  };
  const intoTask = inside.filter(
    (edge) =>
      childIds.has(edge.target) &&
      edge.source !== edge.target &&
      (childIds.has(edge.source) ||
        events.has(edge.source) ||
        (edge.source === stage.id && edge.sourceHandle === IDS.start))
  );
  // A task with no entry conditions whose every incoming edge is an entry rule starts on those
  // rules, so the edges out of it are its successors' entry rules too: one save gives what saving
  // edge by edge gives.
  for (let grew = true; grew; ) {
    grew = false;
    for (const [id, task] of tasks) {
      if (ruleOnly.has(id) || (task.entryConditions?.length ?? 0) > 0) continue;
      const incoming = intoTask.filter((edge) => edge.target === id);
      if (incoming.length > 0 && incoming.every(isRuleEdge)) {
        ruleOnly.add(id);
        grew = true;
      }
    }
  }
  const ruleEdgesIn = intoTask.filter(isRuleEdge);
  const sequenceEdges = intoTask.filter((edge) => !isRuleEdge(edge));

  const starts = new Set(
    sequenceEdges.filter((edge) => edge.source === stage.id).map((edge) => edge.target)
  );
  const predecessors = new Map<string, Set<string>>();
  for (const edge of sequenceEdges) {
    if (edge.source === stage.id) continue;
    const set = predecessors.get(edge.target) ?? new Set<string>();
    set.add(edge.source);
    predecessors.set(edge.target, set);
  }

  // A deleted task's place in the sequence closes up: what came after it now follows what came before.
  const storedBefore = storedSequence(sets, stage.id);
  const storedAfter = new Map<string, Set<string>>();
  for (const [id, before] of storedBefore)
    for (const p of before) storedAfter.set(p, (storedAfter.get(p) ?? new Set()).add(id));
  const deletedIds = new Set([...storedIds].filter((id) => !childIds.has(id)));
  const through = (id: string, next: Map<string, Set<string>>): Set<string> => {
    const found = new Set<string>();
    const walk = (from: string, seen: Set<string>) => {
      for (const other of next.get(from) ?? []) {
        if (seen.has(other)) continue;
        seen.add(other);
        if (deletedIds.has(other)) walk(other, seen);
        else found.add(other);
      }
    };
    walk(id, new Set([id]));
    return found;
  };
  // What leads into a task now, and the part of it drawn in this save.
  const into = (id: string) => [
    ...(starts.has(id) ? [stage.id] : []),
    ...(predecessors.get(id) ?? []),
  ];
  // Taken from the canvas, before the close-up below adds links of its own.
  const drawnNow = new Map(
    [...childIds].map((id) => {
      const before = storedBefore.get(id) ?? new Set<string>();
      return [id, into(id).filter((p) => !before.has(p))] as const;
    })
  );
  const drawnInto = (id: string) => drawnNow.get(id) ?? [];
  // Not when a sequence edge drawn in this save replaces every stored one into the task, from
  // somewhere other than what the deleted tasks waited for: that edge says where it goes.
  for (const [id, before] of storedBefore) {
    if (!childIds.has(id)) continue;
    const gone = [...before].filter((p) => deletedIds.has(p));
    if (gone.length === 0) continue;
    const closure = new Set(gone.flatMap((p) => [...through(p, storedBefore)]));
    const kept = into(id).some((p) => before.has(p));
    const drawn = drawnInto(id);
    if (drawn.length > 0 && !kept && !drawn.some((p) => closure.has(p))) continue;
    for (const p of closure) {
      if (p === stage.id) starts.add(id);
      else if (childIds.has(p)) predecessors.set(id, (predecessors.get(id) ?? new Set()).add(p));
    }
  }

  // A sequence task whose edges to the next set were all deleted no longer holds that set back:
  // it leaves the sequence and keeps what it waited for as an entry rule. Only a task still in its
  // stored place (no new edge into it) that always runs: a skip condition has no other home.
  const deadEnds = new Map<string, string[]>();
  const leadsOn = new Set([...predecessors.values()].flatMap((set) => [...set]));
  const inChain = (id: string) => starts.has(id) || predecessors.has(id) || leadsOn.has(id);
  // How many sets come before a task as the canvas now draws them. Relaxed a bounded number of
  // times, so a drawn cycle gives the same answer whatever the order.
  const depths = new Map<string, number>();
  for (let round = 0; round <= childIds.size; round++) {
    let moved = false;
    for (const [id, set] of predecessors) {
      const value = Math.min(
        childIds.size,
        Math.max(0, ...[...set].map((p) => (depths.get(p) ?? 0) + 1))
      );
      if (value === (depths.get(id) ?? 0)) continue;
      depths.set(id, value);
      moved = true;
    }
    if (!moved) break;
  }
  const depth = (id: string) => depths.get(id) ?? 0;
  const nowAfter = new Map<string, string[]>();
  for (const [id, set] of predecessors)
    for (const p of set) nowAfter.set(p, [...(nowAfter.get(p) ?? []), id]);
  // Decided on the canvas as drawn, then applied, so the order of the tasks does not matter.
  const restores: Array<[string, string]> = [];
  for (const [id, after] of storedAfter) {
    if (id === stage.id || after.size === 0 || !childIds.has(id) || leadsOn.has(id)) continue;
    if (!starts.has(id) && !predecessors.has(id)) continue;
    // A task given a new edge in that puts it as deep as a stored successor still in the chain
    // no longer holds that successor back: it was moved, not cut off.
    const reached = [...through(id, storedAfter)].filter(
      (next) => childIds.has(next) && inChain(next)
    );
    if (drawnInto(id).length > 0 && reached.some((next) => depth(next) <= depth(id))) continue;
    // A task now drawn after one of its stored successors, or after what follows them now, was
    // moved, not cut off.
    const later = new Set<string>();
    const queue = [...after];
    while (queue.length > 0) {
      const next = queue.pop() as string;
      if (later.has(next)) continue;
      later.add(next);
      queue.push(...(storedAfter.get(next) ?? []), ...(nowAfter.get(next) ?? []));
    }
    if ([...(predecessors.get(id) ?? [])].some((p) => later.has(p))) continue;
    // A stored successor (through deleted tasks) still in the chain that no longer waits for it.
    if (![...through(id, storedAfter)].some((next) => childIds.has(next) && inChain(next)))
      continue;
    // A skip expression on its turn has no other home: a start rule would gate it, not skip it.
    // Decided by its turns alone: another entry rule does not give the skip a home.
    const turns = (tasks.get(id)?.entryConditions ?? []).flatMap((condition) =>
      (condition.rules ?? []).filter(isSequenceGroup)
    );
    if (
      turns.length > 0 &&
      turns.every((group) => group.some((rule) => rule.conditionExpression))
    ) {
      // Its edges out come back, so the edit is undone rather than turned round. Not into a
      // task given a new place in this save.
      for (const next of after)
        if (childIds.has(next) && drawnInto(next).length === 0) restores.push([id, next]);
      continue;
    }
    deadEnds.set(id, [...(predecessors.get(id) ?? [])]);
  }
  // A task skipped by its expression does not complete, so a task cut off to wait for it would
  // never start: that cut-off is undone too, its edges out restored.
  const canBeSkipped = (id: string) => {
    const task = tasks.get(id);
    return task !== undefined && isSequentialTask(task) && !alwaysRuns(task);
  };
  for (let undone = true; undone; ) {
    undone = false;
    for (const [id, waits] of deadEnds) {
      const restored = restores.filter(([, next]) => next === id).map(([source]) => source);
      if (![...waits, ...restored].some(canBeSkipped)) continue;
      deadEnds.delete(id);
      for (const next of storedAfter.get(id) ?? [])
        if (childIds.has(next) && drawnInto(next).length === 0) restores.push([id, next]);
      undone = true;
    }
  }
  for (const id of deadEnds.keys()) {
    starts.delete(id);
    predecessors.delete(id);
  }
  for (const [id, next] of restores) {
    // A cut-off task waits for the restored one in its entry rule instead.
    const waits = deadEnds.get(next);
    if (waits) {
      if (!waits.includes(id)) waits.push(id);
      continue;
    }
    predecessors.set(next, (predecessors.get(next) ?? new Set()).add(id));
    if (!storedBefore.get(next)?.has(stage.id)) starts.delete(next);
  }

  // Stored order first, then new children in canvas order.
  const order = [
    ...sets
      .flat()
      .map((task) => task.id)
      .filter((id) => childIds.has(id)),
    ...children.map((node) => node.id).filter((id) => !stored.has(id)),
  ];
  const layers = layerSequence(starts, predecessors, order);
  const sequentialIds = new Set(layers.flat());

  // An event node's rule, read only for an edge that is new or moved: its `data.stageRule`, or
  // the stored rule its id was drawn from. A rule is edited in the stage data, not on the node;
  // the host then projects the stage again, which refreshes `data.stageRule`.
  const exitDrawnEntries = exitRuleEdges(
    stage.id,
    inputs,
    storedIds,
    implies,
    requiredTaskIds(sets)
  );
  const eventRule = (id: string): CaseStageRule | undefined => {
    const rule =
      (events.get(id)?.data as { stageRule?: CaseStageRule } | undefined)?.stageRule ??
      storedEvents.get(id);
    return rule && typeof rule.rule === 'string' ? { ...rule, id: reserve('r') } : undefined;
  };

  for (const [id, task] of tasks) {
    const drawn = drawnRules.get(id) ?? [];
    const present = ruleEdgesIn.filter((edge) => edge.target === id);
    const entryConditions = writeRuleEdges(
      task.entryConditions,
      drawn,
      present,
      TASK_RULES,
      context,
      (edge) => {
        if (events.has(edge.source)) {
          const rule = eventRule(edge.source);
          return rule ? { rules: [[rule]] } : undefined;
        }
        return {
          rules: [
            [
              edge.source === stage.id
                ? { id: reserve('r'), rule: STAGE_ENTERED }
                : {
                    id: reserve('r'),
                    rule:
                      (edge.data as { rule?: unknown } | undefined)?.rule === 'task-exited'
                        ? 'task-exited'
                        : 'selected-tasks-completed',
                    selectedTasksIds: [edge.source],
                  },
            ],
          ],
        };
      }
    );
    if (entryConditions === task.entryConditions) continue;
    const { entryConditions: _dropped, ...rest } = task;
    tasks.set(id, entryConditions?.length ? { ...rest, entryConditions } : rest);
  }

  // Each `runs-sequentially` rule becomes a wait for what came before, in place: its condition,
  // its group and its fields stay.
  const cutOff = (conditions: CaseStageCondition[], waitsFor: string[]) => {
    const wait = (rule: CaseStageRule): CaseStageRule => {
      const { selectedTasksIds: _old, ...kept } = rule;
      const rest = { ...kept, id: rule.id ?? reserve('r') };
      return waitsFor.length > 0
        ? { ...rest, rule: 'selected-tasks-completed', selectedTasksIds: [...waitsFor] }
        : { ...rest, rule: STAGE_ENTERED };
    };
    let found = false;
    const converted = conditions.map((condition) => {
      const rules = condition.rules ?? [];
      if (!rules.some(isSequenceGroup)) return condition;
      // A turn with a skip expression goes: the task has a turn without one, and a start rule
      // would gate the task rather than skip it.
      const next = rules.flatMap((group) =>
        group.length === 0
          ? []
          : !isSequenceGroup(group)
            ? [group]
            : group.some((rule) => rule.conditionExpression)
              ? []
              : [group.map(wait)]
      );
      // A wait is found only where a turn without a skip expression became one.
      found ||= rules.some(
        (group) => isSequenceGroup(group) && !group.some((rule) => rule.conditionExpression)
      );
      return { ...condition, id: condition.id ?? reserve('c'), rules: next };
    });
    // Any other sequence condition (no rules, or empty groups) goes, and so does one left empty.
    const next = withoutSequence(converted).filter((condition) => condition.rules?.length !== 0);
    if (!found) next.push({ id: reserve('c'), rules: [[wait({ rule: RUNS_SEQUENTIALLY })]] });
    return next;
  };

  // Joining the sequence adds a `runs-sequentially` condition; leaving it removes that condition.
  for (const [id, task] of tasks) {
    const sequential = sequentialIds.has(id);
    const waitsFor = deadEnds.get(id);
    if (waitsFor) {
      tasks.set(id, { ...task, entryConditions: cutOff(task.entryConditions ?? [], waitsFor) });
      continue;
    }
    // A task stored with a turn beside its own rules keeps both: it is not in the drawn sequence.
    // Read that from the stored task, as this save may already have added an entry rule.
    const was = stored.get(id);
    if (sequential ? inSequence(task) : !inSequence(task) || (was && mixesTaskRules(was))) continue;
    const entryConditions = sequential
      ? [...(task.entryConditions ?? []), { rules: [[{ rule: RUNS_SEQUENTIALLY }]] }]
      : withoutSequence(task.entryConditions ?? []);
    const { entryConditions: _dropped, ...rest } = task;
    tasks.set(id, entryConditions.length > 0 ? { ...rest, entryConditions } : rest);
  }

  // A removed `required-tasks-completed` edge makes its task optional, with the required tasks it
  // alone implied. A reconnected one (it carries its rule) makes its new task required. As in
  // PO.Frontend, `isRequired` belongs to the task and every required rule of the stage reads it.
  const requiredIds = requiredTaskIds(sets);
  const exitDrawn = exitDrawnEntries;
  const exitPresent = inside.filter(
    (edge) =>
      edge.target === stage.id &&
      (edge.targetHandle === IDS.complete || edge.targetHandle === IDS.exit) &&
      (childIds.has(edge.source) || events.has(edge.source))
  );
  const exitPresentKeys = new Set(exitPresent.map(edgeKey));
  const exitDrawnKeys = new Set(exitDrawn.map((entry) => edgeKey(entry.edge)));
  const requiredDrawn = exitDrawn.filter((entry) => entry.edge.data?.rule === REQUIRED_TASKS);
  // A canvas that kept a required edge under another id (a reconnect saved before) still has it.
  // A drawn edge is only itself: another required rule's edge at the same handle can go alone.
  const keptRequired = new Set(
    exitPresent
      .filter((edge) => edge.data?.rule === REQUIRED_TASKS && !exitDrawnKeys.has(edgeKey(edge)))
      .map((edge) => `${edge.source}|${edge.targetHandle}`)
  );
  const missingRequired = requiredDrawn.filter(
    (entry) =>
      !exitPresentKeys.has(edgeKey(entry.edge)) &&
      !keptRequired.has(`${entry.source}|${entry.edge.targetHandle}`)
  );
  const optional = new Set(
    missingRequired.filter((entry) => childIds.has(entry.source)).map((entry) => entry.source)
  );
  const keepsEdge = (id: string) =>
    keptRequired.has(`${id}|${IDS.complete}`) || keptRequired.has(`${id}|${IDS.exit}`);
  if (optional.size > 0) {
    const visible = drawnMembers({ rule: REQUIRED_TASKS }, storedIds, implies, requiredIds);
    // A task whose kept edge the canvas still shows keeps the tasks it implies, drawn or not.
    const kept = requiredIds.filter(
      (id) => childIds.has(id) && !optional.has(id) && (visible.includes(id) || keepsEdge(id))
    );
    for (const id of requiredIds) {
      if (visible.includes(id) || !childIds.has(id) || keepsEdge(id)) continue;
      const impliedByRemoved = [...optional].some((other) => implies(id, other));
      // A deleted task keeps implying, as for selected tasks: its own rule entry just goes.
      const stillImplied =
        kept.some((other) => implies(id, other)) ||
        visible.some((other) => deletedIds.has(other) && implies(id, other));
      if (impliedByRemoved && !stillImplied) optional.add(id);
    }
  }
  // A reconnect keeps its handle: a required edge moved to the other handle is a removal plus a
  // new edge, as one `isRequired` flag cannot say "required for Exit only". Its old task may have
  // been deleted in the same save.
  const requiredTargets = new Set(missingRequired.map((entry) => entry.edge.targetHandle ?? ''));
  const drawnHandle = new Map(
    requiredDrawn.map((entry) => [entry.edge.id, entry.edge.targetHandle])
  );
  const madeRequired = exitPresent.filter(
    (edge) =>
      childIds.has(edge.source) &&
      !exitDrawnKeys.has(edgeKey(edge)) &&
      edge.data?.rule === REQUIRED_TASKS &&
      requiredTargets.has(edge.targetHandle ?? '') &&
      (drawnHandle.get(edge.id) ?? edge.targetHandle) === edge.targetHandle
  );
  for (const id of optional) {
    const task = tasks.get(id);
    if (task?.isRequired === true) tasks.set(id, { ...task, isRequired: false });
  }
  for (const edge of madeRequired) {
    const task = tasks.get(edge.source);
    if (task && task.isRequired !== true) tasks.set(edge.source, { ...task, isRequired: true });
  }
  // The rule goes only when a deleted edge made the last required task optional: deleting a task
  // changes no rule.
  const requiredLeft =
    requiredIds.length === 0 ||
    optional.size === 0 ||
    [...tasks.values()].some((task) => task.isRequired === true);

  // A kept required edge from a required task is that rule, drawn or not (a later required task
  // may imply it now): it adds no condition.
  const requiredHandles = new Set<string>(
    (inputs.exitConditions ?? [])
      .filter((condition) => condition.rules?.flat().some((rule) => rule.rule === REQUIRED_TASKS))
      .map((condition) => (condition.marksStageComplete ? IDS.complete : IDS.exit))
  );
  const isRequiredRule = (edge: Edge) =>
    !exitDrawnKeys.has(edgeKey(edge)) &&
    edge.data?.rule === REQUIRED_TASKS &&
    tasks.get(edge.source)?.isRequired === true &&
    requiredHandles.has(edge.targetHandle ?? '');

  const nextTasks = arrangeSets(sets, layers, order, sequentialIds, stored).map((set) =>
    set.map((id) => tasks.get(id) as CaseStageTask)
  );

  const exitConditions = writeRuleEdges(
    inputs.exitConditions,
    exitDrawn,
    exitPresent.filter((edge) => !isRequiredRule(edge)),
    new Set(['selected-tasks-completed']),
    { ...context, requiredLeft },
    (edge) => {
      const rule = events.has(edge.source)
        ? eventRule(edge.source)
        : { id: reserve('r'), rule: 'selected-tasks-completed', selectedTasksIds: [edge.source] };
      if (!rule) return undefined;
      return {
        ...(edge.targetHandle === IDS.complete
          ? { marksStageComplete: true }
          : { type: 'exit-only' }),
        rules: [[rule]],
      };
    },
    {
      condition: (condition) => (condition.marksStageComplete ? IDS.complete : IDS.exit),
      edge: (edge) => edge.targetHandle ?? '',
    }
  );

  return {
    ...inputs,
    // A stage stored with no `tasks` field keeps none until a task is added.
    ...(inputs.tasks !== undefined || nextTasks.length > 0 ? { tasks: nextTasks } : {}),
    ...(exitConditions !== undefined ? { exitConditions } : {}),
  };
}

/**
 * A task in the sequence that also starts on its own entry rules. PO.Frontend's case editor makes a
 * task one or the other, never both.
 */
export function mixesTaskRules(task: CaseStageTask): boolean {
  return inSequence(task) && !isSequentialTask(task);
}

/** The fields of a new connection that `wouldMixTaskRules` reads. */
export interface StageChildConnection {
  source: string;
  sourceHandle?: string | null;
  target: string;
  targetHandle?: string | null;
}

/**
 * Whether adding `connection` to the canvas would make a task both run in the sequence and start on
 * its own entry rules (`mixesTaskRules`), as an edge from a task outside the sequence into a task in
 * it would. Pass it to validateStageConnection's `mixesRules` to refuse such an edge. A task stored
 * with both is not counted: only a task the connection newly mixes is.
 */
export function wouldMixTaskRules(
  stage: CaseStageNodeLike,
  nodes: readonly Node[],
  edges: readonly Edge[],
  connection: StageChildConnection,
  options?: ChildrenToStageOptions
): boolean {
  const mixed = (inputs: CaseStageInputs) =>
    new Set(
      (inputs.tasks ?? [])
        .flat()
        .filter(mixesTaskRules)
        .map((task) => task.id)
    );
  const before = mixed(childrenToStage(stage, nodes, edges, options));
  const added: Edge = { ...connection, id: `${connection.source}->${connection.target}:new` };
  const after = mixed(childrenToStage(stage, nodes, [...edges, added], options));
  return [...after].some((id) => !before.has(id));
}

interface WriteContext {
  childIds: Set<string>;
  storedIds: Set<string>;
  implies: Implies;
  reserve: (prefix: 'c' | 'r') => string;
  /** Exit conditions only: `false` when the edits left no task required, though some was before. */
  requiredLeft?: boolean;
}

const connectionKey = (edge: Edge) =>
  `${edge.source}|${edge.sourceHandle ?? ''}|${edge.target}|${edge.targetHandle ?? ''}`;
const edgeKey = (edge: Edge) => `${edge.id}|${connectionKey(edge)}`;

const ruleOf = (edge: Edge) => (edge.data as { rule?: unknown } | undefined)?.rule;

/**
 * Whether a canvas edge can be the projected edge at its connection: it names no rule, or the
 * same one. An edge with no rule is a host's copy of an earlier edge, which may since have taken
 * another rule from the properties panel.
 */
function sameRule(edge: Edge, projected: Edge): boolean {
  const rule = ruleOf(edge);
  return typeof rule !== 'string' || rule === ruleOf(projected);
}

/**
 * The edges with the projection's ids. A host that keeps its canvas edges after a write-back
 * still has the id React Flow gave a drawn edge; when it is the only edge at a connection the
 * projection also draws once, it gets the projected id, so the next write-back sees no change.
 */
function sameIdsAsProjection(
  stage: CaseStageNodeLike,
  edges: readonly Edge[],
  undrawn: ReadonlySet<string>
): Edge[] {
  const projected = stageEdges(stage, undrawn);
  const projectedIds = new Set(projected.map((edge) => edge.id));
  const count = <T>(items: readonly T[], key: (item: T) => string) => {
    const counts = new Map<string, number>();
    for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
    return counts;
  };
  const projectedCount = count(projected, connectionKey);
  const canvasCount = count(edges, connectionKey);
  const projectedAt = new Map(projected.map((edge) => [connectionKey(edge), edge]));
  return edges.map((edge) => {
    const key = connectionKey(edge);
    const match = projectedAt.get(key);
    if (
      !match ||
      projectedIds.has(edge.id) ||
      projectedCount.get(key) !== 1 ||
      canvasCount.get(key) !== 1 ||
      // A different rule at the same connection is a new rule, not the projected one.
      !sameRule(edge, match)
    )
      return edge;
    return { ...edge, id: match.id };
  });
}

/**
 * Writes edge edits back to a list of conditions. `drawn` is what the stored conditions draw,
 * `present` the edges into the same place now. A removed edge takes its source out of the rule
 * (with the tasks it alone implied), or the whole rule when the rule names no tasks. An emptied
 * rule, then condition, goes. A deleted task leaves every rule that names it. Each added edge
 * gets a new condition from `create`. Returns the stored list when nothing changed.
 */
function writeRuleEdges(
  conditions: CaseStageCondition[] | undefined,
  drawn: RuleEdge[],
  present: readonly Edge[],
  memberRules: Set<string>,
  { childIds, storedIds, implies, reserve, requiredLeft }: WriteContext,
  create: (edge: Edge) => Omit<CaseStageCondition, 'id'> | undefined,
  place: { condition: (condition: CaseStageCondition) => string; edge: (edge: Edge) => string } = {
    condition: () => '',
    edge: () => '',
  }
): CaseStageCondition[] | undefined {
  // An edge keeps its rule by id: a host that changes the rule on an edge also gives it a new id.
  const presentKeys = new Set(present.map(edgeKey));
  const drawnKeys = new Set(drawn.map((entry) => edgeKey(entry.edge)));
  // A task a rule already names, at the same place: its edge is that rule even when it is not
  // drawn (another task of the rule implies it), so a canvas that kept the edge adds nothing.
  const namedIn = (list: CaseStageCondition[] | undefined) =>
    new Set(
      (list ?? []).flatMap((condition) =>
        (condition.rules ?? [])
          .flat()
          .filter((rule) => memberRules.has(rule.rule))
          .flatMap((rule) =>
            (rule.selectedTasksIds ?? []).map(
              (id) => `${id}|${place.condition(condition)}|${rule.rule}`
            )
          )
      )
    );
  const edgeRule = (edge: Edge) => {
    const rule = ruleOf(edge);
    return typeof rule === 'string' && memberRules.has(rule) ? rule : 'selected-tasks-completed';
  };

  // Removed: a drawn edge that is gone, or whose task was deleted.
  const removed = new Map<string, Set<string>>();
  for (const entry of drawn) {
    const deleted = storedIds.has(entry.source) && !childIds.has(entry.source);
    if (presentKeys.has(edgeKey(entry.edge)) && !deleted) continue;
    const ruleKey = `${entry.condition}.${entry.group}.${entry.rule}`;
    const set = removed.get(ruleKey) ?? new Set<string>();
    set.add(entry.source);
    removed.set(ruleKey, set);
  }
  const deletedTasks = new Set([...storedIds].filter((id) => !childIds.has(id)));
  const notDrawn = present.filter((edge) => !drawnKeys.has(edgeKey(edge)));
  // A kept edge keeps its task in every rule at that place that names it: the canvas shows the
  // task leading there, so no rule loses it to another task's edge going.
  const keptEdges = new Set(
    notDrawn.map((edge) => `${edge.source}|${place.edge(edge)}|${edgeRule(edge)}`)
  );
  const named = namedIn(conditions);
  const added = notDrawn.filter(
    (edge) => !named.has(`${edge.source}|${place.edge(edge)}|${edgeRule(edge)}`)
  );
  const namesDeleted = (conditions ?? []).some((condition) =>
    condition.rules
      ?.flat()
      .some((rule) => rule.selectedTasksIds?.some((id) => deletedTasks.has(id)))
  );
  if (removed.size === 0 && added.length === 0 && !namesDeleted) return conditions;

  const next: CaseStageCondition[] = [];
  (conditions ?? []).forEach((condition, c) => {
    let changed = false;
    const rules = condition.rules
      ?.map((group, g) =>
        group.flatMap((rule, r) => {
          const drop = removed.get(`${c}.${g}.${r}`);
          // Its edges come from the required tasks: a rule that lost an edge goes once no task is
          // required. Another required rule stays, for the case editor to flag.
          if (rule.rule === REQUIRED_TASKS) {
            // Only an edge deleted from a task still on the canvas edits it: a deleted task does not.
            const edited = drop && [...drop].some((id) => childIds.has(id));
            if (!edited || requiredLeft !== false) return [rule];
            changed = true;
            return [];
          }
          if (!memberRules.has(rule.rule) || !rule.selectedTasksIds) {
            if (drop) {
              changed = true;
              return [];
            }
            if (!rule.selectedTasksIds?.some((id) => deletedTasks.has(id))) return [rule];
            changed = true;
            const ids = rule.selectedTasksIds.filter((id) => !deletedTasks.has(id));
            return ids.length > 0 ? [{ ...rule, selectedTasksIds: ids }] : [];
          }
          let selectedTasksIds = rule.selectedTasksIds.filter(
            (id) => !drop?.has(id) && !deletedTasks.has(id)
          );
          // An edge removed from a task that is still there takes the tasks it alone implied,
          // but not one whose own edge the canvas kept.
          if (drop && [...drop].some((id) => childIds.has(id))) {
            const visible = drawnMembers(rule, storedIds, implies);
            const kept = visible.filter((id) => selectedTasksIds.includes(id));
            const at = place.condition(condition);
            selectedTasksIds = selectedTasksIds.filter(
              (id) =>
                !storedIds.has(id) ||
                visible.includes(id) ||
                keptEdges.has(`${id}|${at}|${rule.rule}`) ||
                kept.some((other) => implies(id, other)) ||
                [...drop].some((other) => deletedTasks.has(other) && implies(id, other))
            );
          }
          if (selectedTasksIds.length === rule.selectedTasksIds.length) return [rule];
          changed = true;
          return selectedTasksIds.length > 0 ? [{ ...rule, selectedTasksIds }] : [];
        })
      )
      .filter((group) => group.length > 0);
    if (!changed) {
      next.push(condition);
      return;
    }
    if (rules && rules.length > 0) next.push({ ...condition, rules });
  });

  for (const edge of added) {
    const id = reserve('c');
    const condition = create(edge);
    if (condition) next.push({ id, ...condition });
  }
  return conditions === undefined && next.length === 0 ? undefined : next;
}
