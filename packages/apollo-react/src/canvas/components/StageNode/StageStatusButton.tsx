import { Button } from '@uipath/apollo-wind';
import { memo } from 'react';
import { CanvasIcon } from '../../utils/icon-registry';
import { CanvasTooltip } from '../CanvasTooltip';
import { getExecutionStatusColor } from '../ExecutionStatusIcon/ExecutionStatusIcon';
import { StageExecutionStatusIcon } from './StageExecutionStatusIcon';
import type { StageStatus } from './StageNode.types';
import { useExecutionStatusLabel } from './useExecutionStatusLabel';

export interface StageStatusButtonProps {
  /** The stage's id, for the `stage-status-<id>` test id. */
  id: string;
  status: StageStatus;
  /** Tooltip and accessible name. Falls back to the status's own name. */
  statusLabel?: string;
  /** Called on click, which then does not reach the stage. */
  onStatusClick?: () => void;
}

/** A stage's run status icon in its header, with the status as its tooltip. */
function StageStatusButtonInner({
  id,
  status,
  statusLabel,
  onStatusClick,
}: StageStatusButtonProps) {
  const getStatusName = useExecutionStatusLabel();
  const tooltip = statusLabel || getStatusName(status, 'stage');
  return (
    <CanvasTooltip content={tooltip} placement="top" stopEscapePropagation>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6"
        aria-label={tooltip}
        data-testid={`stage-status-${id}`}
        onClick={
          onStatusClick
            ? (e) => {
                e.stopPropagation();
                onStatusClick();
              }
            : undefined
        }
      >
        {status === 'NotExecuted' ? (
          <CanvasIcon icon="hourglass" size={20} color={getExecutionStatusColor('NotExecuted')} />
        ) : (
          <StageExecutionStatusIcon status={status} size={20} />
        )}
      </Button>
    </CanvasTooltip>
  );
}

export const StageStatusButton = memo(StageStatusButtonInner);
