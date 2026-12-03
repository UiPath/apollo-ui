"use client";

import type { ReactElement, ReactNode } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface InfoHintProps {
  hint: ReactNode;
  /** A focusable element. */
  children: ReactElement;
}

/** Underlines `children` dotted and shows `hint` while the pointer or focus is on it. */
export function InfoHint({ hint, children }: InfoHintProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        asChild
        className="underline decoration-dotted underline-offset-2"
      >
        {children}
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{hint}</TooltipContent>
    </Tooltip>
  );
}

interface HintTextProps {
  text: string;
  hint: ReactNode;
  track: string;
}

/** `text` with a dotted underline that shows `hint` on hover or focus. */
export function HintText({ text, hint, track }: HintTextProps) {
  return (
    <InfoHint hint={hint}>
      <button
        type="button"
        data-vs-track={track}
        className="cursor-help rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        {text}
      </button>
    </InfoHint>
  );
}
