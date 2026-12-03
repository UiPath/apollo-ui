/**
 * Renaming an event breaks the host's telemetry queries. Extend this with an
 * `interface`, not an intersection, so a generic tracker can index `Map[K]`.
 */
export interface SupplierCommunicationsEventMap {
  "SupplierCommunications.Refreshed": Record<string, never>;
  "SupplierCommunications.ConversationOpened": { ConversationId: string };
  "SupplierCommunications.ReplyApproved": { ConversationId: string };
  "SupplierCommunications.ReplySaved": { ConversationId: string };
  "SupplierCommunications.ReplyTemplatesSaved": Record<string, never>;
  "SupplierCommunications.ApprovalReminderSaved": Record<string, never>;
  "SupplierCommunications.RedraftRequested": { ConversationId: string };
  "SupplierCommunications.SupplierSelected": { ConversationId: string };
  "SupplierCommunications.SupplierRechecked": { ConversationId: string };
  "SupplierCommunications.SenderVerified": { ConversationId: string };
  "SupplierCommunications.ConversationSolved": { ConversationId: string };
  "SupplierCommunications.ManualReplySent": { ConversationId: string };
  "SupplierCommunications.ForwardedToProcurement": { MessageId: string };
  "SupplierCommunications.ChangeReviewed": {
    Decision: "Approved" | "Rejected";
  };
}

export type SupplierCommunicationsEventName =
  keyof SupplierCommunicationsEventMap;

type UnionToIntersection<U> = (
  U extends unknown
    ? (arg: U) => void
    : never
) extends (arg: infer I) => void
  ? I
  : never;

// An intersection of per-event signatures, so a generic host tracker assigns without a cast.
export type TrackSupplierCommunicationsEvent = UnionToIntersection<
  {
    [K in SupplierCommunicationsEventName]: (
      event: K,
      properties: SupplierCommunicationsEventMap[K],
    ) => void;
  }[SupplierCommunicationsEventName]
>;

export interface CommunicationCaseFact {
  label: string;
  value: string;
}

export interface CommunicationFoundRecord {
  /** Host-defined, such as `invoice` or `supplier`. */
  kind: string;
  label: string;
  value: string;
  /** Why the record has no link. */
  note?: string;
  /** Set by `useLinkedRecords`. */
  id?: string;
  href?: string;
  facts?: CommunicationCaseFact[];
}

export interface CommunicationRecordRef {
  kind: string;
  id: string;
}

export interface CommunicationAssignee {
  id: string;
  name: string;
  email: string;
}

export interface CommunicationAssignees {
  members: readonly CommunicationAssignee[];
  /** The signed-in user's own id and the ids of their teams. */
  currentUserAssigneeIds: readonly string[];
  isLoading: boolean;
}

// The `use*` resolvers are hooks and may suspend.
export interface SupplierCommunicationsConfig {
  track?: TrackSupplierCommunicationsEvent;
  /** Reads the `id` that `useLinkedRecords` sets. */
  useCaseFacts?: (
    records: readonly CommunicationFoundRecord[],
  ) => CommunicationFoundRecord[];
  /** Can return more records than it gets, such as an invoice's purchase order. */
  useLinkedRecords?: (
    records: readonly CommunicationFoundRecord[],
  ) => CommunicationFoundRecord[];
  useAssignees?: () => CommunicationAssignees;
  recordUrl?: (record: CommunicationRecordRef) => string | undefined;
  managementClientUrl?: string;
  /** The entities' folder, for the single-record writes that raise the events a Flow waits on. */
  folderKey?: string;
}
