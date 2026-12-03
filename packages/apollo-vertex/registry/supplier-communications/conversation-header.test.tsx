import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConversationHeader } from "./conversation-header";
import { NO_COPIES, turn } from "./conversation.fixtures";
import type {
  ConversationTurn,
  SupplierConversation,
} from "./supplier-conversations";
import { renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

function conversation(
  overrides: Partial<ConversationTurn> = {},
): SupplierConversation {
  const latest = { ...turn, ...overrides };
  return {
    ...latest,
    messages: [
      {
        id: "msg-0",
        from: "Acme",
        receivedAt: "2026-09-19T09:00:00Z",
        body: "Earlier question",
        turn: { ...turn, messageId: "msg-0" },
      },
      {
        id: "msg-1",
        from: "Acme",
        receivedAt: "2026-09-20T09:00:00Z",
        body: "Latest question",
        turn: latest,
      },
    ],
  };
}

const solveButton = () =>
  screen.queryByRole("button", { name: "Mark as solved" });

const replyButton = () => screen.queryByRole("button", { name: "Reply" });

describe("ConversationHeader", () => {
  it("offers to reply to an open conversation and to mark it solved", async () => {
    renderWithProviders(<ConversationHeader conversation={conversation()} />);

    expect(
      (await screen.findByRole("button", { name: "Reply" })).hasAttribute(
        "disabled",
      ),
    ).toBe(false);
    expect(solveButton()).toBeTruthy();
  });

  it("shows a closed conversation as solved, with no reply and nothing to solve", async () => {
    renderWithProviders(
      <ConversationHeader conversation={conversation({ status: "Closed" })} />,
    );

    expect(await screen.findByText("Solved")).toBeTruthy();
    expect(replyButton()).toBeNull();
    expect(solveButton()).toBeNull();
  });

  it("does not let the reviewer reply while the latest email has an exception", async () => {
    renderWithProviders(
      <ConversationHeader
        conversation={conversation({ exception: "SenderNotVerified" })}
      />,
    );

    expect(
      (await screen.findByRole("button", { name: "Reply" })).hasAttribute(
        "disabled",
      ),
    ).toBe(true);
  });

  it.each<[string, Partial<ConversationTurn>]>([
    [
      "an approved reply is being sent",
      {
        reply: {
          id: "draft-1",
          body: "Friday.",
          status: "Approved",
          copies: NO_COPIES,
        },
      },
    ],
    [
      "a change waits for review",
      {
        wf: "VendorMasterChange",
        change: {
          id: "change-1",
          status: "PendingReview",
          fields: [],
          unreadable: false,
        },
      },
    ],
    [
      "an approved change is being applied",
      {
        wf: "VendorMasterChange",
        change: {
          id: "change-1",
          status: "Approved",
          fields: [],
          unreadable: false,
        },
      },
    ],
    [
      "a forward or a reply the reviewer wrote is being sent",
      { sending: true },
    ],
  ])("does not offer to solve while %s", async (_, overrides) => {
    renderWithProviders(
      <ConversationHeader conversation={conversation(overrides)} />,
    );

    expect(await screen.findByRole("button", { name: "Reply" })).toBeTruthy();
    expect(solveButton()).toBeNull();
  });

  it("offers to solve once the forward is sent", async () => {
    renderWithProviders(
      <ConversationHeader
        conversation={conversation({ forwarded: true, sending: false })}
      />,
    );

    expect(
      await screen.findByRole("button", { name: "Mark as solved" }),
    ).toBeTruthy();
  });

  it("puts marking solved before the reply", async () => {
    renderWithProviders(<ConversationHeader conversation={conversation()} />);

    await screen.findByRole("button", { name: "Reply" });
    expect(
      screen
        .getAllByRole("button")
        .map((button) => button.textContent)
        .slice(0, 2),
    ).toEqual(["Mark as solved", "Reply"]);
  });
});
