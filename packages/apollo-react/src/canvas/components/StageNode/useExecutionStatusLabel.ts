import { useCallback } from 'react';
import { useSafeLingui } from '../../../i18n';
import type { StageTaskStatus } from './StageNode.types';

/**
 * Returns a function that maps a stage/task execution status to its localized,
 * human-readable label (e.g. "In progress", "Completed"). Used for tooltip text
 * and `aria-label` on the execution-state icons.
 *
 * Falls back to English via `useSafeLingui` when no `I18nProvider` is mounted.
 */
export function useExecutionStatusLabel() {
  const { _ } = useSafeLingui();

  return useCallback(
    (status: StageTaskStatus | undefined, element: 'stage' | 'task' = 'task'): string => {
      switch (status) {
        case 'InProgress':
          return _({ id: 'stage-node.status.in-progress', message: 'In progress' });
        case 'Completed':
          return _({ id: 'stage-node.status.completed', message: 'Completed' });
        case 'Paused':
          return _({ id: 'stage-node.status.paused', message: 'Paused' });
        case 'Failed':
          return _({ id: 'stage-node.status.failed', message: 'Failed' });
        case 'Cancelled':
        case 'UserCancelled':
          return _({ id: 'stage-node.status.cancelled', message: 'Cancelled' });
        case 'Stopped':
          return _({ id: 'stage-node.status.stopped', message: 'Stopped' });
        case 'Terminated':
          return element === 'stage'
            ? _({
                id: 'stage-node.status.terminated-stage',
                message:
                  'Stopped while in progress. The case stopped before this stage could complete.',
              })
            : _({
                id: 'stage-node.status.terminated-task',
                message: 'Stopped while running. The case stopped before this task could finish.',
              });
        case 'NotExecuted':
          return _({ id: 'stage-node.status.not-executed', message: 'Not started' });
        case 'Warning':
          return _({ id: 'stage-node.status.warning', message: 'Warning' });
        case 'EarlyExit':
          return _({ id: 'stage-node.status.early-exit', message: 'Early exit' });
        default:
          return '';
      }
    },
    [_]
  );
}
