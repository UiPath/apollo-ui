"use client";

import type { Collection } from "@tanstack/react-db";
import { useSolution } from "@uipath/vs-core";
import { ENTITY } from "./constants";
import type {
  CommunicationChangeRequest,
  CommunicationChangeRequestItem,
  CommunicationConversation,
  CommunicationMessage,
  CommunicationSetting,
} from "./types";

type SupplierCommunicationRow = {
  [ENTITY.conversations]: CommunicationConversation;
  [ENTITY.messages]: CommunicationMessage;
  [ENTITY.changeRequests]: CommunicationChangeRequest;
  [ENTITY.changeRequestItems]: CommunicationChangeRequestItem;
  [ENTITY.settings]: CommunicationSetting;
};

export type SupplierCommunicationEntity = keyof SupplierCommunicationRow;

// vs-core creates these as query collections, which carry `utils.refetch()`.
export type SupplierCommunicationCollection<T extends object> = Collection<
  T,
  string,
  { refetch: () => Promise<void> }
>;

// vs-core types `supplierCommunications` from the app's registered entities, which this
// package cannot see, hence the assertion.
function getSupplierCommunicationCollection<
  K extends SupplierCommunicationEntity,
>(
  solution: ReturnType<typeof useSolution>,
  entity: K,
): SupplierCommunicationCollection<SupplierCommunicationRow[K]> | undefined {
  const collections: Record<string, unknown> =
    solution.api.collections.supplierCommunications;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return collections[entity] as
    | SupplierCommunicationCollection<SupplierCommunicationRow[K]>
    | undefined;
}

export function useSupplierCommunicationCollection<
  K extends SupplierCommunicationEntity,
>(entity: K): SupplierCommunicationCollection<SupplierCommunicationRow[K]> {
  const solution = useSolution();
  if (!solution) {
    throw new Error(
      "useSupplierCommunicationCollection must be used within a SolutionProvider.",
    );
  }
  const collection = getSupplierCommunicationCollection(solution, entity);
  if (!collection) {
    throw new Error(
      `Supplier Communications collection "${entity}" is unavailable.`,
    );
  }
  return collection;
}
