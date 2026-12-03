import { describe, expect, it } from "vitest";

import { auditMarkerVariant } from "./audit-marker-variant";

describe("auditMarkerVariant", () => {
  it.each([
    [{ actor: "agent" }, "completed-ai"],
    [{ actor: "system" }, "ai-complete"],
    [{ actor: "person", name: "Ann Lee" }, "user"],
    [{ actor: "person" }, "completed-user"],
    [{ actor: "agent", status: "running" }, "ai-progress"],
    [{ actor: "person", status: "waiting" }, "ai-suspended"],
    [{ actor: "system", status: "failed" }, "ai-failed"],
  ] as const)("marks %o as %s", (entry, variant) => {
    expect(auditMarkerVariant(entry)).toBe(variant);
  });
});
