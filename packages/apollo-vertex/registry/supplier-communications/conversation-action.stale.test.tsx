import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConversationAction } from "./conversation-action";
import { NO_COPIES, turn } from "./conversation.fixtures";
import type { ConversationTurn } from "./supplier-conversations";
import { recordWrites, renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const withReply = (
  overrides: Partial<ConversationTurn> = {},
  reply: Partial<NonNullable<ConversationTurn["reply"]>> = {},
): ConversationTurn => ({
  ...turn,
  ...overrides,
  reply: {
    id: "draft-1",
    body: "INV-1 is scheduled for Friday.",
    status: "Draft",
    copies: NO_COPIES,
    updatedAt: "2026-09-20T09:00:00Z",
    ...reply,
  },
});

const replyBox = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: /reply$/u });

describe("ConversationAction with a reply that changes", () => {
  it("does not approve the edits once the conversation closes while the dialog is open", async () => {
    const writes = recordWrites();
    const { rerender } = renderWithProviders(
      <ConversationAction conversation={withReply()} />,
    );
    await screen.findByRole("textbox", { name: /reply$/u });
    fireEvent.change(replyBox(), {
      target: { value: "INV-1 is scheduled for Monday." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve and send" }));
    const dialog = await screen.findByRole("dialog");

    rerender(
      <ConversationAction conversation={withReply({ status: "Closed" })} />,
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save and send" }),
    );

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(writes).toEqual([]);
  });

  it("shows the copies another reviewer saved on the same reply", async () => {
    const { rerender } = renderWithProviders(
      <ConversationAction conversation={withReply()} />,
    );
    await screen.findByRole("textbox", { name: /reply$/u });
    expect(screen.queryByText("buyer@acme.test")).toBeNull();

    rerender(
      <ConversationAction
        conversation={withReply(
          {},
          {
            body: "INV-1 is scheduled for Monday.",
            copies: { cc: ["buyer@acme.test"], bcc: [] },
            updatedAt: "2026-09-20T10:00:00Z",
          },
        )}
      />,
    );

    expect(await screen.findByText("buyer@acme.test")).toBeTruthy();
    expect(replyBox().value).toBe("INV-1 is scheduled for Monday.");
  });
});
