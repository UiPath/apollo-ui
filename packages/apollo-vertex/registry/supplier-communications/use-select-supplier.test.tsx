import { act, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useSelectSupplier } from "./use-select-supplier";
import { FOLDER_KEY, withProviders } from "./test-solution";

const mocks = vi.hoisted(() => ({
  getRecordByName: vi.fn(),
  updateRecord: vi.fn(),
  refetchMessages: vi.fn(),
}));

vi.mock("@uipath/uipath-typescript/entities", () => ({
  Entities: class {
    getRecordByName = mocks.getRecordByName;
    updateRecord = mocks.updateRecord;
  },
}));

vi.mock("@uipath/vs-core", () => ({
  useSolution: () => ({
    api: {
      sdk: { core: {} },
      collections: {
        supplierCommunications: {
          CommunicationMessages: {
            utils: { refetch: mocks.refetchMessages },
          },
        },
      },
    },
  }),
}));

const STORED_METADATA = {
  category: "status_inquiry",
  invoice_numbers: ["INV-1"],
  match_confidence: "ambiguous",
  supplier_id: "",
  supplier_name: "",
  supplier_candidates: [
    { id: "1", name: "Acme BV", sender_verified: true },
    { id: "2", name: "Acme GmbH", sender_verified: false },
  ],
};

describe("useSelectSupplier", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getRecordByName.mockResolvedValue({
      Id: "msg-1",
      WorkflowMetadata: JSON.stringify(STORED_METADATA),
    });
    mocks.updateRecord.mockResolvedValue({});
    mocks.refetchMessages.mockResolvedValue(null);
  });

  it("resolves the supplier and clears the exception for a verified sender", async () => {
    const { result } = renderHook(() => useSelectSupplier("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "msg-1",
        candidate: { id: "1", name: "Acme BV", senderVerified: true },
      });
    });

    expect(
      await screen.findByText("Supplier set for this thread."),
    ).toBeTruthy();
    expect(mocks.updateRecord).toHaveBeenCalledWith(
      { name: "CommunicationMessages" },
      "msg-1",
      {
        WorkflowMetadata: JSON.stringify({
          ...STORED_METADATA,
          match_confidence: "exact",
          supplier_id: "1",
          supplier_name: "Acme BV",
        }),
        Exception: null,
      },
      { folderKey: FOLDER_KEY },
    );
    expect(mocks.refetchMessages).toHaveBeenCalled();
  });

  it("redrafts the message's draft reply for the picked supplier", async () => {
    const { result } = renderHook(() => useSelectSupplier("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "msg-1",
        candidate: { id: "1", name: "Acme BV", senderVerified: true },
        draftId: "draft-1",
      });
    });

    expect(
      await screen.findByText("Supplier set for this thread."),
    ).toBeTruthy();
    expect(mocks.updateRecord).toHaveBeenLastCalledWith(
      { name: "CommunicationMessages" },
      "draft-1",
      { Status: 3 },
      { folderKey: FOLDER_KEY },
    );
  });

  it("leaves the drafts alone when the message has none", async () => {
    const { result } = renderHook(() => useSelectSupplier("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "msg-1",
        candidate: { id: "1", name: "Acme BV", senderVerified: true },
      });
    });

    expect(
      await screen.findByText("Supplier set for this thread."),
    ).toBeTruthy();
    expect(mocks.updateRecord).toHaveBeenCalledOnce();
  });

  it("flags the sender as unverified when it does not belong to the picked supplier", async () => {
    const { result } = renderHook(() => useSelectSupplier("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "msg-1",
        candidate: { id: "2", name: "Acme GmbH", senderVerified: false },
      });
    });

    expect(
      await screen.findByText("Supplier set for this thread."),
    ).toBeTruthy();
    expect(mocks.updateRecord).toHaveBeenCalledWith(
      { name: "CommunicationMessages" },
      "msg-1",
      expect.objectContaining({ Exception: 0 }),
      { folderKey: FOLDER_KEY },
    );
  });

  it("reports a failed selection", async () => {
    mocks.updateRecord.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useSelectSupplier("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "msg-1",
        candidate: { id: "1", name: "Acme BV", senderVerified: true },
      });
    });

    expect(
      await screen.findByText("Couldn't set the supplier. Try again."),
    ).toBeTruthy();
    expect(mocks.refetchMessages).not.toHaveBeenCalled();
  });
});
