import type {
  ConversationStatus,
  SupplierConversation,
} from "./supplier-conversations";

// Identity and Data Fabric return the same id in different letter case.
export const sameId = (
  a: string | null | undefined,
  b: string | null | undefined,
) => a != null && a.toLowerCase() === b?.toLowerCase();

/** The conversations assigned to the signed-in user or to one of their teams. */
export function filterAssignedTo(
  conversations: SupplierConversation[],
  assigneeIds: readonly string[],
): SupplierConversation[] {
  return conversations.filter((c) =>
    (c.assigneeIds ?? []).some((id) =>
      assigneeIds.some((mine) => sameId(mine, id)),
    ),
  );
}

export function searchConversations(
  conversations: SupplierConversation[],
  query: string,
): SupplierConversation[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return conversations;
  return conversations.filter((c) =>
    [
      c.supplier,
      c.sender,
      c.subject,
      c.message,
      ...c.messages.map((m) => m.body),
    ].some((text) => text?.toLowerCase().includes(needle)),
  );
}

export type StatusFilter = "all" | ConversationStatus;

const STATUS_FILTERS: readonly StatusFilter[] = ["all", "Open", "Closed"];

export function isStatusFilter(value: string): value is StatusFilter {
  return (STATUS_FILTERS as readonly string[]).includes(value);
}

export function filterByStatus(
  conversations: SupplierConversation[],
  status: StatusFilter,
): SupplierConversation[] {
  if (status === "all") return conversations;
  return conversations.filter((c) => c.status === status);
}

export function countByStatus(
  conversations: SupplierConversation[],
): Record<StatusFilter, number> {
  return {
    all: conversations.length,
    Open: filterByStatus(conversations, "Open").length,
    Closed: filterByStatus(conversations, "Closed").length,
  };
}
