import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuditList } from "./audit-list";
import { renderWithProviders } from "./test-solution";

describe("AuditList", () => {
  it("shows who took a step by their initials, and what an agent step worked from", () => {
    renderWithProviders(
      <AuditList
        audit={[
          {
            at: "2026-11-13T09:01:00Z",
            text: "Reply drafted",
            actor: "agent",
            turnId: "msg-1",
            source: "From invoice INV-1",
          },
          {
            at: "2026-11-13T09:02:00Z",
            text: "Reply approved by Ann Lee",
            actor: "person",
            turnId: "msg-1",
            name: "Ann Lee",
          },
        ]}
      />,
    );

    expect(screen.getByText("From invoice INV-1")).toBeTruthy();
    expect(screen.getByText("AL")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
