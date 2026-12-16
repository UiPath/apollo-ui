import { Spacing } from '@uipath/apollo-core';
import { Row } from '@uipath/apollo-react/canvas/layouts';
import { Badge, Button, Spinner } from '@uipath/apollo-wind';
import debounce from 'debounce';
import { CirclePlay, Redo2, RotateCcw } from 'lucide-react';
import { memo, useCallback, useId, useMemo, useState } from 'react';
import { useSafeLingui } from '../../../../../i18n';
import { CanvasTooltip } from '../../../CanvasTooltip';
import {
  formatDurationMs,
  formatExactDurationMs,
  hasHiddenDurationParts,
} from '../../formatDuration';
import { StageExecutionStatusIcon } from '../../StageExecutionStatusIcon';
import { StageItemIcon } from '../../StageNode.styles';
import type { StageTaskExecution, StageTaskItem } from '../../StageNode.types';
import { useExecutionStatusLabel } from '../../useExecutionStatusLabel';
import { StageTaskEntryConditionIcon } from './StageTaskEntryConditionIcon';

const STATUS_ACTION_TONES = {
  destructive: {
    button: 'hover:bg-destructive/10 focus-visible:bg-destructive/10',
    icon: 'text-destructive',
  },
  default: {
    button: 'hover:bg-primary/10 focus-visible:bg-primary/10',
    icon: 'text-primary',
  },
};

const ProcessCanvasIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <rect x="14" y="14" width="7" height="7" rx="1" />
  </svg>
);

const TaskPlayButton = memo(
  ({ taskId, onTaskPlay }: { taskId: string; onTaskPlay: (taskId: string) => Promise<void> }) => {
    const [playLoading, setPlayLoading] = useState(false);
    const { _ } = useSafeLingui();
    const triggerTaskLabel = _({ id: 'stage-node.trigger-task', message: 'Trigger task' });

    const debouncedTaskPlay = useMemo(
      () =>
        debounce(
          async (id: string) => {
            setPlayLoading(true);
            try {
              await onTaskPlay(id);
            } catch {
              // Do nothing
            } finally {
              setPlayLoading(false);
            }
          },
          500,
          { immediate: true }
        ),
      [onTaskPlay]
    );

    const handlePlayClick = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        debouncedTaskPlay(taskId);
      },
      [debouncedTaskPlay, taskId]
    );

    return (
      <CanvasTooltip content={triggerTaskLabel} placement="top">
        <Button
          variant="ghost"
          size="icon"
          data-testid={`stage-task-play-${taskId}`}
          onClick={handlePlayClick}
          // The row is a drag handle; PointerSensor fires before mousedown.
          onPointerDown={(e: React.PointerEvent) => e.stopPropagation()}
          onMouseDown={(e: React.MouseEvent) => e.stopPropagation()}
          onKeyDown={(e: React.KeyboardEvent) => e.stopPropagation()}
          aria-label={triggerTaskLabel}
          className="stage-item-menu-icon-button h-4 w-4 rounded-sm"
          style={{
            color: 'var(--canvas-icon-default)',
            minWidth: 'unset',
            padding: 0,
          }}
        >
          {playLoading ? <Spinner size="sm" /> : <CirclePlay />}
        </Button>
      </CanvasTooltip>
    );
  }
);

export interface TaskContentProps {
  task: StageTaskItem;
  taskExecution?: StageTaskExecution;
  isDragging?: boolean;
  onTaskPlay?: (taskId: string) => Promise<void>;
  trailingContent?: React.ReactNode;
  /** Makes the label a button that opens the task from the keyboard, for cards no sortable row wraps. */
  onOpenKeyDown?: (e: React.KeyboardEvent<HTMLButtonElement>) => void;
}

export const TaskContent = memo(
  ({
    task,
    taskExecution,
    isDragging,
    onTaskPlay,
    trailingContent,
    onOpenKeyDown,
  }: TaskContentProps) => {
    const { _, locale } = useSafeLingui();
    const getStatusName = useExecutionStatusLabel();
    const hasExecutionStatus = !!taskExecution?.status;
    // The runs chip shows the concurrent count when more than one run is active.
    // Otherwise, the chip shows the total runs once the task has been retried.
    const retries = taskExecution?.retryCount ?? 0;
    const activeRuns = taskExecution?.activeRuns;
    const concurrentRuns = activeRuns && activeRuns.count > 1 ? activeRuns : undefined;
    const hasRuns = concurrentRuns || retries > 0;
    const totalRuns = retries + 1;
    const runsTooltip =
      concurrentRuns?.label ??
      (taskExecution?.status === 'InProgress'
        ? _({ id: 'stage-node.task-badge.running-again', message: 'Running again' })
        : _({
            id: 'stage-node.task-badge.ran-n-times',
            message: 'Runs: {count}',
            values: { count: totalRuns },
          }));
    const hasRework = !!taskExecution?.retryDuration;
    const reworkTooltip = _({
      id: 'stage-node.task-badge.rework-time',
      message: 'Reworked (+{duration})',
      values: { duration: taskExecution?.retryDuration ?? '' },
    });
    const taskStatusFallbackName = hasExecutionStatus
      ? getStatusName(taskExecution?.status, 'task')
      : '';
    const taskStatusTooltip = taskExecution?.message || taskStatusFallbackName;
    const statusAction = taskExecution?.statusAction;
    const statusActionTone = statusAction?.destructive === false ? 'default' : 'destructive';
    const isStopped = taskExecution?.status === 'Stopped' && !statusAction;
    const statusDescriptionId = useId();
    const hasStatusActionDescription = Boolean(statusAction && taskStatusTooltip);
    const stopPropagation =
      statusAction || isStopped ? (e: React.SyntheticEvent) => e.stopPropagation() : undefined;
    // Ad hoc tasks are by definition not required, so never show the "*" marker on them.
    const showRequiredMarker = task.isRequired && !task.isAdhoc && task.taskGroupType !== 'adhoc';
    // `durationMs` wins: only the number can be shortened to its largest units. A legacy
    // pre-formatted string is rendered as the consumer supplied it.
    const durationText =
      taskExecution?.durationMs !== undefined
        ? formatDurationMs(taskExecution.durationMs, locale)
        : taskExecution?.duration;
    const durationLabel = durationText ? (
      <span
        data-testid={`stage-task-duration-${task.id}`}
        className="text-xs text-foreground-muted"
      >
        {durationText}
      </span>
    ) : null;
    const exactDuration =
      taskExecution?.durationMs !== undefined && hasHiddenDurationParts(taskExecution.durationMs)
        ? formatExactDurationMs(taskExecution.durationMs, locale)
        : undefined;
    const durationTooltip = taskExecution?.durationTooltip || exactDuration;

    return (
      <Row
        flex={1}
        align="center"
        justify="space-between"
        gap={Spacing.SpacingXs}
        style={{ overflow: 'hidden' }}
      >
        {/* disable tooltip when dragging to avoid tooltip flickering */}
        <Row
          gap={Spacing.SpacingXs}
          align="center"
          style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
          data-testid={`stage-task-identity-${task.id}`}
        >
          <Row gap={Spacing.SpacingMicro} align="center" style={{ flexShrink: 0 }}>
            <StageTaskEntryConditionIcon task={task} />
            <StageItemIcon data-testid={`stage-task-icon-${task.id}`}>
              {task.icon ?? <ProcessCanvasIcon />}
            </StageItemIcon>
          </Row>
          <Row
            gap={'2px'}
            align="center"
            style={{
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            <CanvasTooltip
              content={task.label}
              placement="top"
              smartTooltip
              {...(isDragging && { isOpen: false })}
            >
              {onOpenKeyDown ? (
                // A click reaches the card's own handler; only the keyboard needs this button.
                <button
                  type="button"
                  data-testid={`stage-task-label-${task.id}`}
                  className="stage-task-open m-0 cursor-[inherit] truncate border-0 bg-transparent p-0 text-left font-[inherit] text-inherit text-sm focus-visible:outline-none"
                  style={{ minWidth: 0 }}
                  onKeyDown={onOpenKeyDown}
                >
                  {task.label}
                </button>
              ) : (
                <span
                  data-testid={`stage-task-label-${task.id}`}
                  className="text-sm truncate"
                  style={{ minWidth: 0 }}
                >
                  {task.label}
                </span>
              )}
            </CanvasTooltip>
            {showRequiredMarker && (
              <span
                data-testid={`stage-task-required-marker-${task.id}`}
                className="text-sm"
                style={{ flexShrink: 0 }}
              >
                {'*'}
              </span>
            )}
          </Row>
        </Row>
        <Row
          align="center"
          gap={Spacing.SpacingMicro}
          style={{ flexShrink: 0 }}
          data-testid={`stage-task-actions-${task.id}`}
        >
          {durationLabel &&
            (durationTooltip ? (
              <CanvasTooltip content={durationTooltip} placement="top" hide={isDragging}>
                {durationLabel}
              </CanvasTooltip>
            ) : (
              durationLabel
            ))}
          {hasRuns && (
            <CanvasTooltip content={runsTooltip} placement="top" hide={isDragging}>
              <Badge
                variant="warning"
                role="img"
                aria-label={runsTooltip}
                className="h-[14px] gap-px rounded-full px-1 py-0 text-[11px] leading-none [&>svg]:size-3"
                data-testid={`stage-task-runs-${task.id}`}
              >
                {concurrentRuns ? (
                  <span aria-hidden>×{concurrentRuns.count}</span>
                ) : (
                  <>
                    <Redo2 aria-hidden />
                    {totalRuns}
                  </>
                )}
              </Badge>
            </CanvasTooltip>
          )}
          {hasRework && (
            <CanvasTooltip content={reworkTooltip} placement="top" hide={isDragging}>
              <Badge
                variant="warning"
                role="img"
                aria-label={reworkTooltip}
                className="h-[14px] rounded-full px-1 py-0 [&>svg]:size-3"
                data-testid={`stage-task-rework-${task.id}`}
              >
                <RotateCcw aria-hidden />
              </Badge>
            </CanvasTooltip>
          )}
          {hasExecutionStatus && (
            <CanvasTooltip content={statusAction?.label ?? taskStatusTooltip} placement="top">
              <Button
                variant="ghost"
                size="icon"
                className={
                  statusAction
                    ? `group/status-action size-6 shrink-0 rounded-sm ${STATUS_ACTION_TONES[statusActionTone].button} focus-visible:ring-inset focus-visible:ring-offset-0`
                    : isStopped
                      ? 'size-6 shrink-0 rounded-sm focus-visible:ring-inset focus-visible:ring-offset-0 aria-disabled:cursor-default aria-disabled:hover:bg-transparent'
                      : 'h-4 w-4 rounded-sm'
                }
                aria-label={statusAction?.label ?? taskStatusTooltip}
                {...(hasStatusActionDescription && { 'aria-describedby': statusDescriptionId })}
                // Keep the focus target available when an action becomes a stopped status.
                aria-disabled={isStopped || undefined}
                data-status-action={statusAction ? statusActionTone : undefined}
                data-testid={`stage-task-status-${task.id}`}
                onPointerDown={stopPropagation}
                onMouseDown={stopPropagation}
                onKeyDown={stopPropagation}
                onClick={
                  statusAction
                    ? (e) => {
                        e.stopPropagation();
                        statusAction.onClick();
                      }
                    : stopPropagation
                }
              >
                {statusAction ? (
                  <>
                    <span
                      aria-hidden
                      className="group-hover/stage-task:hidden group-focus-visible/status-action:hidden motion-reduce:[&_svg]:animate-none"
                    >
                      <StageExecutionStatusIcon status={taskExecution.status} />
                    </span>
                    <span
                      aria-hidden
                      className={`hidden ${STATUS_ACTION_TONES[statusActionTone].icon} group-hover/stage-task:flex group-focus-visible/status-action:flex`}
                    >
                      {statusAction.icon}
                    </span>
                  </>
                ) : (
                  <StageExecutionStatusIcon status={taskExecution.status} />
                )}
              </Button>
            </CanvasTooltip>
          )}
          {hasStatusActionDescription && (
            <span id={statusDescriptionId} hidden>
              {taskStatusTooltip}
            </span>
          )}
          {onTaskPlay && <TaskPlayButton taskId={task.id} onTaskPlay={onTaskPlay} />}
          {trailingContent}
        </Row>
      </Row>
    );
  }
);
