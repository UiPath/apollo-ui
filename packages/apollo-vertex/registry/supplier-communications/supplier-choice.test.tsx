import { fireEvent, screen, waitFor } from "@testing-library/react";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { SupplierChoice } from "./supplier-choice";
import {
  recordWrites,
  renderWithProviders,
  serveRecord,
} from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const STUBBED = [
  "hasPointerCapture",
  "releasePointerCapture",
  "scrollIntoView",
] as const;
const originals = STUBBED.map((name) =>
  Object.getOwnPropertyDescriptor(Element.prototype, name),
);

beforeAll(() => {
  Object.defineProperties(Element.prototype, {
    hasPointerCapture: { configurable: true, value: () => false },
    releasePointerCapture: { configurable: true, value: () => null },
    scrollIntoView: { configurable: true, value: () => null },
  });
});

afterAll(() => {
  STUBBED.forEach((name, i) => {
    const original = originals[i];
    if (original) {
      Object.defineProperty(Element.prototype, name, original);
      return;
    }
    Reflect.deleteProperty(Element.prototype, name);
  });
});

beforeEach(() => {
  serveRecord("CommunicationMessages", { Id: "msg-1", WorkflowMetadata: "{}" });
});

const choice = {
  matchCount: 2,
  candidates: [
    { id: "1", name: "Acme BV", senderVerified: true },
    { id: "2", name: "Acme GmbH", senderVerified: false },
  ],
};

const applyButton = () =>
  screen.getByRole("button", { name: "Use this supplier" });

const supplierSelect = () =>
  screen.getByRole("combobox", { name: "Choose the supplier" });

async function tooltipOf(button: HTMLElement) {
  fireEvent.focus(button.parentElement ?? button);
  return (await screen.findByRole("tooltip")).textContent;
}

function renderChoice(matchCount = choice.matchCount) {
  renderWithProviders(
    <SupplierChoice
      conversationId="conv-1"
      messageId="msg-1"
      choice={{ ...choice, matchCount }}
    />,
  );
}

async function pick(supplier: RegExp) {
  renderChoice();
  fireEvent.keyDown(supplierSelect(), { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: supplier }));
}

describe("SupplierChoice", () => {
  it("needs a supplier picked before it can be used", async () => {
    renderChoice();

    expect(applyButton().hasAttribute("disabled")).toBe(true);
    expect(await tooltipOf(applyButton())).toBe(
      "Choose a supplier from the list first.",
    );
  });

  it("says whether the sender belongs to the picked supplier", async () => {
    await pick(/Acme GmbH/u);

    expect(
      screen.getByText("The sender's domain doesn't match this supplier."),
    ).toBeTruthy();
  });

  it("sets the picked candidate as the thread's supplier", async () => {
    const writes = recordWrites();
    await pick(/Acme BV/u);

    fireEvent.click(applyButton());

    await waitFor(() =>
      expect(writes).toMatchObject([
        {
          recordId: "msg-1",
          fields: {
            WorkflowMetadata: JSON.stringify({
              supplier_id: "1",
              supplier_name: "Acme BV",
              match_confidence: "exact",
            }),
            Exception: null,
          },
        },
      ]),
    );
  });

  it("says when the lookup matched more suppliers than it lists", () => {
    renderChoice(23);

    expect(
      screen.getByText(
        "Showing 2 of 23 matching suppliers. If the right one isn't listed, check the source system.",
      ),
    ).toBeTruthy();
  });

  it("lists every match without a note when none were left out", () => {
    renderChoice();

    expect(screen.queryByText(/matching suppliers/u)).toBeNull();
  });

  it("disables the choice while a selection is saving", async () => {
    recordWrites({ pending: true });
    await pick(/Acme BV/u);

    fireEvent.click(applyButton());

    await waitFor(() =>
      expect(supplierSelect().hasAttribute("disabled")).toBe(true),
    );
    expect(applyButton().hasAttribute("disabled")).toBe(true);
    expect(await tooltipOf(applyButton())).toBe("Setting the supplier…");
  });
});
