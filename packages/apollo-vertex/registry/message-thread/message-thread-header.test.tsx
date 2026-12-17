import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { VERTEX_NAMESPACE } from "@/lib/vertex-translation";
import en from "../../locales/en.json";
import {
  MessageThreadHeader,
  type MessageThreadHeaderProps,
} from "./message-thread";

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    lng: "en",
    resources: { en: { [VERTEX_NAMESPACE]: en } },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function stubResizeObserver() {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
}

function inEnglish(ui: ReactNode) {
  return <I18nextProvider i18n={i18n}>{ui}</I18nextProvider>;
}

describe("MessageThreadHeader", () => {
  it("shows the title, badge, meta line and actions", () => {
    render(
      inEnglish(
        <MessageThreadHeader
          title="Invoice status"
          badge={{ label: "Open", status: "info" }}
          meta="2 messages"
          actions={[
            { label: "Mark solved", onClick: vi.fn() },
            { label: "Archive", onClick: vi.fn(), disabled: true },
          ]}
        />,
      ),
    );

    expect(
      screen.getByRole("heading", { name: "Invoice status" }),
    ).toBeTruthy();
    expect(screen.getByText("Open")).toBeTruthy();
    expect(screen.getByText("2 messages")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Mark solved" }).dataset.variant,
    ).toBe("default");
    const archive = screen.getByRole<HTMLButtonElement>("button", {
      name: "Archive",
    });
    expect(archive.dataset.variant).toBe("outline");
    expect(archive.disabled).toBe(true);
  });

  describe("with a kebab menu", () => {
    beforeEach(stubResizeObserver);

    function renderHeader(actions: MessageThreadHeaderProps["actions"]) {
      render(
        inEnglish(
          <MessageThreadHeader title="Invoice status" actions={actions} />,
        ),
      );
    }

    function openMenu(name = "More options") {
      fireEvent.keyDown(screen.getByRole("button", { name }), { key: "Enter" });
    }

    it("keeps the buttons primary and the menu closed", () => {
      renderHeader([
        { kind: "kebab", items: [{ label: "Reply", onClick: vi.fn() }] },
        { label: "Mark solved", onClick: vi.fn() },
        { label: "Archive", onClick: vi.fn() },
      ]);

      expect(
        screen.getByRole("button", { name: "Mark solved" }).dataset.variant,
      ).toBe("default");
      expect(
        screen.getByRole("button", { name: "Archive" }).dataset.variant,
      ).toBe("outline");
      expect(screen.getByRole("button", { name: "More options" })).toBeTruthy();
      expect(screen.queryByRole("menuitem")).toBeNull();
    });

    it("shows the menu items in order and calls the chosen one", () => {
      const assign = vi.fn();
      renderHeader([
        {
          kind: "kebab",
          label: "Thread actions",
          items: [
            { label: "Reply", onClick: vi.fn() },
            {
              label: "Assign to me",
              onClick: assign,
              telemetryName: "supplier_comms_assign",
            },
          ],
        },
      ]);
      openMenu("Thread actions");

      expect(
        screen.getAllByRole("menuitem").map((item) => item.textContent),
      ).toEqual(["Reply", "Assign to me"]);
      const item = screen.getByRole("menuitem", { name: "Assign to me" });
      expect(item.dataset.vsTrack).toBe("supplier_comms_assign");
      fireEvent.click(item);

      expect(assign).toHaveBeenCalledOnce();
    });

    function renderDisabledItem(onClick: () => void, disabledTooltip?: string) {
      renderHeader([
        {
          kind: "kebab",
          items: [
            { label: "Assign to me", onClick, disabled: true, disabledTooltip },
          ],
        },
      ]);
      openMenu();
      return screen.getByRole("menuitem", { name: "Assign to me" });
    }

    it("shows the reason of a disabled item in a tooltip on keyboard focus", async () => {
      const assign = vi.fn();
      const item = renderDisabledItem(assign, "Only buyers can take a thread.");
      expect(item.getAttribute("aria-disabled")).toBe("true");

      fireEvent.focus(item);
      const tooltip = await screen.findByRole("tooltip");
      expect(tooltip.textContent).toBe("Only buyers can take a thread.");
      expect(item.getAttribute("aria-describedby")).toBe(tooltip.id);

      fireEvent.keyDown(item, { key: "Enter" });
      fireEvent.click(item);
      expect(assign).not.toHaveBeenCalled();
      expect(screen.getByRole("menuitem", { name: "Assign to me" })).toBe(item);
    });

    it("shows the reason of a disabled item in a tooltip on hover", async () => {
      const item = renderDisabledItem(
        vi.fn(),
        "Only buyers can take a thread.",
      );

      fireEvent.pointerMove(item, { pointerType: "mouse" });

      expect((await screen.findByRole("tooltip")).textContent).toBe(
        "Only buyers can take a thread.",
      );
    });

    it("keeps a disabled item without a reason out of reach", () => {
      const item = renderDisabledItem(vi.fn());

      expect(item.dataset.disabled).toBe("");
      fireEvent.focus(item);
      expect(screen.queryByRole("tooltip")).toBeNull();
    });
  });
});
