import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { CircleCheck } from "lucide-react";
import { I18nextProvider } from "react-i18next";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { VERTEX_NAMESPACE } from "@/lib/vertex-translation";
import en from "../../locales/en.json";
import { MessageThread, type MessageThreadMessage } from "./message-thread";

const i18n = createInstance();

beforeAll(async () => {
  await i18n.init({
    lng: "en",
    resources: { en: { [VERTEX_NAMESPACE]: en } },
  });
});

afterEach(cleanup);

const QUESTION_BODY = "When will INV-1 be paid?";

const messages: MessageThreadMessage[] = [
  {
    id: "1",
    sender: "Maya Patel",
    sentAt: "2026-09-20T09:00:00Z",
    body: QUESTION_BODY,
    badges: [
      { label: "Done", status: "success", icon: CircleCheck },
      { label: "Auto-reply" },
      { label: "Reply to review", status: "warning", collapsedOnly: true },
    ],
  },
  {
    id: "2",
    sender: "Leo Martins",
    sentAt: "2026-09-21T09:00:00Z",
    body: "INV-1 is scheduled for Friday.",
  },
];

describe("MessageThread badges", () => {
  it("shows badges in both states, and a collapsed-only badge on the collapsed row", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <MessageThread messages={messages} />
      </I18nextProvider>,
    );
    const header = screen
      .getAllByRole("button")
      .find((button) => button.textContent.includes(QUESTION_BODY));
    if (header == null) throw new Error("No toggle for the question");

    expect(header.textContent).toContain("Done");
    expect(header.textContent).toContain("Auto-reply");
    expect(header.textContent).toContain("Reply to review");
    expect(header.querySelector(".lucide-circle-check")).not.toBeNull();

    fireEvent.click(header);

    expect(header.textContent).toContain("Done");
    expect(header.textContent).toContain("Auto-reply");
    expect(header.textContent).not.toContain("Reply to review");
  });
});
