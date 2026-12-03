import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { ReplyDraft } from "./supplier-conversations";
import { useSendManualReply } from "./use-send-manual-reply";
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

const send = (draft: ReplyDraft, subject = "Invoice status") => {
  const { result } = renderHookWithProviders(() =>
    useSendManualReply({
      conversationId: "conv-1",
      messageId: "msg-2",
      recipient: "billing@acme.test",
      subject,
    }),
  );
  act(() => {
    result.current.mutate(draft);
  });
};

describe("useSendManualReply", () => {
  it("records the reply as a draft answering the message, then approves it", async () => {
    const writes = recordWrites();

    send({
      body: "Paid today.",
      cc: ["buyer@acme.test"],
      bcc: ["controller@example.com"],
    });

    expect(await screen.findByText("The reply is being sent")).toBeTruthy();
    expect(writes[0]?.fields["InternetMessageId"]).toMatch(/^manual:/u);
    expect(writes).toMatchObject([
      {
        entity: MESSAGES,
        recordId: null,
        folderKey: FOLDER_KEY,
        fields: {
          RefConversations: "conv-1",
          ToRecipients: JSON.stringify(["billing@acme.test"]),
          CcRecipients: JSON.stringify(["buyer@acme.test"]),
          BccRecipients: JSON.stringify(["controller@example.com"]),
          Subject: "RE: Invoice status",
          MessageBody: "Paid today.",
          WorkflowMetadata: JSON.stringify({
            in_reply_to: "msg-2",
            manual: true,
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

  it("keeps a subject that is already a reply", async () => {
    const writes = recordWrites();

    send({ body: "Paid today.", cc: [], bcc: [] }, "Re: Invoice status");

    expect(await screen.findByText("The reply is being sent")).toBeTruthy();
    expect(writes[0]?.fields).toMatchObject({ Subject: "Re: Invoice status" });
  });

  it("reports a reply that could not be recorded", async () => {
    const writes = recordWrites({ status: 500 });

    send({ body: "Paid today.", cc: [], bcc: [] });

    expect(
      await screen.findByText("The reply could not be sent. Try again."),
    ).toBeTruthy();
    expect(writes.map((write) => write.recordId)).toEqual([null]);
  });
});
