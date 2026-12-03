import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConversationAction } from "./conversation-action";
import { turn } from "./conversation.fixtures";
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

function renderAction(c: ConversationTurn) {
  return renderWithProviders(<ConversationAction conversation={c} />);
}

describe("ConversationAction for a reply's copies", () => {
  function renderDraftWithCopies() {
    return renderAction({
      ...turn,
      reply: {
        id: "draft-1",
        body: "INV-1 is scheduled for Friday.",
        status: "Draft",
        copies: { cc: ["buyer@acme.test"], bcc: [] },
      },
    });
  }

  it("starts the draft with its copies as chips and sends the ones the reviewer changes", async () => {
    const writes = recordWrites();
    renderDraftWithCopies();

    expect(await screen.findByText("buyer@acme.test")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Bcc" }), {
      target: { value: "controller@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Approve and send" }));
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Save and send",
      }),
    );

    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          recordId: "draft-1",
          fields: {
            MessageBody: "INV-1 is scheduled for Friday.",
            CcRecipients: JSON.stringify(["buyer@acme.test"]),
            BccRecipients: JSON.stringify(["controller@example.com"]),
            Status: 1,
          },
        },
      ]),
    );
  });

  it("does not approve while a copy is not an e-mail address", async () => {
    renderDraftWithCopies();

    fireEvent.change(await screen.findByRole("textbox", { name: "Cc" }), {
      target: { value: "buyer@" },
    });

    expect(
      screen
        .getByRole("button", { name: "Approve and send" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  it("lists the copies of a sent reply without inputs", async () => {
    renderAction({
      ...turn,
      reply: {
        id: "draft-1",
        body: "INV-1 is scheduled for Friday.",
        status: "Approved",
        copies: { cc: ["buyer@acme.test"], bcc: [] },
      },
    });

    expect(
      (await screen.findByRole("list", { name: "Cc" })).textContent,
    ).toContain("buyer@acme.test");
    expect(screen.queryByRole("textbox", { name: "Cc" })).toBeNull();
    expect(screen.queryByText("Bcc")).toBeNull();
  });
});
