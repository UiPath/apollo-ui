import { z } from "zod";
import type { ReplyCopies } from "./supplier-conversations";

/** One address field: the addresses that are chips, and the text still being typed after them. */
export interface AddressField {
  addresses: string[];
  draft: string;
}

export const addressField = (addresses: readonly string[]): AddressField => ({
  addresses: [...addresses],
  draft: "",
});

const addressSchema = z.email();

export const isEmailAddress = (address: string) =>
  addressSchema.safeParse(address).success;

const SEPARATOR = /[\s,;]+/u;

const tokensOf = (text: string) =>
  text.split(SEPARATOR).filter((token) => token !== "");

function withAddresses(
  field: AddressField,
  added: readonly string[],
  draft: string,
): AddressField {
  const known = new Set(field.addresses.map((a) => a.toLowerCase()));
  const fresh = added.filter((address) => {
    const key = address.toLowerCase();
    if (known.has(key)) return false;
    known.add(key);
    return true;
  });
  return { addresses: [...field.addresses, ...fresh], draft };
}

/** The field after the reviewer typed or pasted `text`: each address a separator ends becomes a chip. */
export function typeIntoField(field: AddressField, text: string): AddressField {
  const parts = text.split(SEPARATOR);
  const draft = parts.pop() ?? "";
  return withAddresses(
    field,
    parts.filter((part) => part !== ""),
    draft,
  );
}

/** The field with what is still being typed turned into chips, as on Enter or leaving the field. */
export const commitDraft = (field: AddressField): AddressField =>
  withAddresses(field, tokensOf(field.draft), "");

/** Every address in the field, chips and typed text, or null while one is not an e-mail address. */
export function addressesOf(field: AddressField): string[] | null {
  const all = [...field.addresses, ...tokensOf(field.draft)];
  return all.every((address) => isEmailAddress(address)) ? all : null;
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((address, i) => address === b[i]);

export const sameCopies = (a: ReplyCopies, b: ReplyCopies) =>
  sameList(a.cc, b.cc) && sameList(a.bcc, b.bcc);
