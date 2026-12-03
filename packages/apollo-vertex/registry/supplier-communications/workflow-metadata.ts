/* oxlint-disable unicorn/prefer-top-level-await -- zod's .catch() sets a fallback value; it is no promise chain. */
import { z } from "zod";

const MATCH_CONFIDENCES = ["exact", "ambiguous", "none"] as const;

/** The classifier's reading of an inbound message, as stored in its WorkflowMetadata. */
export const workflowMetadataSchema = z.object({
  request: z.string().catch(""),
  match_confidence: z.enum(MATCH_CONFIDENCES).catch("none"),
  invoice_numbers: z.array(z.string()).catch([]),
  unmatched_invoice_numbers: z.array(z.string()).catch([]),
  supplier_id: z.string().catch(""),
  supplier_name: z.string().catch(""),
  supplier_candidates: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        sender_verified: z.boolean(),
      }),
    )
    .catch([]),
  supplier_candidate_count: z.number().int().min(0).catch(0),
  /** A reviewer asked the Flow to look up the supplier again; the Flow drops it once it has. */
  recheck_supplier: z.boolean().catch(false),
});

export type WorkflowMetadata = z.infer<typeof workflowMetadataSchema>;

export function withMetadataFields(
  rawMetadata: unknown,
  fields: Record<string, unknown>,
): string {
  const metadata = z
    .record(z.string(), z.unknown())
    .parse(JSON.parse(String(rawMetadata)));
  return JSON.stringify({ ...metadata, ...fields });
}
