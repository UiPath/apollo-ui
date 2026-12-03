"use client";

import type { CommunicationFoundRecord } from "./config";
import { useSupplierCommunicationsConfig } from "./context";

// The resolvers are hooks, so the host must pass the same ones on every render.

const unchanged = (records: readonly CommunicationFoundRecord[]) => [
  ...records,
];

export function useLinkedRecords(
  records: readonly CommunicationFoundRecord[],
): CommunicationFoundRecord[] {
  const { useLinkedRecords: resolve = unchanged } =
    useSupplierCommunicationsConfig();
  return resolve(records);
}

export function useCaseFacts(
  records: readonly CommunicationFoundRecord[],
): CommunicationFoundRecord[] {
  const { useCaseFacts: resolve = unchanged } =
    useSupplierCommunicationsConfig();
  return resolve(records);
}
