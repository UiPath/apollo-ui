import type { TimelineMarkerVariant } from "@/components/ui/timeline";
import type { AuditEntry } from "./supplier-conversations";

export type MarkedEntry = Pick<AuditEntry, "actor" | "status" | "name">;

/** People show by their initials; agent and Flow steps by how far they got. */
export function auditMarkerVariant({
  actor,
  status,
  name,
}: MarkedEntry): TimelineMarkerVariant {
  if (status === "failed") return "ai-failed";
  if (status === "running") return "ai-progress";
  if (status === "waiting") return "ai-suspended";
  if (actor === "person") return name ? "user" : "completed-user";
  return actor === "agent" ? "completed-ai" : "ai-complete";
}
