"use client";

import { Entities } from "@uipath/uipath-typescript/entities";
import { useSolution } from "@uipath/vs-core";
import { catchError } from "./catch-error";
import type { SupplierCommunicationEntity } from "./use-supplier-communication-collection";
import { useSupplierCommunicationCollection } from "./use-supplier-communication-collection";
import { useSupplierCommunicationsConfig } from "./context";

// A choice-set field takes its NumberId here. Unlike a collection update, which goes as a batch,
// a single-record update raises the Data Fabric event a Flow waits on.
export function useEntityRecords(entity: SupplierCommunicationEntity) {
  const solution = useSolution();
  const { folderKey } = useSupplierCommunicationsConfig();
  const collection = useSupplierCommunicationCollection(entity);
  const sdk = new Entities(solution.api.sdk.core);
  const ref = { name: entity };
  const folder = { folderKey };

  // No deadline: a write that timed out may still have landed, and a retry would send twice.
  return {
    get: (id: string) => sdk.getRecordByName(entity, id, folder),
    insert: (fields: Record<string, unknown>) =>
      sdk.insertRecord(ref, fields, folder),
    update: (id: string, fields: Record<string, unknown>) =>
      sdk.updateRecord(ref, id, fields, folder),
    refetch: () => {
      // Polling picks the change up if this refetch fails.
      void catchError(collection.utils.refetch());
    },
  };
}

export type EntityRecords = ReturnType<typeof useEntityRecords>;

export function useMessageRecords(): EntityRecords {
  return useEntityRecords("CommunicationMessages");
}
