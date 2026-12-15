import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { type CSSProperties, memo, useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import type { NodeMenuItem } from '../../../NodeContextMenu';
import { useStageTaskDragAccessibility } from '../../hooks/useStageTaskDragAccessibility';
import { useStageTaskDragHandler } from '../../hooks/useStageTaskDragHandler';
import { useStageTaskSensors } from '../../hooks/useStageTaskSensors';
import { StageItemsSection } from '../../StageNode.styles';
import type {
  StageNodeProps,
  StageNodeTaskExecutionsProps,
  StageTaskActivationEvent,
  StageTaskItem,
} from '../../StageNode.types';
import { StageItemsHeaderTitle } from '../../shared/StageItemsHeaderTitle';
import { useStageNodeLabels } from '../../useStageNodeLabels';
import { StageTaskDragOverlay } from '../shared/StageTaskDragOverlay';
import { SequentialTasksGroupLists } from './SequentialTasksGroupLists';

interface StageNodeSequentialTaskGroupsInnerProps {
  id: string;
  taskExecutions?: StageNodeTaskExecutionsProps;
  hideParallelOptions?: boolean;
  loadingTaskIds?: ReadonlySet<string>;
  sequentialTaskGroups: StageTaskItem[][];
  allTasks: StageTaskItem[][];
  isReadOnly: boolean;
  selectedTaskId?: string;
  taskWidthStyle?: CSSProperties;
  onTaskBreakpointToggle: StageNodeProps['onTaskBreakpointToggle'];
  getTaskContextMenuItems: StageNodeProps['getTaskContextMenuItems'];
  onTaskGroupModification: StageNodeProps['onTaskGroupModification'];
  onTaskReorder: StageNodeProps['onTaskReorder'];
  onTaskClick: StageNodeProps['onTaskClick'];
  onReplaceTaskFromToolbox: StageNodeProps['onReplaceTaskFromToolbox'];
  handleTaskClick: (e: StageTaskActivationEvent, taskElementId: string) => void;
  handleReorderSequentialTasks: (newTasks: StageTaskItem[][]) => void;
  generateReplaceTaskMenuItemForTask: (
    taskId: string,
    isParallel: boolean
  ) => NodeMenuItem | undefined;
}

export const StageNodeSequentialTaskGroupsInner = ({
  id,
  taskExecutions,
  hideParallelOptions,
  loadingTaskIds,
  sequentialTaskGroups,
  allTasks,
  isReadOnly,
  selectedTaskId,
  taskWidthStyle,
  onTaskGroupModification,
  onReplaceTaskFromToolbox,
  onTaskReorder,
  onTaskClick,
  onTaskBreakpointToggle,
  getTaskContextMenuItems,
  handleTaskClick,
  handleReorderSequentialTasks,
  generateReplaceTaskMenuItemForTask,
}: StageNodeSequentialTaskGroupsInnerProps) => {
  const hasBuiltInTaskActions = !!(onReplaceTaskFromToolbox || onTaskGroupModification);
  const isDragDisabled = !onTaskReorder || isReadOnly;
  const isLabelOpenable = isDragDisabled && !!onTaskClick;
  const labels = useStageNodeLabels();

  const sequentialTaskIds = useMemo(
    () => sequentialTaskGroups.flat().map((task) => task.id),
    [sequentialTaskGroups]
  );

  const listRef = useRef<HTMLDivElement>(null);
  const focusedDragIdRef = useRef<string | undefined>(undefined);
  const taskToRefocusRef = useRef<string | undefined>(undefined);

  const commitDropReorder = useCallback(
    (newTasks: StageTaskItem[][]) => {
      taskToRefocusRef.current = focusedDragIdRef.current;
      handleReorderSequentialTasks(newTasks);
    },
    [handleReorderSequentialTasks]
  );

  const {
    activeTask,
    isActiveTaskParallel,
    handleDragStart,
    handleDragMove,
    handleDragEnd: handleTaskDragEnd,
    handleDragCancel,
  } = useStageTaskDragHandler({
    taskGroups: sequentialTaskGroups,
    onTaskReorder: commitDropReorder,
  });

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const taskId = String(event.active.id);
      const hasFocus =
        document.activeElement instanceof HTMLElement &&
        document.activeElement.dataset.taskRowId === taskId;
      focusedDragIdRef.current = hasFocus ? taskId : undefined;
      handleTaskDragEnd(event);
    },
    [handleTaskDragEnd]
  );

  // A reorder can move the task's row under another parent, which remounts it and drops its focus.
  // biome-ignore lint/correctness/useExhaustiveDependencies: must run on each committed reorder
  useLayoutEffect(() => {
    const taskId = taskToRefocusRef.current;
    if (!taskId) {
      return;
    }
    taskToRefocusRef.current = undefined;
    if (document.activeElement !== document.body) {
      return;
    }
    const rows = listRef.current?.querySelectorAll<HTMLElement>('[data-task-row-id]') ?? [];
    Array.from(rows)
      .find((row) => row.dataset.taskRowId === taskId)
      ?.focus();
  }, [sequentialTaskGroups]);

  const sensors = useStageTaskSensors();
  const dragAccessibility = useStageTaskDragAccessibility();

  if (sequentialTaskGroups.length === 0) {
    return null;
  }

  const taskList = (
    <SequentialTasksGroupLists
      id={id}
      sequentialTaskGroups={sequentialTaskGroups}
      allTasks={allTasks}
      taskExecutions={taskExecutions}
      loadingTaskIds={loadingTaskIds}
      hideParallelOptions={hideParallelOptions}
      onTaskBreakpointToggle={onTaskBreakpointToggle}
      getTaskContextMenuItems={getTaskContextMenuItems}
      onTaskGroupModification={onTaskGroupModification}
      onTaskReorder={onTaskReorder}
      isReadOnly={isReadOnly}
      hasBuiltInTaskActions={hasBuiltInTaskActions}
      isDragDisabled={isDragDisabled}
      isLabelOpenable={isLabelOpenable}
      listRef={listRef}
      selectedTaskId={selectedTaskId}
      handleTaskClick={handleTaskClick}
      handleReorderSequentialTasks={handleReorderSequentialTasks}
      generateReplaceTaskMenuItemForTask={generateReplaceTaskMenuItemForTask}
    />
  );

  return (
    <StageItemsSection>
      <StageItemsHeaderTitle
        title={labels.sequentialTasks}
        testId={`sequential-tasks-header-${id}`}
      />
      {isDragDisabled ? (
        taskList
      ) : (
        <DndContext
          collisionDetection={closestCenter}
          sensors={sensors}
          accessibility={dragAccessibility}
          onDragStart={handleDragStart}
          onDragMove={handleDragMove}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext items={sequentialTaskIds} strategy={verticalListSortingStrategy}>
            {taskList}
          </SortableContext>
          <StageTaskDragOverlay
            activeTask={activeTask}
            isActiveTaskParallel={isActiveTaskParallel}
            taskWidthStyle={taskWidthStyle}
          />
        </DndContext>
      )}
    </StageItemsSection>
  );
};

export const StageNodeSequentialTaskGroups = memo(StageNodeSequentialTaskGroupsInner);
