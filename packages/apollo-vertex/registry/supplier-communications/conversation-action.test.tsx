import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConversationAction } from "./conversation-action";
import { NO_COPIES, turn } from "./conversation.fixtures";
import type {
  ConversationException,
  ConversationTurn,
  ReplyStatus,
} from "./supplier-conversations";
import { recordWrites, renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const replyBox = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: /reply$/u });
const button = (name: string) => screen.getByRole("button", { name });
const isDisabled = (name: string) => button(name).hasAttribute("disabled");

async function tooltipOf(name: string) {
  const trigger = button(name).parentElement;
  if (trigger == null) throw new Error(`${name} has no tooltip trigger`);
  fireEvent.focus(trigger);
  return (await screen.findByRole("tooltip")).textContent;
}

function renderAction(
  c: ConversationTurn,
  writeOptions?: Parameters<typeof recordWrites>[0],
) {
  const writes = recordWrites(writeOptions);
  renderWithProviders(<ConversationAction conversation={c} />);
  return writes;
}

const draftReply = (status: ReplyStatus = "Draft") => ({
  id: "draft-1",
  body: "INV-1 is scheduled for Friday.",
  status,
  copies: NO_COPIES,
});

const renderReply = (
  status: ReplyStatus,
  writeOptions?: Parameters<typeof recordWrites>[0],
) => renderAction({ ...turn, reply: draftReply(status) }, writeOptions);

const approvedFields = (body: string) => ({
  MessageBody: body,
  CcRecipients: "[]",
  BccRecipients: "[]",
  Status: 1,
});

const typeReply = (value: string) => {
  fireEvent.change(replyBox(), { target: { value } });
};

describe("ConversationAction", () => {
  it("says the agent is preparing a draft while there is none", async () => {
    renderAction({ ...turn, drafting: true });

    expect((await screen.findByRole("status")).textContent).toBe(
      "The agent is preparing a draft reply.",
    );
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("puts the draft in an editable reply box", async () => {
    renderReply("Draft");

    await screen.findByRole("textbox", { name: /reply$/u });
    expect(replyBox().value).toBe("INV-1 is scheduled for Friday.");
    expect(replyBox().hasAttribute("readonly")).toBe(false);
  });

  it("approves an unedited draft without asking", async () => {
    const writes = renderReply("Draft");

    fireEvent.click(
      await screen.findByRole("button", { name: "Approve and send" }),
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          recordId: "draft-1",
          fields: approvedFields("INV-1 is scheduled for Friday."),
        },
      ]),
    );
  });

  async function approveWithUnsavedEdits() {
    const writes = renderReply("Draft");
    await screen.findByRole("textbox", { name: /reply$/u });
    typeReply("INV-1 is scheduled for Monday.");
    fireEvent.click(button("Approve and send"));
    return { writes, dialog: await screen.findByRole("dialog") };
  }

  it("asks before sending unsaved edits", async () => {
    const { writes, dialog } = await approveWithUnsavedEdits();

    expect(dialog.textContent).toContain("Send your edits?");
    expect(writes).toEqual([]);
  });

  it("sends the edited text when the reviewer saves and sends", async () => {
    const { writes, dialog } = await approveWithUnsavedEdits();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save and send" }),
    );

    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          recordId: "draft-1",
          fields: approvedFields("INV-1 is scheduled for Monday."),
        },
      ]),
    );
  });

  it("drops the edits and sends the saved draft when the reviewer chooses it", async () => {
    const { writes, dialog } = await approveWithUnsavedEdits();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Send saved version" }),
    );

    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          recordId: "draft-1",
          fields: approvedFields("INV-1 is scheduled for Friday."),
        },
      ]),
    );
    expect(replyBox().value).toBe("INV-1 is scheduled for Friday.");
  });

  it("keeps the edits and sends nothing when the reviewer cancels", async () => {
    const { writes, dialog } = await approveWithUnsavedEdits();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(writes).toEqual([]);
    expect(replyBox().value).toBe("INV-1 is scheduled for Monday.");
  });

  it.each<[ConversationException, string]>([
    ["SenderNotVerified", "Verify the sender before you approve a reply."],
    [
      "SupplierNotFound",
      "The supplier couldn't be identified in the source system, so this reply can't be sent.",
    ],
    ["SupplierAmbiguous", "Choose the supplier before you approve a reply."],
  ])("does not approve a reply while the message has a %s exception", async (exception, reason) => {
    renderAction({ ...turn, exception, reply: draftReply() });

    await screen.findByRole("button", { name: "Approve and send" });
    expect(isDisabled("Approve and send")).toBe(true);
    expect(await tooltipOf("Approve and send")).toBe(reason);
  });

  it("does not approve, save or redraft a reply in a solved conversation", async () => {
    renderAction({ ...turn, status: "Closed", reply: draftReply() });

    await screen.findByRole("button", { name: "Approve and send" });
    expect(isDisabled("Approve and send")).toBe(true);
    expect(await tooltipOf("Approve and send")).toBe(
      "This conversation is solved, so the reply can't be sent.",
    );
    expect(isDisabled("Save edit")).toBe(true);
    expect(isDisabled("Redraft")).toBe(true);
  });

  it("saves the edited text without approving it", async () => {
    const writes = renderReply("Draft");

    await screen.findByRole("textbox", { name: /reply$/u });
    typeReply("INV-1 is scheduled for Monday.");
    fireEvent.click(button("Save edit"));

    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          recordId: "draft-1",
          fields: {
            MessageBody: "INV-1 is scheduled for Monday.",
            CcRecipients: "[]",
            BccRecipients: "[]",
            Status: 0,
          },
        },
      ]),
    );
  });

  it("asks the agent to redraft the reply", async () => {
    const writes = renderReply("Draft");

    fireEvent.click(await screen.findByRole("button", { name: "Redraft" }));

    await waitFor(() =>
      expect(writes).toEqual([
        expect.objectContaining({
          recordId: "draft-1",
          fields: { Status: 3 },
        }),
      ]),
    );
  });

  it.each([
    ["an approval", "Approve and send", "Approving the reply…"],
    ["a save", "Save edit", "Saving your edit…"],
    ["a redraft", "Redraft", "Asking the agent for a new draft…"],
  ] as const)("blocks every draft action while %s is pending", async (_, action, reason) => {
    renderReply("Draft", { pending: true });

    fireEvent.click(await screen.findByRole("button", { name: action }));

    await waitFor(() => expect(isDisabled(action)).toBe(true));
    for (const name of ["Approve and send", "Save edit", "Redraft"]) {
      expect(isDisabled(name)).toBe(true);
    }
    expect(await tooltipOf("Redraft")).toBe(reason);
  });

  it("explains that approval isn't available yet", async () => {
    renderAction({
      ...turn,
      steps: [{ state: "current", title: "Approval", sub: "Awaiting" }],
    });

    await screen.findByRole("button", { name: "Approve" });
    expect(isDisabled("Approve")).toBe(true);
    expect(await tooltipOf("Approve")).toBe("Approval isn't available yet.");
  });

  it.each([
    ["Approved", "Sending…"],
    ["Sent", "Sent reply"],
  ] as const)("shows an %s reply read-only", async (status, label) => {
    renderReply(status);

    expect(await screen.findByText(label)).toBeTruthy();
    expect(replyBox().hasAttribute("readonly")).toBe(true);
    expect(
      screen.queryByRole("button", { name: "Approve and send" }),
    ).toBeNull();
  });
});
