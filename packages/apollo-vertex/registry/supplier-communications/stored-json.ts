import { z } from "zod";

import { catchError } from "./catch-error";

export function parseStoredJson<T>(
  raw: string | null | undefined,
  schema: z.ZodType<T>,
): T | null {
  if (raw == null || raw.trim() === "") return null;

  const [error, parsed] = catchError((): unknown => JSON.parse(raw));
  if (error) return null;

  const result = schema.safeParse(parsed);
  return result.success ? result.data : null;
}

/** A stored JSON array of strings, such as a message's addresses; empty when it is missing or invalid. */
export function parseStringList(raw: string | null | undefined): string[] {
  return parseStoredJson(raw, z.array(z.string())) ?? [];
}

export function optional<T>(value: T | null | undefined): T | undefined {
  if (value == null) return;
  return value;
}

export function firstNonEmpty(
  ...values: Array<string | null | undefined>
): string {
  return values.find((v) => v != null && v !== "") ?? "";
}

export function joinedAddresses(
  raw: string | null | undefined,
): string | undefined {
  const addresses = parseStringList(raw);
  if (addresses.length === 0) return;
  return addresses.join(", ");
}
