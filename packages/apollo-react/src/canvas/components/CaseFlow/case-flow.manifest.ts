/**
 * Case Management Flow Node Manifests
 *
 * Phase 1 manifests for case-management node types.
 * See: https://uipath.atlassian.net/wiki/spaces/~5d0b4d163e70300bc9758674/pages/90446398009/Case+Unified+schema+onboarding
 *
 * Scope (this file): trigger and stage nodes, plus the hidden task and event child nodes of an
 * expanded stage. Exception stage, condition, and edge manifests are intentionally out of scope.
 */

import type {
  CategoryManifest,
  HandleGroupManifest,
  NodeManifest,
} from '../../schema/node-definition';
import { matchesTypePattern } from '../../utils/constraint-validator';

// ============================================================================
// Categories
// ============================================================================

export const caseFlowCategories: CategoryManifest[] = [
  {
    id: 'case-management-trigger',
    name: 'Triggers',
    sortOrder: 0,
    color: 'linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%)',
    colorDark: 'linear-gradient(135deg, #E65100 0%, #EF6C00 100%)',
    icon: 'zap',
    tags: ['trigger', 'start', 'case', 'event'],
  },
  {
    id: 'case-stage',
    name: 'Stages',
    sortOrder: 1,
    color: 'linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%)',
    colorDark: 'linear-gradient(135deg, #0D47A1 0%, #1565C0 100%)',
    icon: 'square-plus',
    tags: ['stage', 'case'],
  },
];

// ============================================================================
// Trigger Nodes
// ============================================================================

export const caseManagementTriggerManifest: NodeManifest = {
  nodeType: 'uipath.case.trigger',
  version: '1.0.0',
  description: 'Entry point for a case management workflow.',
  category: 'case-management-trigger',
  tags: ['trigger', 'start', 'case', 'event', 'timer'],
  sortOrder: 0,
  display: {
    label: 'Trigger',
    description: 'Starts a case instance and triggers a case entered event',
    icon: 'zap',
    shape: 'circle',
    shadow: false,
  },
  handleConfiguration: [
    {
      position: 'right',
      handles: [
        {
          id: 'output',
          type: 'source',
          handleType: 'output',
          showButton: true,
          constraints: {
            minConnections: 1,
            allowedTargetCategories: ['case-stage'],
            forbiddenTargetCategories: ['case-management-trigger', 'case-condition'],
          },
        },
      ],
    },
  ],
  inputDefinition: {
    serviceType: {
      type: 'string',
      enum: ['None', 'Intsvc.EventTrigger', 'timer'],
      nullable: true,
      default: 'None',
    },
    timerType: { type: 'string', nullable: true },
    timeCycle: { type: 'string' },
    context: { type: 'array', items: { type: 'object' } },
    bindings: { type: 'array', items: { type: 'object' } },
  },
  toolbarExtensions: {
    design: {
      actions: [
        {
          id: 'change-trigger-type',
          icon: 'square-mouse-pointer',
          label: 'Change trigger type',
        },
      ],
    },
  },
  suppressDefaultToolbarActions: {
    design: ['breakpoint'],
    debug: ['breakpoint'],
  },
};

// ============================================================================
// Stage Nodes
// ============================================================================

// A stage leads to another stage or, in a flow, to any flow node, but never into a trigger.
// Matched by node type and by the generic `trigger` category: each connector trigger's category
// names its package, so no category list alone covers them all.
const TRIGGER_TYPES = [
  { nodeType: 'uipath.case.trigger' },
  { nodeType: 'core.trigger.*' },
  { nodeType: 'uipath.connector.trigger.*' },
];
// Stage children allow any node type, and a host node may have no category, which a category
// constraint refuses. So triggers are refused there by node type only.
const CHILD_TRIGGER_TYPES = [
  ...TRIGGER_TYPES,
  { nodeType: '*.trigger.*' },
  { nodeType: '*-trigger' },
  { nodeType: '*.first-run' },
];
const STAGE_OUTPUT_CONSTRAINTS = {
  forbiddenTargets: TRIGGER_TYPES,
  forbiddenTargetCategories: ['case-management-trigger', 'trigger'],
};

/**
 * Stage handle ids. Outer handles connect stages to each other; inner handles connect the stage's
 * rules to its tasks and events. `entry` and `completed` keep the ids stage edges already use.
 */
export const CASE_STAGE_CONTAINER_HANDLE_IDS = {
  /** Outer, left: from the case trigger or another stage. */
  entry: 'input',
  /** Outer, right: to the next stage once this one completes. */
  completed: 'output',
  /** Outer, right: to the next stage when this one exits early. */
  exited: 'exit-output',
  /** Inner, left: to the first task of each sequential chain. */
  start: 'start',
  /** Inner, right: from the tasks whose completion completes the stage. */
  complete: 'complete',
  /** Inner, right: from the tasks and events that exit the stage. */
  exit: 'exit',
} as const;

const IDS = CASE_STAGE_CONTAINER_HANDLE_IDS;

export const CASE_STAGE_TASK_NODE_TYPE = 'uipath.case.stage.task';
export const CASE_STAGE_EVENT_NODE_TYPE = 'uipath.case.stage.event';

// A host draws its own nodes as a stage's tasks, so a stage child is any node type, joined at its
// `input` and `output`; only a trigger or a stage never is one. Whether a child is in this stage
// needs its parent id: validateStageConnection checks that.
const STAGE_TYPE = 'uipath.case.stage';
const CHILD_INPUT = { nodeType: '*', handleId: 'input' };
const CHILD_OUTPUT = { nodeType: '*', handleId: 'output' };
const NOT_CHILDREN = [...CHILD_TRIGGER_TYPES, { nodeType: STAGE_TYPE }];

/** Whether a node type is a trigger, which is never a stage child. */
export const isCaseStageChildTrigger = (nodeType: string) =>
  CHILD_TRIGGER_TYPES.some((t) => matchesTypePattern(nodeType, t.nodeType));

/**
 * One Start, Complete and Exit, each an outer handle with a styled notch plus a labelled inner
 * handle. Tasks and events sit inside the stage as child nodes and connect to the inner handles.
 */
const STAGE_HANDLES: HandleGroupManifest[] = [
  {
    position: 'left',
    handles: [
      {
        id: IDS.entry,
        isDefaultForType: true,
        type: 'target',
        handleType: 'input',
        // Any node may lead into a stage: a case trigger, another stage, or, in a flow, a flow
        // trigger or any flow node, so a stage can sit in the middle of a flow.
        notch: { icon: 'dot' },
        handleVisibility: 'always',
      },
    ],
  },
  {
    position: 'left',
    boundary: 'inner',
    handles: [
      {
        id: IDS.start,
        type: 'source',
        handleType: 'output',
        label: 'Start',
        handleVisibility: 'always',
        constraints: {
          allowedTargets: [CHILD_INPUT],
          forbiddenTargets: [...NOT_CHILDREN, { nodeType: CASE_STAGE_EVENT_NODE_TYPE }],
        },
      },
    ],
  },
  {
    position: 'right',
    handles: [
      {
        id: IDS.completed,
        isDefaultForType: true,
        type: 'source',
        handleType: 'output',
        showButton: true,
        notch: { icon: 'dot', color: 'success' },
        handleVisibility: 'always',
        constraints: STAGE_OUTPUT_CONSTRAINTS,
      },
      {
        id: IDS.exited,
        type: 'source',
        handleType: 'output',
        notch: { icon: 'cross', color: 'error' },
        handleVisibility: 'always',
        constraints: STAGE_OUTPUT_CONSTRAINTS,
      },
    ],
  },
  {
    position: 'right',
    boundary: 'inner',
    handles: [
      {
        id: IDS.complete,
        type: 'target',
        handleType: 'input',
        label: 'Complete',
        handleVisibility: 'always',
        constraints: {
          allowedSources: [CHILD_OUTPUT],
          forbiddenSources: NOT_CHILDREN,
        },
      },
      {
        id: IDS.exit,
        type: 'target',
        handleType: 'input',
        label: 'Exit',
        handleVisibility: 'always',
        constraints: {
          allowedSources: [CHILD_OUTPUT],
          forbiddenSources: NOT_CHILDREN,
        },
      },
    ],
  },
];

export const caseManagementStageManifest: NodeManifest = {
  nodeType: STAGE_TYPE,
  version: '1.0.0',
  description: 'A phase of a case that groups the tasks run while the case is in it.',
  category: 'case-stage',
  tags: ['stage', 'case', 'phase'],
  sortOrder: 0,
  display: {
    label: 'Stage',
    description: 'Groups the tasks a case runs while it is in this phase',
    icon: 'square-plus',
    shape: 'container',
    container: { kind: 'case-stage', badge: false, bodyFrame: 'none' },
  },
  handleConfiguration: STAGE_HANDLES,
  // Mirrors the case JSON stage `data.inputs`. The consumer's case schema validates the nested shapes.
  inputDefinition: {
    stageType: {
      type: 'string',
      enum: ['primary', 'secondary'],
      default: 'primary',
    },
    instanceIdPrefix: {
      type: 'string',
      description: 'Prefix for the IDs of the stage instances a case run creates',
    },
    tasks: {
      type: 'array',
      description: 'Task groups, run in order. The tasks in one group run in parallel.',
      items: { type: 'array', items: { type: 'object' } },
      default: [],
    },
    entryConditions: {
      type: 'array',
      description: 'Rules that move the case into this stage',
      items: { type: 'object' },
    },
    exitConditions: {
      type: 'array',
      description: 'Rules that move the case out of this stage',
      items: { type: 'object' },
    },
    slaRules: {
      type: 'array',
      description: 'SLA targets and their escalations',
      items: { type: 'object' },
    },
    milestones: {
      type: 'array',
      description: 'Milestones the case reaches in this stage',
      items: { type: 'object' },
    },
  },
};

// ============================================================================
// Stage Child Nodes
// ============================================================================

// How an expanded stage draws its tasks and exit events. The host projects one node per
// `inputs.tasks` entry and exit event; they are never saved as nodes, and the case JSON is unchanged.
// - Add a task: through the stage (its add-task control writes `inputs.tasks`), and the node appears.
// - Draw task -> task, or task -> Complete / Exit: creates the matching rule.
// - Delete the node: removes the task.
//
// Why `hidden`: BaseNode needs the manifest in the registry to render a node, and every registered
// manifest is otherwise offered in the add-node panel. A task dropped from there onto an empty spot
// has no stage, so nowhere to be saved. `hidden` keeps them out of the panel, its search and the
// toolbox while they still render and connect.

const STAGE = caseManagementStageManifest.nodeType;

/**
 * A stage task: square, icon and label below. The host sets the task's name and type icon through
 * `data.display.label` / `data.display.icon`.
 */
export const caseStageTaskManifest: NodeManifest = {
  nodeType: CASE_STAGE_TASK_NODE_TYPE,
  version: '1.0.0',
  description: 'A task inside an expanded case stage.',
  // A category, so stage handles that check target categories still accept it.
  category: 'case-stage',
  tags: ['task', 'stage', 'case'],
  sortOrder: 0,
  hidden: true,
  display: {
    label: 'Task',
    icon: 'list-checks',
    shape: 'square',
  },
  handleConfiguration: [
    {
      position: 'left',
      handles: [
        {
          id: 'input',
          type: 'target',
          handleType: 'input',
          // From the stage's Start, the task before it, or an event that starts it.
          constraints: {
            allowedSources: [CHILD_OUTPUT, { nodeType: STAGE, handleId: IDS.start }],
            forbiddenSources: [
              ...CHILD_TRIGGER_TYPES,
              { nodeType: STAGE, handleId: IDS.completed },
            ],
          },
        },
      ],
    },
    {
      position: 'right',
      handles: [
        {
          id: 'output',
          type: 'source',
          handleType: 'output',
          // To the next task, an event, the stage's Complete or Exit, or another stage's entry.
          constraints: {
            allowedTargets: [
              CHILD_INPUT,
              { nodeType: STAGE, handleId: IDS.complete },
              { nodeType: STAGE, handleId: IDS.exit },
              { nodeType: STAGE, handleId: IDS.entry },
            ],
            forbiddenTargets: CHILD_TRIGGER_TYPES,
          },
        },
      ],
    },
  ],
};

/**
 * An event in a stage (an SLA change, an API event, a connector event): round. A task can lead into
 * it, and it can start a task, complete the stage or exit it. The host sets its name and icon
 * through `data.display`.
 */
export const caseStageEventManifest: NodeManifest = {
  nodeType: CASE_STAGE_EVENT_NODE_TYPE,
  version: '1.0.0',
  description: 'An event in an expanded case stage.',
  category: 'case-stage',
  tags: ['event', 'stage', 'case'],
  sortOrder: 1,
  hidden: true,
  display: {
    label: 'Event',
    icon: 'bell',
    shape: 'circle',
  },
  handleConfiguration: [
    {
      position: 'left',
      handles: [
        {
          id: 'input',
          type: 'target',
          handleType: 'input',
          // From a task of its stage.
          constraints: {
            allowedSources: [CHILD_OUTPUT],
            forbiddenSources: [...NOT_CHILDREN, { nodeType: CASE_STAGE_EVENT_NODE_TYPE }],
          },
        },
      ],
    },
    {
      position: 'right',
      handles: [
        {
          id: 'output',
          type: 'source',
          handleType: 'output',
          // Into a task, or a stage's Complete or Exit. That they are in its own stage needs the
          // parent id, so the host's connection check covers it.
          constraints: {
            allowedTargets: [
              CHILD_INPUT,
              { nodeType: STAGE, handleId: IDS.complete },
              { nodeType: STAGE, handleId: IDS.exit },
            ],
            forbiddenTargets: [
              ...CHILD_TRIGGER_TYPES,
              { nodeType: STAGE, handleId: IDS.entry },
              { nodeType: CASE_STAGE_EVENT_NODE_TYPE },
            ],
          },
        },
      ],
    },
  ],
};

// ============================================================================
// Combined Manifest
// ============================================================================

export const caseFlowManifest = {
  version: '1.0.0',
  categories: caseFlowCategories,
  nodes: [
    caseManagementTriggerManifest,
    caseManagementStageManifest,
    caseStageTaskManifest,
    caseStageEventManifest,
  ],
};
