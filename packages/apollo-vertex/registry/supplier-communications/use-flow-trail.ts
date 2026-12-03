"use client";

import { useQueries } from "@tanstack/react-query";
import { useSolution } from "@uipath/vs-core";
import { useVertexTranslation } from "@/lib/vertex-translation";
import {
  ExecutionsResponseSchema,
  IncidentsResponseSchema,
  isDeletedInstance,
  RunOutputsResponseSchema,
} from "./execution-history";
import { failedSendOf, type FlowRunData, flowTrailOf } from "./flow-trail";
import type { SendFailure } from "./reply-metadata";
import type { AuditEntry, FlowInstance } from "./supplier-conversations";

// PIMS sends no change notifications, and the Flow moves on only after the
// Data Fabric update the inbox already shows, so a running instance is polled.
const RUNNING_REFRESH_MS = 20_000;
const FINISHED_STATUSES = new Set([
  "Completed",
  "Faulted",
  "Canceled",
  "Cancelled",
]);

interface FlowInstanceData extends FlowRunData {
  finished: boolean;
}

type SolutionSdk = ReturnType<typeof useSolution>["api"]["sdk"]["core"];

interface Pims {
  instancesUrl: string;
  fetch: (
    url: string,
    folderKey: string,
    signal: AbortSignal,
  ) => Promise<Response>;
}

function pimsOf(sdk: SolutionSdk): Pims {
  const { baseUrl, orgName, tenantName } = sdk.config;
  return {
    instancesUrl: `${baseUrl}/${orgName}/${tenantName}/pims_/api/v1/instances`,
    fetch: (url, folderKey, signal) =>
      fetch(url, {
        headers: {
          // vs-core refreshes this token before each of its own Data Fabric calls.
          Authorization: `Bearer ${sdk.getToken() ?? ""}`,
          "x-uipath-folderkey": folderKey,
        },
        signal: AbortSignal.any([
          signal,
          AbortSignal.timeout(RUNNING_REFRESH_MS),
        ]),
      }),
  };
}

// A missing part fails the instance, so its message keeps its stored entries instead of a trail with steps left out.
async function fetchPart<T>(
  pims: Pims,
  url: string,
  folderKey: string,
  signal: AbortSignal,
  schema: { parse: (body: unknown) => T },
): Promise<T> {
  const response = await pims.fetch(url, folderKey, signal);
  if (!response.ok) throw new Error(`Failed to fetch ${url}`);
  return schema.parse(await response.json());
}

/** `null` once PIMS has deleted the instance after its retention period. */
async function fetchFlowInstance(
  pims: Pims,
  { instanceId, folderKey }: FlowInstance,
  signal: AbortSignal,
): Promise<FlowInstanceData | null> {
  const base = `${pims.instancesUrl}/${encodeURIComponent(instanceId)}`;
  const executions = await pims.fetch(
    `${base}/element-executions`,
    folderKey,
    signal,
  );
  if (await isDeletedInstance(executions)) return null;
  if (!executions.ok) throw new Error("Failed to fetch element executions");
  const parsed = ExecutionsResponseSchema.parse(await executions.json());

  const [variables, incidents] = await Promise.all([
    fetchPart(
      pims,
      `${base}/variables`,
      folderKey,
      signal,
      RunOutputsResponseSchema,
    ),
    fetchPart(
      pims,
      `${base}/incidents`,
      folderKey,
      signal,
      IncidentsResponseSchema,
    ),
  ]);

  return {
    finished: FINISHED_STATUSES.has(parsed.status ?? ""),
    runs: (parsed.elementExecutions ?? []).flatMap((element) =>
      (element.elementRuns ?? []).map((run) => ({
        elementId: element.elementId,
        runId: run.elementRunId,
        status: run.status,
        startedAt: run.startedTimeUtc,
        completedAt: run.completedTimeUtc ?? null,
      })),
    ),
    outputs: new Map(
      variables.elements.map((e) => [e.elementRunId, e.outputs ?? {}]),
    ),
    errors: new Map(
      incidents.flatMap((i) =>
        i.elementRunId && i.errorMessage
          ? [[i.elementRunId, i.errorMessage] as const]
          : [],
      ),
    ),
  };
}

/**
 * The trail of each of the conversation's Flow instances, keyed by the inbound
 * message it handled. A message is missing while its instance loads, until it
 * ran a step, when PIMS fails, or once PIMS deleted the instance.
 */
function flowInstanceQuery(pims: Pims, instance: FlowInstance) {
  return {
    queryKey: ["flowInstance", instance.folderKey, instance.instanceId],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      fetchFlowInstance(pims, instance, signal),
    // `null` is a deleted instance; no data yet, as after a failed read, keeps polling.
    refetchInterval: (query: { state: { data?: FlowInstanceData | null } }) =>
      query.state.data === null || query.state.data?.finished === true
        ? false
        : RUNNING_REFRESH_MS,
  };
}

export function useFlowTrail(
  instances: readonly FlowInstance[],
): ReadonlyMap<string, AuditEntry[]> {
  const { t } = useVertexTranslation();
  const pims = pimsOf(useSolution().api.sdk.core);
  const results = useQueries({
    queries: instances.map((instance) => flowInstanceQuery(pims, instance)),
  });

  return new Map(
    instances.flatMap((instance, i) => {
      const data = results[i]?.data;
      const trail = data ? flowTrailOf(data, instance, t) : [];
      return trail.length > 0 ? [[instance.messageId, trail]] : [];
    }),
  );
}

/** A send that failed; only a Flow instance that still runs can send the reply again. */
export interface FailedSend extends SendFailure {
  resendable: boolean;
}

/** The failed send the send function could not record on a reply last updated at `updatedAt`. */
export function useFailedSend(
  instance: FlowInstance | undefined,
  updatedAt: string,
): FailedSend | null {
  const pims = pimsOf(useSolution().api.sdk.core);
  const [result] = useQueries({
    queries: (instance ? [instance] : []).map((i) =>
      flowInstanceQuery(pims, i),
    ),
  });
  const data = result?.data;
  const failure = data ? failedSendOf(data, updatedAt) : null;
  return data && failure ? { ...failure, resendable: !data.finished } : null;
}
