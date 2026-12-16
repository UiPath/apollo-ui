import { memo } from 'react';
import { ExecutionStatusIcon } from '../ExecutionStatusIcon';
import type { StageTaskStatus } from './StageNode.types';

interface StageExecutionStatusIconProps {
  status?: StageTaskStatus;
  size?: number;
}

/** Stage cards draw Terminated as a warning: the shared red icon reads as Failed. */
export const StageExecutionStatusIcon = memo(function StageExecutionStatusIcon({
  status,
  size = 16,
}: StageExecutionStatusIconProps) {
  return <ExecutionStatusIcon status={status === 'Terminated' ? 'Warning' : status} size={size} />;
});
