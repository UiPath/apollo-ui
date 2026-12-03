import { type FlowRun, flowTrailOf } from "./flow-trail";
import { t } from "./test-solution";

export const at = (minute: number) =>
  new Date(Date.UTC(2026, 10, 13, 9, minute)).toISOString();

export interface RunSpec {
  elementId: string;
  minute: number;
  status?: string;
  outputs?: Record<string, unknown>;
  error?: string;
}

export const reviewer = (Name: string) => ({
  Id: "user-1",
  Name,
  Email: "x@y.test",
});

export const updated = (record: Record<string, unknown>) => ({
  response: record,
});

export function runData(specs: RunSpec[]) {
  const runs: FlowRun[] = specs.map((spec, i) => ({
    elementId: spec.elementId,
    runId: `run-${i}`,
    status: spec.status ?? "Completed",
    startedAt: at(spec.minute),
    completedAt: spec.status === "InProgress" ? null : at(spec.minute),
  }));
  return {
    runs,
    outputs: new Map(specs.map((spec, i) => [`run-${i}`, spec.outputs ?? {}])),
    errors: new Map(
      specs.flatMap((spec, i) =>
        spec.error ? [[`run-${i}`, spec.error]] : [],
      ),
    ),
  };
}

export function trail(
  specs: RunSpec[],
  inbound: Partial<Parameters<typeof flowTrailOf>[1]> = {},
) {
  return flowTrailOf(
    runData(specs),
    {
      messageId: "msg-1",
      from: "billing@acme.test",
      supplier: "",
      invoiceNumbers: [],
      ...inbound,
    },
    t,
  );
}
