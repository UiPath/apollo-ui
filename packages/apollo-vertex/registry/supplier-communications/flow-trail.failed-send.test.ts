import { describe, expect, it } from "vitest";

import { failedSendOf } from "./flow-trail";
import { at, runData, type RunSpec, trail } from "./flow-trail.fixtures";

describe("a failed send", () => {
  const failedSend: RunSpec = {
    elementId: "sendReply",
    minute: 5,
    status: "Failed",
    error: "Failure in the Orchestrator Job",
  };

  it("is logged when the send function gave up or did not finish", () => {
    const steps = trail([
      {
        elementId: "sendReply",
        minute: 4,
        outputs: { sent: false, reason: "Outlook HTTP 400" },
      },
      failedSend,
    ]);

    expect(steps.map((s) => [s.text, s.status])).toEqual([
      ["Sending the email failed: Outlook HTTP 400", "failed"],
      ["Sending the email failed: Failure in the Orchestrator Job", "failed"],
    ]);
  });

  it("holds up the reply until it is approved again", () => {
    const data = runData([
      { elementId: "draftReviewed", minute: 4 },
      failedSend,
    ]);

    expect(failedSendOf(data, at(4))).toEqual({
      reason: "Failure in the Orchestrator Job",
      uncertain: false,
    });
    expect(failedSendOf(data, at(6))).toBeNull();
  });

  it("is not one when only a forward failed after the reply was updated", () => {
    const data = runData([
      { elementId: "draftReviewed", minute: 4 },
      { elementId: "sendReply", minute: 5, status: "InProgress" },
      {
        elementId: "sendForward",
        minute: 6,
        status: "Failed",
        error: "Failure in the Orchestrator Job",
      },
    ]);

    expect(failedSendOf(data, at(4))).toBeNull();
  });

  it("is not one when the last send went out or reported its own failure", () => {
    const sent = (outputs: Record<string, unknown>) =>
      runData([{ elementId: "sendReply", minute: 5, outputs }]);

    expect(failedSendOf(sent({ sent: true }), at(4))).toBeNull();
    expect(failedSendOf(sent({ sent: false, reason: "x" }), at(4))).toBeNull();
  });
});
