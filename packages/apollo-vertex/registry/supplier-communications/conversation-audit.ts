import type { ParseKeys, TFunction } from "react-i18next";

import type { CommunicationMessage as MessageRow } from "./types";
import { isAutoReply } from "./message-category";
import {
  type OutboundStatus,
  outboundStatusOf,
  replyMetadataOf,
} from "./reply-metadata";
import { parseStoredJson, parseStringList } from "./stored-json";
import {
  type AuditActor,
  type AuditEntry,
  type FlowInstance,
  WORKFLOW_LABEL_KEYS,
  type WorkflowId,
} from "./supplier-conversations";
import { workflowMetadataSchema } from "./workflow-metadata";

const OUTBOUND_AUDIT = {
  Draft: ["supplier_comms_audit_draft", "agent"],
  Approved: ["supplier_comms_audit_approved", "person"],
  Sent: ["supplier_comms_audit_outbound", "system"],
  Redrafting: ["supplier_comms_audit_redraft_requested", "person"],
} as const satisfies Record<OutboundStatus, [ParseKeys, AuditActor]>;

/** The log entry a stored message gives when no Flow trail replaces it. */
export function auditEntry(
  m: MessageRow,
  wf: WorkflowId | null,
  t: TFunction,
): AuditEntry {
  const at = m.Received ?? m.CreateTime;
  if (m.Direction === "Outbound") {
    const [key, actor] = OUTBOUND_AUDIT[outboundStatusOf(m)];
    return {
      at,
      text: t(key, { to: parseStringList(m.ToRecipients).join(", ") }),
      actor,
      turnId: replyMetadataOf(m)?.in_reply_to ?? m.Id,
    };
  }
  const from = m.FromEmail ?? "";
  if (isAutoReply(m)) {
    return {
      at,
      text: t("supplier_comms_audit_auto_reply", { from }),
      actor: "system",
      turnId: m.Id,
    };
  }
  const text =
    wf == null
      ? t("supplier_comms_audit_unclassified", { from })
      : t("supplier_comms_audit_inbound", {
          from,
          category: t(WORKFLOW_LABEL_KEYS[wf]),
        });
  return { at, text, actor: "agent", turnId: m.Id };
}

export function flowInstanceOf(m: MessageRow): FlowInstance[] {
  if (m.Direction === "Outbound" || !m.InstanceId || !m.FolderKey) return [];
  const classification = parseStoredJson(
    m.WorkflowMetadata,
    workflowMetadataSchema,
  );
  return [
    {
      messageId: m.Id,
      instanceId: m.InstanceId,
      folderKey: m.FolderKey,
      from: m.FromEmail ?? "",
      supplier: classification?.supplier_name ?? "",
      invoiceNumbers: classification?.invoice_numbers ?? [],
    },
  ];
}
