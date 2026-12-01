import { AutopilotIcon } from '@uipath/apollo-react/icons';
import {
  cn,
  ThinkingIndicator,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@uipath/apollo-wind';
import { useReducedMotion } from 'motion/react';
import { memo, type ReactNode } from 'react';
import { AutopilotThinkingMark } from './AutopilotThinkingMark';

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
 * Says in a canvas toolbar that Autopilot is working: the animated Autopilot mark and a label.
 *
 * Show it in place of the toolbar's other tools while Autopilot holds the canvas read-only, so the
 * user can still pan, zoom and inspect nodes. The host decides when to show it and passes
 * translated text. Under `prefers-reduced-motion` the mark is the static Autopilot icon and the label
 * does not shimmer.
 */
export const CanvasAutopilotStatus = memo(function CanvasAutopilotStatus({
  label = DEFAULT_CANVAS_AUTOPILOT_STATUS_LABEL,
  description,
  icon,
  className,
}: CanvasAutopilotStatusProps) {
  const reducedMotion = useReducedMotion();
  const defaultIcon = reducedMotion ? (
    <AutopilotIcon className="text-primary" />
  ) : (
    <AutopilotThinkingMark size={MARK_SIZE} />
  );
  const status = (
    <ThinkingIndicator
      data-testid="canvas-autopilot-status"
      size="md"
      label={label}
      icon={icon ?? defaultIcon}
      className={cn(
        'whitespace-nowrap px-1 font-medium text-foreground [&_[data-slot=thinking-indicator-icon]]:size-5',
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
