import { fireEvent, screen } from "@testing-library/react";
import { type ComponentProps, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ConversationList } from "./conversation-list";
import { conversationOf, inbound } from "./conversation.fixtures";
import type { SupplierConversation } from "./supplier-conversations";
import { renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);

const base = conversationOf([], { messageId: "msg-2" });

const listProps = (
  conversation: SupplierConversation,
): ComponentProps<typeof ConversationList> => ({
  actions: null,
  conversations: [conversation],
  isLoading: false,
  status: "all",
  onStatusChange: vi.fn(),
  counts: { all: 1, Open: 1, Closed: 0 },
  selectedId: null,
  onSelect: vi.fn(),
  assignedToMe: false,
  onAssignedToMeChange: vi.fn(),
  search: "",
  onSearchChange: vi.fn(),
});

function renderList(conversation: SupplierConversation) {
  renderWithProviders(<ConversationList {...listProps(conversation)} />);
}

const hint = () =>
  screen.queryByRole("img", {
    name: "Some messages in this thread have exceptions",
  });

describe("ConversationList", () => {
  it("marks a thread whose earlier message has an exception", async () => {
    renderList({
      ...base,
      messages: [
        inbound("msg-1", "Body", { exception: "SenderNotVerified" }),
        inbound("msg-2", "Body"),
      ],
    });

    await screen.findByText("Acme");
    expect(hint()?.classList.contains("text-destructive")).toBe(true);
    expect(hint()?.classList.contains("lucide-octagon-x")).toBe(true);
  });

  it("leaves the latest message's exception to its own line", async () => {
    renderList({
      ...base,
      exception: "SenderNotVerified",
      messages: [
        inbound("msg-1", "Body"),
        inbound("msg-2", "Body", { exception: "SenderNotVerified" }),
      ],
    });

    expect(await screen.findByText("Sender not verified")).toBeTruthy();
    expect(hint()).toBeNull();
  });

  it("turns the assigned-to-me filter off", async () => {
    function AssignedToMeList() {
      const [assignedToMe, setAssignedToMe] = useState(true);
      return (
        <ConversationList
          {...listProps(base)}
          assignedToMe={assignedToMe}
          onAssignedToMeChange={setAssignedToMe}
        />
      );
    }
    renderWithProviders(<AssignedToMeList />);

    const toggle = await screen.findByRole("button", {
      name: "Assigned to me",
    });
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
  });

  it("has no assigned-to-me toggle without a handler", async () => {
    const { onAssignedToMeChange: _, ...props } = listProps(base);
    renderWithProviders(<ConversationList {...props} />);

    await screen.findByText("Acme");
    expect(screen.queryByRole("button", { name: "Assigned to me" })).toBeNull();
  });
});
