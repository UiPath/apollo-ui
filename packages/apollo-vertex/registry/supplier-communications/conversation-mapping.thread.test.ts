import { describe, expect, it } from "vitest";

import { BANK, withItems } from "./change-request.fixtures";
import {
  type ConversationRow,
  type MessageRow,
  messageTime,
  toSupplierConversation,
} from "./conversation-mapping";
import type { SupplierConversation } from "./supplier-conversations";
import { t } from "./test-solution";

const row: ConversationRow = {
  Id: "conv-1",
  ConversationKey: "thread-1",
  CreateTime: "2026-10-07T09:00:00Z",
  CreatedBy: "router",
};

/** A time in the thread, `minute` minutes after it started. */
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
    Direction: "Inbound",
    Category: "StatusInquiry",
    MessageBody: `Body of ${Id}`,
    CreateTime: at(minute),
    CreatedBy: "router",
    ...overrides,
  };
}

const reply = (Id: string, position: number, Status: MessageRow["Status"]) =>
  message(Id, position, { Direction: "Outbound", Status, FromEmail: "" });

const replyTo = (
  answered: string,
  Id: string,
  position: number,
  Status: MessageRow["Status"],
) =>
  message(Id, position, {
    Direction: "Outbound",
    Status,
    FromEmail: "",
    WorkflowMetadata: JSON.stringify({ in_reply_to: answered }),
  });

function mapped(
  messages: MessageRow[],
  changeRequests?: Parameters<typeof toSupplierConversation>[3],
): SupplierConversation {
  const c = toSupplierConversation(row, messages, t, changeRequests);
  if (c == null) throw new Error("expected a conversation");
  return c;
}

const metadata = (recheck: boolean) =>
  JSON.stringify({ match_confidence: "none", recheck_supplier: recheck });

describe("toSupplierConversation's thread", () => {
  it("lists the inbound messages and sent replies in order, without unsent replies", () => {
    const c = mapped([
      message("msg-1", 0),
      reply("sent-1", 1, "Sent"),
      message("msg-2", 2),
      reply("draft-2", 3, "Draft"),
    ]);

    expect(c.messages.map((m) => m.id)).toEqual(["msg-1", "sent-1", "msg-2"]);
    expect(c.thread?.messageCount).toBe(3);
  });

  it("keeps each message's own subject", () => {
    const c = mapped([
      message("msg-1", 0, { Subject: "INV-1 status" }),
      message("sent-1", 1, {
        Direction: "Outbound",
        Status: "Sent",
        Subject: "Re: INV-1 status",
      }),
      message("msg-2", 2, { Subject: "INV-2 status" }),
    ]);

    expect(c.messages.map((m) => m.subject)).toEqual([
      "INV-1 status",
      "Re: INV-1 status",
      "INV-2 status",
    ]);
  });

  it("gives each message the draft that answers it and marks it pending", () => {
    const c = mapped([
      message("msg-1", 0),
      reply("draft-1", 1, "Draft"),
      message("msg-2", 2),
      reply("draft-2", 3, "Draft"),
    ]);
    const [first, second] = c.messages;

    expect(first?.turn?.reply?.id).toBe("draft-1");
    expect(first?.pending).toBe("reply");
    expect(second?.turn?.reply?.id).toBe("draft-2");
    expect(second?.pending).toBe("reply");
  });

  it("shows an auto-reply as a message of its own, without a turn", () => {
    const c = mapped([
      message("msg-1", 0),
      replyTo("msg-1", "sent-1", 1, "Sent"),
      message("auto-1", 2, {
        Category: "AutoReply",
        FromEmail: "rita@acme.test",
      }),
    ]);

    expect(c.messages[2]).toMatchObject({
      id: "auto-1",
      from: "rita@acme.test",
      autoReply: true,
    });
    expect(c.messages[2]?.turn).toBeUndefined();
    expect(c.messageId).toBe("msg-1");
    expect(c.audit[2]?.text).toBe("Auto-reply from rita@acme.test");
  });

  it("keeps an unclassified message as the conversation's message when an auto-reply follows it", () => {
    const c = mapped([
      message("msg-1", 0, { Category: "Other" }),
      message("auto-1", 1, { Category: "AutoReply" }),
    ]);

    expect(c.messageId).toBe("msg-1");
  });

  it("marks a sent reply a mail server returned as not delivered", () => {
    const c = mapped([
      message("msg-1", 0),
      { ...reply("sent-1", 1, "Sent"), IsDelivered: false },
      message("msg-2", 2),
      { ...reply("sent-2", 3, "Sent"), IsDelivered: true },
    ]);

    expect(c.messages[1]?.notDelivered).toBe(true);
    expect(c.messages[3]?.notDelivered).toBeUndefined();
  });

  it("shows a sent reply as its own message, not in the turn it answers", () => {
    const c = mapped([message("msg-1", 0), reply("sent-1", 1, "Sent")]);

    expect(c.messages[0]?.turn?.reply).toBeUndefined();
    expect(c.messages[0]?.pending).toBeUndefined();
    expect(c.messages[1]).toMatchObject({
      id: "sent-1",
      from: "AP Team",
      body: "Body of sent-1",
    });
  });

  it("gives a message the reply that names it, not a notice appended after it", () => {
    const c = mapped(
      [
        message("msg-1", 0, { Category: "VendorMasterChange" }),
        message("msg-2", 1),
        replyTo("msg-2", "draft-2", 2, "Draft"),
        replyTo("msg-1", "notice-1", 3, "Sent"),
      ],
      [withItems([BANK], { RefMessages: "msg-1" })],
    );

    expect(c.messages.map((m) => m.id)).toEqual(["msg-1", "msg-2", "notice-1"]);
    expect(c.messages[1]?.turn?.reply?.id).toBe("draft-2");
    expect(c.messages[1]?.pending).toBe("reply");
    expect(c.reply?.id).toBe("draft-2");
  });

  it("gives a draft that lands after a newer message to the message it answers", () => {
    const c = mapped([
      message("msg-1", 0),
      message("msg-2", 1),
      replyTo("msg-1", "draft-1", 2, "Draft"),
    ]);

    expect(c.messages[0]?.turn?.reply?.id).toBe("draft-1");
    expect(c.messages[1]?.turn?.reply).toBeUndefined();
    expect(c.messages[1]?.turn?.drafting).toBe(true);
  });

  it("keeps an earlier message that is being redrafted in the drafting state", () => {
    const c = mapped([
      message("msg-1", 0),
      replyTo("msg-1", "draft-1", 1, "Redrafting"),
      message("msg-2", 2),
      replyTo("msg-2", "draft-2", 3, "Draft"),
    ]);

    expect(c.messages[0]?.turn?.drafting).toBe(true);
    expect(c.messages[1]?.turn?.reply?.id).toBe("draft-2");
  });

  it("shows only the latest status inquiry as still being drafted", () => {
    const c = mapped([message("msg-1", 0), message("msg-2", 1)]);

    expect(c.messages[0]?.turn?.drafting).toBeUndefined();
    expect(c.messages[1]?.turn?.drafting).toBe(true);
  });

  it("keeps a reply after an unclassified message with the request it answers", () => {
    const c = mapped([
      message("msg-1", 0),
      message("msg-2", 1, { Category: "Other" }),
      reply("draft-1", 2, "Draft"),
    ]);

    expect(c.messages[0]?.pending).toBe("reply");
    expect(c.messages[1]?.turn?.reply).toBeUndefined();
  });

  it("marks an earlier message whose change request waits for review", () => {
    const c = mapped(
      [
        message("msg-1", 0, { Category: "VendorMasterChange" }),
        message("msg-2", 1),
      ],
      [withItems([BANK], { RefMessages: "msg-1" })],
    );

    expect(c.messages[0]?.pending).toBe("change");
    expect(c.messages[0]?.turn?.change?.id).toBe("req-1");
    expect(c.messages[1]?.turn?.change).toBeUndefined();
  });

  it("offers no draft reply on a message that is already solved", () => {
    const c = mapped([
      message("msg-1", 0, { Resolution: "Solved" }),
      replyTo("msg-1", "draft-1", 1, "Draft"),
      message("msg-2", 2),
    ]);
    const [solved] = c.messages;

    expect(solved?.turn?.reply).toBeUndefined();
    expect(solved?.turn?.drafting).toBeUndefined();
    expect(solved?.pending).toBeUndefined();
  });

  it("marks a forwarded message and keeps the forward out of its draft reply", () => {
    const forward = message("fwd-1", 2, {
      Direction: "Outbound",
      Status: "Approved",
      FromEmail: "",
      WorkflowMetadata: JSON.stringify({ in_reply_to: "msg-1", forward: true }),
    });
    const c = mapped([
      message("msg-1", 0),
      replyTo("msg-1", "draft-1", 1, "Draft"),
      forward,
    ]);

    expect(c.forwarded).toBe(true);
    expect(c.reply?.id).toBe("draft-1");
  });

  it("marks a message whose supplier a reviewer asked to look up again", () => {
    expect(
      mapped([message("msg-1", 0, { WorkflowMetadata: metadata(true) })])
        .supplierRechecking,
    ).toBe(true);
    expect(
      mapped([message("msg-1", 0, { WorkflowMetadata: metadata(false) })])
        .supplierRechecking,
    ).toBe(false);
  });

  it("lets a forward that a failure left as a draft be retried", () => {
    const forward = message("fwd-1", 1, {
      Direction: "Outbound",
      Status: "Draft",
      FromEmail: "",
      WorkflowMetadata: JSON.stringify({ in_reply_to: "msg-1", forward: true }),
    });

    expect(mapped([message("msg-1", 0), forward]).forwarded).toBe(false);
  });

  it("keeps a reply the reviewer wrote out of the agent's draft and marks it as sending", () => {
    const manual = message("manual-1", 2, {
      Direction: "Outbound",
      Status: "Approved",
      FromEmail: "",
      WorkflowMetadata: JSON.stringify({ in_reply_to: "msg-1", manual: true }),
    });
    const [first] = mapped([
      message("msg-1", 0),
      replyTo("msg-1", "draft-1", 1, "Draft"),
      manual,
    ]).messages;

    expect(first?.turn?.reply?.id).toBe("draft-1");
    expect(first?.turn?.sending).toBe(true);
  });

  it("shows the conversation as closed only once it is marked solved", () => {
    const solvedMessages = [message("msg-1", 0, { Resolution: "Solved" })];

    expect(mapped(solvedMessages).status).toBe("Open");
    expect(
      toSupplierConversation(
        { ...row, Status: "Closed" },
        [message("msg-1", 0)],
        t,
      )?.status,
    ).toBe("Closed");
  });

  it.each([
    [
      "a status inquiry with a sent reply",
      [replyTo("msg-1", "sent-1", 1, "Sent")],
      true,
    ],
    [
      "a status inquiry with an unsent draft",
      [replyTo("msg-1", "draft-1", 1, "Draft")],
      false,
    ],
    [
      "a forwarded message once the forward is sent",
      [
        message("fwd-1", 1, {
          Direction: "Outbound",
          Status: "Sent",
          FromEmail: "",
          WorkflowMetadata: JSON.stringify({
            in_reply_to: "msg-1",
            forward: true,
          }),
        }),
      ],
      true,
    ],
  ] as const)("marks the main action of %s done: %s", (_, after, done) => {
    const [first] = mapped([message("msg-1", 0), ...after]).messages;

    expect(first?.turn?.actionDone).toBe(done);
  });

  it.each([
    ["Applied", true],
    ["Rejected", true],
    ["Failed", false],
    ["PendingReview", false],
  ] as const)("marks a vendor master change that is %s done: %s", (Status, done) => {
    const c = mapped(
      [message("msg-1", 0, { Category: "VendorMasterChange" })],
      [withItems([BANK], { RefMessages: "msg-1", Status })],
    );

    expect(c.messages[0]?.turn?.actionDone).toBe(done);
  });

  it("keeps a solved message's sent reply as its done action", () => {
    const [first] = mapped([
      message("msg-1", 0, { Resolution: "Solved" }),
      replyTo("msg-1", "sent-1", 1, "Sent"),
    ]).messages;

    expect(first?.turn?.actionDone).toBe(true);
  });
});

describe("messageTime", () => {
  it("orders a reply without a received time by when it was recorded", () => {
    const inbound = message("msg-1", 0, { Received: at(0) });
    const draft = reply("draft-1", 5, "Draft");
    const later = message("msg-2", 9, { Received: at(9) });

    expect(
      [later, draft, inbound]
        .toSorted((a, b) => messageTime(a) - messageTime(b))
        .map((m) => m.Id),
    ).toEqual(["msg-1", "draft-1", "msg-2"]);
  });
});
