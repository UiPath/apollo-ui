import { act, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  type SupplierChangeDecision,
  useReviewSupplierChange,
} from "./use-review-supplier-change";
import {
  FOLDER_KEY,
  recordWrites,
  renderHookWithProviders,
} from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const decide = (
  decision: SupplierChangeDecision,
  replaced: string | null = null,
) => {
  const { result } = renderHookWithProviders(() => useReviewSupplierChange());
  act(() => {
    result.current.mutate({ id: "req-1", decision, replaced });
  });
};

const decisionUpdate = (fields: Record<string, unknown>) => ({
  entity: "CommunicationChangeRequests",
  recordId: "req-1",
  folderKey: FOLDER_KEY,
  fields,
});

describe("useReviewSupplierChange", () => {
  it.each([
    ["Approved", 1, "Change approved. The source system is being updated."],
    ["Rejected", 3, "Change rejected."],
  ] as const)("writes %s as its choiceset number with a single-record update", async (decision, statusId, toast) => {
    const writes = recordWrites();

    decide(decision);

    expect(await screen.findByText(toast)).toBeTruthy();
    expect(writes).toEqual([decisionUpdate({ Status: statusId })]);
  });

  it("sends the replaced account in the same update as the decision", async () => {
    const writes = recordWrites();
    const replaced = '{"id":"NL91","account_format_code":"IBAN"}';

    decide("Approved", replaced);

    expect(await screen.findByText(/Change approved/u)).toBeTruthy();
    expect(writes).toEqual([
      decisionUpdate({ Status: 1, ReplacedValue: replaced }),
    ]);
  });

  it("reports a decision that could not be saved", async () => {
    recordWrites({ status: 500 });

    decide("Approved");

    expect(
      await screen.findByText("The decision could not be saved. Try again."),
    ).toBeTruthy();
    expect(screen.queryByText(/Change approved/u)).toBeNull();
  });
});
