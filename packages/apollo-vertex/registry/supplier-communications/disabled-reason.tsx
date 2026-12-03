"use client";

import type { ReactNode } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface DisabledReasonProps {
  reason: string | null;
  children: ReactNode;
}

export function DisabledReason({ reason, children }: DisabledReasonProps) {
  if (reason == null) return children;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* A disabled control gets no pointer events or focus, so the wrapper takes both. */}
        <span tabIndex={0} className="inline-flex">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs text-pretty">{reason}</TooltipContent>
    </Tooltip>
  );
}
