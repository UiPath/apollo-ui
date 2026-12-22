/**
 * Child nodes of an expanded case stage.
 *
 * The host projects these from the stage's `inputs.tasks` and exit conditions while the stage is
 * expanded; they are never saved as nodes, and the case JSON is unchanged. They carry no category,
 * so they never show in the add-node panel or the toolbox.
 */

import type { NodeManifest } from '../../schema/node-definition';
import { caseManagementStageManifest, caseManagementTriggerManifest } from './case-flow.manifest';

export const CASE_STAGE_TASK_NODE_TYPE = 'uipath.case.stage.task';
export const CASE_STAGE_EVENT_NODE_TYPE = 'uipath.case.stage.event';

const NEVER_INTO_TRIGGERS = [
  { nodeType: caseManagementTriggerManifest.nodeType },
  { nodeType: 'core.trigger.*' },
  { nodeType: 'uipath.connector.trigger.*' },
];

/**
 * A stage task: square, icon and label below. The host sets the task's name and type icon through
 * `data.display.label` / `data.display.icon`.
 */
export const caseStageTaskManifest: NodeManifest = {
  nodeType: CASE_STAGE_TASK_NODE_TYPE,
  version: '1.0.0',
  description: 'A task inside an expanded case stage.',
  tags: ['task', 'stage', 'case'],
  sortOrder: 0,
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
          // From the stage's Start or the task before it. Events only lead to the stage's Exit.
          constraints: {
            forbiddenSources: [{ nodeType: CASE_STAGE_EVENT_NODE_TYPE }],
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
          // To the next task, the stage's Complete or Exit, or another stage's Start.
          constraints: {
            forbiddenTargets: [{ nodeType: CASE_STAGE_EVENT_NODE_TYPE }, ...NEVER_INTO_TRIGGERS],
          },
        },
      ],
    },
  ],
};

/**
 * An event that can exit a stage (an SLA change, an API event, a connector event): round, with a
 * source handle only. The host sets its name and icon through `data.display`.
 */
export const caseStageEventManifest: NodeManifest = {
  nodeType: CASE_STAGE_EVENT_NODE_TYPE,
  version: '1.0.0',
  description: 'An event that exits an expanded case stage.',
  tags: ['event', 'stage', 'case'],
  sortOrder: 1,
  display: {
    label: 'Event',
    icon: 'bell',
    shape: 'circle',
  },
  handleConfiguration: [
    {
      position: 'right',
      handles: [
        {
          id: 'output',
          type: 'source',
          handleType: 'output',
          // Only into its stage's Exit.
          constraints: {
            allowedTargets: [{ nodeType: caseManagementStageManifest.nodeType }],
          },
        },
      ],
    },
  ],
};

export const caseStageChildManifests: NodeManifest[] = [
  caseStageTaskManifest,
  caseStageEventManifest,
];
