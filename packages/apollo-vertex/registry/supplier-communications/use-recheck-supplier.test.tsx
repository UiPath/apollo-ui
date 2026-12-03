import { act, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useRecheckSupplier } from "./use-recheck-supplier";
import {
  FOLDER_KEY,
  recordWrites,
  renderHookWithProviders,
  serveRecord,
} from "./test-solution";

vi.mock(
  "@uipath/vs-core",
  async () => (await import("./test-solution")).vsCoreMock,
);
vi.mock(
  "@uipath/uipath-typescript/entities",
  async () => (await import("./test-solution")).entitiesMock,
);

const MESSAGES = "CommunicationMessages";

const STORED_METADATA = {
  category: "status_inquiry",
  invoice_numbers: ["INV-1"],
  match_confidence: "none",
};

function recheck() {
  const { result } = renderHookWithProviders(() =>
    useRecheckSupplier("conv-1"),
  );
  act(() => {
    result.current.mutate("msg-1");
  });
}

describe("useRecheckSupplier", () => {
  beforeEach(() => {
    serveRecord(MESSAGES, {
      Id: "msg-1",
      WorkflowMetadata: JSON.stringify(STORED_METADATA),
    });
  });

  it("asks the Flow to look up the supplier again and keeps the stored metadata", async () => {
    const writes = recordWrites();

    recheck();

    expect(
      await screen.findByText("The supplier is being looked up again"),
    ).toBeTruthy();
    expect(writes).toEqual([
      {
        entity: MESSAGES,
        recordId: "msg-1",
        folderKey: FOLDER_KEY,
        fields: {
          WorkflowMetadata: JSON.stringify({
            ...STORED_METADATA,
            recheck_supplier: true,
          }),
        },
      },
    ]);
  });

  it("reports a request that could not be recorded", async () => {
    recordWrites({ status: 500 });

    recheck();

    expect(
      await screen.findByText(
        "The supplier check could not be requested. Try again.",
      ),
    ).toBeTruthy();
  });
});
