import { describe, expect, it } from "vitest";

import { mergeTrail } from "./flow-trail";
import {
  at,
  reviewer,
  type RunSpec,
  trail,
  updated,
} from "./flow-trail.fixtures";
import type { AuditEntry } from "./supplier-conversations";

const received: RunSpec[] = [
  { elementId: "emailReceived", minute: 0 },
  {
    elementId: "threadRouter",
    minute: 1,
    outputs: {
      message_id: "msg-1",
      conversation_id: "conv-1",
      category: "status_inquiry",
    },
  },
  { elementId: "routeByCategory", minute: 1 },
];

const checked = (minute: number, match_confidence: string) => ({
  elementId: "recheckSupplier",
  minute,
  outputs: { message_id: "msg-1", match_confidence },
});

const sent = (minute: number) => ({
  elementId: "sendForward",
  minute,
  outputs: { sent: true },
});

describe("flowTrailOf", () => {
  it("logs a status inquiry from email to filing, with who approved", () => {
    const steps = trail([
      ...received,
      {
        elementId: "draftReply",
        minute: 2,
        outputs: { draft_message_id: "draft-1" },
      },
      {
        elementId: "draftReviewed",
        minute: 3,
        outputs: updated({
          Id: "draft-1",
          Status: 3,
          UpdatedBy: reviewer("Ann Lee"),
        }),
      },
      { elementId: "draftDecision", minute: 3 },
      { elementId: "redraftReply", minute: 4 },
      {
        elementId: "draftReviewed",
        minute: 5,
        outputs: updated({
          Id: "DRAFT-1",
          Status: 1,
          UpdatedBy: reviewer("Ann Lee"),
        }),
      },
      { elementId: "sendReply", minute: 6, outputs: { sent: true } },
      {
        elementId: "conversationSolved",
        minute: 7,
        outputs: updated({
          Id: "conv-1",
          Status: 1,
          UpdatedBy: reviewer("Bo Chen"),
        }),
      },
      {
        elementId: "fileSolvedMessage",
        minute: 8,
        outputs: { filed: true, folder: "Processed" },
      },
    ]);

    expect(steps.map((s) => [s.text, s.actor])).toEqual([
      ["Email received from billing@acme.test", "system"],
      ["Classified as Status inquiry", "agent"],
      ["Reply drafted", "agent"],
      ["Redraft requested by Ann Lee", "person"],
      ["Reply redrafted", "agent"],
      ["Reply approved by Ann Lee", "person"],
      ["Reply sent", "system"],
      ["Thread marked solved by Bo Chen", "person"],
      ["Email filed in Processed", "system"],
    ]);
    expect(steps.every((s) => s.turnId === "msg-1")).toBe(true);
  });

  it("skips wait runs woken by another conversation's records", () => {
    const steps = trail([
      ...received,
      {
        elementId: "draftReply",
        minute: 2,
        outputs: { draft_message_id: "draft-1" },
      },
      {
        elementId: "draftReviewed",
        minute: 3,
        outputs: updated({
          Id: "draft-9",
          Status: 1,
          UpdatedBy: reviewer("Ann Lee"),
        }),
      },
      {
        elementId: "conversationSolved",
        minute: 4,
        outputs: updated({
          Id: "conv-9",
          Status: 1,
          UpdatedBy: reviewer("Ann Lee"),
        }),
      },
      {
        elementId: "messageUpdated",
        minute: 5,
        outputs: updated({
          Status: 1,
          WorkflowMetadata: JSON.stringify({
            in_reply_to: "msg-9",
            forward: true,
          }),
        }),
      },
      { elementId: "draftReviewed", minute: 6, status: "InProgress" },
    ]);

    expect(steps.map((s) => s.text)).toEqual([
      "Email received from billing@acme.test",
      "Classified as Status inquiry",
      "Reply drafted",
      "Waiting for a reviewer to approve the reply",
    ]);
  });

  it("logs a supplier data change from proposal to the notice", () => {
    const steps = trail([
      ...received.slice(0, 1),
      {
        elementId: "threadRouter",
        minute: 1,
        outputs: {
          conversation_id: "conv-1",
          category: "vendor_master_change",
        },
      },
      {
        elementId: "proposeSupplierChange",
        minute: 2,
        outputs: { change_request_id: "" },
      },
      {
        elementId: "messageReviewed",
        minute: 3,
        outputs: updated({
          Id: "msg-1",
          WorkflowMetadata: JSON.stringify({ match_confidence: "exact" }),
          UpdatedBy: reviewer("Ann Lee"),
        }),
      },
      {
        elementId: "proposeSupplierChange",
        minute: 4,
        outputs: { change_request_id: "cr-1" },
      },
      {
        elementId: "changeReviewed",
        minute: 5,
        outputs: updated({
          Id: "cr-1",
          Status: 1,
          UpdatedBy: reviewer("Ann Lee"),
        }),
      },
      {
        elementId: "applySupplierChange",
        minute: 6,
        outputs: { outcome: "applied", noticeMessageId: "notice-1" },
      },
      { elementId: "sendReply", minute: 7, outputs: { sent: true } },
    ]);

    expect(steps.map((s) => s.text)).toEqual([
      "Email received from billing@acme.test",
      "Classified as Vendor master change",
      "Supplier confirmed by Ann Lee",
      "Supplier data change proposed",
      "Supplier data change approved by Ann Lee",
      "Supplier data updated in the source system",
      "Reply sent",
    ]);
  });

  it("says when a message matched no workflow", () => {
    const steps = trail([
      { elementId: "threadRouter", minute: 1, outputs: { category: "other" } },
    ]);

    expect(steps.map((s) => s.text)).toEqual(["Did not match a workflow"]);
  });

  it("logs a rejected change and a failed update", () => {
    const steps = trail([
      {
        elementId: "proposeSupplierChange",
        minute: 1,
        outputs: { change_request_id: "cr-1" },
      },
      {
        elementId: "changeReviewed",
        minute: 2,
        outputs: updated({
          Id: "cr-1",
          Status: 3,
          UpdatedBy: reviewer("Ann Lee"),
        }),
      },
      {
        elementId: "applySupplierChange",
        minute: 3,
        outputs: { outcome: "failed", reason: "Coupa refused the IBAN" },
      },
    ]);

    expect(steps.slice(1).map((s) => [s.text, s.status ?? "done"])).toEqual([
      ["Supplier data change rejected by Ann Lee", "done"],
      ["Supplier data update failed: Coupa refused the IBAN", "failed"],
    ]);
  });

  it("logs a supplier recheck with who asked and what it found", () => {
    const requested = (minute: number, Id: string, recheck: boolean) => ({
      elementId: "recheckRequested",
      minute,
      outputs: updated({
        Id,
        WorkflowMetadata: JSON.stringify({ recheck_supplier: recheck }),
        UpdatedBy: reviewer("Ann Lee"),
      }),
    });
    expect(
      trail([
        requested(1, "msg-2", true),
        requested(2, "MSG-1", true),
        checked(3, "none"),
        requested(4, "msg-1", false),
        requested(5, "msg-1", true),
        checked(6, "exact"),
        { elementId: "recheckSupplier", minute: 7, status: "InProgress" },
      ]).map((s) => [s.text, s.status ?? "done"]),
    ).toEqual([
      ["Supplier check requested by Ann Lee", "done"],
      ["Supplier still not found", "done"],
      ["Supplier check requested by Ann Lee", "done"],
      ["Supplier found in the source system", "done"],
      ["Checking the supplier", "running"],
    ]);
  });

  it("tells a forward to procurement from a reviewer's own reply", () => {
    const update = (minute: number, flag: "forward" | "manual") => ({
      elementId: "messageUpdated",
      minute,
      outputs: updated({
        Status: 1,
        WorkflowMetadata: JSON.stringify({
          in_reply_to: "msg-1",
          [flag]: true,
        }),
        UpdatedBy: reviewer("Ann Lee"),
      }),
    });
    expect(
      trail([update(1, "forward"), sent(2), update(3, "manual"), sent(4)]).map(
        (s) => s.text,
      ),
    ).toEqual([
      "Forward to procurement requested by Ann Lee",
      "Forwarded to procurement",
      "Reply written by Ann Lee",
      "Reply sent",
    ]);
  });

  it("names the failed step with its incident and leaves out nodes that have no step", () => {
    const steps = trail([
      { elementId: "emailReceived", minute: 0 },
      {
        elementId: "threadRouter",
        minute: 1,
        status: "Failed",
        error: "Failure in the Orchestrator Job",
      },
      { elementId: "routeByCategory", minute: 2, status: "Failed" },
    ]);

    expect(steps.at(-1)).toMatchObject({
      text: "Classifying the message failed: Failure in the Orchestrator Job",
      actor: "system",
      status: "failed",
    });
    expect(steps).toHaveLength(2);
  });

  it("calls a reviewer it cannot name a reviewer", () => {
    const steps = trail([
      {
        elementId: "draftReply",
        minute: 1,
        outputs: { draft_message_id: "draft-1" },
      },
      {
        elementId: "draftReviewed",
        minute: 2,
        outputs: updated({ Id: "draft-1", Status: 1 }),
      },
    ]);

    expect(steps.at(-1)?.text).toBe("Reply approved by a reviewer");
  });
});

describe("mergeTrail", () => {
  const entry = (minute: number, text: string, turnId: string): AuditEntry => ({
    at: at(minute),
    text,
    actor: "system",
    turnId,
  });

  it("puts each instance's steps in place of its message's entries, in time order", () => {
    const merged = mergeTrail(
      [
        entry(0, "Message from billing@acme.test", "msg-1"),
        entry(4, "Reply sent to billing@acme.test", "msg-1"),
        entry(10, "Message from billing@acme.test", "msg-2"),
      ],
      new Map([
        [
          "msg-2",
          [
            entry(10, "Email received", "msg-2"),
            entry(11, "Reply drafted", "msg-2"),
          ],
        ],
      ]),
    );

    expect(merged.map((e) => e.text)).toEqual([
      "Message from billing@acme.test",
      "Reply sent to billing@acme.test",
      "Email received",
      "Reply drafted",
    ]);
  });
});
