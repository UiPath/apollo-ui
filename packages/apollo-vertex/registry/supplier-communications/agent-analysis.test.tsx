import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AgentAnalysis } from "./agent-analysis";
import type {
  CommunicationFoundRecord,
  SupplierCommunicationsConfig,
} from "./config";
import { NO_COPIES, turn as baseTurn } from "./conversation.fixtures";
import type { ConversationTurn } from "./supplier-conversations";
import { renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const SOURCE_SYSTEM = "https://uipath-test.coupahost.com";

const turn: ConversationTurn = {
  ...baseTurn,
  sor: [
    { kind: "invoice", label: "Invoice", value: "INV-1" },
    {
      kind: "invoice",
      label: "Invoice",
      value: "INV-9",
      note: "Not found in our records",
    },
  ],
};

function linkRecords(records: readonly CommunicationFoundRecord[]) {
  return records.flatMap((record): CommunicationFoundRecord[] => {
    if (record.kind !== "invoice" || record.value !== "INV-1") return [record];
    return [
      { ...record, id: "1234", href: `${SOURCE_SYSTEM}/invoices/1234` },
      {
        kind: "purchase-order",
        label: "Purchase order",
        value: "PO-42",
        id: "777",
        href: `${SOURCE_SYSTEM}/order_headers/777`,
      },
    ];
  });
}

function addCaseFacts(records: readonly CommunicationFoundRecord[]) {
  return records.map((record) =>
    record.kind === "invoice" && record.id === "1234"
      ? {
          ...record,
          facts: [
            { label: "Payment terms", value: "Net 30" },
            { label: "Due date", value: "Oct 15, 2026" },
          ],
        }
      : record,
  );
}

const config: SupplierCommunicationsConfig = {
  useLinkedRecords: linkRecords,
  useCaseFacts: addCaseFacts,
};

function valuesOf(label: string) {
  return screen
    .getAllByText(label, { selector: "dt" })
    .map((dt) => dt.nextElementSibling?.textContent);
}

/** Renders once the invoice and its purchase order are linked. */
async function renderAnalysis(conversation: ConversationTurn) {
  renderWithProviders(<AgentAnalysis conversation={conversation} />, config);
  await screen.findByRole("link", { name: "PO-42" });
}

const draftWaitingOn = (
  followUp: NonNullable<
    NonNullable<ConversationTurn["reply"]>["followUps"]
  >[number],
): ConversationTurn => ({
  ...turn,
  reply: {
    id: "draft-1",
    body: "",
    status: "Draft",
    copies: NO_COPIES,
    followUps: [followUp],
  },
});

describe("AgentAnalysis", () => {
  it("says what the supplier asked beside what the agent found", async () => {
    await renderAnalysis({
      ...turn,
      request: "When will invoice INV-1 be paid?",
    });

    expect(valuesOf("Asked")).toEqual(["When will invoice INV-1 be paid?"]);
    expect(valuesOf("Invoice")).toEqual([
      "INV-1",
      "INV-9 · Not found in our records",
    ]);
    expect(valuesOf("Purchase order")).toEqual(["PO-42"]);
  });

  it("shows the invoice's quick facts on hover over its number", async () => {
    await renderAnalysis(turn);

    expect(screen.queryByText("Payment terms", { selector: "dt" })).toBeNull();
    fireEvent.focus(screen.getByRole("link", { name: "INV-1" }));
    expect((await screen.findByRole("tooltip")).textContent).toBe(
      "Payment termsNet 30Due dateOct 15, 2026",
    );
  });

  it("shows found records without an invoice number as the agent found them", async () => {
    renderWithProviders(
      <AgentAnalysis
        conversation={{
          ...turn,
          sor: [
            {
              kind: "invoice",
              label: "Invoice",
              value: "INV-9",
              note: "Not found in our records",
            },
          ],
        }}
      />,
      config,
    );

    await screen.findByText("Agent analysis");
    expect(valuesOf("Invoice")).toEqual(["INV-9 · Not found in our records"]);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("leaves out the request when the classifier recorded none", async () => {
    await renderAnalysis(turn);

    expect(screen.queryByText("Asked", { selector: "dt" })).toBeNull();
  });

  it("opens a matched invoice in the source system from its number, and nothing else from its row", async () => {
    await renderAnalysis(turn);

    const invoice = screen.getByRole("link", { name: "INV-1" });
    expect(invoice.getAttribute("href")).toBe(`${SOURCE_SYSTEM}/invoices/1234`);
    expect(invoice.getAttribute("target")).toBe("_blank");
    expect(invoice.closest("dd")?.querySelectorAll("a")).toHaveLength(1);
    expect(screen.queryByRole("link", { name: /INV-9/u })).toBeNull();
  });

  it("opens the invoice's purchase order in the source system", async () => {
    await renderAnalysis(turn);

    const order = screen.getByRole("link", { name: "PO-42" });
    expect(order.getAttribute("href")).toBe(
      `${SOURCE_SYSTEM}/order_headers/777`,
    );
    expect(order.getAttribute("target")).toBe("_blank");
  });

  it("says who the invoice waits on, from the draft's follow-ups", async () => {
    await renderAnalysis(
      draftWaitingOn({
        kind: "goods_receipt",
        invoice_number: "INV-1",
        waiting_on: "Jane Doe",
        recipients: [{ name: "Jane Doe", email: "jane@example.com" }],
      }),
    );

    expect(valuesOf("Waiting on")).toEqual(["Goods receipt · Jane Doe"]);
  });

  it("names the approval group the invoice waits on and lists its members on hover", async () => {
    await renderAnalysis(
      draftWaitingOn({
        kind: "approval",
        invoice_number: "INV-1",
        waiting_on: "VAT Approval Group",
        recipients: [
          { name: "Ann Smith", email: "ann@example.com" },
          { name: "Bob Jones", email: "bob@example.com" },
        ],
      }),
    );

    expect(valuesOf("Waiting on")).toEqual(["Approval · VAT Approval Group"]);
    fireEvent.focus(screen.getByRole("button", { name: "VAT Approval Group" }));
    expect((await screen.findByRole("tooltip")).textContent).toBe(
      "Ann SmithBob Jones",
    );
  });
});
