import { cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  SupplierCommunicationsConfig,
  TrackSupplierCommunicationsEvent,
} from "./config";
import {
  SupplierCommunicationsProvider,
  useSupplierCommunicationsConfig,
  useSupplierCommunicationsContext,
} from "./context";

afterEach(cleanup);

function withConfig(config?: SupplierCommunicationsConfig) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <SupplierCommunicationsProvider config={config}>
        {children}
      </SupplierCommunicationsProvider>
    );
  };
}

describe("SupplierCommunicationsProvider", () => {
  it("gives the host config to the hooks", () => {
    const config: SupplierCommunicationsConfig = {
      managementClientUrl: "https://example.test/management",
      recordUrl: ({ kind, id }) => `https://example.test/${kind}/${id}`,
    };

    const { result } = renderHook(() => useSupplierCommunicationsConfig(), {
      wrapper: withConfig(config),
    });

    expect(result.current).toBe(config);
    expect(result.current.recordUrl?.({ kind: "supplier", id: "42" })).toBe(
      "https://example.test/supplier/42",
    );
  });

  it("gives an empty config when the host passes none", () => {
    const { result } = renderHook(() => useSupplierCommunicationsContext(), {
      wrapper: withConfig(),
    });

    expect(result.current.config).toEqual({});
  });

  it("keeps the context value while the config is the same", () => {
    const config: SupplierCommunicationsConfig = {};
    const { result, rerender } = renderHook(
      () => useSupplierCommunicationsContext(),
      { wrapper: withConfig(config) },
    );
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });

  it("calls the host track with the event and its payload", () => {
    const track = vi.fn();
    const { result } = renderHook(() => useSupplierCommunicationsConfig(), {
      wrapper: withConfig({ track: track as TrackSupplierCommunicationsEvent }),
    });

    result.current.track?.("SupplierCommunications.ChangeReviewed", {
      Decision: "Approved",
    });

    expect(track).toHaveBeenCalledWith(
      "SupplierCommunications.ChangeReviewed",
      { Decision: "Approved" },
    );
  });
});

describe("useSupplierCommunicationsContext", () => {
  it("throws outside a SupplierCommunicationsProvider", () => {
    vi.spyOn(console, "error").mockImplementation(() => null);

    expect(() => renderHook(() => useSupplierCommunicationsContext())).toThrow(
      "useSupplierCommunicationsContext must be used within a SupplierCommunicationsProvider",
    );

    vi.restoreAllMocks();
  });
});
