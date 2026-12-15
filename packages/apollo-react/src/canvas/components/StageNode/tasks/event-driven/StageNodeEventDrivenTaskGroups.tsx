import { closestCenter, DndContext } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { type CSSProperties, memo, useMemo } from 'react';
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
import { EventDrivenTasksList } from './EventDrivenTasksList';

interface StageNodeEventDrivenTaskGroupsInnerProps {
  id: string;
  taskExecutions?: StageNodeTaskExecutionsProps;
  loadingTaskIds?: ReadonlySet<string>;
  eventDrivenTaskGroups: StageTaskItem[][];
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
  handleReorderEventDrivenTasks: (newTasks: StageTaskItem[][]) => void;
  generateReplaceTaskMenuItemForTask: (
    taskId: string,
    isParallel: boolean
  ) => NodeMenuItem | undefined;
  generateDeleteTaskMenuItemForTask: (taskId: string) => NodeMenuItem | undefined;
}

const StageNodeEventDrivenTaskGroupsInner = ({
  id,
  taskExecutions,
  loadingTaskIds,
  eventDrivenTaskGroups,
  isReadOnly,
  selectedTaskId,
  taskWidthStyle,
  onTaskBreakpointToggle,
  getTaskContextMenuItems,
  onTaskGroupModification,
  onTaskReorder,
  onTaskClick,
  onReplaceTaskFromToolbox,
  handleTaskClick,
  handleReorderEventDrivenTasks,
  generateReplaceTaskMenuItemForTask,
  generateDeleteTaskMenuItemForTask,
}: StageNodeEventDrivenTaskGroupsInnerProps) => {
  const hasBuiltInTaskActions = !!(onReplaceTaskFromToolbox || onTaskGroupModification);
  const labels = useStageNodeLabels();
  const isDragDisabled = !onTaskReorder || isReadOnly;
  const isLabelOpenable = isDragDisabled && !!onTaskClick;
  const rows = useMemo(() => eventDrivenTaskGroups.flat(), [eventDrivenTaskGroups]);

  const rowIds = useMemo(() => rows.map((task) => task.id), [rows]);

  const { activeTask, handleDragStart, handleDragEnd, handleDragCancel } = useStageTaskDragHandler({
    taskGroups: eventDrivenTaskGroups,
    onTaskReorder: handleReorderEventDrivenTasks,
    // These rows never nest, so sideways travel must not create a parallel group.
    allowRegrouping: false,
  });

  const sensors = useStageTaskSensors();
  const dragAccessibility = useStageTaskDragAccessibility();

  if (rows.length === 0) {
    return null;
  }

  const taskList = (
    <EventDrivenTasksList
      id={id}
      tasks={rows}
      taskExecutions={taskExecutions}
      loadingTaskIds={loadingTaskIds}
      isReadOnly={isReadOnly}
      selectedTaskId={selectedTaskId}
      hasBuiltInTaskActions={hasBuiltInTaskActions}
      isDragDisabled={isDragDisabled}
      isLabelOpenable={isLabelOpenable}
      onTaskBreakpointToggle={onTaskBreakpointToggle}
      getTaskContextMenuItems={getTaskContextMenuItems}
      handleTaskClick={handleTaskClick}
      generateReplaceTaskMenuItemForTask={generateReplaceTaskMenuItemForTask}
      generateDeleteTaskMenuItemForTask={generateDeleteTaskMenuItemForTask}
    />
  );

  return (
    <StageItemsSection>
      <StageItemsHeaderTitle
        title={labels.eventDrivenTasks}
        testId={`event-driven-tasks-header-${id}`}
      />
      {isDragDisabled ? (
        taskList
      ) : (
        <DndContext
          collisionDetection={closestCenter}
          sensors={sensors}
          accessibility={dragAccessibility}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
            {taskList}
          </SortableContext>
          {/* Neither flat section nests, so the dragged card never previews a parallel width. */}
          <StageTaskDragOverlay
            activeTask={activeTask}
            isActiveTaskParallel={false}
            taskWidthStyle={taskWidthStyle}
          />
        </DndContext>
      )}
    </StageItemsSection>
  );
};

export const StageNodeEventDrivenTaskGroups = memo(StageNodeEventDrivenTaskGroupsInner);
