import { act, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useVerifySender } from "./use-verify-sender";
import { FOLDER_KEY, withProviders } from "./test-solution";

const mocks = vi.hoisted(() => ({
  updateRecord: vi.fn(),
  refetchMessages: vi.fn(),
}));

vi.mock("@uipath/uipath-typescript/entities", () => ({
  Entities: class {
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

describe("useVerifySender", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateRecord.mockResolvedValue({});
    mocks.refetchMessages.mockResolvedValue(null);
  });

  it("clears the exception on the supplier's message", async () => {
    const { result } = renderHook(() => useVerifySender("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate("msg-1");
    });

    expect(await screen.findByText("Sender verified.")).toBeTruthy();
    expect(mocks.updateRecord).toHaveBeenCalledWith(
      { name: "CommunicationMessages" },
      "msg-1",
      { Exception: null },
      { folderKey: FOLDER_KEY },
    );
    expect(mocks.refetchMessages).toHaveBeenCalled();
  });

  it("reports a failed verification", async () => {
    mocks.updateRecord.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useVerifySender("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate("msg-1");
    });

    expect(
      await screen.findByText("Couldn't verify the sender. Try again."),
    ).toBeTruthy();
    expect(mocks.refetchMessages).not.toHaveBeenCalled();
  });
});
