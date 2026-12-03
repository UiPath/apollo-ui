import { describe, expect, it } from "vitest";

import {
  changeRequestFields,
  toSupplierChange,
} from "./change-request-mapping";
import { BANK, item, withItems } from "./change-request.fixtures";
import { t } from "./test-solution";

describe("toSupplierChange", () => {
  it("shows each item beside what the source system holds", () => {
    expect(toSupplierChange(withItems([BANK]), t)).toEqual({
      id: "req-1",
      status: "PendingReview",
      fields: [
        {
          itemId: "item-bank_account",
          label: "Bank account",
          candidates: [],
          current: "NL91ABNA0417164300 · ABNANL2A",
          proposed: "DE89370400440532013000 · Commerzbank",
        },
      ],
      unreadable: false,
    });
  });

  it("offers the accounts on file as choices only when there is more than one", () => {
    const two = item(
      "bank_account",
      [
        { id: "NL91ABNA0417164300", account_format_code: "IBAN" },
        { id: "GB29NWBK60161331926819", account_format_code: "IBAN" },
      ],
      { id: "DE89370400440532013000", account_format_code: "IBAN" },
    );

    const [single] = toSupplierChange(withItems([BANK]), t).fields;
    const [several] = toSupplierChange(withItems([two]), t).fields;

    expect(single?.candidates).toEqual([]);
    expect(several?.candidates.map((c) => c.label)).toEqual([
      "NL91ABNA0417164300",
      "GB29NWBK60161331926819",
    ]);
    expect(several?.itemId).toBe("item-bank_account");
  });

  it("keeps two accounts whose bank names differ beyond spacing", () => {
    const rows = item(
      "bank_account",
      [
        {
          id: "NL91ABNA0417164300",
          account_format_code: "IBAN",
          name: "ABN AMRO Bank N.V.",
        },
        {
          id: "417164300",
          account_format_code: "BBAN",
          name: "abn amro bank nv",
        },
      ],
      { id: "DE89370400440532013000", account_format_code: "IBAN" },
    );

    const [field] = toSupplierChange(withItems([rows]), t).fields;

    expect(field?.candidates).toHaveLength(2);
  });

  it("counts an IBAN and its domestic number as one account", () => {
    const sameAccount = item(
      "bank_account",
      [
        { id: "NL91ABNA0417164300", account_format_code: "IBAN" },
        { id: "417164300", account_format_code: "BBAN" },
      ],
      { id: "DE89370400440532013000", account_format_code: "IBAN" },
    );
    const twoAccounts = item(
      "bank_account",
      [
        { id: "NL91ABNA0417164300", account_format_code: "IBAN" },
        { id: "12345678", account_format_code: "BBAN" },
      ],
      { id: "DE89370400440532013000", account_format_code: "IBAN" },
    );

    const [one] = toSupplierChange(withItems([sameAccount]), t).fields;
    const [two] = toSupplierChange(withItems([twoAccounts]), t).fields;

    expect(one?.candidates).toEqual([]);
    expect(two?.candidates.map((c) => c.label)).toEqual([
      "NL91ABNA0417164300",
      "12345678",
    ]);
  });

  it("keeps a domestic number whose bank details only the IBAN has", () => {
    const rows = item(
      "bank_account",
      [
        {
          id: "NL91ABNA0417164300",
          account_format_code: "IBAN",
          financial_institution_branch: { id: "ABNANL2A" },
        },
        { id: "4171643", account_format_code: "BBAN" },
      ],
      { id: "DE89370400440532013000", account_format_code: "IBAN" },
    );

    const [field] = toSupplierChange(withItems([rows]), t).fields;

    expect(field?.candidates).toHaveLength(2);
  });

  it("shows every part of a proposed bank account", () => {
    const bank = item("bank_account", [], {
      id: "DE89370400440532013000",
      account_format_code: "IBAN",
      financial_institution_branch: { id: "COBADEFFXXX" },
      name: "Commerzbank",
    });
    expect(toSupplierChange(withItems([bank]), t).fields[0]?.proposed).toBe(
      "DE89370400440532013000 · COBADEFFXXX · Commerzbank",
    );
  });

  it.each([
    ["a value that does not parse", { ...BANK, ProposedValue: "not json" }],
    ["a value of the wrong shape", { ...BANK, ProposedValue: '{"id": 42}' }],
    ["a value that shows nothing", { ...BANK, ProposedValue: "{}" }],
    ["an unknown field", item("iban_override", null, "GB29")],
  ])("blocks a change with %s", (_case, unreadable) => {
    const change = toSupplierChange(withItems([unreadable]), t);
    expect(change.unreadable).toBe(true);
    expect(change.fields.map((field) => field.proposed)).toContain(
      "Cannot be read",
    );
  });

  it("has no fields, but is not unreadable, before its items are recorded", () => {
    const change = toSupplierChange(withItems([]), t);
    expect(change.fields).toEqual([]);
    expect(change.unreadable).toBe(false);
  });

  it("shows the recorded note in the reviewer's language", () => {
    const change = toSupplierChange(
      withItems([BANK], {
        Status: "Failed",
        ResolutionNote: "supplier_comms_change_note_changed_since_review",
      }),
      t,
    );
    expect(change.resolutionNote).toBe(
      "The source system changed the bank account after the review; nothing was written.",
    );
  });

  it("shows a note recorded as text as it is", () => {
    const change = toSupplierChange(
      withItems([BANK], {
        Status: "Failed",
        ResolutionNote: "Coupa refused it.",
      }),
      t,
    );
    expect(change).toMatchObject({
      status: "Failed",
      resolutionNote: "Coupa refused it.",
    });
  });
});

describe("changeRequestFields", () => {
  it("has nothing to show without a change request", () => {
    expect(changeRequestFields([], "msg-1", t)).toEqual({});
  });

  it("shows the latest request and waits for review while it is pending", () => {
    const { change, steps } = changeRequestFields(
      [
        withItems([BANK], {
          Id: "req-new",
          CreateTime: "2026-10-07T10:00:00Z",
        }),
        withItems([BANK], {
          Id: "req-old",
          CreateTime: "2026-10-07T08:00:00Z",
        }),
      ],
      "msg-1",
      t,
    );
    expect(change?.id).toBe("req-new");
    expect(steps?.map((s) => s.state)).toEqual(["done", "current", "pending"]);
  });

  it.each([
    ["Approved", ["done", "done", "current"], "Sending to procurement"],
    [
      "Applied",
      ["done", "done", "current"],
      "Sent to procurement for final approval",
    ],
    [
      "Rejected",
      ["done", "done", "pending"],
      "Not sent, the change was rejected",
    ],
    [
      "Failed",
      ["done", "done", "pending"],
      "Not sent, the source system was not updated",
    ],
  ] as const)("shows a %s request at its step", (status, states, finalSub) => {
    const { steps } = changeRequestFields(
      [withItems([BANK], { Status: status })],
      "msg-1",
      t,
    );
    expect(steps?.map((s) => s.state)).toEqual(states);
    expect(steps?.[2]?.sub).toBe(finalSub);
  });
});
