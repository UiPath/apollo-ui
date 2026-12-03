import type { ComponentType } from "react";
import { Badge } from "@/components/ui/badge";

type MessageThreadBadgeStatus = "info" | "success" | "warning" | "error";

interface MessageThreadMessageBadge {
  label: string;
  /** Without a status, the badge is outlined. */
  status?: MessageThreadBadgeStatus;
  icon?: ComponentType<{ className?: string }>;
  /** Shown on the collapsed row only, e.g. for something the expanded message shows itself. */
  collapsedOnly?: boolean;
}

function MessageBadge({ badge }: { badge: MessageThreadMessageBadge }) {
  const Icon = badge.icon;

  return (
    <Badge
      status={badge.status}
      variant={badge.status == null ? "outline" : "secondary"}
      className="shrink-0"
    >
      {Icon != null && <Icon />}
      {badge.label}
    </Badge>
  );
}

export { MessageBadge };
export type { MessageThreadBadgeStatus, MessageThreadMessageBadge };
