import type { CommunicationMessage as MessageRow } from "./types";
import { WORKFLOW_IDS, type WorkflowId } from "./supplier-conversations";

export function workflowOf(m: MessageRow): WorkflowId | null {
  return WORKFLOW_IDS.find((wf) => wf !== "Other" && wf === m.Category) ?? null;
}

export const isAutoReply = (m: MessageRow) => m.Category === "AutoReply";

export function isClassifiedInbound(m: MessageRow): boolean {
  return m.Direction !== "Outbound" && workflowOf(m) != null;
}
