import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { Action } from "@/lib/action";
import { ActionButtons } from "./message-thread-actions";

beforeAll(() => {
  // jsdom has no ResizeObserver, and the tooltip measures its trigger
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
});

afterEach(cleanup);

function renderActions(actions: Action[]) {
  render(<ActionButtons actions={actions} className="" />);
}

const DISABLED_REASON = "Reply to the supplier first.";

describe("ActionButtons", () => {
  it("makes the first action primary when no action sets a variant", () => {
    renderActions([
      { label: "Mark solved", onClick: vi.fn() },
      { label: "Archive", onClick: vi.fn() },
    ]);

    expect(
      screen.getByRole("button", { name: "Mark solved" }).dataset.variant,
    ).toBe("default");
    expect(
      screen.getByRole("button", { name: "Archive" }).dataset.variant,
    ).toBe("outline");
  });

  it("renders actions in order with the variant each one sets", () => {
    renderActions([
      { label: "Reply", onClick: vi.fn(), variant: "outline" },
      { label: "Mark solved", onClick: vi.fn(), variant: "default" },
    ]);

    const [reply, markSolved] = screen.getAllByRole("button");
    expect(reply?.textContent).toBe("Reply");
    expect(reply?.dataset.variant).toBe("outline");
    expect(markSolved?.textContent).toBe("Mark solved");
    expect(markSolved?.dataset.variant).toBe("default");
  });

  it("keeps a lone outline action as an outline button", () => {
    renderActions([{ label: "Reply", onClick: vi.fn(), variant: "outline" }]);

    expect(screen.getByRole("button", { name: "Reply" }).dataset.variant).toBe(
      "outline",
    );
  });

  it("renders the telemetry name as data-vs-track", () => {
    renderActions([
      {
        label: "Mark solved",
        onClick: vi.fn(),
        telemetryName: "supplier_comms_mark_solved",
      },
      { label: "Reply", onClick: vi.fn() },
    ]);

    expect(
      screen.getByRole("button", { name: "Mark solved" }).dataset.vsTrack,
    ).toBe("supplier_comms_mark_solved");
    expect(
      screen.getByRole("button", { name: "Reply" }).dataset.vsTrack,
    ).toBeUndefined();
  });

  it("shows the disabled reason in a tooltip that keyboard users can reach", async () => {
    renderActions([
      {
        label: "Mark solved",
        onClick: vi.fn(),
        disabled: true,
        disabledTooltip: DISABLED_REASON,
      },
    ]);
    const button = screen.getByRole<HTMLButtonElement>("button", {
      name: "Mark solved",
    });
    expect(button.disabled).toBe(true);
    expect(screen.queryByRole("tooltip")).toBeNull();

    const trigger = button.parentElement;
    if (trigger == null) {
      throw new Error("The disabled button has no trigger");
    }
    expect(trigger.tabIndex).toBe(0);
    fireEvent.focus(trigger);

    expect((await screen.findByRole("tooltip")).textContent).toBe(
      DISABLED_REASON,
    );
  });

  it("renders no tooltip for an empty disabled reason", () => {
    renderActions([
      {
        label: "Mark solved",
        onClick: vi.fn(),
        disabled: true,
        disabledTooltip: "",
      },
    ]);

    const button = screen.getByRole("button", { name: "Mark solved" });
    expect(button.parentElement?.dataset.slot).not.toBe(
      "action-disabled-trigger",
    );
  });

  it("ignores the disabled reason while the action is enabled", () => {
    renderActions([
      {
        label: "Mark solved",
        onClick: vi.fn(),
        disabledTooltip: DISABLED_REASON,
      },
    ]);

    const button = screen.getByRole("button", { name: "Mark solved" });
    expect(button.parentElement?.dataset.slot).not.toBe(
      "action-disabled-trigger",
    );
    fireEvent.focus(button);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
