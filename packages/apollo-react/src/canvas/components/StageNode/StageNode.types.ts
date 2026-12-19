import type { NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import type { GroupModificationType } from '../../utils/GroupModificationUtils';
import type { HandleActionEvent, HandleMouseEvent } from '../ButtonHandle';
import type { NodeMenuItem } from '../NodeContextMenu';
import type { ListItem, ToolboxSearchHandler } from '../Toolbox';

enum ElementStatusValues {
  Cancelled = 'Cancelled',
  Completed = 'Completed',
  UserCancelled = 'UserCancelled',
  Failed = 'Failed',
  InProgress = 'InProgress',
  NotExecuted = 'NotExecuted',
  Paused = 'Paused',
  Stopped = 'Stopped',
  Terminated = 'Terminated',
  Warning = 'Warning',
  EarlyExit = 'EarlyExit',
}

export type StageStatus = `${ElementStatusValues}`;
export type StageTaskStatus = `${ElementStatusValues}`;

export type StageSlaIcon = 'warning' | 'error';

export type StageSlaAlert = 'atRisk' | 'breached';

/** The click, or the keypress, that opened a task. */
export type StageTaskActivationEvent = React.MouseEvent | React.KeyboardEvent;

export interface StageTaskItem {
  id: string;
  label: string;
  icon?: React.ReactElement;
  isRequired?: boolean;
  isAdhoc?: boolean;
  isPlaceholder?: boolean;
  isMocked?: boolean;
  taskGroupType?: 'sequential' | 'event-driven' | 'adhoc';
  hasEntryCondition?: boolean;
}

export interface StageTaskContextMenuArgs {
  task: StageTaskItem;
  taskGroupType: 'sequential' | 'event-driven' | 'adhoc';
  isParallel: boolean;
}

export enum StageHeaderChipType {
  Entry = 'entry',
  Exit = 'exit',
  Completion = 'completion',
  ReturnToOrigin = 'returnToOrigin',
  Milestone = 'milestone',
  Optional = 'optional',
  EndsCase = 'endsCase',
}

export interface StageHeaderChip {
  type: StageHeaderChipType;
  count?: number;
  label?: string;
  tooltip?: React.ReactNode;
  onClick?: () => void;
  variant?: 'solid' | 'outline' | 'success';
}

export interface StageNodeBaseProps {
  pendingReplaceTask?: boolean;
  stageDetails: StageNodeDetailsProps;
  taskOptions?: ListItem[];
  /**
   * Overrides the title of the replace-task toolbox, for consumers that open it to answer a
   * question of their own rather than to replace a task. Supply it already translated: Apollo only
   * places it, since the wording belongs to the consumer's catalogues. Defaults to "Replace task".
   */
  replaceTaskToolboxTitle?: string;
  execution?: StageNodeExecutionProps;
  menuItems?: NodeMenuItem[];
  onStageClick?: () => void;
  onStatusClick?: () => void;
  onTaskAdd?: () => void;
  onAddTaskFromToolbox?: (taskItem: ListItem) => void;
  onTaskToolboxSearch?: ToolboxSearchHandler;
  /**
   * A task was opened. `event` is the click or the keypress that opened it, so a host can tell a
   * keyboard activation from a pointer one, e.g. to move focus into the panel it opens:
   * `event && 'key' in event` is true, and narrows `event` to the `KeyboardEvent`, only for a
   * keypress. It is undefined when Apollo opens the task itself, as "Replace task" does.
   */
  onTaskClick?: (taskElementId: string, event?: StageTaskActivationEvent) => void;
  onTaskGroupModification?: (
    groupModificationType: GroupModificationType,
    groupIndex: number,
    taskIndex: number
  ) => void;
  onStageTitleChange?: (newTitle: string) => void;
  onTaskReorder?: (reorderedTasks: StageTaskItem[][]) => void;
  onReplaceTaskFromToolbox?: (newTask: ListItem, groupIndex: number, taskIndex: number) => void;
  onTaskPlay?: (taskId: string) => Promise<void>;
  /**
   * Adds or removes a task's breakpoint from the gutter marker. Only wired up when the stage is
   * read-only (the Debug view): a set breakpoint clicks to remove, and hovering a task without
   * one ghosts in a dot to click. At design time breakpoints stay in the right-click menu, so
   * this is ignored there. Reflect the result back through `execution.taskStatus[id].breakpoint`.
   */
  onTaskBreakpointToggle?: (taskId: string) => void;
  getTaskContextMenuItems?: (args: StageTaskContextMenuArgs) => NodeMenuItem[] | undefined;
  hideParallelOptions?: boolean;
  loadingTaskIds?: ReadonlySet<string>;
  /**
   * Opts the stage into Flow's handle "+": the right source handle shows an add button on hover
   * or selection that calls this on click and starts a connection when dragged. Without it the
   * stage renders plain handles. Hidden while read-only, multi-selected, connecting or dragging.
   */
  onHandleAction?: (event: HandleActionEvent) => void;
  /** Fired when the cursor enters the handle's add button. */
  onHandleMouseEnter?: (event: HandleMouseEvent) => void;
  /** Fired when the cursor leaves the handle's add button. */
  onHandleMouseLeave?: (event: HandleMouseEvent) => void;
  /** Native tooltip for the handle's add button. Supply it already translated. */
  handleAddButtonTitle?: string;
  /**
   * Ids for the stage's handles. Each defaults to `<id>____<target|source>____<side>`. A host whose
   * edges name the manifest's handles (such as `input` and `output`) passes those ids here.
   */
  handleIds?: StageNodeHandleIds;
  /**
   * Draws a source handle on the right of every task, so edges can start at a task. Edges never end
   * at a task on a stage. Ids come from `getStageTaskHandleId`. The host decides where they may go.
   */
  taskSourceHandles?: boolean;
}

/** Overrides for the ids of a stage's four handles. */
export interface StageNodeHandleIds {
  targetLeft?: string;
  sourceRight?: string;
  targetBottom?: string;
  sourceBottom?: string;
}

export interface StageNodeDetailsProps {
  label: string;
  defaultContent?: string;
  icon?: React.ReactElement;
  sla?: string;
  /** @deprecated Not rendered. Pass `execution.stageStatus.slaAlert` instead. */
  slaBreached?: boolean;
  escalation?: string;
  escalationsTriggered?: boolean;
  isException?: boolean;
  isReadOnly?: boolean;
  tasks: StageTaskItem[][];
  selectedTaskId?: string;
  headerChips?: StageHeaderChip[];
  sectionStates?: {
    tasks?: SectionState;
    entryRules?: SectionState;
    exitRules?: SectionState;
    completionRules?: SectionState;
  };
  entryRules?: StageRule[];
  exitRules?: StageRule[];
  completionRules?: StageRule[];
}

export interface StageNodeExecutionProps {
  stageStatus: StageNodeStageExecution;
  taskStatus: StageNodeTaskExecutionsProps;
}

export type StageNodeTaskExecutionsProps = Record<string, StageTaskExecution>;

export interface StageNodeStageExecution {
  status?: StageStatus;
  label?: string;
  /** How long the stage has run, in milliseconds. Rendered as its 3 largest units next to a clock. */
  durationMs?: number;
  /**
   * Optional localised label for the duration, e.g. `"Duration:"`. Screen readers read it in front
   * of the value; the header shows a clock icon in its place. Supply it already translated.
   */
  durationLabel?: string;
  /**
   * @deprecated Pass `durationMs` instead and let Apollo format it. A pre-formatted string
   * is rendered verbatim, so it cannot be shortened to the largest units in a way that
   * holds across locales.
   */
  duration?: string;
  /**
   * Shown, with `slaIcon`, in the duration's place while the stage has none, e.g. a not-started
   * stage's SLA budget.
   */
  slaText?: string;
  slaIcon?: StageSlaIcon;
  /** SLA health shown in a badge on the card's top edge. Keep `'breached'` on a stage that finished late. */
  slaAlert?: StageSlaAlert;
  /** A person has the next move in this stage. Shown in the top-edge badge, after any SLA state. */
  actionRequired?: boolean;
}

export interface SectionState {
  isCollapsed: boolean;
  onCollapsedToggle: () => void;
}

export type StageRuleType = 'entry' | 'exit' | 'completion';

export interface StageRule {
  id: string;
  label: string;
  onClick?: () => void;
}

export interface StageNodeCanvasProps extends NodeProps, StageNodeBaseProps {}
export type StageNodeProps = StageNodeBaseProps &
  Pick<NodeProps, 'id' | 'selected' | 'dragging' | 'width'>;

export interface StageTaskExecution {
  status?: StageTaskStatus;
  /** Action shown in place of the status icon on task-card hover or button focus. */
  statusAction?: {
    label: string;
    icon: React.ReactElement;
    onClick: () => void;
    /**
     * Draws the action and the card's hover border in the destructive colour. An action that is
     * not destructive turns this off. Defaults to `true`.
     */
    destructive?: boolean;
  };
  /** Concurrent runs with a localized count label. Counts above one take precedence over retries. */
  activeRuns?: { count: number; label: string };
  message?: string;
  label?: string;
  /** How long the task has run, in milliseconds. Rendered as its 3 largest units. */
  durationMs?: number;
  /**
   * @deprecated Pass `durationMs` instead and let Apollo format it. A pre-formatted string is
   * rendered verbatim, so it cannot be shortened to the largest units in a way that holds
   * across locales.
   */
  duration?: string;
  /** Tooltip text shown on hover over the duration text (e.g. a wait-for-timer countdown). */
  durationTooltip?: string;
  /**
   * Total time spent re-working/re-running this task (e.g. `"25m"`). When set, a "rework" icon-chip
   * (↺) is shown; the value is surfaced as `Reworked (+{retryDuration})` in the chip's tooltip.
   */
  retryDuration?: string;
  /**
   * @deprecated No longer rendered. Use `activeRuns` or `retryCount` for the runs chip,
   * and `retryDuration` for the rework chip.
   */
  badge?: string;
  /**
   * @deprecated No longer rendered. See `badge`.
   */
  badgeStatus?: 'warning' | 'info' | 'error';
  /**
   * Number of retries for this task. When no concurrent count is shown, a positive retry count
   * shows the total (`retryCount + 1`) with a localized "Ran N times" tooltip
   * (or "Running again" while the task is in progress).
   */
  retryCount?: number;
  /**
   * When `true`, the task shows a breakpoint marker (a red gutter dot) indicating the
   * debugger will pause on this task. Breakpoints attach to individual tasks, not to the
   * stage container.
   */
  breakpoint?: boolean;
}

export interface StageTaskDragOverlayProps {
  activeTask: StageTaskItem | undefined;
  isActiveTaskParallel: boolean;
  taskWidthStyle: React.CSSProperties | undefined;
}

export interface TaskStateReference {
  isParallel: boolean;
  groupIndex: number;
  taskIndex: number;
}
