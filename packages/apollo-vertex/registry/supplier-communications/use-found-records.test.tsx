import { describe, expect, it } from "vitest";
import type { CommunicationFoundRecord } from "./config";
import { renderHookWithProviders } from "./test-solution";
import { useCaseFacts, useLinkedRecords } from "./use-found-records";

const records: CommunicationFoundRecord[] = [
  { kind: "invoice", label: "Invoice", value: "INV-1" },
];

describe("useLinkedRecords", () => {
  it("keeps the found records when the host has no resolver", () => {
    const { result } = renderHookWithProviders(() => useLinkedRecords(records));

    expect(result.current).toEqual(records);
  });

  it("links the found records with the host's resolver", () => {
    const { result } = renderHookWithProviders(
      () => useLinkedRecords(records),
      {
        useLinkedRecords: (found) =>
          found.map((record) => ({
            ...record,
            id: "invoice-1",
            href: "https://erp.test/invoices/invoice-1",
          })),
      },
    );

    expect(result.current).toEqual([
      {
        kind: "invoice",
        label: "Invoice",
        value: "INV-1",
        id: "invoice-1",
        href: "https://erp.test/invoices/invoice-1",
      },
    ]);
  });
});

describe("useCaseFacts", () => {
  it("keeps the records when the host has no resolver", () => {
    const { result } = renderHookWithProviders(() => useCaseFacts(records));

    expect(result.current).toEqual(records);
  });

  it("adds the quick facts with the host's resolver", () => {
    const { result } = renderHookWithProviders(() => useCaseFacts(records), {
      useCaseFacts: (found) =>
        found.map((record) => ({
          ...record,
          facts: [{ label: "Due date", value: "Oct 1, 2026" }],
        })),
    });

    expect(result.current[0]?.facts).toEqual([
      { label: "Due date", value: "Oct 1, 2026" },
    ]);
  });
});
