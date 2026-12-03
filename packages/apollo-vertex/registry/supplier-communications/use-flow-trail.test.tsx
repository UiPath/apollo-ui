import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { FlowInstance } from "./supplier-conversations";
import {
  pimsCalls,
  servePims,
  testQueryClient,
  withProviders,
} from "./test-solution";
import { useFailedSend, useFlowTrail } from "./use-flow-trail";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);

const json = (data: unknown, status = 200) => Response.json(data, { status });

const instance = (messageId: string, instanceId: string): FlowInstance => ({
  messageId,
  instanceId,
  folderKey: "comms-folder",
  from: "billing@acme.test",
  supplier: "",
  invoiceNumbers: [],
});

const executions = {
  status: "Completed",
  elementExecutions: [
    {
      elementId: "threadRouter",
      status: "Completed",
      startedTimeUtc: "2026-11-13T09:00:00Z",
      elementRuns: [
        {
          elementRunId: "run-1",
          status: "Completed",
          startedTimeUtc: "2026-11-13T09:00:00Z",
          completedTimeUtc: "2026-11-13T09:01:00Z",
        },
      ],
    },
  ],
};

const variables = {
  elements: [
    {
      elementId: "threadRouter",
      elementRunId: "run-1",
      outputs: { category: "status_inquiry", conversation_id: "conv-1" },
    },
  ],
};

function renderWithQueries<T>(hook: () => T) {
  const queryClient = testQueryClient();
  return {
    ...renderHook(hook, { wrapper: withProviders({}, queryClient) }),
    queryClient,
  };
}

const renderTrail = (instances: FlowInstance[]) =>
  renderWithQueries(() => useFlowTrail(instances));

const failedSendRun = (status: string) => ({
  status,
  elementExecutions: [
    {
      elementId: "sendReply",
      status: "Failed",
      startedTimeUtc: "2026-11-13T09:05:00Z",
      elementRuns: [
        {
          elementRunId: "run-1",
          status: "Failed",
          startedTimeUtc: "2026-11-13T09:05:00Z",
          completedTimeUtc: "2026-11-13T09:05:30Z",
        },
      ],
    },
  ],
});

describe("useFlowTrail", () => {
  it("reads each instance from its own folder and keys its trail by message", async () => {
    const requests = servePims((instanceId, part) => {
      if (instanceId === "instance-2")
        return json({ type: "PIMS-105011" }, 404);
      if (part === "variables") return json(variables);
      if (part === "incidents") return json([]);
      return json(executions);
    });

    const { result } = renderTrail([
      instance("msg-1", "instance-1"),
      instance("msg-2", "instance-2"),
    ]);

    await waitFor(() => expect(result.current.size).toBe(1));
    expect(result.current.get("msg-1")?.map((e) => e.text)).toEqual([
      "Classified as Status inquiry",
    ]);
    expect(result.current.has("msg-2")).toBe(false);
    expect(requests).toContainEqual({
      instanceId: "instance-1",
      part: "element-executions",
      folderKey: "comms-folder",
    });
  });

  it("reads PIMS of the SDK's tenant with the token vs-core keeps on the SDK", async () => {
    servePims((_, part) => {
      if (part === "variables") return json(variables);
      if (part === "incidents") return json([]);
      return json(executions);
    });

    const { result } = renderTrail([instance("msg-1", "instance-1")]);

    await waitFor(() => expect(result.current.size).toBe(1));
    expect(pimsCalls()).toContainEqual({
      url: "https://cloud.test/org/tenant/pims_/api/v1/instances/instance-1/element-executions",
      authorization: "Bearer test-token",
    });
  });

  it("keeps a stored instance id inside its PIMS path", async () => {
    servePims(() => json({}, 500));

    renderTrail([instance("msg-1", "../../identity_/api/user")]);

    await waitFor(() => expect(pimsCalls().length).toBeGreaterThan(0));
    expect(pimsCalls()[0]?.url).toBe(
      "https://cloud.test/org/tenant/pims_/api/v1/instances/..%2F..%2Fidentity_%2Fapi%2Fuser/element-executions",
    );
  });

  it("polls again after a failed read, so the trail shows once PIMS answers", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    let failing = true;
    servePims((_, part) => {
      if (failing) return json({}, 500);
      if (part === "variables") return json(variables);
      if (part === "incidents") return json([]);
      return json(executions);
    });

    const { result, queryClient } = renderTrail([
      instance("msg-1", "instance-1"),
    ]);
    await waitFor(() =>
      expect(
        queryClient.getQueryState([
          "flowInstance",
          "comms-folder",
          "instance-1",
        ])?.status,
      ).toBe("error"),
    );
    failing = false;
    await vi.advanceTimersByTimeAsync(20_000);

    await waitFor(() => expect(result.current.size).toBe(1));
    vi.useRealTimers();
  });

  it("stops polling an instance that PIMS deleted", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const requests = servePims(() => json({ type: "PIMS-105011" }, 404));

    const { queryClient } = renderTrail([instance("msg-1", "instance-1")]);
    await waitFor(() =>
      expect(
        queryClient.getQueryState([
          "flowInstance",
          "comms-folder",
          "instance-1",
        ])?.status,
      ).toBe("success"),
    );
    await vi.advanceTimersByTimeAsync(60_000);

    expect(requests).toHaveLength(1);
    vi.useRealTimers();
  });

  it("leaves a message out until its instance ran a step, so its stored entries stay", async () => {
    servePims((_, part) => {
      if (part === "variables") return json({ elements: [] });
      if (part === "incidents") return json([]);
      return json({ status: "Running", elementExecutions: [] });
    });

    const { result, queryClient } = renderTrail([
      instance("msg-1", "instance-1"),
    ]);

    await waitFor(() =>
      expect(
        queryClient.getQueryState([
          "flowInstance",
          "comms-folder",
          "instance-1",
        ])?.status,
      ).toBe("success"),
    );
    expect(result.current.size).toBe(0);
  });

  it("leaves a message out when PIMS fails, so its stored entries stay", async () => {
    servePims(() => json({}, 500));

    const { result, queryClient } = renderTrail([
      instance("msg-1", "instance-1"),
    ]);

    await waitFor(() =>
      expect(
        queryClient.getQueryState([
          "flowInstance",
          "comms-folder",
          "instance-1",
        ])?.status,
      ).toBe("error"),
    );
    expect(result.current.size).toBe(0);
  });

  it("gives up on a PIMS read that stalls past the poll interval, so its stored entries stay", async () => {
    servePims(() => null);
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) =>
      ms === 20_000
        ? AbortSignal.abort(new DOMException("timed out", "TimeoutError"))
        : new AbortController().signal,
    );

    const { result, queryClient } = renderTrail([
      instance("msg-1", "instance-1"),
    ]);

    await waitFor(() =>
      expect(
        queryClient.getQueryState([
          "flowInstance",
          "comms-folder",
          "instance-1",
        ])?.status,
      ).toBe("error"),
    );
    expect(result.current.size).toBe(0);
  });

  it.each([
    "variables",
    "incidents",
  ])("leaves a message out when PIMS fails its %s, so a partial trail never hides its stored entries", async (failing) => {
    servePims((_, part) => {
      if (part === failing) return json({}, 500);
      if (part === "variables") return json(variables);
      if (part === "incidents") return json([]);
      return json(executions);
    });

    const { result, queryClient } = renderTrail([
      instance("msg-1", "instance-1"),
    ]);

    await waitFor(() =>
      expect(
        queryClient.getQueryState([
          "flowInstance",
          "comms-folder",
          "instance-1",
        ])?.status,
      ).toBe("error"),
    );
    expect(result.current.size).toBe(0);
  });

  it("tells a failed send of a stopped instance from one the Flow can still retry", async () => {
    servePims((instanceId, part) => {
      if (part === "variables") return json({ elements: [] });
      if (part === "incidents") return json([]);
      return json(
        failedSendRun(instanceId === "stopped" ? "Faulted" : "Running"),
      );
    });

    const stopped = renderWithQueries(() =>
      useFailedSend(instance("msg-1", "stopped"), "2026-11-13T09:00:00Z"),
    );
    const running = renderWithQueries(() =>
      useFailedSend(instance("msg-1", "running"), "2026-11-13T09:00:00Z"),
    );

    await waitFor(() =>
      expect(stopped.result.current).toMatchObject({ resendable: false }),
    );
    await waitFor(() =>
      expect(running.result.current).toMatchObject({ resendable: true }),
    );
  });
});
