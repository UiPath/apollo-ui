import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Action } from "@/lib/action";

type ActionButtonSize = "default" | "sm";

function ActionButton({
  action,
  variant,
  size,
}: {
  action: Action;
  variant: "default" | "outline";
  size: ActionButtonSize;
}) {
  const {
    label,
    onClick,
    disabled,
    disabledTooltip,
    icon: Icon,
    telemetryName,
  } = action;
  const button = (
    <Button
      type="button"
      size={size}
      variant={variant}
      disabled={disabled}
      onClick={onClick}
      data-vs-track={telemetryName}
    >
      {Icon != null && <Icon />}
      {label}
    </Button>
  );

  if (disabled !== true || disabledTooltip == null || disabledTooltip === "") {
    return button;
  }

  // A disabled button gets no pointer or focus events, so the wrapper is the trigger
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          data-slot="action-disabled-trigger"
          tabIndex={0}
          className="inline-flex rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {button}
        </span>
      </TooltipTrigger>
      <TooltipContent>{disabledTooltip}</TooltipContent>
    </Tooltip>
  );
}

function ActionButtons({
  actions,
  size = "default",
  className,
}: {
  actions: readonly Action[];
  size?: ActionButtonSize;
  className: string;
}) {
  return (
    <div className={className}>
      {actions.map((action, index) => (
        <ActionButton
          key={action.label}
          action={action}
          variant={action.variant ?? (index === 0 ? "default" : "outline")}
          size={size}
        />
      ))}
    </div>
  );
}

export { ActionButtons };
