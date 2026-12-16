import { cleanup, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import type { ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { VERTEX_NAMESPACE } from "@/lib/vertex-translation";
import en from "../../locales/en.json";
import { MessageThreadHeader } from "./message-thread";

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    lng: "en",
    resources: { en: { [VERTEX_NAMESPACE]: en } },
  });
});

afterEach(cleanup);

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
});
