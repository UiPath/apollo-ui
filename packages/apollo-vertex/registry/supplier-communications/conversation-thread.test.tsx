import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { inbound } from "./conversation.fixtures";
import { ConversationThread } from "./conversation-thread";
import type { ThreadMessage } from "./supplier-conversations";
import { renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const sent: ThreadMessage = {
  id: "sent-1",
  from: "AP Team",
  receivedAt: "2026-09-21T09:00:00Z",
  body: "INV-1 is scheduled for Friday.",
};

function thread(messages: ThreadMessage[]) {
  return <ConversationThread messages={messages} />;
}

function renderThread(messages: ThreadMessage[]) {
  return renderWithProviders(thread(messages));
}

const toggles = () => [
  ...document.querySelectorAll<HTMLButtonElement>(
    '[data-slot="message-thread-toggle"]',
  ),
];

const compactRows = () =>
  toggles().filter((row) => row.getAttribute("aria-expanded") === "false");

const expandedRows = () =>
  toggles().filter((row) => row.getAttribute("aria-expanded") === "true");

const toggleOf = (text: string) =>
  toggles().find((row) => row.textContent?.includes(text));

async function listItems() {
  await screen.findAllByRole("listitem");
  return screen.getAllByRole("listitem");
}

describe("ConversationThread", () => {
  it("notes the internal follow-up that went out with a sent reply", async () => {
    renderThread([
      inbound("msg-1", "When will INV-1 be paid?"),
      {
        ...sent,
        followUpsSent: [
          {
            kind: "goods_receipt",
            invoice_number: "INV-1",
            waiting_on: "Jane Doe",
            recipients: [{ name: "Jane Doe", email: "jane@example.com" }],
          },
        ],
      },
    ]);

    expect(
      await screen.findByText("Internal follow-up sent to Jane Doe"),
    ).toBeTruthy();
  });

  it("names the group a follow-up went to and lists its members on hover", async () => {
    renderThread([
      inbound("msg-1", "When will INV-1 be paid?"),
      {
        ...sent,
        followUpsSent: [
          {
            kind: "approval",
            invoice_number: "INV-1",
            waiting_on: "VAT Approval Group",
            recipients: [
              { name: "Ann Smith", email: "ann@example.com" },
              { name: "Bob Jones", email: "bob@example.com" },
            ],
          },
        ],
      },
    ]);

    const group = await screen.findByRole("button", {
      name: "VAT Approval Group",
    });
    expect(group.closest("p")?.textContent).toBe(
      "Internal follow-up sent to VAT Approval Group",
    );
    fireEvent.focus(group);
    expect((await screen.findByRole("tooltip")).textContent).toBe(
      "Ann SmithBob Jones",
    );
  });

  it("lists the newest message first and expands only that one", async () => {
    renderThread([inbound("msg-1", "When will INV-1 be paid?"), sent]);
    const [newest, oldest] = await listItems();

    expect(compactRows()).toHaveLength(1);
    expect(oldest?.contains(compactRows()[0] ?? null)).toBe(true);
    expect(compactRows()[0]?.textContent).toContain("When will INV-1 be paid?");
    expect(newest?.textContent).toContain("INV-1 is scheduled for Friday.");
  });

  it("keeps a newer auto-reply compact and expands the message before it", async () => {
    renderThread([
      sent,
      {
        id: "auto-1",
        from: "rita@acme.test",
        receivedAt: "2026-09-22T09:00:00Z",
        body: "I am out of the office until Monday.",
        autoReply: true,
      },
    ]);
    const [newest, oldest] = await listItems();

    expect(compactRows()).toHaveLength(1);
    expect(newest?.contains(compactRows()[0] ?? null)).toBe(true);
    expect(compactRows()[0]?.textContent).toContain("Auto-reply");
    expect(oldest?.textContent).toContain("INV-1 is scheduled for Friday.");
  });

  it("marks a sent reply that was not delivered, compact or expanded", async () => {
    renderThread([
      { ...sent, notDelivered: true },
      { ...sent, id: "sent-2", notDelivered: true },
    ]);
    const [newest, oldest] = await listItems();

    expect(expandedRows()).toHaveLength(1);
    expect(newest?.textContent).toContain("Not delivered");
    expect(oldest?.textContent).toContain("Not delivered");
  });

  it("shows the subject in the header of an expanded and of a compact message", async () => {
    renderThread([
      {
        ...inbound("msg-1", "When will INV-1 be paid?"),
        subject: "INV-1 status",
      },
      { ...sent, subject: "Re: INV-1 status" },
    ]);
    const [newest, oldest] = await listItems();

    expect(expandedRows()[0]?.textContent).toContain("Re: INV-1 status");
    expect(newest?.contains(expandedRows()[0] ?? null)).toBe(true);
    expect(oldest?.contains(compactRows()[0] ?? null)).toBe(true);
    expect(compactRows()[0]?.textContent).toContain(
      "INV-1 statusWhen will INV-1 be paid?",
    );
  });

  it("marks only a compact message whose action waits for review", async () => {
    renderThread([
      {
        ...inbound("msg-1", "Please change our bank account."),
        pending: "change",
      },
      { ...inbound("msg-2", "And when is INV-2 paid?"), pending: "reply" },
    ]);
    await listItems();

    expect(compactRows()[0]?.textContent).toContain("Change to review");
    expect(screen.queryByText("Reply to review")).toBeNull();
  });

  it("marks a message whose main action is done, compact or expanded", async () => {
    renderThread([
      inbound("msg-1", "When will INV-1 be paid?", { actionDone: true }),
      inbound("msg-2", "And when is INV-2 paid?"),
      inbound("msg-3", "And INV-3?", { actionDone: true }),
    ]);
    const [newest, middle, oldest] = await listItems();

    expect(newest?.textContent).toContain("Done");
    expect(middle?.textContent).not.toContain("Done");
    expect(oldest?.textContent).toContain("Done");
  });

  it("offers no way to solve a single message", async () => {
    renderThread([inbound("msg-1", "When will INV-1 be paid?")]);
    await listItems();

    expect(screen.queryByRole("button", { name: "Mark as solved" })).toBeNull();
  });

  it("expands a compact message with its analysis, and collapses it again", async () => {
    renderThread([inbound("msg-1", "When will INV-1 be paid?"), sent]);
    await listItems();

    fireEvent.click(expandedRows()[0] ?? document.body);
    fireEvent.click(toggleOf("When will INV-1 be paid?") ?? document.body);

    expect(await screen.findByText("Agent analysis")).toBeTruthy();

    fireEvent.click(expandedRows()[0] ?? document.body);

    expect(compactRows()).toHaveLength(2);
    expect(screen.queryByText("Agent analysis")).toBeNull();
  });

  it("shows the exception of an older message above its body once it is expanded", async () => {
    renderThread([
      inbound("msg-1", "Please change our bank account.", {
        exception: "SenderNotVerified",
      }),
      inbound("msg-2", "And when is INV-2 paid?"),
    ]);
    await listItems();

    expect(toggleOf("Please change our bank account.")?.textContent).toContain(
      "Sender not verified",
    );
    expect(screen.queryByRole("alert")).toBeNull();

    fireEvent.click(
      toggleOf("Please change our bank account.") ?? document.body,
    );

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Sender not verified");
    expect(
      alert.compareDocumentPosition(
        screen.getByText("Please change our bank account.", {
          selector: "p",
        }),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps the previous latest message open when a new one arrives", async () => {
    const earlier = [inbound("msg-1", "When will INV-1 be paid?")];
    const { rerender } = renderThread(earlier);
    await listItems();

    rerender(thread([...earlier, inbound("msg-2", "And INV-2?")]));

    expect(toggles()).toHaveLength(2);
    expect(compactRows()).toHaveLength(0);
  });

  it("keeps an auto-reply that arrives later collapsed", async () => {
    const earlier = [inbound("msg-1", "When will INV-1 be paid?")];
    const { rerender } = renderThread(earlier);
    await listItems();

    rerender(
      thread([
        ...earlier,
        {
          id: "auto-1",
          from: "rita@acme.test",
          receivedAt: "2026-09-22T09:00:00Z",
          body: "I am out of the office until Monday.",
          autoReply: true,
        },
      ]),
    );

    expect(compactRows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("I am out of the office until Monday."),
    ]);
  });

  it("keeps a message the reviewer collapsed closed when a new one arrives", async () => {
    const earlier = [
      inbound("msg-1", "When will INV-1 be paid?"),
      inbound("msg-2", "And INV-2?"),
    ];
    const { rerender } = renderThread(earlier);
    await listItems();
    fireEvent.click(expandedRows()[0] ?? document.body);

    rerender(thread([...earlier, inbound("msg-3", "And INV-3?")]));

    expect(compactRows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("And INV-2?"),
      expect.stringContaining("When will INV-1 be paid?"),
    ]);
  });

  it("offers no collapse for a single message", async () => {
    renderThread([inbound("msg-1", "When will INV-1 be paid?")]);
    await listItems();

    expect(toggles()).toHaveLength(0);
  });
});
