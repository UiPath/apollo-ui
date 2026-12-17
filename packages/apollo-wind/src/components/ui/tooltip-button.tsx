'use client';

import * as React from 'react';
import { Button, type ButtonProps } from './button';
import { Tooltip, TooltipContent, TooltipPortal, TooltipTrigger } from './tooltip';

export interface TooltipButtonProps extends ButtonProps {
  /** The tooltip text. It describes the button; give the button its own `aria-label`. */
  tooltip: React.ReactNode;
  /** Which side of the button the tooltip opens on. Defaults to `top`. */
  tooltipSide?: React.ComponentProps<typeof TooltipContent>['side'];
}

/**
 * A `Button` with a tooltip. The tooltip renders in a portal, so a parent with `overflow: hidden`
 * does not clip it. Requires an ancestor `TooltipProvider`.
 */
const TooltipButton = React.forwardRef<HTMLButtonElement, TooltipButtonProps>(
  ({ tooltip, tooltipSide = 'top', ...props }, ref) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button ref={ref} {...props} />
      </TooltipTrigger>
      <TooltipPortal>
        <TooltipContent side={tooltipSide}>{tooltip}</TooltipContent>
      </TooltipPortal>
    </Tooltip>
  )
);
TooltipButton.displayName = 'TooltipButton';

export { TooltipButton };
