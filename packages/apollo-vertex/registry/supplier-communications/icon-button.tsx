"use client";

import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DisabledReason } from "./disabled-reason";

interface IconButtonProps
  extends Omit<
    ComponentProps<typeof Button>,
    "aria-label" | "variant" | "size"
  > {
  label: string;
  /** While set, the button is disabled and its tooltip says why. */
  disabledReason?: string | null;
}

export function IconButton({
  label,
  disabledReason = null,
  ...props
}: IconButtonProps) {
  const button = (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      disabled={disabledReason != null}
      {...props}
    />
  );
  if (disabledReason != null) {
    return <DisabledReason reason={disabledReason}>{button}</DisabledReason>;
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
