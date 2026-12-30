import { memo } from 'react';
import { useSafeLingui } from '../../../../../i18n';
import { CanvasIcon } from '../../../../utils/icon-registry';
import { formatDurationMs } from '../../formatDuration';
import { StageHeaderChips } from '../../StageHeaderChips';
import type { StageHeaderChip, StageSlaIcon, StageStatus } from '../../StageNode.types';
import { StageNodeHeaderDuration } from '../header-duration/StageNodeHeaderDuration';

const SLA_ICON_CONFIG: Record<StageSlaIcon, { icon: string; iconColor: string }> = {
  warning: {
    icon: 'triangle-alert',
    iconColor: 'var(--canvas-warning-icon)',
  },
  error: {
    icon: 'circle-alert',
    iconColor: 'var(--canvas-error-icon)',
  },
};

export interface StageNodeHeaderChipsSectionInnerProps {
  id: string;
  headerChips?: StageHeaderChip[];
  slaText?: string;
  slaIcon?: StageSlaIcon;
  durationMs?: number;
  durationLabel?: string;
  duration?: string;
  status?: StageStatus;
}

const StageNodeHeaderChipsSectionInner = ({
  id,
  headerChips,
  slaText,
  slaIcon,
  durationMs,
  durationLabel,
  duration,
  status,
}: StageNodeHeaderChipsSectionInnerProps) => {
  const { locale } = useSafeLingui();
  const slaIndicator = slaIcon ? SLA_ICON_CONFIG[slaIcon] : undefined;
  const hasChips = !!headerChips && headerChips.length > 0;

  // `durationMs` wins when it has something to show: only the number can be shortened to its
  // largest units. A legacy pre-formatted string is rendered as the consumer supplied it.
  const formattedDuration =
    (durationMs != null ? formatDurationMs(durationMs, locale) : '') || duration;
  // A running stage's duration formats to nothing for its first second; keep the SLA text from flashing
  // there. A consumer that sends no `durationMs` uses `slaText` as live SLA status, so it stays.
  const showSla =
    !formattedDuration && !!slaText && !(status === 'InProgress' && durationMs != null);

  if (!formattedDuration && !showSla && !hasChips) {
    return null;
  }

  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-2 gap-y-2">
      {formattedDuration && (
        <StageNodeHeaderDuration
          id={id}
          formattedDuration={formattedDuration}
          durationMs={durationMs}
          durationLabel={durationLabel}
          status={status}
        />
      )}
      {showSla && (
        <span
          className="inline-flex items-center gap-1 text-xs text-foreground-muted"
          data-testid={`stage-sla-${id}`}
          data-sla-icon={slaIcon}
        >
          {slaIndicator && (
            <CanvasIcon icon={slaIndicator.icon} size={16} color={slaIndicator.iconColor} />
          )}
          {slaText}
        </span>
      )}
      {hasChips && <StageHeaderChips id={id} chips={headerChips} className="ml-auto" />}
    </div>
  );
};

export const StageNodeHeaderChipsSection = memo(StageNodeHeaderChipsSectionInner);
