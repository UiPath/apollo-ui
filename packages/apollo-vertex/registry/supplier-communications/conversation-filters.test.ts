import { describe, expect, it } from "vitest";

import {
  countByStatus,
  filterAssignedTo,
  filterByStatus,
  sameId,
  searchConversations,
} from "./conversation-filters";
import type { SupplierConversation } from "./supplier-conversations";

function conversation(
  id: string,
  status: SupplierConversation["status"],
): SupplierConversation {
  return {
    id,
    messageId: `${id}-msg`,
    supplier: "Acme",
    receivedAt: "2026-09-20T09:00:00Z",
    wf: "Other",
    subject: "Newsletter",
    status,
    resolution: "Open",
    audit: [],
    flowInstances: [],
    messages: [],
  };
}

const conversations = [
  conversation("open", "Open"),
  conversation("closed", "Closed"),
];

describe("filterByStatus", () => {
  it("lists every conversation under all", () => {
    expect(filterByStatus(conversations, "all").map((c) => c.id)).toEqual([
      "open",
      "closed",
    ]);
  });

  it("lists only closed conversations under closed", () => {
    expect(filterByStatus(conversations, "Closed").map((c) => c.id)).toEqual([
      "closed",
    ]);
  });

  it("counts only the conversations each tab lists", () => {
    expect(countByStatus(conversations)).toEqual({
      all: 2,
      Open: 1,
      Closed: 1,
    });
  });
});

describe("filterAssignedTo", () => {
  const assigned = [
    { ...conversation("mine", "Open"), assigneeIds: ["other", "ME-ID"] },
    { ...conversation("theirs", "Open"), assigneeIds: ["other"] },
    conversation("nobody", "Open"),
  ];

  it("lists only the conversations assigned to the signed-in member", () => {
    expect(filterAssignedTo(assigned, ["me-id"]).map((c) => c.id)).toEqual([
      "mine",
    ]);
  });

  it("also lists the conversations of the member's teams", () => {
    const withTeam = [
      ...assigned,
      { ...conversation("team", "Open"), assigneeIds: ["TEAM-1"] },
    ];
    expect(
      filterAssignedTo(withTeam, ["me-id", "team-1"]).map((c) => c.id),
    ).toEqual(["mine", "team"]);
  });

  it("lists nothing while the signed-in member is unknown", () => {
    expect(filterAssignedTo(assigned, [])).toEqual([]);
  });
});

describe("sameId", () => {
  it("matches ids that differ only in letter case", () => {
    expect(sameId("ME-ID", "me-id")).toBe(true);
    expect(sameId("me-id", "other")).toBe(false);
  });

  it("matches no missing id", () => {
    expect(sameId(null, null)).toBe(false);
    expect(sameId("me-id", null)).toBe(false);
  });
});

describe("searchConversations", () => {
  const searchable = [
    { ...conversation("supplier", "Open"), supplier: "Globex" },
    { ...conversation("subject", "Open"), subject: "Bank details update" },
    {
      ...conversation("body", "Open"),
      messages: [
        {
          id: "m1",
          from: "Acme",
          receivedAt: "2026-09-20T09:00:00Z",
          body: "Where is payment for INV-4411?",
        },
      ],
    },
  ];

  const ids = (query: string) =>
    searchConversations(searchable, query).map((c) => c.id);

  it("lists every conversation for an empty query", () => {
    expect(ids("  ")).toEqual(["supplier", "subject", "body"]);
  });

  it("matches the supplier, the subject and the thread's messages, ignoring case", () => {
    expect(ids("globex")).toEqual(["supplier"]);
    expect(ids("BANK")).toEqual(["subject"]);
    expect(ids("inv-4411")).toEqual(["body"]);
  });
});
