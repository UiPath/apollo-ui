import { Badge } from '@uipath/apollo-wind';
import { memo } from 'react';
import { useSafeLingui } from '../../../i18n';
import { CanvasIcon } from '../../utils/icon-registry';
import type { StageSlaAlert } from './StageNode.types';

interface StageNodeAlertBadgeInnerProps {
  id: string;
  slaAlert?: StageSlaAlert;
  actionRequired?: boolean;
}

const StageNodeAlertBadgeInner = ({
  id,
  slaAlert,
  actionRequired,
}: StageNodeAlertBadgeInnerProps) => {
  const { _ } = useSafeLingui();

  const isBreached = slaAlert === 'breached';
  if (!isBreached && slaAlert !== 'atRisk' && !actionRequired) {
    return null;
  }

  // Whole strings per combination, so translators can order the two states for their language.
  const getLabel = () => {
    if (isBreached) {
      return actionRequired
        ? _({
            id: 'stage-node.alert.sla-breached-action-required',
            message: 'SLA breached · Action required',
          })
        : _({ id: 'stage-node.alert.sla-breached', message: 'SLA breached' });
    }
    if (slaAlert === 'atRisk') {
      return actionRequired
        ? _({
            id: 'stage-node.alert.sla-at-risk-action-required',
            message: 'SLA at risk · Action required',
          })
        : _({ id: 'stage-node.alert.sla-at-risk', message: 'SLA at risk' });
    }
    return _({ id: 'stage-node.alert.action-required', message: 'Action required' });
  };

  const label = getLabel();

  return (
    <Badge
      variant={isBreached ? 'error' : 'warning'}
      title={label}
      data-testid={`stage-alert-${id}`}
      data-sla-alert={slaAlert}
      data-action-required={actionRequired || undefined}
      // Centred on the card's top border above the header, and narrow enough to clear the menu button.
      // The hover classes cancel the Badge's hover fade: this badge is not interactive.
      className={`absolute top-0 left-1/2 z-10 max-w-[calc(100%-5rem)] -translate-x-1/2 -translate-y-1/2 gap-1.5 whitespace-nowrap [&>svg]:shrink-0 ${
        isBreached
          ? 'border-error-icon hover:bg-error-background'
          : 'border-(--color-warning-500) hover:bg-warning-background'
      }`}
    >
      <CanvasIcon icon={isBreached ? 'circle-alert' : 'triangle-alert'} size={12} />
      <span className="truncate">{label}</span>
    </Badge>
  );
};

export const StageNodeAlertBadge = memo(StageNodeAlertBadgeInner);
