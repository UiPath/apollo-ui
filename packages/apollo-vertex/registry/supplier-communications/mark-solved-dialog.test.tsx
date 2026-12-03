import { fireEvent, screen, within } from "@testing-library/react";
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

async function openDialog() {
  const writes = recordWrites();
  renderWithProviders(
    <ConversationHeader
      conversation={conversationOf([inbound("msg-1", "When is INV-1 paid?")])}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Mark as solved" }));
  return { writes, dialog: await screen.findByRole("alertdialog") };
}

describe("MarkSolvedDialog", () => {
  it("asks before marking the conversation solved", async () => {
    const { dialog, writes } = await openDialog();

    expect(dialog.textContent).toContain("Mark this conversation as solved?");
    expect(writes).toEqual([]);
  });

  it("marks the conversation solved once confirmed", async () => {
    const { dialog, writes } = await openDialog();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Mark as solved" }),
    );

    expect(
      await screen.findByText("Conversation marked as solved"),
    ).toBeTruthy();
    expect(writes).toMatchObject([
      { recordId: "conv-1", fields: { Status: 1 } },
    ]);
  });

  it("leaves the conversation open when cancelled", async () => {
    const { dialog, writes } = await openDialog();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(writes).toEqual([]);
  });

  it("closes without solving when a send starts while it is open", async () => {
    const writes = recordWrites();
    const solvable = conversationOf([inbound("msg-1", "When is INV-1 paid?")]);
    const { rerender } = renderWithProviders(
      <ConversationHeader conversation={solvable} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Mark as solved" }));
    await screen.findByRole("alertdialog");

    rerender(
      <ConversationHeader
        conversation={conversationOf([
          inbound("msg-1", "When is INV-1 paid?", { sending: true }),
        ])}
      />,
    );

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(writes).toEqual([]);
  });
});
