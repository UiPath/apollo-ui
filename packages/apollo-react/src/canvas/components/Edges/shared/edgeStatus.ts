import { useMemo } from 'react';
import { ElementStatusValues } from '../../../types/execution';
import { ValidationErrorSeverity } from '../../../types/validation';
import { getStatusAnimation } from '../EdgeUtils';

export interface EdgeStatusData {
  /** As on nodes: the status color, plus a moving dot while in progress. */
  executionStatus?: ElementStatusValues;
  /** A color, shown only when there is no execution status. */
  validationStatus?: ValidationErrorSeverity;
}

/** The status an edge shows, as on nodes: `None` and an info validation are no status. */
export function shownEdgeStatus({ executionStatus, validationStatus }: EdgeStatusData) {
  if (executionStatus && executionStatus !== ElementStatusValues.None) return executionStatus;
  if (validationStatus && validationStatus !== ValidationErrorSeverity.INFO)
    return validationStatus;
  return undefined;
}

/** The dot that runs along an in-progress edge, rebuilt only when its path changes. Shared by every edge. */
export function useRunningDot(status: string | undefined, d: string) {
  const runningPath = status === ElementStatusValues.InProgress ? d : undefined;
  return useMemo(
    () => (runningPath ? getStatusAnimation(ElementStatusValues.InProgress, runningPath) : null),
    [runningPath]
  );
}
