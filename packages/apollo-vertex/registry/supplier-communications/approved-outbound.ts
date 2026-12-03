import {
  CommunicationMessageDirection,
  CommunicationMessageStatus,
} from "./types";
import type { EntityRecords } from "./use-entity-records";

/** Records an outbound message the reviewer wrote and approves it, so the Flow sends it. */
export async function recordApprovedOutbound(
  records: EntityRecords,
  fields: Record<string, unknown>,
): Promise<void> {
  const row = await records.insert({
    ...fields,
    FromEmail: "",
    Direction: CommunicationMessageDirection.Outbound,
    Status: CommunicationMessageStatus.Draft,
  });
  // Recorded as a draft first: only an update raises the event the Flow waits on.
  await records.update(row.Id, { Status: CommunicationMessageStatus.Approved });
}
