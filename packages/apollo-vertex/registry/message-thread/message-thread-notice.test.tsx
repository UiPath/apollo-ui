import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { VERTEX_NAMESPACE } from "@/lib/vertex-translation";
import en from "../../locales/en.json";
import {
  MessageThread,
  type MessageThreadMessage,
  type MessageThreadProps,
} from "./message-thread";

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    lng: "en",
    resources: { en: { [VERTEX_NAMESPACE]: en } },
  });
});

afterEach(cleanup);

const QUESTION_BODY = "When will INV-1 be paid?";

const question: MessageThreadMessage = {
  id: "1",
  sender: "Maya Patel",
  sentAt: "2026-09-20T09:00:00Z",
  body: QUESTION_BODY,
};

const answer: MessageThreadMessage = {
  id: "2",
  sender: "Leo Martins",
  sentAt: "2026-09-21T09:00:00Z",
  body: "INV-1 is scheduled for Friday.",
};

function thread(props: MessageThreadProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <MessageThread {...props} />
    </I18nextProvider>
  );
}

function toggleFor(text: string) {
  const toggle = screen
    .getAllByRole("button")
    .find((button) => button.textContent.includes(text));
  if (toggle == null) throw new Error(`No toggle for ${text}`);
  return toggle;
}

describe("MessageThread notices", () => {
  it("shows notice content under the description, above the actions", () => {
    render(
      thread({
        messages: [
          {
            ...question,
            notice: {
              status: "error",
              label: "Supplier not found",
              description: "No supplier matches the sender.",
              content: <select aria-label="Supplier" />,
              actions: [{ label: "Verify sender", onClick: vi.fn() }],
            },
          },
        ],
      }),
    );

    const alert = screen.getByRole("alert");
    const parts = [...alert.querySelectorAll("p, select, button")];
    expect(parts.map((part) => part.textContent || part.ariaLabel)).toEqual([
      "No supplier matches the sender.",
      "Supplier",
      "Verify sender",
    ]);
  });

  it("shows the same error icon on the collapsed badge and the alert", () => {
    render(
      thread({
        messages: [
          {
            ...question,
            notice: { status: "error", label: "Sender not verified" },
          },
          answer,
        ],
      }),
    );
    const header = toggleFor(QUESTION_BODY);
    expect(header.querySelector(".lucide-octagon-x")).not.toBeNull();

    fireEvent.click(header);

    expect(
      screen.getByRole("alert").querySelector(".lucide-octagon-x"),
    ).not.toBeNull();
  });
});
