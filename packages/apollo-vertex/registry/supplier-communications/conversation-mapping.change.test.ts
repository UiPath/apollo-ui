import { describe, expect, it } from "vitest";

import { changeRequestFields } from "./change-request-mapping";
import { BANK, withItems } from "./change-request.fixtures";
import {
  type ConversationRow,
  type MessageRow,
  toSupplierConversation,
} from "./conversation-mapping";
import { t } from "./test-solution";

const inbound = (Category: MessageRow["Category"]): MessageRow => ({
  Id: "msg-1",
  RefConversations: "conv-1",
  Direction: "Inbound",
  Category,
  CreateTime: "2026-10-07T09:00:00Z",
  CreatedBy: "router",
});

describe("toSupplierConversation", () => {
  const row: ConversationRow = {
    Id: "conv-1",
    ConversationKey: "thread-1",
    CreateTime: "2026-10-07T09:00:00Z",
    CreatedBy: "router",
  };
  it("shows a vendor master change's request in the approval steps", () => {
    const requests = [withItems([])];
    const change = toSupplierConversation(
      row,
      [inbound("VendorMasterChange")],
      t,
      requests,
    );
    const inquiry = toSupplierConversation(
      row,
      [inbound("StatusInquiry")],
      t,
      requests,
    );

    expect(change?.change?.id).toBe("req-1");
    expect(change?.steps).toHaveLength(3);
    expect(inquiry?.change).toBeUndefined();
  });

  it("shows only the request of the message the conversation is classified by", () => {
    const later: MessageRow = {
      ...inbound("VendorMasterChange"),
      Id: "msg-2",
      CreateTime: "2026-10-08T09:00:00Z",
    };
    const c = toSupplierConversation(
      row,
      [inbound("VendorMasterChange"), later],
      t,
      [withItems([BANK], { Status: "Applied" })],
    );

    expect(c?.change).toBeUndefined();
    expect(c?.nothingToReview).toBe(true);
  });

  it("keeps an earlier request that still waits for review when a newer email has none", () => {
    const later: MessageRow = {
      ...inbound("VendorMasterChange"),
      Id: "msg-2",
      CreateTime: "2026-10-08T09:00:00Z",
    };
    const c = toSupplierConversation(
      row,
      [inbound("VendorMasterChange"), later],
      t,
      [withItems([BANK], { Status: "PendingReview" })],
    );

    expect(c?.change?.id).toBe("req-1");
  });

  it("shows an earlier pending request over a newer one that is decided", () => {
    const { change } = changeRequestFields(
      [
        withItems([BANK], { Id: "req-old", Status: "PendingReview" }),
        withItems([BANK], {
          Id: "req-new",
          RefMessages: "msg-2",
          Status: "Applied",
          CreateTime: "2026-10-08T09:00:00Z",
        }),
      ],
      "msg-2",
      t,
    );

    expect(change?.id).toBe("req-old");
  });

  it("treats a request without a status as waiting for review", () => {
    const { change } = changeRequestFields(
      [withItems([BANK], { Status: null })],
      "msg-2",
      t,
    );

    expect(change?.status).toBe("PendingReview");
  });

  it("shows no change state while the change requests are still loading", () => {
    const c = toSupplierConversation(row, [inbound("VendorMasterChange")], t);

    expect(c?.nothingToReview).toBeUndefined();
    expect(c?.change).toBeUndefined();
  });

  it.each([
    ["Sent", null],
    ["Draft", "notice-1"],
  ] as const)("shows a %s supplier notice as a reply only when it needs the reviewer", (Status, replyId) => {
    const notice: MessageRow = {
      ...inbound("VendorMasterChange"),
      Id: "notice-1",
      Direction: "Outbound",
      Status,
    };
    const c = toSupplierConversation(
      row,
      [inbound("VendorMasterChange"), notice],
      t,
      [withItems([BANK], { Status: "Applied" })],
    );

    expect(c?.reply?.id ?? null).toBe(replyId);
    expect(c?.steps).toHaveLength(3);
  });

  it("has nothing to review for a vendor master change without a request", () => {
    const change = toSupplierConversation(
      row,
      [inbound("VendorMasterChange")],
      t,
      [],
    );

    expect(change?.nothingToReview).toBe(true);
    expect(change?.steps).toBeUndefined();
  });
});
