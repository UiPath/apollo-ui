import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Sidebar, SidebarProvider, SidebarTrigger } from "./sidebar";

afterEach(cleanup);

beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: () => false,
    }) satisfies MediaQueryList;
});

function renderSidebar() {
  const { container, getByRole } = render(
    <SidebarProvider>
      <Sidebar collapsible="offcanvas" />
      <SidebarTrigger />
    </SidebarProvider>,
  );
  const sidebar = container.querySelector<HTMLElement>('[data-slot="sidebar"]');
  if (!sidebar) throw new Error("sidebar not rendered");
  return { sidebar, trigger: getByRole("button") };
}

function pressShortcut() {
  fireEvent.keyDown(window, { key: "b", metaKey: true });
}

describe("Sidebar toggle source", () => {
  it("marks a keyboard shortcut toggle so it applies without motion", () => {
    const { sidebar } = renderSidebar();

    pressShortcut();

    expect(sidebar.dataset.state).toBe("collapsed");
    expect(sidebar.dataset.toggleSource).toBe("shortcut");
  });

  it("keeps the animated transition for a trigger click", () => {
    const { sidebar, trigger } = renderSidebar();

    fireEvent.click(trigger);

    expect(sidebar.dataset.state).toBe("collapsed");
    expect(sidebar.dataset.toggleSource).toBe("");
  });

  it("animates again when a trigger click follows a shortcut", () => {
    const { sidebar, trigger } = renderSidebar();

    pressShortcut();
    fireEvent.click(trigger);

    expect(sidebar.dataset.state).toBe("expanded");
    expect(sidebar.dataset.toggleSource).toBe("");
  });
});
