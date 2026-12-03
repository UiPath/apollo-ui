import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useSupplierCommunicationCollection } from "./use-supplier-communication-collection";

const solution = vi.hoisted(() => ({
  current: null as unknown,
}));

vi.mock("@uipath/vs-core", () => ({
  useSolution: () => solution.current,
}));

describe("useSupplierCommunicationCollection", () => {
  it("gives the collection of the entity", () => {
    const messages = { utils: { refetch: vi.fn() } };
    solution.current = {
      api: {
        collections: {
          supplierCommunications: { CommunicationMessages: messages },
        },
      },
    };

    const { result } = renderHook(() =>
      useSupplierCommunicationCollection("CommunicationMessages"),
    );

    expect(result.current).toBe(messages);
  });

  it("throws when the app did not register the entity", () => {
    solution.current = {
      api: { collections: { supplierCommunications: {} } },
    };
    vi.spyOn(console, "error").mockImplementation(() => null);

    expect(() =>
      renderHook(() =>
        useSupplierCommunicationCollection("CommunicationSettings"),
      ),
    ).toThrow(
      'Supplier Communications collection "CommunicationSettings" is unavailable.',
    );
    vi.restoreAllMocks();
  });

  it("throws outside a SolutionProvider", () => {
    solution.current = null;
    vi.spyOn(console, "error").mockImplementation(() => null);

    expect(() =>
      renderHook(() =>
        useSupplierCommunicationCollection("CommunicationMessages"),
      ),
    ).toThrow(
      "useSupplierCommunicationCollection must be used within a SolutionProvider.",
    );
    vi.restoreAllMocks();
  });
});
