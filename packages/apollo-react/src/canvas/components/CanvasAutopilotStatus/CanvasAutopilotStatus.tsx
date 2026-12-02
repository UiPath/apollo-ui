import {
  cn,
  ThinkingIndicator,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@uipath/apollo-wind';
import { memo, type ReactNode } from 'react';
import { usePrefersReducedMotion } from '../../utils/reduced-motion';
import { AutopilotSparkMark } from './AutopilotSparkMark';

export const DEFAULT_CANVAS_AUTOPILOT_STATUS_LABEL = 'Autopilot is working';

const MARK_SIZE = 20;

export interface CanvasAutopilotStatusProps {
  /** What Autopilot is doing. Also the accessible name. */
  label?: string;
  /** Extra detail shown in a tooltip, like how to stop Autopilot. */
  description?: string;
  /** Replaces the animated Autopilot mark, for a host with its own. It brings its own colour and animation. */
  icon?: ReactNode;
  className?: string;
}

/**
 * Says in a canvas toolbar that Autopilot is working: the Autopilot Spark mark, drawing itself in a
 * loop, and a label.
 *
 * Show it in place of the toolbar's other tools while Autopilot holds the canvas read-only, so the
 * user can still pan, zoom and inspect nodes. The host decides when to show it and passes
 * translated text. Under `prefers-reduced-motion` the mark and the label are static, also when the
 * setting changes while it is showing.
 */
export const CanvasAutopilotStatus = memo(function CanvasAutopilotStatus({
  label = DEFAULT_CANVAS_AUTOPILOT_STATUS_LABEL,
  description,
  icon,
  className,
}: CanvasAutopilotStatusProps) {
  const reducedMotion = usePrefersReducedMotion();
  const defaultIcon = (
    <AutopilotSparkMark size={MARK_SIZE} running={!reducedMotion} className="text-primary" />
  );
  const status = (
    <ThinkingIndicator
      data-testid="canvas-autopilot-status"
      // Focusable only with a description, so keyboard users can open its tooltip.
      tabIndex={description ? 0 : undefined}
      size="md"
      label={label}
      icon={icon ?? defaultIcon}
      className={cn(
        // Muted in dark themes: the label's shimmer brightens the text colour there, so it needs room to brighten.
        'whitespace-nowrap rounded-sm px-1 font-medium text-foreground outline-none dark:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring [&_[data-slot=thinking-indicator-icon]]:size-5',
        className
      )}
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
