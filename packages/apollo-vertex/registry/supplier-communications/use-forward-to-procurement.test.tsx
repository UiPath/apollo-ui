import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useForwardToProcurement } from "./use-forward-to-procurement";
import {
  FOLDER_KEY,
  INSERTED_RECORD_ID,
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

const MESSAGES = "CommunicationMessages";

const forward = (note: string) => {
  const { result } = renderHookWithProviders(() =>
    useForwardToProcurement({
      conversationId: "conv-1",
      messageId: "msg-1",
      subject: "Updated details",
    }),
  );
  act(() => {
    result.current.mutate(note);
  });
};

describe("useForwardToProcurement", () => {
  it("records the forward as a draft with the note, then approves it", async () => {
    const writes = recordWrites();

    forward("Please look into this supplier.");

    expect(
      await screen.findByText("The email is being forwarded to procurement"),
    ).toBeTruthy();
    expect(writes[0]?.fields["InternetMessageId"]).toMatch(/^forward:/u);
    expect(writes).toMatchObject([
      {
        entity: MESSAGES,
        recordId: null,
        folderKey: FOLDER_KEY,
        fields: {
          RefConversations: "conv-1",
          Subject: "Fw: Updated details",
          MessageBody: "Please look into this supplier.",
          WorkflowMetadata: JSON.stringify({
            in_reply_to: "msg-1",
            forward: true,
          }),
          FromEmail: "",
          Direction: 1,
          Status: 0,
        },
      },
      {
        entity: MESSAGES,
        recordId: INSERTED_RECORD_ID,
        folderKey: FOLDER_KEY,
        fields: { Status: 1 },
      },
    ]);
  });

  it("reports a forward that could not be recorded and approves nothing", async () => {
    const writes = recordWrites({ status: 500 });

    forward("note");

    expect(
      await screen.findByText("The email could not be forwarded. Try again."),
    ).toBeTruthy();
    expect(writes.map((write) => write.recordId)).toEqual([null]);
  });
});
