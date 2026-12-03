import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useMarkConversationSolved } from "./use-mark-conversation-solved";
import {
  FOLDER_KEY,
  recordWrites,
  renderHookWithProviders,
} from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const markSolved = (track = vi.fn()) => {
  const { result } = renderHookWithProviders(
    () => useMarkConversationSolved("conv-1"),
    { track },
  );
  act(() => {
    result.current.mutate();
  });
};

describe("useMarkConversationSolved", () => {
  it("marking solved closes the conversation", async () => {
    const writes = recordWrites();
    const track = vi.fn();

    markSolved(track);

    expect(
      await screen.findByText("Conversation marked as solved"),
    ).toBeTruthy();
    expect(writes).toEqual([
      {
        entity: "CommunicationConversations",
        recordId: "conv-1",
        folderKey: FOLDER_KEY,
        fields: { Status: 1 },
      },
    ]);
    expect(track).toHaveBeenCalledWith(
      "SupplierCommunications.ConversationSolved",
      { ConversationId: "conv-1" },
    );
  });

  it("reports a failed update", async () => {
    recordWrites({ status: 500 });
    const track = vi.fn();

    markSolved(track);

    expect(
      await screen.findByText(
        "The conversation could not be marked as solved. Try again.",
      ),
    ).toBeTruthy();
    expect(track).not.toHaveBeenCalled();
  });
});
