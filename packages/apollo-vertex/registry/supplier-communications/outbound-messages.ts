import type { TFunction } from "react-i18next";
import type { CommunicationMessage as MessageRow } from "./types";
import { replyMetadataOf } from "./reply-metadata";
import { joinedAddresses, optional } from "./stored-json";
import type { ThreadMessage } from "./supplier-conversations";

export function sentMessage(m: MessageRow, t: TFunction): ThreadMessage {
  return {
    id: m.Id,
    from: t("supplier_comms_ap_team"),
    sender: optional(m.FromEmail),
    recipients: joinedAddresses(m.ToRecipients),
    receivedAt: m.SentDateTime ?? m.Received ?? m.CreateTime,
    subject: optional(m.Subject),
    body: m.MessageBody ?? "",
    followUpsSent: replyMetadataOf(m)?.follow_ups_sent ?? [],
    ...(m.IsDelivered === false ? { notDelivered: true } : {}),
  };
}

export function autoReplyMessage(m: MessageRow): ThreadMessage {
  return {
    id: m.Id,
    from: m.FromEmail ?? "",
    recipients: joinedAddresses(m.ToRecipients),
    receivedAt: m.Received ?? m.CreateTime,
    subject: optional(m.Subject),
    body: m.MessageBody ?? "",
    autoReply: true,
  };
}
