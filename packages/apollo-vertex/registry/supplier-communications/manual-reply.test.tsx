import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { conversationOf, inbound } from "./conversation.fixtures";
import { ConversationHeader } from "./conversation-header";
import { recordWrites, renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const conversation = conversationOf(
  [
    inbound("msg-1", "When is INV-1 paid?", { sender: "billing@acme.test" }),
    {
      id: "sent-1",
      from: "Accounts Payable",
      receivedAt: "2026-09-20T10:00:00Z",
      body: "Friday.",
    },
    inbound("msg-2", "And INV-2?", {
      sender: "ap@acme.test",
      suggestedCopies: { cc: ["buyer@acme.test"], bcc: [] },
    }),
  ],
  { sender: "billing@acme.test" },
);

async function openDialog() {
  const writes = recordWrites();
  renderWithProviders(<ConversationHeader conversation={conversation} />);
  fireEvent.click(screen.getByRole("button", { name: "Reply" }));
  return { writes, dialog: await screen.findByRole("dialog") };
}

const type = (field: HTMLElement, text: string) => {
  fireEvent.change(field, { target: { value: text } });
};

const sendButton = (dialog: HTMLElement) =>
  within(dialog).getByRole("button", { name: "Send" });

const sentReply = async (writes: ReturnType<typeof recordWrites>) => {
  await waitFor(() => expect(writes.length).toBeGreaterThan(0));
  return writes[0]?.fields;
};

describe("ManualReplyDialog", () => {
  it("answers the latest email, addressed to its sender", async () => {
    const { dialog, writes } = await openDialog();

    expect(dialog.textContent).toContain("<ap@acme.test>");
    type(within(dialog).getByLabelText("Message"), "Paid today.");
    fireEvent.click(sendButton(dialog));

    expect(await sentReply(writes)).toMatchObject({
      RefConversations: "conv-1",
      ToRecipients: JSON.stringify(["ap@acme.test"]),
      Subject: "RE: Invoice status",
      WorkflowMetadata: JSON.stringify({ in_reply_to: "msg-2", manual: true }),
    });
  });

  it("sends only once the reviewer wrote something", async () => {
    const { dialog, writes } = await openDialog();

    expect(sendButton(dialog).hasAttribute("disabled")).toBe(true);

    type(within(dialog).getByLabelText("Message"), "  Paid today. ");
    fireEvent.click(sendButton(dialog));

    expect(await sentReply(writes)).toMatchObject({
      MessageBody: "Paid today.",
      CcRecipients: JSON.stringify(["buyer@acme.test"]),
      BccRecipients: JSON.stringify([]),
    });
  });

  it("starts with the thread's people in Cc, and sends the copies the reviewer sets", async () => {
    const { dialog, writes } = await openDialog();

    expect(dialog.textContent).toContain("buyer@acme.test");

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Remove address" }),
    );
    type(
      within(dialog).getByRole("textbox", { name: "Cc" }),
      "a@acme.test, b@acme.test",
    );
    type(
      within(dialog).getByRole("textbox", { name: "Bcc" }),
      "controller@example.com",
    );
    type(within(dialog).getByLabelText("Message"), "Paid today.");

    expect(dialog.textContent).not.toContain("buyer@acme.test");
    fireEvent.click(sendButton(dialog));
    expect(await sentReply(writes)).toMatchObject({
      MessageBody: "Paid today.",
      CcRecipients: JSON.stringify(["a@acme.test", "b@acme.test"]),
      BccRecipients: JSON.stringify(["controller@example.com"]),
    });
  });

  it("does not send while a copy is not an e-mail address", async () => {
    const { dialog } = await openDialog();

    type(within(dialog).getByRole("textbox", { name: "Bcc" }), "controller");
    type(within(dialog).getByLabelText("Message"), "Paid today.");

    expect(sendButton(dialog).hasAttribute("disabled")).toBe(true);
  });

  it("does not send once a newer email with an exception arrives", async () => {
    const { rerender } = renderWithProviders(
      <ConversationHeader conversation={conversation} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Reply" }));
    const dialog = await screen.findByRole("dialog");
    type(within(dialog).getByLabelText("Message"), "Paid today.");
    expect(sendButton(dialog).hasAttribute("disabled")).toBe(false);

    rerender(
      <ConversationHeader
        conversation={{
          ...conversation,
          messages: [
            ...conversation.messages,
            inbound("msg-3", "From a new address.", {
              exception: "SenderNotVerified",
            }),
          ],
        }}
      />,
    );

    expect(sendButton(dialog).hasAttribute("disabled")).toBe(true);
  });
});
