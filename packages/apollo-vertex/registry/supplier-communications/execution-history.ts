import { z } from "zod";
import { catchError } from "./catch-error";

const ElementRunSchema = z.object({
  elementRunId: z.string(),
  status: z.string(),
  startedTimeUtc: z.string(),
  completedTimeUtc: z.string().nullable().optional(),
});

const ElementExecutionSchema = z.object({
  elementId: z.string(),
  status: z.string(),
  startedTimeUtc: z.string(),
  completedTimeUtc: z.string().nullable().optional(),
  parentElementId: z.string().nullable().optional(),
  elementRuns: z.array(ElementRunSchema).optional(),
});

export const ExecutionsResponseSchema = z.object({
  traceId: z.string().optional(),
  status: z.string().optional(),
  elementExecutions: z.array(ElementExecutionSchema).optional(),
});

export const RunOutputsResponseSchema = z.object({
  elements: z.array(
    z.object({
      elementRunId: z.string(),
      outputs: z.record(z.string(), z.unknown()).nullish(),
    }),
  ),
});

// One incident per failed element run, keyed by elementRunId.
const IncidentSchema = z.object({
  elementRunId: z.string().nullable().optional(),
  errorCode: z.string().nullable().optional(),
  errorMessage: z.string().nullable().optional(),
  errorDetails: z.string().nullable().optional(),
  incidentStatus: z.string().nullable().optional(),
});

export const IncidentsResponseSchema = z.array(IncidentSchema);

const PimsProblemSchema = z.object({ type: z.string() });

const PIMS_INSTANCE_NOT_FOUND = "PIMS-105011";

/** PIMS deletes an instance after its retention period, and then answers with this problem. */
export async function isDeletedInstance(response: Response): Promise<boolean> {
  if (response.status !== 404) return false;
  const [error, body] = await catchError(response.json() as Promise<unknown>);
  const problem = PimsProblemSchema.safeParse(error ? null : body);
  return problem.success && problem.data.type === PIMS_INSTANCE_NOT_FOUND;
}
