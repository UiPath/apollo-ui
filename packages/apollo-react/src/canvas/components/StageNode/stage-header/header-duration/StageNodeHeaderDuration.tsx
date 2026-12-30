import { memo } from 'react';
import { useSafeLingui } from '../../../../../i18n';
import { CanvasIcon } from '../../../../utils/icon-registry';
import { CanvasTooltip } from '../../../CanvasTooltip';
import { getExecutionStatusColor } from '../../../ExecutionStatusIcon/ExecutionStatusIcon';
import { formatExactDurationMs, hasHiddenDurationParts } from '../../formatDuration';
import type { StageStatus } from '../../StageNode.types';

interface StageNodeHeaderDurationInnerProps {
  id: string;
  formattedDuration: string;
  durationMs?: number;
  durationLabel?: string;
  status?: StageStatus;
}

const StageNodeHeaderDurationInner = ({
  id,
  formattedDuration,
  durationMs,
  durationLabel,
  status,
}: StageNodeHeaderDurationInnerProps) => {
  const { locale } = useSafeLingui();

  const exactStageDuration =
    durationMs != null && hasHiddenDurationParts(durationMs)
      ? formatExactDurationMs(durationMs, locale)
      : undefined;

  return (
    <CanvasTooltip content={exactStageDuration} placement="top" stopEscapePropagation>
      <span
        className="inline-flex items-center gap-1 text-xs text-foreground-muted"
        data-testid={`stage-duration-${id}`}
      >
        <CanvasIcon
          icon="clock"
          size={14}
          color={getExecutionStatusColor(status === 'InProgress' ? 'InProgress' : 'NotExecuted')}
        />
        {durationLabel && <span className="sr-only">{`${durationLabel} `}</span>}
        {formattedDuration}
      </span>
    </CanvasTooltip>
  );
};

export const StageNodeHeaderDuration = memo(StageNodeHeaderDurationInner);
