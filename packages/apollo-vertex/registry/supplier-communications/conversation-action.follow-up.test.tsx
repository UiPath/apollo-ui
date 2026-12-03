import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConversationAction } from "./conversation-action";
import { NO_COPIES, turn } from "./conversation.fixtures";
import type { FollowUp } from "./reply-metadata";
import { recordWrites, renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const followUp: FollowUp = {
  kind: "goods_receipt",
  invoice_number: "INV-1",
  waiting_on: "Jane Doe",
  recipients: [{ name: "Jane Doe", email: "jane@example.com" }],
};
const metadata = JSON.stringify({
  in_reply_to: "msg-1",
  follow_ups: [followUp],
});

function renderWithFollowUp() {
  const writes = recordWrites();
  renderWithProviders(
    <ConversationAction
      conversation={{
        ...turn,
        reply: {
          id: "draft-1",
          body: "INV-1 is scheduled for Friday.",
          status: "Draft",
          followUps: [followUp],
          metadata,
          copies: NO_COPIES,
        },
      }}
    />,
  );
  return writes;
}

const notify = () =>
  screen.findByRole("checkbox", {
    name: "Notify Jane Doe when I send the reply",
  });

describe("ConversationAction with an internal follow-up", () => {
  it("offers to notify the person the invoice waits on, ticked", async () => {
    renderWithFollowUp();

    expect((await notify()).getAttribute("aria-checked")).toBe("true");
  });

  it("approves the draft as it is while the follow-up stays ticked", async () => {
    const writes = renderWithFollowUp();

    await notify();
    fireEvent.click(screen.getByRole("button", { name: "Approve and send" }));

    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          recordId: "draft-1",
          fields: {
            MessageBody: "INV-1 is scheduled for Friday.",
            CcRecipients: "[]",
            BccRecipients: "[]",
            Status: 1,
          },
        },
      ]),
    );
    expect(writes[0]?.fields).not.toHaveProperty("WorkflowMetadata");
  });

  it("drops the follow-ups from the draft when the reviewer unticks it", async () => {
    const writes = renderWithFollowUp();

    fireEvent.click(await notify());
    fireEvent.click(screen.getByRole("button", { name: "Approve and send" }));

    await waitFor(() => expect(writes).toHaveLength(1));
    expect(JSON.parse(String(writes[0]?.fields["WorkflowMetadata"]))).toEqual({
      in_reply_to: "msg-1",
      follow_ups: [],
    });
  });
});
