import { EllipsisVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  Action,
  HeaderAction,
  KebabAction,
  KebabActionItem,
} from "@/lib/action";
import { useVertexTranslation } from "@/lib/vertex-translation";

type ActionButtonSize = "default" | "sm";

function hasReason(reason: string | undefined): reason is string {
  return reason != null && reason !== "";
}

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

  if (disabled !== true || !hasReason(disabledTooltip)) {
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

function KebabMenuItem({ item }: { item: KebabActionItem }) {
  const {
    label,
    onClick,
    disabled,
    disabledTooltip,
    icon: Icon,
    telemetryName,
  } = item;

  if (disabled !== true || !hasReason(disabledTooltip)) {
    return (
      <DropdownMenuItem
        disabled={disabled}
        onSelect={onClick}
        data-vs-track={telemetryName}
      >
        {Icon != null && <Icon />}
        {label}
      </DropdownMenuItem>
    );
  }

  // Radix gives a disabled item no focus or pointer events, so the reason could never show
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <DropdownMenuItem
          aria-disabled
          data-vs-track={telemetryName}
          onSelect={(event) => event.preventDefault()}
          className="opacity-50"
        >
          {Icon != null && <Icon />}
          {label}
        </DropdownMenuItem>
      </TooltipTrigger>
      <TooltipContent side="left">{disabledTooltip}</TooltipContent>
    </Tooltip>
  );
}

function KebabMenu({
  action,
  size,
}: {
  action: KebabAction;
  size: ActionButtonSize;
}) {
  const { t } = useVertexTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size={size === "sm" ? "icon-sm" : "icon"}
          aria-label={action.label ?? t("more_options")}
          data-vs-track={action.telemetryName}
        >
          <EllipsisVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {action.items.map((item) => (
          <KebabMenuItem key={item.label} item={item} />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ActionButtons({
  actions,
  size = "default",
  className,
}: {
  actions: readonly HeaderAction[];
  size?: ActionButtonSize;
  className: string;
}) {
  const primary = actions.find((action) => action.kind !== "kebab");

  return (
    <div className={className}>
      {actions.map((action) => {
        if (action.kind === "kebab") {
          return (
            <KebabMenu
              key={action.label ?? "kebab"}
              action={action}
              size={size}
            />
          );
        }
        return (
          <ActionButton
            key={action.label}
            action={action}
            variant={
              action.variant ?? (action === primary ? "default" : "outline")
            }
            size={size}
          />
        );
      })}
    </div>
  );
}

export { ActionButtons };
