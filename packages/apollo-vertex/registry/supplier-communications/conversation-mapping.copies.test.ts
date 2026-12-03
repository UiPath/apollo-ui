import { describe, expect, it } from "vitest";

import {
  type ConversationRow,
  type MessageRow,
  toSupplierConversation,
} from "./conversation-mapping";
import { t } from "./test-solution";

const row: ConversationRow = {
  Id: "conv-1",
  ConversationKey: "thread-1",
  Participants: JSON.stringify(["someone@elsewhere.test"]),
  CreateTime: "2026-10-07T09:00:00Z",
  CreatedBy: "router",
};

const at = (minute: number) =>
  new Date(Date.UTC(2026, 9, 7, 9, minute)).toISOString();

function message(
  Id: string,
  minute: number,
  overrides: Partial<MessageRow> = {},
): MessageRow {
  return {
    Id,
    RefConversations: "conv-1",
    FromEmail: "billing@acme.test",
    ToRecipients: JSON.stringify(["ap@example.com"]),
    CcRecipients: JSON.stringify(["Buyer@Acme.test"]),
    Direction: "Inbound",
    Category: "StatusInquiry",
    WorkflowMetadata: JSON.stringify({ match_confidence: "exact" }),
    CreateTime: at(minute),
    CreatedBy: "router",
    ...overrides,
  };
}

const sent = (Id: string, minute: number, copies: Partial<MessageRow>) =>
  message(Id, minute, {
    Direction: "Outbound",
    Status: "Sent",
    FromEmail: "",
    WorkflowMetadata: JSON.stringify({ in_reply_to: "msg-1" }),
    ...copies,
  });

const draft = (copies: Partial<MessageRow> = {}) =>
  message("draft-1", 9, {
    Direction: "Outbound",
    Status: "Draft",
    FromEmail: "",
    WorkflowMetadata: JSON.stringify({ in_reply_to: "msg-2" }),
    ...copies,
  });

function mapped(messages: MessageRow[], mailbox = "AP@example.com") {
  // oxlint-disable-next-line eslint/no-undefined -- the thread has no change requests
  const c = toSupplierConversation(row, messages, t, undefined, mailbox);
  if (c == null) throw new Error("expected a conversation");
  return c;
}

describe("toSupplierConversation's reply copies", () => {
  it("suggests everyone else on the thread's emails as Cc, without the sender or the mailbox", () => {
    expect(mapped([message("msg-1", 0)]).suggestedCopies).toEqual({
      cc: ["Buyer@Acme.test"],
      bcc: [],
    });
  });

  it("suggests no one from an email whose sender was not verified", () => {
    const c = mapped([
      message("msg-1", 0),
      message("msg-2", 1, {
        FromEmail: "billing@acme-payments.test",
        CcRecipients: JSON.stringify(["collect@acme-payments.test"]),
        Exception: "SenderNotVerified",
      }),
    ]);

    expect(c.suggestedCopies?.cc).toEqual([
      "billing@acme.test",
      "Buyer@Acme.test",
    ]);
  });

  it("suggests no one from an email whose sender the classifier checked against no supplier", () => {
    const c = mapped([
      message("msg-1", 0, {
        Category: "Other",
        FromEmail: "someone@elsewhere.test",
        CcRecipients: JSON.stringify(["outsider@elsewhere.test"]),
        WorkflowMetadata: JSON.stringify({ match_confidence: "none" }),
      }),
      message("msg-2", 1),
    ]);

    expect(c.suggestedCopies?.cc).toEqual(["Buyer@Acme.test"]);
  });

  it("suggests no one from an auto-reply", () => {
    const c = mapped([
      message("msg-1", 0),
      message("msg-2", 1, {
        Category: "AutoReply",
        CcRecipients: JSON.stringify(["colleague@elsewhere.test"]),
      }),
    ]);

    expect(c.suggestedCopies?.cc).toEqual(["Buyer@Acme.test"]);
  });

  it("adds the copies of earlier replies, and repeats the last reply's Bcc", () => {
    const c = mapped([
      message("msg-1", 0),
      sent("sent-1", 1, {
        CcRecipients: JSON.stringify(["finance@acme.test", "buyer@acme.test"]),
        BccRecipients: JSON.stringify(["old@example.com"]),
      }),
      sent("sent-2", 2, {
        BccRecipients: JSON.stringify(["controller@example.com"]),
      }),
      message("msg-2", 3),
    ]);

    expect(c.suggestedCopies).toEqual({
      cc: ["Buyer@Acme.test", "finance@acme.test"],
      bcc: ["controller@example.com"],
    });
  });

  it("leaves out the procurement address a forward went to", () => {
    const forward = message("fwd-1", 1, {
      Direction: "Outbound",
      Status: "Sent",
      FromEmail: "",
      ToRecipients: JSON.stringify(["procurement@example.com"]),
      CcRecipients: JSON.stringify(["procurement-lead@example.com"]),
      WorkflowMetadata: JSON.stringify({ in_reply_to: "msg-1", forward: true }),
    });

    expect(mapped([message("msg-1", 0), forward]).suggestedCopies?.cc).toEqual([
      "Buyer@Acme.test",
    ]);
  });

  it("starts an agent's draft with the suggested copies", () => {
    const c = mapped([message("msg-1", 0), message("msg-2", 1), draft()]);

    expect(c.reply?.copies).toEqual({ cc: ["Buyer@Acme.test"], bcc: [] });
  });

  it("keeps the copies the reviewer saved on a draft, even none", () => {
    const c = mapped([
      message("msg-1", 0),
      message("msg-2", 1),
      draft({ CcRecipients: JSON.stringify([]), BccRecipients: null }),
    ]);

    expect(c.reply?.copies).toEqual({ cc: [], bcc: [] });
  });
});
