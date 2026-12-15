import { Spinner } from '@uipath/apollo-wind';
import { type CSSProperties, useMemo } from 'react';
import { useSafeLingui } from '../../../i18n';
import { EarlyExitStatusIcon } from '../../icons';
import { CanvasIcon } from '../../utils/icon-registry';

export function getExecutionStatusColor(status: string | undefined): string {
  switch (status) {
    case 'NotExecuted':
      return 'var(--color-foreground-de-emp)';
    case 'InProgress':
      return 'var(--color-primary)';
    case 'Completed':
    case 'EarlyExit':
      return 'var(--color-success-icon)';
    case 'ActionNeeded':
    case 'Paused':
    case 'Warning':
      return 'var(--color-warning-icon)';
    case 'Cancelled':
    case 'UserCancelled':
    case 'Stopped':
      return 'var(--color-icon-default)';
    case 'Failed':
      return 'var(--color-error-icon)';
    case 'Terminated':
      return 'var(--color-error-icon)';
    case 'Canceling':
      return 'var(--color-error-icon)';
    case 'Faulted':
      return 'var(--color-error-icon)';
    case 'Pausing':
      return 'var(--color-warning-icon)';
    case 'Pending':
      return 'var(--color-warning-icon)';
    case 'Resuming':
      return 'var(--color-info-icon)';
    case 'Retrying':
      return 'var(--color-info-icon)';
    case 'Running':
      return 'var(--color-info-icon)';
    case 'Upgrading':
      return 'var(--color-info-icon)';
    default:
      return '';
  }
}

export function ExecutionStatusIcon({
  status,
  size = 16,
}: {
  status?:
    | 'ActionNeeded'
    | 'InProgress'
    | 'Cancelled'
    | 'UserCancelled'
    | 'Stopped'
    | 'Completed'
    | 'Paused'
    | 'Failed'
    | 'NotExecuted'
    | 'Terminated'
    | 'Warning'
    | 'EarlyExit'
    | string;
  size?: number;
}) {
  const { _ } = useSafeLingui();

  return useMemo(() => {
    const color = getExecutionStatusColor(status);

    switch (status) {
      case 'InProgress':
        return (
          <Spinner
            size="sm"
            label={_({ id: 'stage-node.status.in-progress', message: 'In progress' })}
            className="[&>svg]:text-[color:var(--spinner-color)] [&>svg]:[stroke-width:3]"
            style={
              {
                '--spinner-color': color,
                backgroundColor: 'transparent',
                width: size,
                height: size,
              } as CSSProperties
            }
          />
        );
      case 'Completed':
        return <CanvasIcon icon="circle-check" size={size} color={color} />;
      case 'ActionNeeded':
        return <CanvasIcon icon="hand" size={size} color={color} />;
      case 'Paused':
        return <CanvasIcon icon="circle-pause" size={size} color={color} />;
      case 'Warning':
        return <CanvasIcon icon="triangle-alert" size={size} color={color} />;
      case 'Failed':
        return <CanvasIcon icon="circle-alert" size={size} color={color} />;
      case 'Terminated':
        return <CanvasIcon icon="circle-x" size={size} color={color} />;
      // Cancel reads as one concept on the canvas: both variants share the slash glyph and
      // the muted color. Who cancelled is surfaced in the details panel, not the node icon.
      case 'Cancelled':
      case 'UserCancelled':
        return <CanvasIcon icon="circle-slash" size={size} color={color} />;
      case 'Stopped':
        return <CanvasIcon icon="circle-stop" size={size} color={color} />;
      case 'NotExecuted':
        return <CanvasIcon icon="circle-dashed" size={size} color={color} />;
      case 'EarlyExit':
        return <EarlyExitStatusIcon />;
      default:
        return null;
    }
  }, [status, size, _]);
}
