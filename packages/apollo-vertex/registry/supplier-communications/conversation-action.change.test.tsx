import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConversationAction } from "./conversation-action";
import { turn } from "./conversation.fixtures";
import type {
  ConversationTurn,
  SupplierChange,
} from "./supplier-conversations";
import {
  type DataFabricWrite,
  recordWrites,
  renderWithProviders,
} from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

function renderAction(c: ConversationTurn) {
  return renderWithProviders(<ConversationAction conversation={c} />);
}

async function savedDecision(writes: DataFabricWrite[]) {
  await waitFor(() => expect(writes).toHaveLength(1));
  return writes[0];
}

const button = (name: string) => screen.getByRole("button", { name });
const isDisabled = (name: string) => button(name).hasAttribute("disabled");

const change: SupplierChange = {
  id: "req-1",
  status: "PendingReview",
  fields: [
    {
      itemId: "item-1",
      label: "Bank account",
      current: "NL91ABNA0417164300",
      proposed: "DE89370400440532013000",
      candidates: [],
    },
  ],
  unreadable: false,
};
const vendorChange = (
  overrides: Partial<SupplierChange> = {},
): ConversationTurn => ({
  ...turn,
  wf: "VendorMasterChange",
  steps: [{ state: "current", title: "Approval", sub: "" }],
  change: { ...change, ...overrides },
});

const onFile = (id: string) => ({
  label: id,
  value: `{"id":"${id}","account_format_code":"IBAN"}`,
});
const other = onFile("GB29NWBK60161331926819");
const candidates = [onFile("NL91ABNA0417164300"), other];
const withCandidates = (overrides: Partial<SupplierChange> = {}) =>
  vendorChange({
    fields: change.fields.map((field) => ({ ...field, candidates })),
    ...overrides,
  });

describe("ConversationAction for a vendor master change", () => {
  it("shows the current and proposed values", async () => {
    renderAction(vendorChange());

    expect(await screen.findByText("NL91ABNA0417164300")).toBeTruthy();
    expect(screen.getByText("DE89370400440532013000")).toBeTruthy();
  });

  it.each([
    ["Approve", "Approved", 1],
    ["Reject", "Rejected", 3],
  ])("records %s as %s", async (name, _, statusId) => {
    const writes = recordWrites();
    renderAction(vendorChange());

    fireEvent.click(await screen.findByRole("button", { name }));

    expect(await savedDecision(writes)).toMatchObject({
      entity: "CommunicationChangeRequests",
      recordId: "req-1",
      fields: { Status: statusId },
    });
  });

  it("asks which account on file the new one replaces before approving", async () => {
    const writes = recordWrites();
    renderAction(withCandidates());
    await screen.findByRole("button", { name: "Approve" });
    expect(isDisabled("Approve")).toBe(true);

    fireEvent.click(screen.getByRole("radio", { name: other.label }));
    fireEvent.click(button("Approve"));

    expect(await savedDecision(writes)).toMatchObject({
      recordId: "req-1",
      fields: { Status: 1, ReplacedValue: other.value },
    });
  });

  it("approves with the account already saved as the one replaced", async () => {
    const writes = recordWrites();
    renderAction(withCandidates({ replaced: other.value }));

    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));

    expect(await savedDecision(writes)).toMatchObject({
      recordId: "req-1",
      fields: { Status: 1, ReplacedValue: other.value },
    });
  });

  it("asks again which account is replaced when a newer request arrives", async () => {
    const { rerender } = renderAction(withCandidates());
    fireEvent.click(await screen.findByRole("radio", { name: other.label }));
    expect(isDisabled("Approve")).toBe(false);

    rerender(
      <ConversationAction conversation={withCandidates({ id: "req-2" })} />,
    );

    expect(isDisabled("Approve")).toBe(true);
  });

  it("can only be rejected when a proposed value cannot be read", async () => {
    renderAction(vendorChange({ unreadable: true }));

    expect(
      await screen.findByText(/A proposed value cannot be read/u),
    ).toBeTruthy();
    expect(isDisabled("Approve")).toBe(true);
    expect(isDisabled("Reject")).toBe(false);
  });

  it("can only be rejected while the sender is not verified", async () => {
    renderAction({ ...vendorChange(), exception: "SenderNotVerified" });

    const approve = await screen.findByRole("button", { name: "Approve" });
    expect(approve.hasAttribute("disabled")).toBe(true);
    if (approve.parentElement) fireEvent.focus(approve.parentElement);
    expect((await screen.findByRole("tooltip")).textContent).toBe(
      "Verify the sender before you approve this change.",
    );
    expect(isDisabled("Reject")).toBe(false);
  });

  it("takes no decision once the request is decided", async () => {
    renderAction(vendorChange({ status: "Applied" }));

    await screen.findByRole("button", { name: "Approve" });
    expect(isDisabled("Approve")).toBe(true);
    expect(isDisabled("Reject")).toBe(true);
  });

  it("shows no pending notes once a request is decided", async () => {
    renderAction(
      vendorChange({ status: "Failed", fields: [], unreadable: true }),
    );

    await screen.findByRole("button", { name: "Approve" });
    expect(
      screen.queryByText("The proposed change is still being recorded."),
    ).toBeNull();
    expect(screen.queryByText(/A proposed value cannot be read/u)).toBeNull();
  });

  it("says the change is still being recorded before its items arrive", async () => {
    renderAction(vendorChange({ fields: [] }));

    expect(
      await screen.findByText("The proposed change is still being recorded."),
    ).toBeTruthy();
    expect(screen.queryByText(/A proposed value cannot be read/u)).toBeNull();
    expect(isDisabled("Approve")).toBe(true);
    expect(isDisabled("Reject")).toBe(true);
  });
});
