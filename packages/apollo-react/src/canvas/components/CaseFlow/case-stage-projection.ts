import type { Edge, Node } from '@uipath/apollo-react/canvas/xyflow/react';
import {
  CASE_STAGE_TASK_NODE_TYPE,
  CASE_STAGE_CONTAINER_HANDLE_IDS as IDS,
} from './case-flow.manifest';

/**
 * The expanded stage's projection: a stage's stored tasks and rules (case JSON `data.inputs`) drawn
 * as child nodes and edges of the stage. Rules are the truth: every edge drawn here is derived from
 * a rule.
 *
 * Drawn here: tasks, the `runs-sequentially` chain (Start → first task set → next set …), each
 * exit condition's `selected-tasks-completed` rule (task → Complete or Exit), and the entry rules of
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
 * `false` for a node type without them: no edges are drawn at it.
 */
export type ResolveStageTask = (
  task: CaseStageTask
) => { type: string; data?: Record<string, unknown>; taskHandles?: boolean } | undefined;

export interface StageToChildrenOptions {
  resolveTask?: ResolveStageTask;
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
function drawnMembers(rule: CaseStageRule, taskIds: Set<string>, implies: Implies): string[] {
  const known = [...new Set(rule.selectedTasksIds ?? [])].filter((id) => taskIds.has(id));
  if (rule.rule !== 'selected-tasks-completed') return known;
  return known.filter((id) => !known.some((other) => other !== id && implies(id, other)));
}

/** A drawn rule edge, with where its rule sits. */
interface RuleEdge {
  edge: Edge;
  condition: number;
  group: number;
  rule: number;
  /** The task the edge comes from, or the stage for Start. */
  source: string;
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
  draw: (rule: CaseStageRule) => string[],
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
        for (const source of draw(rule)) {
          result.push({
            edge: edgeFor(source, ruleKey, rule, condition),
            condition: c,
            group: g,
            rule: r,
            source,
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
  implies: Implies
): RuleEdge[] {
  return conditionEdges(
    inputs.exitConditions,
    (rule) =>
      rule.rule === 'selected-tasks-completed' ? drawnMembers(rule, taskIds, implies) : [],
    (source, ruleKey, _rule, condition) => ({
      id: `${stageId}:${ruleKey}:${source}`,
      source,
      sourceHandle: TASK_OUTPUT,
      target: stageId,
      targetHandle: condition.marksStageComplete ? IDS.complete : IDS.exit,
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
    (rule) =>
      rule.rule === STAGE_ENTERED
        ? [stageId]
        : TASK_RULES.has(rule.rule)
          ? drawnMembers(rule, others, implies)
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
  if (noHandles.size === 0) return { nodes, edges };
  return { nodes, edges: edges.filter((edge) => !touches(edge, noHandles)) };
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
  const taskIds = new Set(sets.flat().map((task) => task.id));
  const implies = sequenceImplies(sets, undrawn);
  for (const task of sets.flat())
    edges.push(...entryRuleEdges(stage.id, task, taskIds, implies).map((entry) => entry.edge));
  edges.push(...exitRuleEdges(stage.id, inputs, taskIds, implies).map((entry) => entry.edge));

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
