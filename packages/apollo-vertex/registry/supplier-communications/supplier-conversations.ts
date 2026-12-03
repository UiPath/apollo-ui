import type { ParseKeys } from "react-i18next";
import type { CommunicationFoundRecord } from "./config";
import type { FollowUp, SendFailure } from "./reply-metadata";
import type {
  CommunicationChangeRequestStatusName,
  CommunicationConversationStatusName,
  CommunicationMessageResolutionName,
  SupplierCommunicationCategoryName,
  SupplierCommunicationMessageExceptionName,
} from "./types";

export type ConversationStatus = CommunicationConversationStatusName;

export type MessageResolution = CommunicationMessageResolutionName;

export const WORKFLOW_IDS = [
  "StatusInquiry",
  "VendorMasterChange",
  "Other",
] as const satisfies readonly SupplierCommunicationCategoryName[];

export type WorkflowId = (typeof WORKFLOW_IDS)[number];

export const WORKFLOW_LABEL_KEYS = {
  StatusInquiry: "supplier_comms_workflow_status_inquiry",
  VendorMasterChange: "supplier_comms_workflow_vendor_master_change",
  Other: "supplier_comms_workflow_not_classified",
} as const satisfies Record<WorkflowId, ParseKeys>;

export const EXCEPTION_KINDS = [
  "SenderNotVerified",
  "SupplierNotFound",
  "SupplierAmbiguous",
] as const satisfies readonly SupplierCommunicationMessageExceptionName[];

export type ConversationException = (typeof EXCEPTION_KINDS)[number];

export type ApprovalStepState = "done" | "current" | "pending";

export type AuditActor = "agent" | "person" | "system";

/** Where an unfinished or failed step stands; an entry without one is done. */
export type AuditStatus = "running" | "waiting" | "failed";

export interface AuditEntry {
  at: string;
  text: string;
  actor: AuditActor;
  /** The inbound message the entry belongs to. */
  turnId: string;
  status?: AuditStatus;
  /** Who took a person's step, when the trail knows. */
  name?: string;
  /** The records an agent step worked from. */
  source?: string;
}

/** The Flow instance that handled an inbound message, with what the classifier matched it to. */
export interface FlowInstance {
  messageId: string;
  instanceId: string;
  folderKey: string;
  from: string;
  supplier: string;
  invoiceNumbers: string[];
}

export type ReplyStatus = "Draft" | "Approved" | "Sent";

/** Who else gets a reply. */
export interface ReplyCopies {
  cc: string[];
  bcc: string[];
}

/** What the reviewer sends: the text and who else gets it. */
export interface ReplyDraft extends ReplyCopies {
  body: string;
}

export interface SupplierCandidate {
  id: string;
  name: string;
  senderVerified: boolean;
}

export const SUPPLIER_CHANGE_STATUSES = [
  "PendingReview",
  "Approved",
  "Applied",
  "Rejected",
  "Failed",
] as const satisfies readonly CommunicationChangeRequestStatusName[];

export type SupplierChangeStatus = (typeof SUPPLIER_CHANGE_STATUSES)[number];

export interface SupplierChangeCandidate {
  label: string;
  /** The value on file as JSON, which the reviewer's choice saves to the item's ReplacedValue. */
  value: string;
}

export interface SupplierChangeField {
  itemId: string;
  label: string;
  current: string;
  proposed: string;
  /** The values on file the proposal can replace, when there is more than one to choose from. */
  candidates: SupplierChangeCandidate[];
}

/** A CommunicationChangeRequests row, as the approval block shows it. */
export interface SupplierChange {
  id: string;
  status: SupplierChangeStatus;
  fields: SupplierChangeField[];
  /** A proposed value could not be read, so the reviewer cannot see what would be written. */
  unreadable: boolean;
  resolutionNote?: string;
  /** The candidate the reviewer chose, as saved on the request. */
  replaced?: string;
}

export interface ApprovalStep {
  state: ApprovalStepState;
  title: string;
  sub: string;
}

export interface SupplierConversation {
  id: string;
  /** The inbound message the conversation is classified by. */
  messageId: string;
  supplier: string;
  sender?: string;
  receivedAt: string;
  wf: WorkflowId;
  subject: string;
  status: ConversationStatus;
  /** Solved once the message was filed with its solved thread; its actions can no longer run. */
  resolution: MessageResolution;
  /** The message's main action is done: its reply or forward is sent, or its change request is decided. */
  actionDone?: boolean;
  /** What the supplier asks for or tells us, as the classifier summarised it. */
  request?: string;
  exception?: ConversationException;
  /** A forward of the message to procurement is on its way or sent. */
  forwarded?: boolean;
  /** A reviewer asked to look up the supplier again and the Flow has not done it yet. */
  supplierRechecking?: boolean;
  /** A reply or forward of the message is approved and on its way. */
  sending?: boolean;
  /** The suppliers a reviewer picks from while the supplier is ambiguous. */
  supplierChoice?: {
    /** How many suppliers the lookup matched; more than `candidates` when the list was capped. */
    matchCount: number;
    candidates: SupplierCandidate[];
  };
  message?: string;
  thread?: { startedAt: string; messageCount: number };
  recipients?: string;
  participants?: string[];
  assigneeIds?: string[];
  sor?: CommunicationFoundRecord[];
  source?: string;
  reply?: {
    id: string;
    body: string;
    status: ReplyStatus;
    followUps?: FollowUp[];
    /** The draft's stored WorkflowMetadata, kept so approving can drop its follow-ups. */
    metadata?: string;
    copies: ReplyCopies;
    /** Why the last send of this draft failed, so the reviewer can approve it again. */
    sendError?: SendFailure;
    updatedAt?: string;
  };
  /** Who else a new reply to this message goes to: the others in the thread, and the last reply's Bcc. */
  suggestedCopies?: ReplyCopies;
  /** The agent has not drafted a reply to the latest message yet. */
  drafting?: boolean;
  flag?: string;
  steps?: ApprovalStep[];
  change?: SupplierChange;
  /** A vendor master change with no change request to review. */
  nothingToReview?: boolean;
  audit: AuditEntry[];
  flowInstances: FlowInstance[];
  messages: ThreadMessage[];
}

/** One inbound message as the agent read it, with the action it suggests. */
export type ConversationTurn = Omit<SupplierConversation, "messages">;

/** An action on a message that waits for the reviewer. */
export type PendingAction = "reply" | "change";

/** An inbound message or a sent reply; an unsent reply is part of the turn of the message it answers. */
export interface ThreadMessage {
  id: string;
  from: string;
  sender?: string;
  recipients?: string;
  receivedAt: string;
  subject?: string;
  body: string;
  turn?: ConversationTurn;
  pending?: PendingAction;
  /** The internal follow-ups that went out with a sent reply. */
  followUpsSent?: FollowUp[];
  /** The sender's mail system answered on its own, e.g. with an out-of-office. */
  autoReply?: boolean;
  /** A mail server returned the sent reply as undeliverable. */
  notDelivered?: boolean;
}
