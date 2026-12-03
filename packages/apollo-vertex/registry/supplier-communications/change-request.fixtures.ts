import type {
  ChangeRequestItemRow,
  ChangeRequestRow,
  ChangeRequestWithItems,
} from "./change-request-mapping";

function request(overrides: Partial<ChangeRequestRow> = {}): ChangeRequestRow {
  return {
    Id: "req-1",
    RefMessages: "msg-1",
    Status: "PendingReview",
    CreateTime: "2026-10-07T09:00:00Z",
    CreatedBy: "robot",
    ...overrides,
  };
}

export const withItems = (
  items: ChangeRequestItemRow[],
  overrides: Partial<ChangeRequestRow> = {},
): ChangeRequestWithItems => ({ request: request(overrides), items });

export function item(
  Field: string,
  current: unknown,
  proposed: unknown,
): ChangeRequestItemRow {
  return {
    Id: `item-${Field}`,
    RefChangeRequests: "req-1",
    Field,
    CurrentValue: JSON.stringify(current),
    ProposedValue: JSON.stringify(proposed),
    CreateTime: "2026-10-07T09:00:00Z",
    CreatedBy: "robot",
  };
}

export const BANK = item(
  "bank_account",
  [
    {
      id: "NL91ABNA0417164300",
      account_format_code: "IBAN",
      financial_institution_branch: { id: "ABNANL2A" },
    },
  ],
  {
    id: "DE89370400440532013000",
    account_format_code: "IBAN",
    name: "Commerzbank",
  },
);
