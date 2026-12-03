import { type LucideIcon, OctagonX, TriangleAlert } from "lucide-react";
import type { ParseKeys } from "react-i18next";
import type { FollowUp } from "./reply-metadata";
import type {
  ConversationException,
  ConversationStatus,
  ConversationTurn,
  PendingAction,
} from "./supplier-conversations";

export const STATUS_TONE = {
  Open: "warning",
  Closed: "success",
} as const satisfies Record<ConversationStatus, "success" | "warning">;

export const STATUS_LABEL_KEYS = {
  Open: "supplier_comms_status_open",
  Closed: "supplier_comms_status_closed",
} as const satisfies Record<ConversationStatus, ParseKeys>;

export const EXCEPTION_TONE = {
  SenderNotVerified: "error",
  SupplierNotFound: "error",
  SupplierAmbiguous: "warning",
} as const satisfies Record<ConversationException, "error" | "warning">;

export type ExceptionTone = (typeof EXCEPTION_TONE)[ConversationException];

export const EXCEPTION_TONE_COLOR = {
  error: "text-destructive",
  warning: "text-warning",
} as const satisfies Record<ExceptionTone, string>;

export const EXCEPTION_TONE_ICON = {
  error: OctagonX,
  warning: TriangleAlert,
} as const satisfies Record<ExceptionTone, LucideIcon>;

export const EXCEPTION_LABEL_KEYS = {
  SenderNotVerified: "supplier_comms_exception_sender_not_verified",
  SupplierNotFound: "supplier_comms_exception_supplier_not_found",
  SupplierAmbiguous: "supplier_comms_exception_supplier_ambiguous",
} as const satisfies Record<ConversationException, ParseKeys>;

export const EXCEPTION_DESCRIPTION_KEYS = {
  SenderNotVerified: "supplier_comms_exception_sender_not_verified_description",
  SupplierNotFound: "supplier_comms_exception_supplier_not_found_description",
  SupplierAmbiguous: "supplier_comms_exception_supplier_ambiguous_description",
} as const satisfies Record<ConversationException, ParseKeys>;

export const APPROVE_BLOCKED_KEYS = {
  SenderNotVerified: "supplier_comms_approve_blocked_sender_not_verified",
  SupplierNotFound: "supplier_comms_approve_blocked_supplier_not_found",
  SupplierAmbiguous: "supplier_comms_approve_blocked_supplier_ambiguous",
} as const satisfies Record<ConversationException, ParseKeys>;

export const PENDING_LABEL_KEYS = {
  reply: "supplier_comms_pending_reply",
  change: "supplier_comms_pending_change",
} as const satisfies Record<PendingAction, ParseKeys>;

/** A suggestion the agent made: a reply, drafting or drafted, or a supplier change with its approval steps. */
export function isSuggestion(c: ConversationTurn): boolean {
  return c.drafting === true || c.reply != null || c.steps != null;
}

/** What an invoice's payment waits on, as an internal follow-up names it. */
export const FOLLOW_UP_KIND_KEYS = {
  goods_receipt: "supplier_comms_waiting_on_goods_receipt",
  approval: "supplier_comms_waiting_on_approval",
} as const satisfies Record<FollowUp["kind"], ParseKeys>;
