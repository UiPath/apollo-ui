import {
  Button,
  cn,
  ThinkingIndicator,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@uipath/apollo-wind';
import { type MouseEventHandler, memo, type ReactNode } from 'react';
import { usePrefersReducedMotion } from '../../utils/reduced-motion';
import { AutopilotSparkMark } from './AutopilotSparkMark';

export const DEFAULT_CANVAS_AUTOPILOT_STATUS_LABEL = 'Autopilot is working';
export const DEFAULT_CANVAS_AUTOPILOT_PAUSED_LABEL = 'Autopilot needs your input';

const MARK_SIZE = 20;

export type CanvasAutopilotStatusState = 'working' | 'paused';

export interface CanvasAutopilotStatusProps {
  /**
   * `working` while Autopilot runs. `paused` while it waits for the user, for example to answer a
   * question or approve a step.
   */
  state?: CanvasAutopilotStatusState;
  /** What Autopilot is doing. Also the accessible name. Defaults to a label for the `state`. */
  label?: string;
  /** Extra detail shown in a tooltip, like how to stop Autopilot. */
  description?: string;
  /** Replaces the animated Autopilot mark, for a host with its own. It brings its own colour and animation. */
  icon?: ReactNode;
  /**
   * Makes the status a button, for example to open the Autopilot panel. Pass it only in the
   * states where a click should do something: `onClick={state === 'paused' ? open : undefined}`.
   */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
}

/**
 * Says in a canvas toolbar what Autopilot is doing: the Autopilot Spark mark and a label.
 *
 * While `working`, the mark draws itself in a loop and the label shimmers. While `paused`, both
 * hold still and a dot pulses on the mark, so the user sees that Autopilot waits for them.
 *
 * Show it in place of the toolbar's other tools while Autopilot holds the canvas read-only, so the
 * user can still pan, zoom and inspect nodes. The host decides when to show it and passes
 * translated text. With `onClick` it is a button. Under `prefers-reduced-motion` nothing moves,
 * also when the setting changes while it is showing: the dot and the label still tell the states
 * apart.
 */
export const CanvasAutopilotStatus = memo(function CanvasAutopilotStatus({
  state = 'working',
  label: labelProp,
  description,
  icon,
  onClick,
  className,
}: CanvasAutopilotStatusProps) {
  const reducedMotion = usePrefersReducedMotion();
  const paused = state === 'paused';
  const label =
    labelProp ??
    (paused ? DEFAULT_CANVAS_AUTOPILOT_PAUSED_LABEL : DEFAULT_CANVAS_AUTOPILOT_STATUS_LABEL);
  const mark = icon ?? (
    <AutopilotSparkMark
      size={MARK_SIZE}
      running={!paused && !reducedMotion}
      className="text-primary"
    />
  );
  const statusIcon = paused ? (
    <span className="relative inline-flex size-full items-center justify-center [&>svg]:size-full">
      {mark}
      <span
        data-slot="canvas-autopilot-status-attention"
        className="absolute -top-0.5 -right-1 size-2"
      >
        {!reducedMotion && (
          <span
            data-slot="canvas-autopilot-status-ping"
            className="absolute inset-0 animate-ping rounded-full bg-warning"
          />
        )}
        {/* The outline matches what is behind the dot: the toolbar, or the button's hover background. */}
        <span className="absolute inset-0 rounded-full bg-warning ring-2 ring-surface-raised group-hover/status:ring-accent" />
      </span>
    </span>
  ) : (
    mark
  );
  // Without `onClick` the status itself takes focus and the tooltip. With it, the button does.
  const targetClassName =
    'rounded-sm px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring';
  const indicator = (
    <ThinkingIndicator
      data-testid={onClick ? undefined : 'canvas-autopilot-status'}
      data-state={onClick ? undefined : state}
      // The status is announced by the sibling below, which stays mounted when the host adds or
      // removes `onClick`. A button hides what is inside it; otherwise this is a named group.
      role={onClick ? undefined : 'group'}
      aria-hidden={onClick ? true : undefined}
      // Focusable only with a description, so keyboard users can open its tooltip.
      tabIndex={description && !onClick ? 0 : undefined}
      size="md"
      label={label}
      icon={statusIcon}
      className={cn(
        'whitespace-nowrap font-medium text-foreground [&_[data-slot=thinking-indicator-icon]]:size-[min(calc(var(--spacing)*5),var(--apollo-toolbar-icon-size,calc(var(--spacing)*5)))]',
        // The label holds still while paused.
        paused &&
          '[&_[data-slot=thinking-indicator-label]>span]:animate-none [&_[data-slot=thinking-indicator-label]>span]:[--shimmer-text-fill:currentColor]',
        // While it shimmers it is muted in dark themes: the shimmer brightens the text colour there,
        // so it needs room to brighten.
        !paused && !reducedMotion && 'dark:text-muted-foreground',
        !onClick && targetClassName,
        !onClick && className
      )}
    />
  );
  const target = onClick ? (
    // The same button as the toolbar's other tools, so it matches them.
    <Button
      variant="ghost"
      size="xs"
      data-testid="canvas-autopilot-status"
      data-state={state}
      aria-label={label}
      onClick={onClick}
      className={cn('group/status max-w-full min-w-0', className)}
    >
      {indicator}
    </Button>
  ) : (
    indicator
  );

  const withTooltip = description ? (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{target}</TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          {description}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ) : (
    target
  );

  return (
    <>
      {withTooltip}
      {/* One live region for every mode. A region that mounts with its text already in it is often
          not announced, so it must not be remounted when the state or `onClick` changes. */}
      {/* biome-ignore lint/a11y/useSemanticElements: role="status" is the correct ARIA role for a progress indicator, not <output> */}
      <span role="status" className="sr-only">
        {label}
      </span>
    </>
  );
});
