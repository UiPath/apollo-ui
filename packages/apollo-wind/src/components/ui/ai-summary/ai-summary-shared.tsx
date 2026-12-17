import * as React from 'react';

import { cn } from '@/lib/index';
import { Tooltip, TooltipContent, TooltipPortal, TooltipTrigger } from '../tooltip';

// The agent gradient tokens are pale tints meant for backgrounds, so white text on them is unreadable.
// The chip uses a saturated fill that holds white text in every theme; the text and tints adapt.
export function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={cn('shrink-0', className)}>
      <path d="M12.983 21.186a1 1 0 0 1-1.966 0 10 10 0 0 0-8.203-8.203 1 1 0 0 1 0-1.966 10 10 0 0 0 8.203-8.203 1 1 0 0 1 1.966 0 10 10 0 0 0 8.203 8.203 1 1 0 0 1 0 1.966 10 10 0 0 0-8.203 8.203" />
    </svg>
  );
}

// The card is tinted, so the ghost hover (bg-accent) barely shows on it. A card-colored square reads.
export const ICON_BUTTON_CLASS = 'hover:bg-card hover:text-foreground hover:shadow-xs';

export function TipButton({ tip, children }: { tip: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipPortal>
        <TooltipContent side="top">{tip}</TooltipContent>
      </TooltipPortal>
    </Tooltip>
  );
}

export const AI_PALETTE = [
  '[--ai-start:#6c5aef] [--ai-end:#0a7f91] [--ai-text:#5846d6] [--ai-tint-a:#efedfe] [--ai-tint-b:#e4f4fb]',
  'dark:[--ai-text:#b9afff] dark:[--ai-tint-a:#2a2557] dark:[--ai-tint-b:#163842]',
].join(' ');
