import { memo, useCallback } from 'react';
import type { NodeMenuItem } from '../../../NodeContextMenu';
import { StageItemsList } from '../../StageNode.styles';
import type {
  StageNodeProps,
  StageNodeTaskExecutionsProps,
  StageTaskActivationEvent,
  StageTaskItem,
} from '../../StageNode.types';
import { getDivider } from '../shared/StageNodeTaskUtilities';
import { AdhocTaskRow } from './AdhocTaskRow';

interface AdhocTasksListInnerProps {
  id: string;
  tasks: StageTaskItem[];
  taskExecutions?: StageNodeTaskExecutionsProps;
  loadingTaskIds?: ReadonlySet<string>;
  isReadOnly: boolean;
  selectedTaskId?: string;
  hasBuiltInTaskActions: boolean;
  isDragDisabled: boolean;
  isLabelOpenable: boolean;
  onTaskBreakpointToggle: StageNodeProps['onTaskBreakpointToggle'];
  getTaskContextMenuItems: StageNodeProps['getTaskContextMenuItems'];
  onTaskPlay: StageNodeProps['onTaskPlay'];
  handleTaskClick: (e: StageTaskActivationEvent, taskElementId: string) => void;
  generateReplaceTaskMenuItemForTask: (
    taskId: string,
    isParallel: boolean
  ) => NodeMenuItem | undefined;
  generateDeleteTaskMenuItemForTask: (taskId: string) => NodeMenuItem | undefined;
}

const AdhocTasksListInner = ({
  id,
  tasks,
  taskExecutions,
  loadingTaskIds,
  isReadOnly,
  selectedTaskId,
  hasBuiltInTaskActions,
  isDragDisabled,
  isLabelOpenable,
  onTaskBreakpointToggle,
  getTaskContextMenuItems,
  onTaskPlay,
  handleTaskClick,
  generateReplaceTaskMenuItemForTask,
  generateDeleteTaskMenuItemForTask,
}: AdhocTasksListInnerProps) => {
  /** Lazily builds context menu items for a task. Called only when the menu opens,
   * avoiding object allocation on every render for every task. */
  const getAdhocContextMenuItems = useCallback(
    (task: StageTaskItem): NodeMenuItem[] => {
      const items: NodeMenuItem[] = [];

      const replaceTaskMenuItem = generateReplaceTaskMenuItemForTask(task.id, false);
      if (replaceTaskMenuItem) {
        items.push(replaceTaskMenuItem);
      }

      const additionalMenuItems =
        getTaskContextMenuItems?.({ task, taskGroupType: 'adhoc', isParallel: false }) ?? [];
      items.push(...additionalMenuItems);

      const deleteTaskMenuItem = generateDeleteTaskMenuItemForTask(task.id);
      if (deleteTaskMenuItem) {
        if (items.length) {
          items.push(getDivider());
        }
        items.push(deleteTaskMenuItem);
      }

      return items;
    },
    [generateReplaceTaskMenuItemForTask, getTaskContextMenuItems, generateDeleteTaskMenuItemForTask]
  );

  // Swallow the canvas drag/pan only while these rows are drag handles, and XYFlow's node keys
  // (select, move, delete) always, so keys on a task never act on the stage.
  return (
    <StageItemsList
      data-testid={`adhoc-tasks-list-${id}`}
      className={isDragDisabled ? 'nokey' : 'nodrag nopan nokey'}
    >
      {tasks.map((task) => {
        return (
          <AdhocTaskRow
            key={task.id}
            task={task}
            taskExecution={taskExecutions?.[task.id]}
            isTaskLoading={loadingTaskIds?.has(task.id)}
            isReadOnly={isReadOnly}
            isSelected={selectedTaskId === task.id}
            hasBuiltInTaskActions={hasBuiltInTaskActions}
            isDragDisabled={isDragDisabled}
            isLabelOpenable={isLabelOpenable}
            onTaskBreakpointToggle={onTaskBreakpointToggle}
            getTaskContextMenuItems={getTaskContextMenuItems}
            onTaskPlay={onTaskPlay}
            handleTaskClick={handleTaskClick}
            getAdhocContextMenuItems={getAdhocContextMenuItems}
          />
        );
      })}
    </StageItemsList>
  );
};

export const AdhocTasksList = memo(AdhocTasksListInner);
