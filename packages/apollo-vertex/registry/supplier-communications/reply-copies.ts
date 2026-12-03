import type { CommunicationMessage as MessageRow } from "./types";
import { isAutoReply } from "./message-category";
import { outboundStatusOf, replyMetadataOf } from "./reply-metadata";
import { parseStoredJson, parseStringList } from "./stored-json";
import type { ReplyCopies } from "./supplier-conversations";
import { workflowMetadataSchema } from "./workflow-metadata";

/** `addresses` once each, ignoring case, without the ones in `skip`. */
function uniqueAddresses(
  addresses: readonly string[],
  skip: readonly string[],
): string[] {
  const seen = new Set(
    skip.map((a) => a.toLowerCase()).filter((a) => a !== ""),
  );
  return addresses.filter((address) => {
    const key = address.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Who else the thread's verified emails and sent replies went to; a reply suggests them as copies. */
export interface ThreadCopies {
  known: string[];
  lastBcc: string[];
  mailbox: string;
}

const isSentReply = (m: MessageRow) =>
  m.Direction === "Outbound" &&
  outboundStatusOf(m) === "Sent" &&
  replyMetadataOf(m)?.forward !== true;

// Whoever writes an email sets its To and Cc, so only an email from a verified sender suggests copies: one tied to exactly
// one supplier whose sender check passed. An email the classifier checked no sender for, such as Other, or an auto-reply, is not.
const isVerifiedInbound = (m: MessageRow) =>
  m.Direction !== "Outbound" &&
  m.Exception == null &&
  !isAutoReply(m) &&
  parseStoredJson(m.WorkflowMetadata, workflowMetadataSchema)
    ?.match_confidence === "exact";

const peopleOn = (m: MessageRow) => [
  ...(m.FromEmail ? [m.FromEmail] : []),
  ...parseStringList(m.ToRecipients),
  ...parseStringList(m.CcRecipients),
];

export function threadCopiesOf(
  messages: readonly MessageRow[],
  mailbox: string,
): ThreadCopies {
  const sent = messages.filter((m) => isSentReply(m));
  return {
    known: [
      ...messages
        .filter((m) => isVerifiedInbound(m))
        .flatMap((m) => peopleOn(m)),
      ...sent.flatMap((m) => parseStringList(m.CcRecipients)),
    ],
    lastBcc: parseStringList(sent.at(-1)?.BccRecipients),
    mailbox,
  };
}

export function suggestedCopiesOf(
  thread: ThreadCopies,
  to: string | null | undefined,
): ReplyCopies {
  const cc = uniqueAddresses(thread.known, [to ?? "", thread.mailbox]);
  return {
    cc,
    bcc: uniqueAddresses(thread.lastBcc, [to ?? "", thread.mailbox, ...cc]),
  };
}

/** The copies the reviewer saved on a draft; an agent's draft has none yet. */
export function storedCopiesOf(m: MessageRow): ReplyCopies | undefined {
  if (m.CcRecipients == null && m.BccRecipients == null) return;
  return {
    cc: parseStringList(m.CcRecipients),
    bcc: parseStringList(m.BccRecipients),
  };
}
