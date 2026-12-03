import { act, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  useApproveReply,
  useRedraftReply,
  useSaveReply,
} from "./use-reply-updates";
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

describe("useApproveReply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateRecord.mockResolvedValue({});
    mocks.refetchMessages.mockResolvedValue(null);
  });

  it("approves the reply with a single-record update so the send trigger fires", async () => {
    const { result } = renderHook(() => useApproveReply("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "draft-1",
        body: "Edited reply",
        cc: ["buyer@acme.test"],
        bcc: [],
      });
    });

    expect(
      await screen.findByText("Reply approved. It will be sent shortly."),
    ).toBeTruthy();
    expect(mocks.updateRecord).toHaveBeenCalledWith(
      { name: "CommunicationMessages" },
      "draft-1",
      {
        MessageBody: "Edited reply",
        CcRecipients: JSON.stringify(["buyer@acme.test"]),
        BccRecipients: JSON.stringify([]),
        Status: 1,
      },
      { folderKey: FOLDER_KEY },
    );
    expect(mocks.refetchMessages).toHaveBeenCalled();
  });

  it("reports an approval as saved even when the refetch after it fails", async () => {
    mocks.refetchMessages.mockRejectedValue(new Error("network"));
    const { result } = renderHook(() => useApproveReply("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "draft-1",
        body: "Edited reply",
        cc: ["buyer@acme.test"],
        bcc: [],
      });
    });

    expect(
      await screen.findByText("Reply approved. It will be sent shortly."),
    ).toBeTruthy();
    expect(
      screen.queryByText("Couldn't approve the reply. Try again."),
    ).toBeNull();
  });

  it("reports a failed approval", async () => {
    mocks.updateRecord.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useApproveReply("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "draft-1",
        body: "Edited reply",
        cc: ["buyer@acme.test"],
        bcc: [],
      });
    });

    expect(
      await screen.findByText("Couldn't approve the reply. Try again."),
    ).toBeTruthy();
    expect(mocks.refetchMessages).not.toHaveBeenCalled();
  });
});

describe("useSaveReply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateRecord.mockResolvedValue({});
    mocks.refetchMessages.mockResolvedValue(null);
  });

  it("saves the edited body and copies as a draft, so the Flow does not send it", async () => {
    const { result } = renderHook(() => useSaveReply("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "draft-1",
        body: "Edited reply",
        cc: ["buyer@acme.test"],
        bcc: [],
      });
    });

    expect(await screen.findByText("Reply saved.")).toBeTruthy();
    expect(mocks.updateRecord).toHaveBeenCalledWith(
      { name: "CommunicationMessages" },
      "draft-1",
      {
        MessageBody: "Edited reply",
        CcRecipients: JSON.stringify(["buyer@acme.test"]),
        BccRecipients: JSON.stringify([]),
        Status: 0,
      },
      { folderKey: FOLDER_KEY },
    );
    expect(mocks.refetchMessages).toHaveBeenCalled();
  });

  it("reports a failed save", async () => {
    mocks.updateRecord.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useSaveReply("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({
        messageId: "draft-1",
        body: "Edited reply",
        cc: ["buyer@acme.test"],
        bcc: [],
      });
    });

    expect(
      await screen.findByText("Couldn't save the reply. Try again."),
    ).toBeTruthy();
    expect(mocks.refetchMessages).not.toHaveBeenCalled();
  });
});

describe("useRedraftReply", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateRecord.mockResolvedValue({});
    mocks.refetchMessages.mockResolvedValue(null);
  });

  it("marks the draft for redrafting with a single-record update so the agent starts", async () => {
    const { result } = renderHook(() => useRedraftReply("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({ messageId: "draft-1" });
    });

    expect(
      await screen.findByText("The agent is redrafting the reply."),
    ).toBeTruthy();
    expect(mocks.updateRecord).toHaveBeenCalledWith(
      { name: "CommunicationMessages" },
      "draft-1",
      { Status: 3 },
      { folderKey: FOLDER_KEY },
    );
    expect(mocks.refetchMessages).toHaveBeenCalled();
  });

  it("reports a failed redraft request", async () => {
    mocks.updateRecord.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useRedraftReply("conv-1"), {
      wrapper: withProviders(),
    });

    act(() => {
      result.current.mutate({ messageId: "draft-1" });
    });

    expect(
      await screen.findByText("Couldn't request a redraft. Try again."),
    ).toBeTruthy();
    expect(mocks.refetchMessages).not.toHaveBeenCalled();
  });
});
