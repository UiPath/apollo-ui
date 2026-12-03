import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RefreshButton } from "./refresh-button";
import { renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);

describe("RefreshButton", () => {
  it("reports a failed refresh and can refresh again", async () => {
    const onRefresh = vi.fn(() => Promise.reject(new Error("offline")));
    renderWithProviders(<RefreshButton onRefresh={onRefresh} />);

    fireEvent.click(await screen.findByRole("button", { name: "Refresh" }));

    expect(
      await screen.findByText(
        "The conversations could not be refreshed. Try again.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Refresh" }).hasAttribute("disabled"),
    ).toBe(false);
  });
});
