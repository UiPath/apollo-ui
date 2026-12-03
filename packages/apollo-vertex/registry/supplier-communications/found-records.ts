import type { TFunction } from "react-i18next";
import type {
  CommunicationFoundRecord,
  SupplierCommunicationsConfig,
} from "./config";

interface FoundMetadata {
  invoice_numbers: string[];
  unmatched_invoice_numbers: string[];
  supplier_id: string;
  supplier_name: string;
}

export function recordHref(
  recordUrl: SupplierCommunicationsConfig["recordUrl"],
  kind: string,
  id: string,
): string | undefined {
  if (id === "" || recordUrl == null) return;
  const url = recordUrl({ kind, id });
  if (url === "") return;
  return url;
}

// An invoice the classifier could not match carries a note, so a resolver skips it.
export function foundRecords(
  meta: FoundMetadata,
  t: TFunction,
  recordUrl?: SupplierCommunicationsConfig["recordUrl"],
): CommunicationFoundRecord[] {
  const invoice = t("supplier_comms_found_invoice");
  const rows: CommunicationFoundRecord[] = [
    ...meta.invoice_numbers.map((n) => ({
      kind: "invoice",
      label: invoice,
      value: n,
    })),
    ...meta.unmatched_invoice_numbers.map((n) => ({
      kind: "invoice",
      label: invoice,
      value: n,
      note: t("supplier_comms_found_not_found"),
    })),
  ];
  if (meta.supplier_name !== "") {
    const supplier =
      meta.supplier_id === ""
        ? meta.supplier_name
        : `${meta.supplier_name} (${meta.supplier_id})`;
    rows.push({
      kind: "supplier",
      label: t("supplier_comms_found_supplier"),
      value: supplier,
      ...(meta.supplier_id === "" ? {} : { id: meta.supplier_id }),
      href: recordHref(recordUrl, "supplier", meta.supplier_id),
    });
  }
  return rows;
}
