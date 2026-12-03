import { describe, expect, it } from "vitest";

import { withoutFollowUps } from "./reply-metadata";

describe("withoutFollowUps", () => {
  it("keeps what the reply records about its message and drops its follow-ups", () => {
    const metadata = JSON.stringify({
      in_reply_to: "msg-1",
      status: "drafted",
      follow_ups: [
        {
          kind: "approval",
          invoice_number: "INV-1",
          waiting_on: "Rita",
          recipients: [],
        },
      ],
    });

    expect(JSON.parse(withoutFollowUps(metadata))).toEqual({
      in_reply_to: "msg-1",
      status: "drafted",
      follow_ups: [],
    });
  });

  it("writes empty follow-ups for a draft with no metadata", () => {
    expect(JSON.parse(withoutFollowUps(""))).toEqual({ follow_ups: [] });
  });
});
