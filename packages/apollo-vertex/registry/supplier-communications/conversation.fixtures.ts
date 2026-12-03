import type {
  ConversationTurn,
  SupplierConversation,
  ThreadMessage,
} from "./supplier-conversations";

export const turn: ConversationTurn = {
  id: "conv-1",
  messageId: "msg-1",
  supplier: "Acme",
  receivedAt: "2026-09-20T09:00:00Z",
  wf: "StatusInquiry",
  subject: "Invoice status",
  status: "Open",
  resolution: "Open",
  audit: [],
  flowInstances: [],
};

export const NO_COPIES = { cc: [], bcc: [] };

/** An inbound message whose turn has `turn`'s fields and `overrides`. */
export function inbound(
  id: string,
  body: string,
  overrides: Partial<ConversationTurn> = {},
): ThreadMessage {
  return {
    id,
    from: "Acme",
    receivedAt: turn.receivedAt,
    body,
    turn: { ...turn, messageId: id, ...overrides },
  };
}

export function conversationOf(
  messages: ThreadMessage[],
  overrides: Partial<ConversationTurn> = {},
): SupplierConversation {
  return { ...turn, ...overrides, messages };
}
