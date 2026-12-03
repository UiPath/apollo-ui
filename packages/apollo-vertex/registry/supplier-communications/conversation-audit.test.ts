import { describe, expect, it } from "vitest";

import { auditEntry, flowInstanceOf } from "./conversation-audit";
import type { CommunicationMessage as MessageRow } from "./types";
import { t } from "./test-solution";

function message(overrides: Partial<MessageRow> = {}): MessageRow {
  return {
    Id: "msg-1",
    FromEmail: "billing@acme.test",
    Direction: "Inbound",
    Received: "2026-09-20T09:00:00Z",
    CreateTime: "2026-09-20T09:00:00Z",
    CreatedBy: "router",
    ...overrides,
  };
}

describe("flowInstanceOf", () => {
  it("gives an inbound message's Flow instance with its folder and what it was matched to", () => {
    expect(
      flowInstanceOf(
        message({
          InstanceId: "instance-1",
          FolderKey: "folder-1",
          WorkflowMetadata: JSON.stringify({
            supplier_name: "Acme BV",
            invoice_numbers: ["INV-1"],
          }),
        }),
      ),
    ).toEqual([
      {
        messageId: "msg-1",
        instanceId: "instance-1",
        folderKey: "folder-1",
        from: "billing@acme.test",
        supplier: "Acme BV",
        invoiceNumbers: ["INV-1"],
      },
    ]);
  });

  it.each([
    ["no instance", message({ FolderKey: "folder-1" })],
    ["no folder", message({ InstanceId: "instance-1" })],
    [
      "an outbound message",
      message({
        Direction: "Outbound",
        InstanceId: "instance-1",
        FolderKey: "folder-1",
      }),
    ],
  ])("gives none for %s", (_, m) => {
    expect(flowInstanceOf(m)).toEqual([]);
  });
});

describe("auditEntry", () => {
  it("files a reply under the message it answers", () => {
    const entry = auditEntry(
      message({
        Id: "reply-1",
        Direction: "Outbound",
        Status: "Sent",
        WorkflowMetadata: JSON.stringify({ in_reply_to: "msg-1" }),
      }),
      null,
      t,
    );

    expect(entry).toMatchObject({ actor: "system", turnId: "msg-1" });
  });

  it("files an inbound message under itself", () => {
    expect(auditEntry(message(), "StatusInquiry", t)).toMatchObject({
      at: "2026-09-20T09:00:00Z",
      text: "Message from billing@acme.test classified as Status inquiry",
      turnId: "msg-1",
    });
  });
});
