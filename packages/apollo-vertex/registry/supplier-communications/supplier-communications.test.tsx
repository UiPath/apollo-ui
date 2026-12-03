import { createCollection } from "@tanstack/react-db";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SupplierCommunicationsConfig } from "./config";
import {
  SupplierCommunications,
  type SupplierCommunicationsProps,
} from "./supplier-communications";
import {
  renderWithProviders,
  serveRecords,
  servePims,
  t,
  vsCoreMock,
} from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

type Row = Record<string, unknown>;

const conversation = (
  id: string,
  subject: string,
  status: string,
  assignees: string[] = [],
): Row => ({
  Id: id,
  ConversationKey: `thread-${id}`,
  Subject: subject,
  Participants: JSON.stringify(["billing@acme.test"]),
  AssigneeUserIds: JSON.stringify(assignees),
  Status: status,
  LastReceived: "2026-09-20T09:00:00Z",
});

const message = (id: string, conversationId: string): Row => ({
  Id: id,
  RefConversations: conversationId,
  FromEmail: "billing@acme.test",
  Direction: "Inbound",
  Received: "2026-09-20T09:00:00Z",
  MessageBody: "When will INV-1 be paid?",
  Category: "StatusInquiry",
});

const CONVERSATIONS = [
  conversation("conv-open", "Open thread", "Open"),
  conversation("conv-solved", "Solved thread", "Closed"),
];

beforeEach(() => {
  servePims(() => null);
  serveRecords("CommunicationConversations", CONVERSATIONS);
  serveRecords("CommunicationMessages", [
    message("msg-open", "conv-open"),
    message("msg-solved", "conv-solved"),
  ]);
});

const child = (value: unknown, key: string): unknown =>
  typeof value === "object" && value !== null
    ? Object.getOwnPropertyDescriptor(value, key)?.value
    : null;

/** Swaps the conversations in for a collection that loads them once released. */
function serveConversationsLate(rows: readonly Row[]): () => void {
  const { promise, resolve } = Promise.withResolvers<void>();
  const collections = ["api", "collections", "supplierCommunications"].reduce(
    (value: unknown, key) => child(value, key),
    vsCoreMock.useSolution(),
  );
  if (typeof collections !== "object" || collections === null) {
    throw new Error("The test solution has no supplier collections.");
  }
  const late = createCollection<Row, string>({
    id: "CommunicationConversations-late",
    getKey: (row) => String(row["Id"]),
    sync: {
      sync: ({ begin, write, commit, markReady }) => {
        void promise.then(() => {
          begin();
          for (const value of rows) write({ type: "insert", value });
          commit();
          markReady();
        });
      },
    },
    utils: { refetch: () => Promise.resolve() },
  });
  Reflect.set(collections, "CommunicationConversations", late);
  return resolve;
}

type PageProps = Partial<SupplierCommunicationsProps> & {
  initialConversationId?: string;
};

function Page({
  initialConversationId,
  onSelectConversation,
  ...props
}: PageProps) {
  const [selected, setSelected] = useState(initialConversationId ?? null);
  return (
    <SupplierCommunications
      {...props}
      {...(selected == null ? {} : { selectedConversationId: selected })}
      onSelectConversation={(id) => {
        onSelectConversation?.(id);
        setSelected(id);
      }}
    />
  );
}

function renderPage(
  props: PageProps = {},
  config: SupplierCommunicationsConfig = {},
) {
  renderWithProviders(<Page {...props} />, config);
}

const shownSubject = (subject: string) =>
  screen.findByRole("heading", { name: subject });

const allTab = () => screen.getByRole("tab", { name: /All/u });

const searchBox = () =>
  screen.getByRole<HTMLInputElement>("searchbox", {
    name: t("supplier_comms_search"),
  });

const assignedToMeToggle = () =>
  screen.queryByRole("button", { name: "Assigned to me" });

const assignees = (currentUserAssigneeIds: string[]) => () => ({
  members: [],
  currentUserAssigneeIds,
  isLoading: false,
});

describe("SupplierCommunications", () => {
  it("shows the first open conversation by default", async () => {
    renderPage();

    expect(await shownSubject("Open thread")).toBeTruthy();
  });

  it("selects the linked conversation even when it is solved", async () => {
    renderPage({ initialConversationId: "CONV-SOLVED" });

    expect(await shownSubject("Solved thread")).toBeTruthy();
    expect(allTab().getAttribute("aria-selected")).toBe("true");
  });

  it("keeps a search and status chosen while the inbox loads", async () => {
    const release = serveConversationsLate(CONVERSATIONS);
    renderPage();

    fireEvent.change(
      await screen.findByRole("searchbox", {
        name: t("supplier_comms_search"),
      }),
      { target: { value: "Solved" } },
    );
    fireEvent.mouseDown(allTab(), { button: 0 });
    expect(screen.getByText(t("supplier_comms_loading"))).toBeTruthy();
    release();

    expect(await shownSubject("Solved thread")).toBeTruthy();
    expect(searchBox().value).toBe("Solved");
    expect(allTab().getAttribute("aria-selected")).toBe("true");
  });

  it("reports the selected conversation", async () => {
    const onSelectConversation = vi.fn();
    renderPage({ initialConversationId: "conv-open", onSelectConversation });
    await shownSubject("Open thread");

    fireEvent.click(
      await screen.findByRole("button", { name: /Solved thread/u }),
    );

    expect(await shownSubject("Solved thread")).toBeTruthy();
    expect(onSelectConversation).toHaveBeenCalledWith("conv-solved");
  });

  it("shows every status for a conversation the host links to later", async () => {
    const { rerender } = renderWithProviders(
      <SupplierCommunications onSelectConversation={vi.fn()} />,
    );
    await shownSubject("Open thread");

    rerender(
      <SupplierCommunications
        selectedConversationId="conv-solved"
        onSelectConversation={vi.fn()}
      />,
    );

    expect(await shownSubject("Solved thread")).toBeTruthy();
    expect(allTab().getAttribute("aria-selected")).toBe("true");
  });

  it("keeps the status filter when the reviewer picks a conversation", async () => {
    renderPage();
    await shownSubject("Open thread");

    fireEvent.click(
      await screen.findByRole("button", { name: /Open thread/u }),
    );

    expect(await shownSubject("Open thread")).toBeTruthy();
    expect(allTab().getAttribute("aria-selected")).toBe("false");
  });

  it("tracks the conversation the reviewer opens", async () => {
    const track = vi.fn();
    renderPage({ initialConversationId: "conv-open" }, { track });
    await shownSubject("Open thread");

    fireEvent.click(
      await screen.findByRole("button", { name: /Solved thread/u }),
    );

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith(
        "SupplierCommunications.ConversationOpened",
        {
          ConversationId: "conv-solved",
        },
      ),
    );
  });

  it("tracks a refresh", async () => {
    const track = vi.fn();
    renderPage({}, { track });
    await shownSubject("Open thread");

    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));

    await waitFor(() =>
      expect(track).toHaveBeenCalledWith(
        "SupplierCommunications.Refreshed",
        {},
      ),
    );
  });

  it("opens the settings and links to the management client", async () => {
    const onOpenSettings = vi.fn();
    renderPage(
      { onOpenSettings },
      { managementClientUrl: "https://manage.test/comms" },
    );
    await shownSubject("Open thread");

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));

    expect(onOpenSettings).toHaveBeenCalledOnce();
    expect(
      screen
        .getByRole("link", { name: "Manage supplier communications" })
        .getAttribute("href"),
    ).toBe("https://manage.test/comms");
  });

  describe("assigned to me", () => {
    it("starts off when the filter is off", async () => {
      renderPage(
        { assignedToMe: false, onAssignedToMeChange: vi.fn() },
        { useAssignees: assignees(["me"]) },
      );
      await shownSubject("Open thread");

      expect(assignedToMeToggle()?.getAttribute("aria-pressed")).toBe("false");
    });

    it("turns the filter on through the host", async () => {
      const onAssignedToMeChange = vi.fn();
      renderPage(
        { assignedToMe: false, onAssignedToMeChange },
        { useAssignees: assignees(["me"]) },
      );
      await shownSubject("Open thread");

      const toggle = assignedToMeToggle();
      if (toggle) fireEvent.click(toggle);

      expect(onAssignedToMeChange).toHaveBeenCalledWith(true);
    });

    it("shows only the conversations assigned to the user or their teams", async () => {
      serveRecords("CommunicationConversations", [
        conversation("conv-mine", "My thread", "Open", ["ME"]),
        conversation("conv-team", "Team thread", "Open", ["team-1"]),
        conversation("conv-other", "Other thread", "Open", ["someone"]),
      ]);
      serveRecords("CommunicationMessages", [
        message("msg-mine", "conv-mine"),
        message("msg-team", "conv-team"),
        message("msg-other", "conv-other"),
      ]);
      renderPage(
        { assignedToMe: true, onAssignedToMeChange: vi.fn() },
        { useAssignees: assignees(["me", "team-1"]) },
      );

      expect(
        await screen.findByRole("button", { name: /My thread/u }),
      ).toBeTruthy();
      expect(screen.getByRole("button", { name: /Team thread/u })).toBeTruthy();
      expect(
        screen.queryByRole("button", { name: /Other thread/u }),
      ).toBeNull();
      expect(assignedToMeToggle()?.getAttribute("aria-pressed")).toBe("true");
    });

    it("has no toggle without assignees in the config", async () => {
      renderPage({ assignedToMe: true, onAssignedToMeChange: vi.fn() });

      expect(await shownSubject("Open thread")).toBeTruthy();
      expect(assignedToMeToggle()).toBeNull();
    });
  });
});
