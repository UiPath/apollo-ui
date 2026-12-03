/* oxlint-disable unicorn/prefer-top-level-await -- zod's .catch() sets a fallback value; it is no promise chain. */
import { z } from "zod";

import type {
  CommunicationMessageStatusName,
  CommunicationMessage as MessageRow,
} from "./types";
import { parseStoredJson } from "./stored-json";

export type OutboundStatus = CommunicationMessageStatusName;

// An outbound message from before replies had a status was sent directly.
export function outboundStatusOf(m: MessageRow): OutboundStatus {
  return m.Status ?? "Sent";
}

const followUpSchema = z.object({
  kind: z.enum(["goods_receipt", "approval"]),
  invoice_number: z.string(),
  waiting_on: z.string(),
  recipients: z.array(
    z.object({ name: z.string().nullish(), email: z.string() }),
  ),
});

/** Someone an invoice's payment waits on, whom the send function mails once the reply is out. */
export type FollowUp = z.infer<typeof followUpSchema>;

const sendFailureSchema = z.object({
  reason: z.string(),
  uncertain: z.boolean().catch(true),
});

/** Why the last send failed; `uncertain` when the email may have gone out all the same. */
export type SendFailure = z.infer<typeof sendFailureSchema>;

/** What a reply or forward records about the inbound message it answers. */
const replyMetadataSchema = z.object({
  in_reply_to: z.string(),
  forward: z.literal(true).optional(),
  follow_ups: z.array(followUpSchema).catch([]),
  follow_ups_sent: z.array(followUpSchema).catch([]),
  manual: z.literal(true).optional(),
  send_error: sendFailureSchema.nullish().catch(null),
});

/** The reply's stored metadata without its follow-ups, so the send function mails nobody. */
export function withoutFollowUps(metadata: string): string {
  const parsed = parseStoredJson(metadata, z.record(z.string(), z.unknown()));
  return JSON.stringify({ ...parsed, follow_ups: [] });
}

export const replyMetadataOf = (m: MessageRow) =>
  m.Direction === "Outbound"
    ? parseStoredJson(m.WorkflowMetadata, replyMetadataSchema)
    : null;

function forwardsOf(messages: readonly MessageRow[], classified: MessageRow) {
  return messages.filter((m) => {
    const meta = replyMetadataOf(m);
    return meta?.forward === true && meta.in_reply_to === classified.Id;
  });
}

/** A forward of `classified` to procurement is on its way or sent; one left as a draft by a failure can be retried. */
/** A reply or forward of `classified` is approved and on its way. */
export function isSending(
  messages: readonly MessageRow[],
  classified: MessageRow,
): boolean {
  return messages.some(
    (m) =>
      m.Status === "Approved" &&
      replyMetadataOf(m)?.in_reply_to === classified.Id,
  );
}

export function isForwarded(
  messages: readonly MessageRow[],
  classified: MessageRow,
): boolean {
  return forwardsOf(messages, classified).some(
    (m) => m.Status === "Approved" || m.Status === "Sent",
  );
}

export function isForwardSent(
  messages: readonly MessageRow[],
  classified: MessageRow,
): boolean {
  return forwardsOf(messages, classified).some((m) => m.Status === "Sent");
}
