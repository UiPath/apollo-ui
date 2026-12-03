import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ConversationAction } from "./conversation-action";
import { turn } from "./conversation.fixtures";
import type { SendFailure } from "./reply-metadata";
import type { ConversationTurn, ReplyStatus } from "./supplier-conversations";
import {
  type PimsRequest,
  recordWrites,
  renderWithProviders,
  servePims,
} from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const INSTANCE = {
  messageId: "msg-1",
  instanceId: "instance-1",
  folderKey: "comms-folder",
  from: "billing@acme.test",
  supplier: "",
  invoiceNumbers: [],
};

/** The Flow instance's runs: a send that failed after the reply was last updated, or none. */
function serveFlow(
  failedSend: { reason: string; instanceStatus: string } | null,
): PimsRequest[] {
  return servePims((_, part) => {
    if (part === "variables") return Response.json({ elements: [] });
    if (part === "incidents") {
      return Response.json(
        failedSend
          ? [{ elementRunId: "send-run", errorMessage: failedSend.reason }]
          : [],
      );
    }
    return Response.json({
      status: failedSend?.instanceStatus ?? "Running",
      elementExecutions: failedSend
        ? [
            {
              elementId: "sendReply",
              status: "Failed",
              startedTimeUtc: "2026-09-20T09:06:00Z",
              elementRuns: [
                {
                  elementRunId: "send-run",
                  status: "Failed",
                  startedTimeUtc: "2026-09-20T09:06:00Z",
                  completedTimeUtc: "2026-09-20T09:06:30Z",
                },
              ],
            },
          ]
        : [],
    });
  });
}

function renderReply(status: ReplyStatus, sendError?: SendFailure) {
  const conversation: ConversationTurn = {
    ...turn,
    flowInstances: [INSTANCE],
    reply: {
      id: "draft-1",
      body: "INV-1 is scheduled for Friday.",
      status,
      copies: { cc: [], bcc: [] },
      updatedAt: "2026-09-20T09:05:00Z",
      ...(sendError ? { sendError } : {}),
    },
  };
  renderWithProviders(<ConversationAction conversation={conversation} />);
}

const approveButton = () =>
  screen.queryByRole("button", { name: "Approve and send" });

describe("ConversationAction for a reply that could not be sent", () => {
  it("says why and lets the reviewer approve and send it again", async () => {
    serveFlow(null);
    const writes = recordWrites();
    renderReply("Draft", { reason: "Outlook HTTP 400", uncertain: false });

    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Sending failed.*Outlook HTTP 400/u,
    );
    expect(screen.queryByText(/may already have reached/u)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Approve and send" }));
    await waitFor(() =>
      expect(writes).toMatchObject([
        { recordId: "draft-1", fields: { Status: 1 } },
      ]),
    );
  });

  it("warns when the reply may already have reached the supplier", async () => {
    serveFlow(null);
    renderReply("Draft", { reason: "socket hang up", uncertain: true });

    expect((await screen.findByRole("alert")).textContent).toMatch(
      /may already have reached the supplier/u,
    );
  });

  it("shows a send the function could not record as failed, from the Flow", async () => {
    const requests = serveFlow({
      reason: "Failure in the Orchestrator Job",
      instanceStatus: "Running",
    });

    renderReply("Approved");

    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Failure in the Orchestrator Job/u,
    );
    expect(requests).toContainEqual({
      instanceId: INSTANCE.instanceId,
      part: "element-executions",
      folderKey: INSTANCE.folderKey,
    });
    expect(screen.queryByText(/may already have reached/u)).toBeNull();
    expect(
      screen
        .getByRole("button", { name: "Approve and send" })
        .hasAttribute("disabled"),
    ).toBe(false);
  });

  it("offers no send when the Flow that would send it has stopped", async () => {
    serveFlow({
      reason: "Failure in the Orchestrator Job",
      instanceStatus: "Faulted",
    });

    renderReply("Approved");

    expect((await screen.findByRole("alert")).textContent).toMatch(
      /can't be sent from here/u,
    );
    expect(approveButton()).toBeNull();
    expect(screen.queryByText("Sending…")).toBeNull();
  });

  it("keeps an approved reply sending while the Flow reports no failure", async () => {
    const requests = serveFlow(null);
    renderReply("Approved");

    await waitFor(() => expect(requests).toHaveLength(3));

    expect(screen.queryByRole("alert")).toBeNull();
    expect(approveButton()).toBeNull();
  });
});
