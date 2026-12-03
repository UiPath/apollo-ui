/* oxlint-disable unicorn/prefer-top-level-await -- zod's .catch() sets a fallback value; it is no promise chain. */
import type { ParseKeys, TFunction } from "react-i18next";
import { z } from "zod";

import { catchError } from "./catch-error";

import type { SendFailure } from "./reply-metadata";
import {
  type AuditEntry,
  type FlowInstance,
  WORKFLOW_LABEL_KEYS,
  type WorkflowId,
} from "./supplier-conversations";

/** One run of a Flow node, as PIMS reports it in element-executions. */
export interface FlowRun {
  elementId: string;
  runId: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
}

export interface FlowRunData {
  runs: readonly FlowRun[];
  /** Each run's outputs from PIMS variables, by run id. */
  outputs: ReadonlyMap<string, Record<string, unknown>>;
  /** Each failed run's error message from PIMS incidents, by run id. */
  errors: ReadonlyMap<string, string>;
}

const CATEGORY_WORKFLOWS: Record<string, WorkflowId> = {
  status_inquiry: "StatusInquiry",
  vendor_master_change: "VendorMasterChange",
  other: "Other",
};

const STEP_KEYS: Record<string, ParseKeys> = {
  threadRouter: "supplier_comms_trail_step_classify",
  draftReply: "supplier_comms_trail_step_draft",
  redraftReply: "supplier_comms_trail_step_draft",
  sendReply: "supplier_comms_trail_step_send",
  proposeSupplierChange: "supplier_comms_trail_step_propose",
  applySupplierChange: "supplier_comms_trail_step_apply",
  sendForward: "supplier_comms_trail_step_send",
  fileSolvedMessage: "supplier_comms_trail_step_file",
  recheckSupplier: "supplier_comms_trail_step_recheck",
};

const AGENT_STEPS = new Set([
  "threadRouter",
  "draftReply",
  "redraftReply",
  "proposeSupplierChange",
  "recheckSupplier",
]);

// The reviews a Flow instance waits on for its own records; its waits for a forward or a solved thread stay open throughout.
const WAITING_KEYS: Record<string, ParseKeys> = {
  draftReviewed: "supplier_comms_trail_waiting_reply",
  changeReviewed: "supplier_comms_trail_waiting_change",
  messageReviewed: "supplier_comms_trail_waiting_supplier",
};

const RECHECK_KEYS: Record<string, ParseKeys> = {
  exact: "supplier_comms_trail_recheck_found",
  ambiguous: "supplier_comms_trail_recheck_ambiguous",
  none: "supplier_comms_trail_recheck_not_found",
};

const MessageStatus = { Approved: 1, Redrafting: 3 } as const;
const ChangeRequestStatus = { Approved: 1, Rejected: 3 } as const;

const recordSchema = z.object({
  Id: z.string().catch(""),
  Status: z.number().nullish().catch(null),
  WorkflowMetadata: z.string().nullish().catch(null),
  UpdatedBy: z.object({ Name: z.string() }).nullish().catch(null),
});

type UpdatedRecord = z.infer<typeof recordSchema>;

const metadataSchema = z.object({
  in_reply_to: z.string().catch(""),
  forward: z.boolean().catch(false),
  manual: z.boolean().catch(false),
  match_confidence: z.string().catch(""),
  recheck_supplier: z.boolean().catch(false),
});

function metadataOf(record: UpdatedRecord) {
  const [error, parsed] = catchError(() =>
    metadataSchema.safeParse(JSON.parse(record.WorkflowMetadata ?? "{}")),
  );
  return !error && parsed.success ? parsed.data : null;
}

const sameId = (a: unknown, b: string) =>
  typeof a === "string" && a !== "" && a.toLowerCase() === b.toLowerCase();

const text = (value: unknown) => (typeof value === "string" ? value : "");

const timeOf = (run: FlowRun) => run.completedAt ?? run.startedAt;

const errorSchema = z.object({ message: z.string() });

/** What made the run fail: its incident, or the error a node with an error branch hands on. */
function errorOf(data: FlowRunData, run: FlowRun): string | null {
  const output = data.outputs.get(run.runId)?.["error"];
  const handled = errorSchema.safeParse(output).data?.message;
  if (run.status !== "Failed" && output == null) return null;
  return data.errors.get(run.runId) ?? handled ?? "";
}

/**
 * The last reply send's failure when the send function could not record it on the reply, and
 * nothing touched the reply since `updatedAt`; null otherwise. The function records every
 * failure it can, so one it could not is nearly always a failure before anything was sent.
 */
export function failedSendOf(
  data: FlowRunData,
  updatedAt: string,
): SendFailure | null {
  const last = data.runs
    // sendForward sends forwards and manual replies, which are not the reply under review.
    .filter((r) => r.elementId === "sendReply" && r.completedAt != null)
    .toSorted((a, b) => timeOf(a).localeCompare(timeOf(b)))
    .at(-1);
  if (last == null || Date.parse(timeOf(last)) <= Date.parse(updatedAt)) {
    return null;
  }
  const reason = errorOf(data, last);
  return reason == null ? null : { reason, uncertain: false };
}

type Step = Omit<AuditEntry, "at" | "turnId">;
type StepOf = (
  out: Record<string, unknown>,
  record: UpdatedRecord,
) => Step | null;

/**
 * The trail of one Flow instance, which handles one inbound message. A Data
 * Fabric wait wakes on any updated record of its entity, so a wait run counts
 * only when its record belongs to this instance, the check the Flow's next
 * decision makes too.
 */
export function flowTrailOf(
  data: FlowRunData,
  inbound: Pick<
    FlowInstance,
    "messageId" | "from" | "supplier" | "invoiceNumbers"
  >,
  t: TFunction,
): AuditEntry[] {
  const outputsOf = (elementId: string) =>
    data.runs
      .filter((r) => r.elementId === elementId && r.status === "Completed")
      .map((r) => data.outputs.get(r.runId) ?? {});
  const conversationId = text(
    outputsOf("threadRouter")[0]?.["conversation_id"],
  );
  const draftIds = [
    ...outputsOf("draftReply").map((o) => text(o["draft_message_id"])),
    ...outputsOf("applySupplierChange").map((o) => text(o["noticeMessageId"])),
  ].filter((id) => id !== "");
  const changeRequestId = text(
    outputsOf("proposeSupplierChange").at(-1)?.["change_request_id"],
  );
  let manualReply = false;

  const invoices = inbound.invoiceNumbers;
  const fromInvoices =
    invoices.length === 0
      ? {}
      : {
          source: t(
            invoices.length === 1
              ? "supplier_comms_trail_source_invoices_one"
              : "supplier_comms_trail_source_invoices_other",
            { invoices: invoices.join(", ") },
          ),
        };
  const fromSupplier =
    inbound.supplier === ""
      ? {}
      : {
          source: t("supplier_comms_trail_source_supplier", {
            supplier: inbound.supplier,
          }),
        };

  const agent = (key: ParseKeys): Step => ({ actor: "agent", text: t(key) });
  const system = (key: ParseKeys, values = {}): Step => ({
    actor: "system",
    text: t(key, values),
  });
  const person = (key: ParseKeys, record: UpdatedRecord): Step => {
    const name = record.UpdatedBy?.Name;
    return {
      actor: "person",
      text: t(key, { name: name ?? t("supplier_comms_trail_someone") }),
      ...(name ? { name } : {}),
    };
  };

  // The send function hands back why an approved email did not go out.
  const notSent = (out: Record<string, unknown>): Step | null =>
    text(out["reason"]) === ""
      ? null
      : failedStep("sendReply", text(out["reason"]));

  const steps: Record<string, StepOf> = {
    emailReceived: () =>
      system("supplier_comms_trail_received", { from: inbound.from }),
    threadRouter: (out) => {
      const workflow = CATEGORY_WORKFLOWS[text(out["category"])];
      if (workflow == null) return null;
      if (workflow === "Other")
        return agent("supplier_comms_trail_unclassified");
      return {
        actor: "agent",
        text: t("supplier_comms_trail_classified", {
          category: t(WORKFLOW_LABEL_KEYS[workflow]),
        }),
        ...fromSupplier,
      };
    },
    draftReply: () => ({
      ...agent("supplier_comms_trail_drafted"),
      ...fromInvoices,
    }),
    redraftReply: () => ({
      ...agent("supplier_comms_trail_redrafted"),
      ...fromInvoices,
    }),
    draftReviewed: (_, record) => {
      if (!draftIds.some((id) => sameId(record.Id, id))) return null;
      if (record.Status === MessageStatus.Approved)
        return person("supplier_comms_trail_reply_approved", record);
      if (record.Status === MessageStatus.Redrafting)
        return person("supplier_comms_trail_redraft_requested", record);
      return null;
    },
    sendReply: (out) =>
      out["sent"] === true
        ? system("supplier_comms_trail_reply_sent")
        : notSent(out),
    proposeSupplierChange: (out) =>
      text(out["change_request_id"]) === ""
        ? null
        : agent("supplier_comms_trail_change_proposed"),
    messageReviewed: (_, record) =>
      sameId(record.Id, inbound.messageId) &&
      metadataOf(record)?.match_confidence === "exact"
        ? person("supplier_comms_trail_supplier_confirmed", record)
        : null,
    changeReviewed: (_, record) => {
      if (!sameId(record.Id, changeRequestId)) return null;
      if (record.Status === ChangeRequestStatus.Approved)
        return person("supplier_comms_trail_change_approved", record);
      if (record.Status === ChangeRequestStatus.Rejected)
        return person("supplier_comms_trail_change_rejected", record);
      return null;
    },
    applySupplierChange: (out) => {
      if (out["outcome"] === "applied")
        return system("supplier_comms_trail_change_applied");
      if (out["outcome"] === "failed")
        return {
          ...system("supplier_comms_trail_change_failed", {
            reason: text(out["reason"]),
          }),
          status: "failed",
        };
      return null;
    },
    messageUpdated: (_, record) => {
      const meta = metadataOf(record);
      if (
        record.Status !== MessageStatus.Approved ||
        meta == null ||
        !sameId(meta.in_reply_to, inbound.messageId)
      )
        return null;
      manualReply = meta.manual;
      if (meta.forward)
        return person("supplier_comms_trail_forward_requested", record);
      if (meta.manual)
        return person("supplier_comms_trail_manual_reply", record);
      return null;
    },
    sendForward: (out) => {
      if (out["sent"] !== true) return notSent(out);
      return system(
        manualReply
          ? "supplier_comms_trail_reply_sent"
          : "supplier_comms_trail_forwarded",
      );
    },
    conversationSolved: (_, record) =>
      sameId(record.Id, conversationId)
        ? person("supplier_comms_trail_solved", record)
        : null,
    recheckRequested: (_, record) =>
      sameId(record.Id, inbound.messageId) &&
      metadataOf(record)?.recheck_supplier === true
        ? person("supplier_comms_trail_recheck_requested", record)
        : null,
    recheckSupplier: (out) => {
      const key = RECHECK_KEYS[text(out["match_confidence"])];
      return key == null ? null : agent(key);
    },
    fileSolvedMessage: (out) =>
      out["filed"] === true
        ? system("supplier_comms_trail_filed", { folder: text(out["folder"]) })
        : null,
  };

  const failedStep = (elementId: string, error: string): Step | null => {
    const step = STEP_KEYS[elementId];
    if (step == null) return null;
    return {
      ...system("supplier_comms_trail_step_failed", { step: t(step), error }),
      status: "failed",
    };
  };

  const unfinishedStep = ({ elementId }: FlowRun): Step | null => {
    const waiting = WAITING_KEYS[elementId];
    if (waiting != null) {
      return { actor: "person", text: t(waiting), status: "waiting" };
    }
    const step = STEP_KEYS[elementId];
    if (step == null) return null;
    const actor = AGENT_STEPS.has(elementId) ? "agent" : "system";
    return { actor, text: t(step), status: "running" };
  };

  const stepOf = (run: FlowRun): Step | null => {
    const error = errorOf(data, run);
    if (error != null) return failedStep(run.elementId, error);
    if (run.status === "InProgress") return unfinishedStep(run);
    const step = steps[run.elementId];
    if (run.status !== "Completed" || step == null) return null;
    const out = data.outputs.get(run.runId) ?? {};
    return step(out, recordSchema.parse(out["response"] ?? {}));
  };

  return data.runs
    .toSorted((a, b) => timeOf(a).localeCompare(timeOf(b)))
    .flatMap((run) => {
      const step = stepOf(run);
      return step
        ? [{ ...step, at: timeOf(run), turnId: inbound.messageId }]
        : [];
    });
}

/** The conversation's trail: each Flow instance's steps in place of the entries of the message it handled. */
export function mergeTrail(
  audit: readonly AuditEntry[],
  flowTrails: ReadonlyMap<string, AuditEntry[]>,
): AuditEntry[] {
  return [
    ...audit.filter((entry) => !flowTrails.has(entry.turnId)),
    ...[...flowTrails.values()].flat(),
  ].toSorted((a, b) => Date.parse(a.at) - Date.parse(b.at));
}
