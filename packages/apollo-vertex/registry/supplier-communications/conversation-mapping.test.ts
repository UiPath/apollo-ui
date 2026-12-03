import { describe, expect, it } from "vitest";

import {
  type ConversationRow,
  type MessageRow,
  toSupplierConversation,
} from "./conversation-mapping";
import type { SupplierConversation } from "./supplier-conversations";
import { t } from "./test-solution";

/** A time in the thread, `minute` minutes after it started. */
const at = (minute: number) =>
  new Date(Date.UTC(2026, 8, 20, 9, minute)).toISOString();

function conversation(
  overrides: Partial<ConversationRow> = {},
): ConversationRow {
  return {
    Id: "conv-1",
    ConversationKey: "thread-1",
    Subject: "Payment status for INV-1",
    Participants: JSON.stringify(["ap@example.com", "billing@acme.test"]),
    AssigneeUserIds: JSON.stringify(["user-1"]),
    Status: "Open",
    FirstReceived: "2026-09-20T09:00:00Z",
    LastReceived: "2026-09-20T09:00:00Z",
    CreateTime: "2026-09-20T09:00:00Z",
    CreatedBy: "router",
    ...overrides,
  };
}

function message(overrides: Partial<MessageRow> = {}): MessageRow {
  return {
    Id: "msg-1",
    RefConversations: "conv-1",
    FromEmail: "billing@acme.test",
    ToRecipients: JSON.stringify(["ap@example.com"]),
    Subject: "Payment status for INV-1",
    Direction: "Inbound",
    Received: "2026-09-20T09:00:00Z",
    MessageBody: "When will INV-1 be paid?",
    Category: "StatusInquiry",
    WorkflowMetadata: JSON.stringify({
      category: "status_inquiry",
      reasoning: "The supplier asks when a specific invoice will be paid.",
      request: "When will invoice INV-1 be paid?",
      match_confidence: "exact",
      invoice_numbers: ["INV-1"],
      unmatched_invoice_numbers: ["INV-9"],
      supplier_id: "",
      supplier_name: "",
    }),
    CreateTime: "2026-09-20T09:00:00Z",
    CreatedBy: "router",
    ...overrides,
  };
}

function mapped(messages: MessageRow[]): SupplierConversation {
  const c = toSupplierConversation(conversation(), messages, t);
  if (c == null) throw new Error("expected a conversation");
  return c;
}

describe("toSupplierConversation", () => {
  it("maps an exact status inquiry", () => {
    const c = mapped([message()]);

    expect(c).toMatchObject({
      id: "conv-1",
      supplier: "billing@acme.test",
      sender: "billing@acme.test",
      wf: "StatusInquiry",
      status: "Open",
      request: "When will invoice INV-1 be paid?",
      message: "When will INV-1 be paid?",
      recipients: "ap@example.com",
      participants: ["ap@example.com", "billing@acme.test"],
      assigneeIds: ["user-1"],
      thread: { startedAt: "2026-09-20T09:00:00Z", messageCount: 1 },
    });
    expect(c.sor).toEqual([
      { kind: "invoice", label: "Invoice", value: "INV-1" },
      {
        kind: "invoice",
        label: "Invoice",
        value: "INV-9",
        note: "Not found in our records",
      },
    ]);
    expect(c.flag).toBeUndefined();
  });

  it("flags an ambiguous vendor master change and prefers the matched supplier name", () => {
    const c = mapped([
      message({
        Category: "VendorMasterChange",
        WorkflowMetadata: JSON.stringify({
          match_confidence: "ambiguous",
          supplier_name: "Acme Corp",
        }),
      }),
    ]);

    expect(c.wf).toBe("VendorMasterChange");
    expect(c.request).toBeUndefined();
    expect(c.supplier).toBe("Acme Corp");
    expect(c.flag).toBeDefined();
  });

  it("takes the workflow from the latest classified message, skipping Other and outbound ones", () => {
    const c = mapped([
      message(),
      message({
        Id: "msg-2",
        MessageBody: "Thanks!",
        Category: "Other",
        WorkflowMetadata: "{}",
      }),
      message({
        Id: "msg-3",
        Direction: "Outbound",
        MessageBody: "It is scheduled for Friday.",
      }),
    ]);

    expect(c.wf).toBe("StatusInquiry");
    expect(c.messageId).toBe("msg-1");
    expect(c.message).toBe("When will INV-1 be paid?");
    expect(c.audit).toHaveLength(3);
    expect(c.thread?.messageCount).toBe(3);
  });

  const draft = (Id: string, minute: number, MessageBody: string) =>
    message({
      Id,
      Received: null,
      CreateTime: at(minute),
      Direction: "Outbound",
      Status: "Draft",
      MessageBody,
    });

  it("fills the reply with the latest draft", () => {
    const c = mapped([
      message(),
      draft("draft-1", 1, "Older draft"),
      draft("draft-2", 2, "INV-1 is scheduled for Friday."),
    ]);

    expect(c.thread?.messageCount).toBe(1);
    expect(c.reply).toMatchObject({
      id: "draft-2",
      body: "INV-1 is scheduled for Friday.",
      status: "Draft",
      followUps: [],
      copies: { cc: ["ap@example.com"], bcc: [] },
    });
  });

  it("gives the draft its internal follow-ups and a sent reply the ones that went out", () => {
    const followUp = {
      kind: "goods_receipt",
      invoice_number: "INV-1",
      waiting_on: "Jane Doe",
      recipients: [{ name: "Jane Doe", email: "jane@example.com" }],
    } as const;
    const metadata = JSON.stringify({
      in_reply_to: "msg-1",
      follow_ups: [followUp],
    });
    const sentMetadata = JSON.stringify({
      in_reply_to: "msg-1",
      follow_ups_sent: [followUp],
    });

    const c = mapped([
      message(),
      { ...draft("draft-1", 1, "Hello"), WorkflowMetadata: metadata },
    ]);
    const sentReply = mapped([
      message(),
      {
        ...draft("draft-1", 1, "Hello"),
        Status: "Sent",
        WorkflowMetadata: sentMetadata,
      },
    ]);

    expect(c.reply).toMatchObject({ followUps: [followUp], metadata });
    expect(sentReply.messages.at(-1)?.followUpsSent).toEqual([followUp]);
  });

  it("shows a status inquiry as drafting until its draft arrives", () => {
    const c = mapped([message()]);

    expect(c.drafting).toBe(true);
    expect(c).not.toHaveProperty("reply");
  });

  it("drafts again when the supplier writes after the last draft", () => {
    const c = mapped([
      message(),
      draft("draft-1", 1, "INV-1 is scheduled for Friday."),
      message({ Id: "msg-2", MessageBody: "And INV-2?" }),
    ]);

    expect(c.drafting).toBe(true);
    expect(c).not.toHaveProperty("reply");
  });

  it("shows a status inquiry as drafting while its draft is redrafted", () => {
    const c = mapped([
      message(),
      message({
        Id: "draft-1",
        Direction: "Outbound",
        Status: "Redrafting",
      }),
    ]);

    expect(c.drafting).toBe(true);
    expect(c).not.toHaveProperty("reply");
    expect(c.thread?.messageCount).toBe(1);
  });

  it("never shows a vendor master change as drafting", () => {
    const c = mapped([message({ Category: "VendorMasterChange" })]);

    expect(c).not.toHaveProperty("drafting");
  });

  it.each([
    ["Approved", "Approved"],
    ["Sent", "Sent"],
    ["Sent", null],
  ] as const)("keeps a %s reply as the conversation's reply", (status, raw) => {
    const c = mapped([
      message(),
      message({
        Id: "reply-1",
        Direction: "Outbound",
        Status: raw,
      }),
    ]);

    expect(c.reply?.status).toBe(status);
    expect(c).not.toHaveProperty("drafting");
  });

  it.each([
    ["Draft", "Draft reply prepared for billing@acme.test", "agent"],
    ["Approved", "Reply to billing@acme.test approved for sending", "person"],
    ["Sent", "Reply sent to billing@acme.test", "system"],
    [
      "Redrafting",
      "Redraft requested for the reply to billing@acme.test",
      "person",
    ],
    [null, "Reply sent to billing@acme.test", "system"],
  ] as const)("logs a %s reply as what happened to it", (status, line, actor) => {
    const c = mapped([
      message(),
      message({
        Id: "reply-1",
        Direction: "Outbound",
        Status: status,
        ToRecipients: JSON.stringify(["billing@acme.test"]),
      }),
    ]);

    expect(c.audit[1]).toMatchObject({ text: line, actor });
  });

  it("drops a conversation with no inbound message", () => {
    expect(toSupplierConversation(conversation(), [], t)).toBeNull();
  });

  it("files a conversation with only Other messages as not classified", () => {
    const other = (Id: string, minute: number, MessageBody: string) =>
      message({
        Id,
        Received: at(minute),
        MessageBody,
        Category: "Other",
        WorkflowMetadata: JSON.stringify({
          reasoning: "A newsletter, not a request.",
          request: "Shares the supplier's newsletter.",
        }),
      });
    const c = mapped([
      other("msg-1", 0, "Our first newsletter"),
      other("msg-2", 1, "Our second newsletter"),
      other("msg-3", 2, "Our third newsletter"),
    ]);

    expect(c).toMatchObject({
      wf: "Other",
      messageId: "msg-3",
      message: "Our third newsletter",
      request: "Shares the supplier's newsletter.",
      thread: { startedAt: "2026-09-20T09:00:00Z", messageCount: 3 },
    });
    expect(c.status).toBe("Open");
    expect(c).not.toHaveProperty("drafting");
  });

  it("keeps a closed unclassified conversation closed", () => {
    const other = message({ Category: "Other", WorkflowMetadata: "{}" });
    const row = conversation({ Status: "Closed" });
    expect(toSupplierConversation(row, [other], t)?.status).toBe("Closed");
  });

  it("ignores metadata that is not valid JSON", () => {
    const c = mapped([message({ WorkflowMetadata: "{not json" })]);

    expect(c.request).toBeUndefined();
    expect(c.sor).toBeUndefined();
  });

  it("treats missing metadata fields as no match", () => {
    const c = mapped([message({ WorkflowMetadata: "{}" })]);

    expect(c.request).toBeUndefined();
    expect(c.sor).toBeUndefined();
  });

  it("takes the exception from the classified message", () => {
    expect(mapped([message()]).exception).toBeUndefined();
    expect(mapped([message({ Exception: "SupplierNotFound" })]).exception).toBe(
      "SupplierNotFound",
    );
  });

  it("offers the candidate suppliers while the supplier is ambiguous", () => {
    const c = mapped([
      message({
        Exception: "SupplierAmbiguous",
        WorkflowMetadata: JSON.stringify({
          match_confidence: "ambiguous",
          supplier_candidates: [
            { id: "1", name: "Acme BV", sender_verified: true },
            { id: "2", name: "Acme GmbH", sender_verified: false },
          ],
          supplier_candidate_count: 14,
        }),
      }),
    ]);

    expect(c.supplierChoice).toEqual({
      matchCount: 14,
      candidates: [
        { id: "1", name: "Acme BV", senderVerified: true },
        { id: "2", name: "Acme GmbH", senderVerified: false },
      ],
    });
  });

  it("offers no supplier choice once the supplier is resolved", () => {
    const c = mapped([
      message({
        WorkflowMetadata: JSON.stringify({
          match_confidence: "exact",
          supplier_id: "1",
          supplier_name: "Acme BV",
          supplier_candidates: [
            { id: "1", name: "Acme BV", sender_verified: true },
          ],
        }),
      }),
    ]);

    expect(c.supplierChoice).toBeUndefined();
  });

  it("offers no supplier choice when an ambiguous match has no candidates", () => {
    const c = mapped([
      message({
        Exception: "SupplierAmbiguous",
        WorkflowMetadata: JSON.stringify({ match_confidence: "ambiguous" }),
      }),
    ]);

    expect(c.supplierChoice).toBeUndefined();
  });

  it("falls back to the sender when the classifier resolved no supplier", () => {
    const c = mapped([message({ FromEmail: "" })]);

    expect(c.supplier).toBe("ap@example.com");
  });
});
