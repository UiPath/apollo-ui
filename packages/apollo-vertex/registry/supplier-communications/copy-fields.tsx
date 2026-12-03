"use client";

import { type ReactNode, useState } from "react";
import type { TFunction } from "react-i18next";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { type AddressField, addressesOf, addressField } from "./address-field";
import { AddressInput } from "./address-input";
import type { ReplyCopies } from "./supplier-conversations";

type CopyKey = keyof ReplyCopies;

const fieldsOf = (copies: ReplyCopies) => ({
  cc: addressField(copies.cc),
  bcc: addressField(copies.bcc),
});

/** The Cc and Bcc the reviewer edits, starting from `initial`. */
export function useCopiesField(initial: ReplyCopies) {
  const { t } = useVertexTranslation();
  const [fields, setFields] = useState(() => fieldsOf(initial));
  const cc = addressesOf(fields.cc);
  const bcc = addressesOf(fields.bcc);
  const valid = cc != null && bcc != null;
  return {
    fields,
    set: (key: CopyKey, field: AddressField) => {
      setFields((current) => ({ ...current, [key]: field }));
    },
    /** The addresses entered, or `initial` while one of them is not an e-mail address. */
    copies: valid ? { cc, bcc } : initial,
    invalidReason: valid ? null : t("supplier_comms_copies_invalid"),
    reset: (copies: ReplyCopies) => setFields(fieldsOf(copies)),
  };
}

type CopiesField = ReturnType<typeof useCopiesField>;

type Row = readonly [string, ReactNode];

/** For `Fields` with address inputs: each label on the first line of its input, and room between the inputs. */
export const ADDRESS_FIELDS_CLASS =
  "gap-y-2 [&>dd]:flex [&>dd]:min-h-9 [&>dd]:items-center [&>dt]:leading-9";

/** The Cc and Bcc rows of a reply's address fields: inputs while the reply can change, else the addresses it has. */
export function copyRows(
  copies: CopiesField,
  editable: boolean,
  t: TFunction,
): Row[] {
  const rows = [
    ["cc", t("supplier_comms_cc_label")],
    ["bcc", t("supplier_comms_bcc_label")],
  ] as const;
  return rows.flatMap(([key, label]): Row[] => {
    const field = copies.fields[key];
    if (!editable && field.addresses.length === 0) return [];
    return [
      [
        label,
        <AddressInput
          key={key}
          label={label}
          value={field}
          {...(editable
            ? { onChange: (next: AddressField) => copies.set(key, next) }
            : {})}
        />,
      ],
    ];
  });
}
