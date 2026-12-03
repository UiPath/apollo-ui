import type { TFunction } from "react-i18next";
import {
  type ChangeRequestWithItems,
  changeRequestFields,
} from "./change-request-mapping";
import type { SupplierCommunicationsConfig } from "./config";
import { auditEntry, flowInstanceOf } from "./conversation-audit";
import { foundRecords } from "./found-records";
import {
  isAutoReply,
  isClassifiedInbound,
  workflowOf,
} from "./message-category";
import { autoReplyMessage, sentMessage } from "./outbound-messages";
import {
  storedCopiesOf,
  suggestedCopiesOf,
  type ThreadCopies,
  threadCopiesOf,
} from "./reply-copies";
import {
  isForwarded,
  isForwardSent,
  isSending,
  outboundStatusOf,
  replyMetadataOf,
} from "./reply-metadata";
import {
  firstNonEmpty,
  joinedAddresses,
  optional,
  parseStoredJson,
  parseStringList,
} from "./stored-json";
import {
  type ConversationException,
  type ConversationTurn,
  EXCEPTION_KINDS,
  type PendingAction,
  type ReplyCopies,
  type ReplyStatus,
  type SupplierChangeStatus,
  type SupplierConversation,
  type ThreadMessage,
  type WorkflowId,
} from "./supplier-conversations";
import {
  type WorkflowMetadata,
  workflowMetadataSchema,
} from "./workflow-metadata";

import type { CommunicationConversation, CommunicationMessage } from "./types";

export type ConversationRow = CommunicationConversation;
export type MessageRow = CommunicationMessage;

type RecordUrl = SupplierCommunicationsConfig["recordUrl"];

function classificationFields(
  meta: WorkflowMetadata | null,
  t: TFunction,
  recordUrl: RecordUrl,
): Pick<SupplierConversation, "request" | "sor" | "flag"> {
  if (meta == null) return {};
  const found = foundRecords(meta, t, recordUrl);
  return {
    ...(meta.request === "" ? {} : { request: meta.request }),
    ...(found.length > 0 ? { sor: found } : {}),
    ...(meta.match_confidence === "ambiguous"
      ? { flag: t("supplier_comms_flag_ambiguous") }
      : {}),
  };
}

function exceptionOf(m: MessageRow): ConversationException | undefined {
  return EXCEPTION_KINDS.find((kind) => kind === m.Exception);
}

function supplierChoiceOf(
  m: MessageRow,
  meta: WorkflowMetadata | null,
): SupplierConversation["supplierChoice"] {
  if (exceptionOf(m) !== "SupplierAmbiguous") return;
  if (meta == null || meta.supplier_candidates.length === 0) return;
  return {
    matchCount: meta.supplier_candidate_count,
    candidates: meta.supplier_candidates.map((c) => ({
      id: c.id,
      name: c.name,
      senderVerified: c.sender_verified,
    })),
  };
}

/** Why a draft's last send failed, and when the draft last changed, so a newer failure can show. */
function sendFields(
  reply: MessageRow,
  status: ReplyStatus,
): Pick<NonNullable<ConversationTurn["reply"]>, "sendError" | "updatedAt"> {
  const sendError = replyMetadataOf(reply)?.send_error;
  return {
    ...(status === "Draft" && sendError ? { sendError } : {}),
    updatedAt: reply.UpdateTime ?? reply.CreateTime,
  };
}

function replyFields(
  messages: readonly MessageRow[],
  classified: MessageRow,
  wf: WorkflowId,
  suggested: ReplyCopies,
): Pick<SupplierConversation, "reply" | "drafting"> {
  const index = messages.indexOf(classified);
  const nextClassifiedIndex = messages.findIndex(
    (m, i) => i > index && isClassifiedInbound(m),
  );
  const end =
    nextClassifiedIndex === -1 ? messages.length : nextClassifiedIndex;
  // A reply names the message it answers; one written before it did answers the classified message before it.
  const reply = messages.findLast((m, i) => {
    if (m.Direction !== "Outbound") return false;
    const meta = replyMetadataOf(m);
    // A forward or a reply the reviewer wrote is not the agent's draft.
    if (meta?.forward === true || meta?.manual === true) return false;
    const answered = meta?.in_reply_to;
    return answered == null ? i > index && i < end : answered === classified.Id;
  });
  if (reply != null) {
    const status = outboundStatusOf(reply);
    if (status === "Redrafting") return { drafting: true };
    // A vendor master change's notice is sent without review; only one that could not be sent needs the reviewer.
    if (wf === "VendorMasterChange" && status !== "Draft") return {};
    return {
      reply: {
        id: reply.Id,
        body: reply.MessageBody ?? "",
        status,
        ...followUpFields(reply),
        copies: storedCopiesOf(reply) ?? suggested,
        ...sendFields(reply, status),
      },
    };
  }
  // Only the latest request is still being drafted; an earlier one without a reply was left unanswered.
  return wf === "StatusInquiry" && nextClassifiedIndex === -1
    ? { drafting: true }
    : {};
}

function unclassifiedFields(
  meta: WorkflowMetadata | null,
): Pick<SupplierConversation, "request"> {
  const request = meta?.request ?? "";
  return request === "" ? {} : { request };
}

function changeFields(
  classified: MessageRow,
  wf: WorkflowId,
  changeRequests: readonly ChangeRequestWithItems[] | undefined,
  t: TFunction,
): Pick<SupplierConversation, "change" | "steps" | "nothingToReview"> {
  // A conversation shows the action of its latest classified message, so a change request shows
  // only while that message is a vendor master change.
  if (wf !== "VendorMasterChange" || changeRequests == null) return {};
  const fields = changeRequestFields(changeRequests, classified.Id, t);
  return fields.change ? fields : { nothingToReview: true };
}

const isSolved = (m: MessageRow) => m.Resolution === "Solved";

const DECIDED_CHANGES: ReadonlySet<SupplierChangeStatus> = new Set([
  "Applied",
  "Rejected",
]);

function isActionDone(
  wf: WorkflowId,
  reply: Pick<SupplierConversation, "reply">,
  change: Pick<SupplierConversation, "change">,
): boolean {
  if (wf === "StatusInquiry") return reply.reply?.status === "Sent";
  if (wf === "VendorMasterChange") {
    return change.change != null && DECIDED_CHANGES.has(change.change.status);
  }
  return false;
}

type ConversationFields = Pick<
  ConversationTurn,
  | "id"
  | "receivedAt"
  | "subject"
  | "participants"
  | "assigneeIds"
  | "status"
  | "audit"
  | "flowInstances"
  | "thread"
>;

type TurnFields = Omit<ConversationTurn, keyof ConversationFields>;

/** What the agent made of `classified`, with the reply among `messages` that answers it. */
function turnFields(
  messages: readonly MessageRow[],
  classified: MessageRow,
  participants: readonly string[],
  thread: ThreadCopies,
  t: TFunction,
  changeRequests: readonly ChangeRequestWithItems[] | undefined,
  recordUrl: RecordUrl,
): TurnFields {
  const wf = workflowOf(classified) ?? "Other";
  const meta = parseStoredJson(
    classified.WorkflowMetadata,
    workflowMetadataSchema,
  );
  const common = {
    messageId: classified.Id,
    supplier: firstNonEmpty(
      meta?.supplier_name,
      classified.FromEmail,
      participants[0],
    ),
    sender: optional(classified.FromEmail),
    resolution: classified.Resolution ?? "Open",
    wf,
    message: optional(classified.MessageBody),
    recipients: joinedAddresses(classified.ToRecipients),
    suggestedCopies: suggestedCopiesOf(thread, classified.FromEmail),
  };

  if (wf === "Other") {
    return { ...common, ...unclassifiedFields(meta) };
  }
  const reply = replyFields(messages, classified, wf, common.suggestedCopies);
  const change = changeFields(classified, wf, changeRequests, t);
  const forwardSent = isForwardSent(messages, classified);
  return {
    ...common,
    exception: exceptionOf(classified),
    forwarded: isForwarded(messages, classified),
    supplierRechecking: meta?.recheck_supplier === true,
    sending: isSending(messages, classified),
    supplierChoice: supplierChoiceOf(classified, meta),
    ...classificationFields(meta, t, recordUrl),
    // A solved message's instance has ended, so its draft can no longer be sent.
    ...(isSolved(classified) ? {} : reply),
    ...change,
    actionDone: forwardSent || isActionDone(wf, reply, change),
  };
}

function pendingOf(turn: ConversationTurn): PendingAction | undefined {
  if (turn.reply?.status === "Draft") return "reply";
  if (turn.change?.status === "PendingReview") return "change";
}

/** A draft's internal follow-ups, with its stored metadata so approving can drop them. */
function followUpFields(
  reply: MessageRow,
): Pick<NonNullable<ConversationTurn["reply"]>, "followUps" | "metadata"> {
  return {
    followUps: replyMetadataOf(reply)?.follow_ups ?? [],
    metadata: reply.WorkflowMetadata ?? "",
  };
}

/** The inbound messages and sent replies in order. */
function threadOf(
  messages: readonly MessageRow[],
  conversation: ConversationFields,
  copies: ThreadCopies,
  t: TFunction,
  changeRequests: readonly ChangeRequestWithItems[] | undefined,
  recordUrl: RecordUrl,
): ThreadMessage[] {
  const turnOf = (m: MessageRow): ConversationTurn => {
    const { reply, ...fields } = turnFields(
      messages,
      m,
      conversation.participants ?? [],
      copies,
      t,
      changeRequests?.filter(({ request }) => request.RefMessages === m.Id),
      recordUrl,
    );
    return {
      ...conversation,
      ...fields,
      // A sent reply shows as a message of its own.
      ...(reply?.status === "Sent" ? {} : { reply }),
    };
  };

  return messages.flatMap((m): ThreadMessage[] => {
    if (m.Direction === "Outbound") {
      return outboundStatusOf(m) === "Sent" ? [sentMessage(m, t)] : [];
    }
    if (isAutoReply(m)) return [autoReplyMessage(m)];
    const turn = turnOf(m);
    return [
      {
        id: m.Id,
        from: turn.supplier,
        sender: turn.sender,
        recipients: turn.recipients,
        receivedAt: m.Received ?? m.CreateTime,
        subject: optional(m.Subject),
        body: m.MessageBody ?? "",
        turn,
        pending: pendingOf(turn),
      },
    ];
  });
}

/** When a message came in, or for a reply or notice that has none, when it was recorded. */
export function messageTime(m: MessageRow): number {
  return Date.parse(m.Received ?? m.CreateTime) || 0;
}

/** `messages` must be this conversation's rows in `messageTime` order. */
export function toSupplierConversation(
  row: ConversationRow,
  messages: readonly MessageRow[],
  t: TFunction,
  changeRequests?: readonly ChangeRequestWithItems[],
  mailbox = "",
  recordUrl?: RecordUrl,
): SupplierConversation | null {
  const inbound = messages.filter((m) => m.Direction !== "Outbound");
  const classified =
    inbound.findLast((m) => isClassifiedInbound(m)) ??
    inbound.findLast((m) => !isAutoReply(m));
  if (classified == null) return null;
  const participants = parseStringList(row.Participants);
  const conversation: ConversationFields = {
    id: row.Id,
    receivedAt: row.LastReceived ?? row.CreateTime,
    subject: firstNonEmpty(row.Subject, classified.Subject),
    participants,
    assigneeIds: parseStringList(row.AssigneeUserIds),
    status: row.Status === "Closed" ? "Closed" : "Open",
    audit: messages.map((m) => auditEntry(m, workflowOf(m), t)),
    flowInstances: messages.flatMap((m) => flowInstanceOf(m)),
  };
  const copies = threadCopiesOf(messages, mailbox);
  const thread = threadOf(
    messages,
    conversation,
    copies,
    t,
    changeRequests,
    recordUrl,
  );

  return {
    ...conversation,
    ...turnFields(
      messages,
      classified,
      participants,
      copies,
      t,
      changeRequests,
      recordUrl,
    ),
    thread: {
      startedAt: row.FirstReceived ?? row.CreateTime,
      messageCount: thread.length,
    },
    messages: thread,
  };
}
