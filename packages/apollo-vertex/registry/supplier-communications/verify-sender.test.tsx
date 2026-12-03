import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { recordWrites, renderWithProviders } from "./test-solution";
import { VerifySender } from "./verify-sender";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

async function openDialog() {
  const writes = recordWrites();
  renderWithProviders(
    <VerifySender
      conversationId="conv-1"
      messageId="msg-1"
      supplier="Acme BV"
      sender="rita@acme.example"
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Verify sender" }));
  return { writes, dialog: await screen.findByRole("alertdialog") };
}

describe("VerifySender", () => {
  it("verifies the sender only once the reviewer confirms", async () => {
    const { writes, dialog } = await openDialog();
    expect(writes).toEqual([]);
    expect(dialog.textContent).toContain("Verify this sender?");

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Verify sender" }),
    );

    await waitFor(() =>
      expect(writes).toMatchObject([
        { recordId: "msg-1", fields: { Exception: null } },
      ]),
    );
  });

  it("shows the supplier and email the reviewer is about to verify", async () => {
    const { dialog } = await openDialog();

    expect(dialog.textContent).toContain("SupplierAcme BV");
    expect(dialog.textContent).toContain("Emailrita@acme.example");
  });

  it("leaves the sender unverified when the reviewer cancels", async () => {
    const { writes } = await openDialog();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(writes).toEqual([]);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
