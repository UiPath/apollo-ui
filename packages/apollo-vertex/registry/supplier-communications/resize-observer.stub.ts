import { vi } from "vitest";

/** jsdom has no ResizeObserver, which the Radix tooltip and select need. */
export function stubResizeObserver(): void {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
}
