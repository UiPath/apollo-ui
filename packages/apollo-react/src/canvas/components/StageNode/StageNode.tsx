import { useUpdateNodeInternals } from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { areNodePropsEqualIgnoringPosition } from '../../utils/nodePropsEqual';
import { useBaseCanvasModeOr } from '../BaseCanvas/BaseCanvasModeProvider';
import { useIsNodeReadOnly } from '../BaseCanvas/ReadOnlyNodesContext';
import type { HandleActionEvent } from '../ButtonHandle';
import { useSetNodeSelection } from '../NodePropertiesPanel/hooks';
import { StageNodeAddTaskToolbox } from './menus/StageNodeAddTaskToolbox';
import { StageNodeContextMenu } from './menus/StageNodeContextMenu';
import { StageNodeReplaceTaskToolbox } from './menus/StageNodeReplaceTaskToolbox';
import type { StageNodeProps, TaskStateReference } from './StageNode.types';
import { StageNodeContentContainer } from './StageNodeContentContainer';
import { StageNodeHandles } from './StageNodeHandles';
import { StageTaskHandles, StageTaskHandlesContext } from './tasks/shared/StageTaskHandles';

const COLLAPSED_TASK_HANDLES = { enabled: true, connectable: false };

const StageNodeInner = (props: StageNodeProps) => {
  const {
    dragging,
    selected,
    id,
    width,
    execution,
    stageDetails,
    taskOptions = [],
    replaceTaskToolboxTitle,
    menuItems,
    pendingReplaceTask,
    hideParallelOptions,
    loadingTaskIds,
    onStageClick,
    onTaskAdd,
    onAddTaskFromToolbox,
    onTaskToolboxSearch,
    onReplaceTaskFromToolbox,
    onHandleAction,
    onHandleMouseEnter,
    onHandleMouseLeave,
    handleAddButtonTitle,
    handleIds,
    taskSourceHandles = false,
    onTaskBreakpointToggle,
    getTaskContextMenuItems,
    onTaskPlay,
    onStatusClick,
    onStageTitleChange,
    onTaskClick,
    onTaskGroupModification,
    onTaskReorder,
  } = props;

  const allTasks = useMemo(() => stageDetails?.tasks || [], [stageDetails?.tasks]);

  // Handles move with their task rows, can be renamed or switched off, and vanish on exception
  // stages, so React Flow re-measures them whenever that set changes. Skipped on first render
  // unless the stage draws task handles.
  const updateNodeInternals = useUpdateNodeInternals();
  const handleLayoutKey = JSON.stringify([
    handleIds,
    !!stageDetails?.isException,
    taskSourceHandles &&
      allTasks.map((group) => group.map((task) => [task.id, task.taskGroupType, task.isAdhoc])),
    taskSourceHandles && stageDetails?.sectionStates,
  ]);
  const measuredOnce = useRef(taskSourceHandles);
  // biome-ignore lint/correctness/useExhaustiveDependencies: handleLayoutKey is the re-measure trigger.
  useEffect(() => {
    if (measuredOnce.current) updateNodeInternals(id);
    measuredOnce.current = true;
  }, [handleLayoutKey, id, updateNodeInternals]);

  const isException = stageDetails?.isException;
  // A per-node lock outranks the stage's own data flag.
  const isReadOnly = useIsNodeReadOnly(id) || !!stageDetails?.isReadOnly;
  const selectedTaskId = stageDetails?.selectedTaskId;
  // Read-only stages keep task handles so their edges stay anchored, but nothing can connect to them.
  // Exception stages draw no handles at all, like their stage-level handles.
  const mode = useBaseCanvasModeOr('design');
  const taskHandlesContext = useMemo(
    () => ({
      enabled: taskSourceHandles && !isException,
      connectable: mode === 'design' && !isReadOnly,
    }),
    [taskSourceHandles, isException, mode, isReadOnly]
  );
  // A collapsed Tasks section unmounts the task rows, so their edges anchor to the stage instead.
  const tasksCollapsed =
    taskHandlesContext.enabled && !!stageDetails?.sectionStates?.tasks?.isCollapsed;

  const [isHovered, setIsHovered] = useState(false);
  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);

  const taskStateReference = useRef<TaskStateReference>({
    isParallel: false,
    groupIndex: -1,
    taskIndex: -1,
  });

  const [isAddingTask, setIsAddingTask] = useState(false);
  const [isReplacingTask, setIsReplacingTask] = useState(false);

  useEffect(() => {
    if (pendingReplaceTask && !isReadOnly) {
      const match = allTasks
        .flatMap((group, gi) => group.map((task, ti) => ({ task, groupIndex: gi, taskIndex: ti })))
        .find(({ task }) => task.id === selectedTaskId);

      if (match) {
        taskStateReference.current = {
          isParallel: (allTasks[match.groupIndex]?.length ?? 0) > 1,
          groupIndex: match.groupIndex,
          taskIndex: match.taskIndex,
        };
        setIsReplacingTask(true);
      }
    }
  }, [pendingReplaceTask, selectedTaskId, allTasks, isReadOnly]);

  useEffect(() => {
    if (selected === false || isReadOnly) {
      setIsAddingTask(false);
      setIsReplacingTask(false);
    }
  }, [selected, isReadOnly]);

  const { setSelectedNodeId } = useSetNodeSelection();
  const handleStageClick = useCallback(() => {
    onStageClick?.();
  }, [onStageClick]);

  const handleTaskAddClick = useCallback(
    (event: React.MouseEvent) => {
      event.stopPropagation();
      if (isReadOnly) return;
      if (onTaskAdd) {
        onTaskAdd();
      } else if (onAddTaskFromToolbox) {
        setIsAddingTask(true);
      }
      setSelectedNodeId(id);
    },
    [onTaskAdd, onAddTaskFromToolbox, setSelectedNodeId, id, isReadOnly]
  );

  // Left undefined without a host callback so the handles render no add button.
  const handleAction = useMemo(
    () =>
      onHandleAction
        ? (event: HandleActionEvent) => {
            // The click opens host UI over the stage, so no mouseleave follows.
            setIsHovered(false);
            onHandleAction(event);
          }
        : undefined,
    [onHandleAction]
  );

  return (
    <div
      data-testid={`stage-${id}`}
      className="relative"
      onClick={handleStageClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <StageTaskHandlesContext.Provider value={taskHandlesContext}>
        {tasksCollapsed && (
          <StageTaskHandlesContext.Provider value={COLLAPSED_TASK_HANDLES}>
            {allTasks.flat().map((task) => (
              <StageTaskHandles key={task.id} taskId={task.id} />
            ))}
          </StageTaskHandlesContext.Provider>
        )}
        <StageNodeContentContainer
          id={id}
          width={width}
          allTasks={allTasks}
          stageDetails={stageDetails}
          selectedTaskId={selectedTaskId}
          execution={execution}
          hideParallelOptions={hideParallelOptions}
          loadingTaskIds={loadingTaskIds}
          isSelected={selected}
          isReadOnly={isReadOnly}
          taskStateReference={taskStateReference}
          onStatusClick={onStatusClick}
          onStageTitleChange={onStageTitleChange}
          setSelectedNodeId={setSelectedNodeId}
          handleTaskAddClick={handleTaskAddClick}
          setIsReplacingTask={setIsReplacingTask}
          onTaskBreakpointToggle={onTaskBreakpointToggle}
          getTaskContextMenuItems={getTaskContextMenuItems}
          onTaskAdd={onTaskAdd}
          onAddTaskFromToolbox={onAddTaskFromToolbox}
          onTaskClick={onTaskClick}
          onTaskGroupModification={onTaskGroupModification}
          onTaskReorder={onTaskReorder}
          onReplaceTaskFromToolbox={onReplaceTaskFromToolbox}
          onTaskPlay={onTaskPlay}
        />
        <StageNodeAddTaskToolbox
          id={id}
          taskOptions={taskOptions}
          isReadOnly={isReadOnly}
          onAddTaskFromToolbox={onAddTaskFromToolbox}
          onTaskToolboxSearch={onTaskToolboxSearch}
          isAddingTask={isAddingTask}
          setIsAddingTask={setIsAddingTask}
        />
        <StageNodeReplaceTaskToolbox
          id={id}
          taskOptions={taskOptions}
          replaceTaskToolboxTitle={replaceTaskToolboxTitle}
          isReadOnly={isReadOnly}
          taskStateReference={taskStateReference}
          onTaskToolboxSearch={onTaskToolboxSearch}
          onReplaceTaskFromToolbox={onReplaceTaskFromToolbox}
          isReplacingTask={isReplacingTask}
          setIsReplacingTask={setIsReplacingTask}
        />
        <StageNodeContextMenu
          dragging={dragging}
          selected={selected}
          menuItems={menuItems}
          isHovered={isHovered}
        />
        <StageNodeHandles
          id={id}
          isReadOnly={isReadOnly}
          selected={selected}
          isHovered={isHovered}
          isException={isException}
          dragging={dragging}
          onHandleAction={handleAction}
          onHandleMouseEnter={onHandleMouseEnter}
          onHandleMouseLeave={onHandleMouseLeave}
          handleAddButtonTitle={handleAddButtonTitle}
          handleIds={handleIds}
        />
      </StageTaskHandlesContext.Provider>
    </div>
  );
};

export const StageNode = memo(
  StageNodeInner,
  (prevProps: StageNodeProps, nextProps: StageNodeProps) => {
    return areNodePropsEqualIgnoringPosition(prevProps, nextProps);
  }
);
