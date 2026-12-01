import { AutopilotIcon } from '@uipath/apollo-react/icons';
import {
  cn,
  ThinkingIndicator,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@uipath/apollo-wind';
import { memo } from 'react';

export const DEFAULT_CANVAS_AUTOPILOT_STATUS_LABEL = 'Autopilot is working';

export interface CanvasAutopilotStatusProps {
  /** What Autopilot is doing. Also the accessible name. */
  label?: string;
  /** Extra detail shown in a tooltip, like how to stop Autopilot. */
  description?: string;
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
  className,
}: CanvasAutopilotStatusProps) {
  const status = (
    <ThinkingIndicator
      data-testid="canvas-autopilot-status"
      size="sm"
      label={label}
      icon={<AutopilotIcon className="text-primary animate-pulse motion-reduce:animate-none" />}
      className={cn('whitespace-nowrap px-1 text-foreground', className)}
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
