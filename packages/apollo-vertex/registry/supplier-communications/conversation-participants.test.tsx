import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { CommunicationAssignees } from "./config";
import { ConversationParticipants } from "./conversation-participants";
import { renderWithProviders } from "./test-solution";

const assignees: CommunicationAssignees = {
  members: [
    { id: "user-1", name: "Ada Lovelace", email: "ada@example.com" },
    { id: "user-2", name: "Alan Turing", email: "alan@example.com" },
  ],
  currentUserAssigneeIds: [],
  isLoading: false,
};

const config = { useAssignees: () => assignees };

const participants = (): Array<string | null> =>
  within(screen.getByRole("list", { name: "Participants" }))
    .getAllByRole("listitem")
    .map((item) => item.textContent);

describe("ConversationParticipants", () => {
  it("names group members and lists the rest by e-mail", () => {
    renderWithProviders(
      <ConversationParticipants
        emails={["Ada@Example.com", "billing@acme.test"]}
        assigneeIds={[]}
      />,
      config,
    );

    expect(participants()).toEqual(["ALAda Lovelace", "billing@acme.test"]);
  });

  it("lists the invoice assignees first among the participants, once each", () => {
    renderWithProviders(
      <ConversationParticipants
        emails={["ada@example.com", "billing@acme.test"]}
        assigneeIds={["USER-2", "user-1", "user-404", "user-1"]}
      />,
      config,
    );

    expect(participants()).toEqual([
      "ATAlan Turing",
      "ALAda Lovelace",
      "billing@acme.test",
    ]);
  });

  it("renders nothing without participants or assignees", () => {
    renderWithProviders(
      <ConversationParticipants emails={[]} assigneeIds={[]} />,
      config,
    );

    expect(screen.queryByRole("list", { name: "Participants" })).toBeNull();
  });
});
