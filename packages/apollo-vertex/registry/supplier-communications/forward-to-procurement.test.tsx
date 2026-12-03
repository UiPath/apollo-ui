import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ForwardToProcurement } from "./forward-to-procurement";
import { recordWrites, renderWithProviders, t } from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

function openDialog() {
  renderWithProviders(
    <ForwardToProcurement
      conversationId="conv-1"
      messageId="msg-1"
      subject="Updated details"
    />,
  );
  fireEvent.click(
    screen.getByRole("button", { name: "Forward to procurement" }),
  );
  return screen.findByRole("alertdialog");
}

const confirmButton = (dialog: HTMLElement) =>
  within(dialog).getByRole("button", { name: /Forward to procurement/u });

async function confirmForward() {
  const dialog = await openDialog();
  fireEvent.click(confirmButton(dialog));
  return dialog;
}

describe("ForwardToProcurement", () => {
  it("forwards with the note as the reviewer edited it", async () => {
    const writes = recordWrites();
    const dialog = await openDialog();
    const note = within(dialog).getByLabelText<HTMLTextAreaElement>(
      "Note to procurement",
    );

    expect(note.value).toBe(t("supplier_comms_forward_note_default"));
    fireEvent.change(note, { target: { value: "They onboarded last week." } });
    fireEvent.click(confirmButton(dialog));

    await waitFor(() =>
      expect(writes[0]?.fields).toMatchObject({
        MessageBody: "They onboarded last week.",
      }),
    );
  });

  it("keeps the dialog open with a busy confirm button while it forwards", async () => {
    recordWrites({ pending: true });
    const dialog = await confirmForward();

    await waitFor(() =>
      expect(confirmButton(dialog).hasAttribute("disabled")).toBe(true),
    );
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    expect(within(confirmButton(dialog)).getByRole("status")).toBeTruthy();
    expect(
      within(dialog)
        .getByRole("button", { name: "Cancel" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  it("closes the dialog once the forward is done", async () => {
    recordWrites();
    await confirmForward();

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("keeps the dialog open when the forward fails", async () => {
    recordWrites({ status: 500 });
    await confirmForward();

    expect(
      await screen.findByText("The email could not be forwarded. Try again."),
    ).toBeTruthy();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });

  it("forwards nothing when cancelled", async () => {
    const writes = recordWrites();
    const dialog = await openDialog();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(writes).toEqual([]);
  });
});
