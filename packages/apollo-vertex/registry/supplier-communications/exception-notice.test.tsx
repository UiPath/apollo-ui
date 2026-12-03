import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { inbound } from "./conversation.fixtures";
import { ConversationThread } from "./conversation-thread";
import type { ConversationTurn } from "./supplier-conversations";
import { renderWithProviders } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const base: Partial<ConversationTurn> = {
  supplier: "rita@acme.example",
  wf: "VendorMasterChange",
  subject: "Updated bank details",
};

const supplierChoice = {
  matchCount: 1,
  candidates: [{ id: "1", name: "Acme BV", senderVerified: true }],
};

function renderAlert(overrides: Partial<ConversationTurn>) {
  renderWithProviders(
    <ConversationThread
      messages={[
        inbound("msg-1", "Please update our bank details.", {
          ...base,
          ...overrides,
        }),
      ]}
    />,
  );
  return screen.findByRole("alert");
}

const supplierPicker = (alert: HTMLElement) =>
  within(alert).queryByRole("combobox", { name: "Choose the supplier" });

const verifySenderButton = (alert: HTMLElement) =>
  within(alert).queryByRole("button", { name: "Verify sender" });

const forwardButton = (alert: HTMLElement) =>
  within(alert).queryByRole("button", { name: "Forward to procurement" });

describe("Exception notice", () => {
  it("offers the supplier choice inside an ambiguous-supplier alert", async () => {
    const alert = await renderAlert({
      exception: "SupplierAmbiguous",
      supplierChoice,
    });

    expect(supplierPicker(alert)).toBeTruthy();
  });

  it("offers no supplier choice without candidates", async () => {
    const alert = await renderAlert({ exception: "SupplierAmbiguous" });

    expect(alert.textContent).toContain("Supplier ambiguous");
    expect(alert.textContent).toContain(
      "Several suppliers match this message and none is a clear match.",
    );
    expect(supplierPicker(alert)).toBeNull();
    expect(
      screen.queryByRole("combobox", { name: "Choose the supplier" }),
    ).toBeNull();
  });

  it("offers sender verification inside an unverified-sender alert", async () => {
    const alert = await renderAlert({ exception: "SenderNotVerified" });

    expect(alert.textContent).toContain("Sender not verified");
    expect(alert.textContent).toContain(
      "Verify the sender before you approve a reply.",
    );
    expect(verifySenderButton(alert)).toBeTruthy();
    expect(supplierPicker(alert)).toBeNull();
  });

  it("offers to forward a supplier-not-found message to procurement", async () => {
    const alert = await renderAlert({
      exception: "SupplierNotFound",
      supplierChoice,
    });

    expect(alert.textContent).toContain("Supplier not found");
    expect(alert.textContent).toContain(
      "The supplier couldn't be identified in the source system",
    );
    expect(forwardButton(alert)).toBeTruthy();
    expect(supplierPicker(alert)).toBeNull();
    expect(verifySenderButton(alert)).toBeNull();
  });

  it("offers no second forward once the message is forwarded", async () => {
    const alert = await renderAlert({
      exception: "SupplierNotFound",
      forwarded: true,
    });

    expect(forwardButton(alert)).toBeNull();
    expect(
      within(alert).getByRole("button", { name: "Check supplier again" }),
    ).toBeTruthy();
  });

  it("shows that the supplier is being checked again", async () => {
    const alert = await renderAlert({
      exception: "SupplierNotFound",
      supplierRechecking: true,
    });

    expect(
      within(alert).getByRole("button", { name: /Checking supplier…/u }),
    ).toBeTruthy();
  });
});
