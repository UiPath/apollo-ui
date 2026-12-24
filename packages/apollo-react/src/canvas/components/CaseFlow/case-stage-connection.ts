import type { ValidationResult } from '../../utils/constraint-validator';
import {
  CASE_STAGE_EVENT_NODE_TYPE,
  caseManagementStageManifest,
  CASE_STAGE_CONTAINER_HANDLE_IDS as IDS,
  isCaseStageChildTrigger,
} from './case-flow.manifest';

/** The fields of a canvas node this check reads. */
export interface StageConnectionNode {
  id: string;
  type?: string;
  parentId?: string;
  /** The node's manifest category, when the host knows it: a trigger category is never a child. */
  category?: string;
  data?: unknown;
}

export interface StageConnection {
  source: string;
  sourceHandle?: string | null;
  target: string;
  targetHandle?: string | null;
}

export interface ValidateStageConnectionOptions {
  /** Whether a node is a case stage. Defaults to the stage manifest's node type. */
  isStage?: (node: StageConnectionNode) => boolean;
  /**
   * The canvas edges. Given, a connection between two tasks of a stage that would close a loop of
   * tasks is refused, since a loop has no order to write back (A → B → C plus C → A). Edges through
   * an event or the stage itself are not read: they write no order. A task drawn without task
   * handles keeps its stored edges off the canvas: add them (stageToChildren's edges at that task)
   * so a loop through it is seen too.
   */
  edges?: readonly StageConnection[];
  /**
   * Whether a connection into a task would make that task both run in the sequence and start on its
   * own entry rules. Pass `wouldMixTaskRules` from the projection: such a connection is refused.
   */
  mixesRules?: (connection: StageConnection) => boolean;
}

const isCaseStage = (node: StageConnectionNode) =>
  node.type === caseManagementStageManifest.nodeType;

/** The handle ids the projection gives a stage child. */
const CHILD_INPUT = 'input';
const CHILD_OUTPUT = 'output';

const invalid = (reason: string): ValidationResult => ({ valid: false, reason });
const VALID: ValidationResult = { valid: true };

/**
 * Keeps a stage's children inside its rules, whatever node type a child is, so a host can use its
 * own nodes as stage tasks. Checks by parent, not by node type. A child's handles must be the
 * projection's `input` and `output`:
 *
 * - Start leads only to a task of its own stage.
 * - A task leads to a task or event of the same stage, its stage's Complete or Exit, or another
 *   stage's entry.
 * - An event (generic event node, or a node with `data.stageRule`) leads to a task of its stage, or its stage's Complete or Exit.
 * - Nothing else leads into a stage's task, Complete or Exit.
 * - A stage or a trigger placed inside a stage is never its task: any connection to it is refused.
 *
 * Returns `undefined` when the connection touches no stage child or inner handle: the host's usual
 * check applies. Call it first in the host's `isValidConnection`. The manifests let any node type be
 * a stage child, so this parent check is what keeps a connection inside its stage.
 */
/** Whether `from` leads to `to` along `edges`, not passing through a stage. */
function reaches(
  edges: readonly StageConnection[],
  from: string,
  to: string,
  passes: (id: string) => boolean
): boolean {
  const seen = new Set([from]);
  const queue = [from];
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    if (id === to) return true;
    if (!passes(id)) continue;
    for (const edge of edges) {
      if (edge.source === id && !seen.has(edge.target)) {
        seen.add(edge.target);
        queue.push(edge.target);
      }
    }
  }
  return false;
}

export function validateStageConnection(
  connection: StageConnection,
  getNode: (id: string) => StageConnectionNode | undefined,
  options: ValidateStageConnectionOptions = {}
): ValidationResult | undefined {
  const isStage = options.isStage ?? isCaseStage;
  const source = getNode(connection.source);
  const target = getNode(connection.target);
  if (!source || !target) return undefined;

  const parentStage = (node: StageConnectionNode) => {
    if (!node.parentId) return undefined;
    const parent = getNode(node.parentId);
    return parent && isStage(parent) ? parent : undefined;
  };
  // A stage or a trigger inside a stage is never one of its tasks or events.
  const notChild = (node: StageConnectionNode) =>
    isStage(node) ||
    (node.type != null && isCaseStageChildTrigger(node.type)) ||
    node.category === 'trigger' ||
    node.category === 'case-management-trigger';
  for (const node of [source, target]) {
    if (parentStage(node) && notChild(node)) return invalid('A stage holds no stage or trigger.');
  }
  const sourceStage = parentStage(source);
  const targetStage = parentStage(target);
  const fromStart = isStage(source) && connection.sourceHandle === IDS.start;
  const intoRule =
    isStage(target) &&
    (connection.targetHandle === IDS.complete || connection.targetHandle === IDS.exit);
  if (!sourceStage && !targetStage && !fromStart && !intoRule) return undefined;
  // A stage child has the projection's handles: edges leave its output and end at its input. In a
  // loose connection mode a drag can start at an input or end at an output, or name no handle.
  if (
    (sourceStage && connection.sourceHandle !== CHILD_OUTPUT) ||
    (targetStage && connection.targetHandle !== CHILD_INPUT)
  ) {
    return invalid('Connect from an output to an input.');
  }

  // As in childrenToStage: the generic event node, or a host node that carries its event rule.
  const isEvent = (node: StageConnectionNode) =>
    node.type === CASE_STAGE_EVENT_NODE_TYPE ||
    (node.data as { stageRule?: unknown } | undefined)?.stageRule !== undefined;

  const mixes = () =>
    options.mixesRules?.(connection)
      ? invalid('A task runs in the sequence or on its own start rules, not both.')
      : VALID;

  if (fromStart) {
    return targetStage?.id === source.id && !isEvent(target)
      ? mixes()
      : invalid('Start leads only to a task in its own stage.');
  }
  if (intoRule) {
    return sourceStage?.id === target.id
      ? VALID
      : invalid('Only a task or event in this stage leads into its Complete or Exit.');
  }
  if (sourceStage) {
    if (targetStage?.id === sourceStage.id) {
      if (target.id === source.id) return invalid('A node cannot lead into itself.');
      if (
        options.edges &&
        !isEvent(source) &&
        !isEvent(target) &&
        reaches(options.edges, target.id, source.id, (id) => {
          const node = getNode(id);
          // Only the stage's own tasks: a path through a node outside it is not a loop in the stage.
          return node?.parentId === sourceStage.id && !notChild(node) && !isEvent(node);
        })
      ) {
        return invalid('This connection would close a loop in the stage.');
      }
      if (isEvent(source) && isEvent(target)) {
        return invalid('An event leads only to a task, the Complete or the Exit of its stage.');
      }
      return isEvent(target) ? VALID : mixes();
    }
    if (
      !isEvent(source) &&
      isStage(target) &&
      connection.targetHandle === IDS.entry &&
      target.id !== sourceStage.id
    ) {
      return VALID;
    }
    return invalid(
      isEvent(source)
        ? 'An event leads only to a task, the Complete or the Exit of its stage.'
        : 'A task leads only to a task or event in its stage, the Complete or Exit of its stage, or another stage.'
    );
  }
  return invalid(
    'Only the Start of its stage, or a task or event in the same stage, leads into a task or event.'
  );
}
