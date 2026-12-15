import { memo } from 'react';
import { CanvasIcon } from '../../../../utils/icon-registry';
import { StageHeaderChips } from '../../StageHeaderChips';
import type { StageHeaderChip, StageSlaIcon } from '../../StageNode.types';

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

interface StageNodeHeaderChipsSectionInnerProps {
  id: string;
  headerChips?: StageHeaderChip[];
  slaText?: string;
  slaIcon?: StageSlaIcon;
}

const StageNodeHeaderChipsSectionInner = ({
  id,
  headerChips,
  slaText,
  slaIcon,
}: StageNodeHeaderChipsSectionInnerProps) => {
  const slaIndicator = slaIcon ? SLA_ICON_CONFIG[slaIcon] : undefined;
  const hasChips = !!headerChips && headerChips.length > 0;

  if (!slaText && !hasChips) {
    return null;
  }

  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-2 gap-y-2">
      {slaText && (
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
