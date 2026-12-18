import { memo, useCallback, useRef } from 'react';
import type { NodeMenuItem } from '../../../NodeContextMenu';
import { STAGE_TASK_CARD_CLASS, StageItemPill } from '../../StageNode.styles';
import type {
  StageTaskActivationEvent,
  StageTaskExecution,
  StageTaskItem,
} from '../../StageNode.types';
import { StageTaskHandles } from '../shared/StageTaskHandles';
import { TaskBreakpointDot } from '../shared/TaskBreakpointDot';
import { TaskContent } from '../shared/TaskContent';
import { TaskMenu, type TaskMenuHandle } from '../shared/TaskMenu';
import { TaskMockedChip } from '../shared/TaskMockedChip';
import { useTaskLabelOpen } from '../shared/useTaskLabelOpen';

interface AdhocTaskItemProps {
  task: StageTaskItem;
  taskExecution?: StageTaskExecution;
  isSelected: boolean;
  /** Receives the task so parents can pass one stable function to every item
   * instead of a per-task closure (which would defeat the memo below). */
  getContextMenuItems?: (task: StageTaskItem) => NodeMenuItem[];
  onTaskClick: (e: StageTaskActivationEvent, taskId: string) => void;
  onTaskPlay?: (taskId: string) => Promise<void>;
  isTaskLoading?: boolean;
  /** Read-only (Debug) view: the task's "⋮" button is dropped, right-click still opens the menu. */
  isReadOnly?: boolean;
  /** Makes the breakpoint gutter interactive. Passed only in the Debug view. */
  onToggleBreakpoint?: (taskId: string) => void;
  /** The label is the keyboard control that opens the task. Set when no sortable row wraps the
   * card and the host handles task clicks. */
  isLabelOpenable?: boolean;
}

const AdhocTaskContentInner = ({
  task,
  taskExecution,
  isSelected,
  getContextMenuItems,
  onTaskClick,
  onTaskPlay,
  isTaskLoading,
  isReadOnly,
  onToggleBreakpoint,
  isLabelOpenable = false,
}: AdhocTaskItemProps) => {
  const taskRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<TaskMenuHandle>(null);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      onTaskClick(e, task.id);
    },
    [onTaskClick, task.id]
  );

  const handleContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    menuRef.current?.handleContextMenu(e);
  }, []);

  const onOpenKeyDown = useTaskLabelOpen(task.id, onTaskClick, isLabelOpenable);

  return (
    <StageItemPill
      ref={taskRef}
      className={`${STAGE_TASK_CARD_CLASS} group/task`}
      data-testid={`stage-task-card-${task.id}`}
      selected={isSelected}
      status={taskExecution?.status}
      isPlaceholder={task.isPlaceholder}
      onClick={handleClick}
      {...(getContextMenuItems && !isTaskLoading && { onContextMenu: handleContextMenu })}
    >
      <TaskBreakpointDot
        taskId={task.id}
        active={!!taskExecution?.breakpoint}
        paused={taskExecution?.status === 'Paused'}
        onToggle={onToggleBreakpoint}
      />
      <TaskMockedChip taskId={task.id} mocked={!!task.isMocked} />
      <TaskContent
        task={task}
        taskExecution={taskExecution}
        onTaskPlay={onTaskPlay}
        onOpenKeyDown={onOpenKeyDown}
      />
      {getContextMenuItems && (
        <TaskMenu
          ref={menuRef}
          task={task}
          getContextMenuItems={getContextMenuItems}
          disabled={isTaskLoading}
          hideTrigger={isReadOnly}
        />
      )}
      <StageTaskHandles taskId={task.id} />
    </StageItemPill>
  );
};

export const AdhocTaskContent = memo(AdhocTaskContentInner);
