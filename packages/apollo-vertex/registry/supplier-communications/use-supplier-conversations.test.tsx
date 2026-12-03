import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  failRefetch,
  renderHookWithProviders,
  serveRecords,
  withProviders,
} from "./test-solution";
import { useSupplierCommunicationCollection } from "./use-supplier-communication-collection";
import {
  useRefreshSupplierConversations,
  useSupplierConversations,
} from "./use-supplier-conversations";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);

const metadata = JSON.stringify({
  request: "When is INV-1 paid?",
  match_confidence: "exact",
  invoice_numbers: ["INV-1"],
  supplier_id: "42",
  supplier_name: "Acme BV",
});

function serveConversations() {
  serveRecords("CommunicationConversations", [
    {
      Id: "conv-old",
      ConversationKey: "old",
      Subject: "Older thread",
      LastReceived: "2026-11-01T09:00:00Z",
    },
    {
      Id: "conv-new",
      ConversationKey: "new",
      Subject: "Payment status",
      LastReceived: "2026-11-02T09:00:00Z",
    },
    {
      Id: "conv-empty",
      ConversationKey: "empty",
      Subject: "No messages",
      LastReceived: "2026-11-03T09:00:00Z",
    },
  ]);
  serveRecords("CommunicationMessages", [
    {
      Id: "msg-new",
      RefConversations: "conv-new",
      FromEmail: "billing@acme.test",
      Direction: "Inbound",
      Category: "StatusInquiry",
      Received: "2026-11-02T09:00:00Z",
      MessageBody: "When is INV-1 paid?",
      WorkflowMetadata: metadata,
    },
    {
      Id: "msg-old",
      RefConversations: "conv-old",
      FromEmail: "billing@acme.test",
      Direction: "Inbound",
      Category: "Other",
      Received: "2026-11-01T09:00:00Z",
      MessageBody: "Hello",
    },
  ]);
}

describe("useSupplierConversations", () => {
  it("lists the conversations with messages, newest first", async () => {
    serveConversations();

    const { result } = renderHookWithProviders(() =>
      useSupplierConversations(),
    );

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current.map((c) => c.id)).toEqual(["conv-new", "conv-old"]);
    expect(result.current[0]).toMatchObject({
      messageId: "msg-new",
      supplier: "Acme BV",
      wf: "StatusInquiry",
      request: "When is INV-1 paid?",
    });
  });

  it("links the found supplier to the host's record page", async () => {
    serveConversations();

    const { result } = renderHookWithProviders(
      () => useSupplierConversations(),
      { recordUrl: ({ kind, id }) => `https://erp.test/${kind}/${id}` },
    );

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current[0]?.sor).toContainEqual({
      kind: "supplier",
      label: "Supplier",
      value: "Acme BV (42)",
      id: "42",
      href: "https://erp.test/supplier/42",
    });
  });

  it("leaves the mailbox out of the suggested copies", async () => {
    serveConversations();
    serveRecords("CommunicationSettings", [
      { Id: "setting-1", Key: "Mailbox", Value: JSON.stringify("ap@us.test") },
    ]);
    serveRecords("CommunicationMessages", [
      {
        Id: "msg-new",
        RefConversations: "conv-new",
        FromEmail: "billing@acme.test",
        ToRecipients: JSON.stringify(["ap@us.test"]),
        CcRecipients: JSON.stringify(["buyer@acme.test"]),
        Direction: "Inbound",
        Category: "StatusInquiry",
        Received: "2026-11-02T09:00:00Z",
        WorkflowMetadata: metadata,
      },
    ]);

    const { result } = renderHookWithProviders(() =>
      useSupplierConversations(),
    );

    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current[0]?.suggestedCopies).toEqual({
      cc: ["buyer@acme.test"],
      bcc: [],
    });
  });
});

describe("useRefreshSupplierConversations", () => {
  it("refetches the collections the list reads", async () => {
    const { result } = renderHookWithProviders(() => ({
      refresh: useRefreshSupplierConversations(),
      messages: useSupplierCommunicationCollection("CommunicationMessages"),
    }));
    const refetch = vi.spyOn(result.current.messages.utils, "refetch");

    await act(() => result.current.refresh());

    expect(refetch).toHaveBeenCalledOnce();
  });

  it("fails when a refetch fails", async () => {
    failRefetch("CommunicationChangeRequests");
    const { result } = renderHook(() => useRefreshSupplierConversations(), {
      wrapper: withProviders(),
    });

    await expect(result.current()).rejects.toThrow(
      "Refetch of CommunicationChangeRequests failed",
    );
  });
});
