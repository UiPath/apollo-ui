import { describe, expect, it } from "vitest";
import { foundRecords } from "./found-records";
import { t } from "./test-solution";

const acme = {
  invoice_numbers: [],
  unmatched_invoice_numbers: [],
  supplier_id: "42",
  supplier_name: "Acme BV",
};

describe("foundRecords", () => {
  it("links the matched supplier to its host page", () => {
    expect(
      foundRecords(
        acme,
        t,
        ({ kind, id }) => `https://erp.test/${kind}s/${id}`,
      ),
    ).toEqual([
      {
        kind: "supplier",
        label: "Supplier",
        value: "Acme BV (42)",
        id: "42",
        href: "https://erp.test/suppliers/42",
      },
    ]);
  });

  it("lists the supplier unlinked when the host has no page for it", () => {
    expect(foundRecords(acme, t, () => "")).toEqual([
      {
        kind: "supplier",
        label: "Supplier",
        value: "Acme BV (42)",
        id: "42",
      },
    ]);
  });

  it("lists the supplier unlinked when the host gives no record URLs", () => {
    expect(foundRecords(acme, t)).toEqual([
      {
        kind: "supplier",
        label: "Supplier",
        value: "Acme BV (42)",
        id: "42",
      },
    ]);
  });

  it("asks for no page of a supplier without an id", () => {
    const urls: string[] = [];

    const [record] = foundRecords({ ...acme, supplier_id: "" }, t, ({ id }) => {
      urls.push(id);
      return `https://erp.test/suppliers/${id}`;
    });

    expect(record).toEqual({
      kind: "supplier",
      label: "Supplier",
      value: "Acme BV",
    });
    expect(urls).toEqual([]);
  });
});
