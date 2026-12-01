import { AutopilotIcon } from '@uipath/apollo-react/icons';
import {
  cn,
  ThinkingIndicator,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@uipath/apollo-wind';
import { memo, type ReactNode } from 'react';

export const DEFAULT_CANVAS_AUTOPILOT_STATUS_LABEL = 'Autopilot is working';

export interface CanvasAutopilotStatusProps {
  /** What Autopilot is doing. Also the accessible name. */
  label?: string;
  /** Extra detail shown in a tooltip, like how to stop Autopilot. */
  description?: string;
  /** Replaces the Autopilot logo, for a host with its own mark. It brings its own colour and animation. */
  icon?: ReactNode;
  className?: string;
}

/**
 * Says in a canvas toolbar that Autopilot is working: the Autopilot logo, pulsing, and a label.
 *
 * Show it in place of the toolbar's other tools while Autopilot holds the canvas read-only, so the
 * user can still pan, zoom and inspect nodes. The host decides when to show it and passes
 * translated text. Under `prefers-reduced-motion` the logo and label are static.
 */
export const CanvasAutopilotStatus = memo(function CanvasAutopilotStatus({
  label = DEFAULT_CANVAS_AUTOPILOT_STATUS_LABEL,
  description,
  icon,
  className,
}: CanvasAutopilotStatusProps) {
  const status = (
    <ThinkingIndicator
      data-testid="canvas-autopilot-status"
      size="md"
      label={label}
      icon={
        icon ?? <AutopilotIcon className="text-primary animate-pulse motion-reduce:animate-none" />
      }
      className={cn('whitespace-nowrap px-1 font-medium text-foreground', className)}
    />
  );

  if (!description) return status;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{status}</TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          {description}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});
