import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { Home } from "lucide-react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { ShellLayout } from "./shell-layout";
import { ThemeProvider } from "./shell-theme-provider";
import { ShellUserProvider } from "./shell-user-provider";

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

function renderLayout(defaultSidebarOpen?: boolean) {
  const rootRoute = createRootRoute({
    component: () => (
      <ThemeProvider>
        <ShellUserProvider>
          <ShellLayout
            companyName="UiPath"
            productName="Invoices"
            navItems={[{ path: "/", label: "dashboard", icon: Home }]}
            defaultSidebarOpen={defaultSidebarOpen}
          >
            <p>{"app content"}</p>
          </ShellLayout>
        </ShellUserProvider>
      </ThemeProvider>
    ),
  });
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterProvider router={router} />);
}

async function sidebarState() {
  await screen.findByText("app content");
  return document.querySelector<HTMLElement>("[data-slot=sidebar]")?.dataset
    .state;
}

describe("ShellLayout", () => {
  it("opens the sidebar by default", async () => {
    renderLayout();

    expect(await sidebarState()).toBe("expanded");
  });

  it("mounts the sidebar collapsed when defaultSidebarOpen is false", async () => {
    renderLayout(false);

    expect(await sidebarState()).toBe("collapsed");
  });
});
