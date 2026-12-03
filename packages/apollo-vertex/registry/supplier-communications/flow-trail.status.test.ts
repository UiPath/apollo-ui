import { describe, expect, it } from "vitest";

import { reviewer, type RunSpec, trail, updated } from "./flow-trail.fixtures";

const classified: RunSpec = {
  elementId: "threadRouter",
  minute: 1,
  outputs: { conversation_id: "conv-1", category: "status_inquiry" },
};

const drafted: RunSpec = {
  elementId: "draftReply",
  minute: 2,
  outputs: { draft_message_id: "draft-1" },
};

describe("flowTrailOf, for the activity timeline", () => {
  it("names the reviewer behind a person's step", () => {
    const [, approved, unnamed] = trail([
      drafted,
      {
        elementId: "draftReviewed",
        minute: 3,
        outputs: updated({
          Id: "draft-1",
          Status: 3,
          UpdatedBy: reviewer("Ann Lee"),
        }),
      },
      {
        elementId: "draftReviewed",
        minute: 4,
        outputs: updated({ Id: "draft-1", Status: 1 }),
      },
    ]);

    expect(approved).toMatchObject({ actor: "person", name: "Ann Lee" });
    expect(unnamed?.name).toBeUndefined();
  });

  it("shows the step that is still running and the review the Flow waits for", () => {
    const steps = trail([
      classified,
      { elementId: "draftReply", minute: 2, status: "InProgress" },
      { elementId: "messageUpdated", minute: 2, status: "InProgress" },
      { elementId: "conversationSolved", minute: 2, status: "InProgress" },
    ]);
    const waiting = trail([
      classified,
      drafted,
      { elementId: "draftReviewed", minute: 3, status: "InProgress" },
    ]);

    expect(steps.at(-1)).toMatchObject({
      text: "Drafting the reply",
      actor: "agent",
      status: "running",
    });
    expect(steps).toHaveLength(2);
    expect(waiting.at(-1)).toMatchObject({
      text: "Waiting for a reviewer to approve the reply",
      actor: "person",
      status: "waiting",
    });
  });

  it("names the records the agent worked from", () => {
    const steps = trail(
      [
        classified,
        drafted,
        { elementId: "redraftReply", minute: 4 },
        { elementId: "proposeSupplierChange", minute: 5, outputs: {} },
      ],
      { supplier: "Acme BV", invoiceNumbers: ["INV-1", "INV-2"] },
    );

    expect(steps.map((s) => s.source)).toEqual([
      "From the supplier record of Acme BV",
      "From invoices INV-1, INV-2",
      "From invoices INV-1, INV-2",
    ]);
    expect(
      trail([classified, drafted], { invoiceNumbers: ["INV-1"] }).map(
        (s) => s.source ?? "",
      ),
    ).toEqual(["", "From invoice INV-1"]);
  });
});
