import type { ParseKeys, TFunction } from "react-i18next";
import { z } from "zod";

import { catchError } from "./catch-error";
import {
  type ApprovalStep,
  type ApprovalStepState,
  SUPPLIER_CHANGE_STATUSES,
  type SupplierChange,
  type SupplierChangeCandidate,
  type SupplierChangeStatus,
  type SupplierConversation,
} from "./supplier-conversations";

import type {
  CommunicationChangeRequest,
  CommunicationChangeRequestItem,
} from "./types";

export type ChangeRequestRow = CommunicationChangeRequest;
export type ChangeRequestItemRow = CommunicationChangeRequestItem;

export interface ChangeRequestWithItems {
  request: ChangeRequestRow;
  items: readonly ChangeRequestItemRow[];
}

/** A UBL PayeeFinancialAccount row: the IBAN, or the domestic number when the format is BBAN. */
const bankAccountSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  account_format_code: z.enum(["IBAN", "BBAN"]).nullish(),
  financial_institution_branch: z
    .object({ id: z.string().nullish() })
    .nullish(),
});

type BankAccount = z.infer<typeof bankAccountSchema>;

function bicOf(account: BankAccount): string | null | undefined {
  return account.financial_institution_branch?.id;
}

function joined(parts: Array<string | null | undefined>, separator: string) {
  return parts.filter((part) => part != null && part !== "").join(separator);
}

function showAccount(account: BankAccount): string {
  return joined([account.id, bicOf(account), account.name], " · ");
}

/** A display for one JSON value, or null when the value does not parse. */
function display<T>(schema: z.ZodType<T>, format: (value: T) => string) {
  return (raw: string | null | undefined): string | null => {
    if (raw == null) return null;
    const [error, result] = catchError(() => {
      const parsed = schema.safeParse(JSON.parse(raw));
      return parsed.success ? format(parsed.data) : null;
    });
    return error ? null : result;
  };
}

interface FieldDisplay {
  label: ParseKeys;
  current: (raw: string | null | undefined) => string | null;
  proposed: (raw: string | null | undefined) => string | null;
  /** Each value on file, for a field that can hold several. */
  candidates?: (raw: string | null | undefined) => SupplierChangeCandidate[];
}

function accountKey(value: string | null | undefined): string {
  return (value ?? "").toUpperCase().replaceAll(/[^0-9A-Z]/gu, "");
}

// As apply-supplier-change compares them: without spaces, ignoring case.
function compact(value: string): string {
  return value.replaceAll(/\s/gu, "").toUpperCase();
}

// Both rows of one account carry the bank record's details, so a detail on one row only means two accounts.
function sameDetail(
  a: string | null | undefined,
  b: string | null | undefined,
) {
  return compact(a ?? "") === compact(b ?? "");
}

/** A domestic number inside an IBAN's account part, with the same bank details, is that IBAN's account. */
function partOfIban(row: BankAccount, iban: BankAccount): boolean {
  const number = accountKey(row.id).replace(/^0+/u, "");
  return (
    number !== "" &&
    accountKey(iban.id).slice(4).includes(number) &&
    sameDetail(bicOf(row), bicOf(iban)) &&
    sameDetail(row.name, iban.name)
  );
}

/** UBL lists an account that has both an IBAN and a domestic number as two rows; this is one per account. */
function distinctAccounts(rows: readonly BankAccount[]): BankAccount[] {
  const ibans = rows.filter((row) => row.account_format_code === "IBAN");
  return rows.filter(
    (row) =>
      row.account_format_code !== "BBAN" ||
      !ibans.some((iban) => partOfIban(row, iban)),
  );
}

function accountCandidates(
  raw: string | null | undefined,
): SupplierChangeCandidate[] {
  const [error, candidates] = catchError(() => {
    const accounts = z
      .array(bankAccountSchema)
      .safeParse(JSON.parse(raw ?? "[]"));
    return accounts.success
      ? distinctAccounts(accounts.data).map((account) => ({
          label: showAccount(account),
          value: JSON.stringify(account),
        }))
      : [];
  });
  return error ? [] : candidates;
}

/** More than one value on file means the reviewer picks the one the proposal replaces. */
function choiceOf(
  field: FieldDisplay | undefined,
  raw: string | null | undefined,
): SupplierChangeCandidate[] {
  const candidates = field?.candidates?.(raw) ?? [];
  return candidates.length < 2 ? [] : candidates;
}

// Keyed by the item's Field, in the order the reviewer reads them; mirrors FIELDS in supplier_change_requests.py.
const FIELDS = new Map<string, FieldDisplay>([
  [
    "bank_account",
    {
      label: "supplier_comms_change_field_bank_account",
      current: display(z.array(bankAccountSchema), (accounts) =>
        accounts.map((account) => showAccount(account)).join("; "),
      ),
      proposed: display(bankAccountSchema, showAccount),
      candidates: accountCandidates,
    },
  ],
]);

const FIELD_ORDER = [...FIELDS.keys()];

type StepView = [state: ApprovalStepState, sub: ParseKeys];

const REVIEW_STEP: Record<SupplierChangeStatus, StepView> = {
  PendingReview: ["current", "supplier_comms_change_review_pending"],
  Approved: ["done", "supplier_comms_change_review_approved"],
  Applied: ["done", "supplier_comms_change_review_approved"],
  Failed: ["done", "supplier_comms_change_review_approved"],
  Rejected: ["done", "supplier_comms_change_review_rejected"],
};

const FINAL_APPROVAL_STEP: Record<SupplierChangeStatus, StepView> = {
  PendingReview: ["pending", "supplier_comms_change_final_approval_next"],
  Approved: ["current", "supplier_comms_change_final_approval_sending"],
  Applied: ["current", "supplier_comms_change_final_approval_sent"],
  Failed: ["pending", "supplier_comms_change_final_approval_not_updated"],
  Rejected: ["pending", "supplier_comms_change_final_approval_rejected"],
};

// The notes the proposal agent and apply-supplier-change record, as translation keys.
const RESOLUTION_NOTES = [
  "supplier_comms_change_note_already_held",
  "supplier_comms_change_note_replaced_not_reviewed",
  "supplier_comms_change_note_replaced_not_chosen",
  "supplier_comms_change_note_edited",
  "supplier_comms_change_note_unreadable",
  "supplier_comms_change_note_invalid_account",
  "supplier_comms_change_note_source_unreadable",
  "supplier_comms_change_note_write_refused",
  "supplier_comms_change_note_reviewer_unknown",
  "supplier_comms_change_note_changed_since_review",
  "supplier_comms_change_note_write_not_shown",
] as const satisfies readonly ParseKeys[];

/** The note in the reviewer's language; an older note recorded as text shows as it is. */
function resolutionNoteOf(
  note: string | null | undefined,
  t: TFunction,
): string | undefined {
  if (!note) return;
  const key = RESOLUTION_NOTES.find((known) => known === note);
  return key ? t(key) : note;
}

function statusOf(row: ChangeRequestRow): SupplierChangeStatus {
  return (
    SUPPLIER_CHANGE_STATUSES.find((status) => status === row.Status) ??
    "PendingReview"
  );
}

function stepsFor(status: SupplierChangeStatus, t: TFunction): ApprovalStep[] {
  const [reviewState, reviewSub] = REVIEW_STEP[status];
  const [finalState, finalSub] = FINAL_APPROVAL_STEP[status];
  return [
    {
      state: "done",
      title: t("supplier_comms_change_step_detected"),
      sub: t("supplier_comms_change_step_detected_sub"),
    },
    {
      state: reviewState,
      title: t("supplier_comms_change_step_review"),
      sub: t(reviewSub),
    },
    {
      state: finalState,
      title: t("supplier_comms_change_step_final_approval"),
      sub: t(finalSub),
    },
  ];
}

// A proposed value that shows nothing tells the reviewer nothing, so it counts as unreadable.
function shownOrNull(text: string | null | undefined): string | null {
  return text == null || text === "" ? null : text;
}

function fieldRank(item: ChangeRequestItemRow): number {
  const rank = FIELD_ORDER.indexOf(item.Field ?? "");
  return rank === -1 ? FIELD_ORDER.length : rank;
}

/**
 * An unknown field or a value that does not parse makes the whole change unreadable.
 * @lintignore exported for change-request-mapping.spec
 */
export function toSupplierChange(
  { request, items }: ChangeRequestWithItems,
  t: TFunction,
): SupplierChange {
  const shown = items
    .toSorted((a, b) => fieldRank(a) - fieldRank(b))
    .map((item) => {
      const field = FIELDS.get(item.Field ?? "");
      return {
        itemId: item.Id,
        label: field ? t(field.label) : (item.Field ?? ""),
        current: field?.current(item.CurrentValue) ?? null,
        proposed: shownOrNull(field?.proposed(item.ProposedValue)),
        candidates: choiceOf(field, item.CurrentValue),
      };
    });
  const unreadableText = t("supplier_comms_change_unreadable");
  return {
    id: request.Id,
    status: statusOf(request),
    fields: shown.map((field) => ({
      ...field,
      current: field.current ?? unreadableText,
      proposed: field.proposed ?? unreadableText,
    })),
    // Only readability: the proposal agent records valid accounts and the apply function checks again.
    unreadable: shown.some(
      (field) => field.current == null || field.proposed == null,
    ),
    resolutionNote: resolutionNoteOf(request.ResolutionNote, t),
    ...(request.ReplacedValue == null
      ? {}
      : { replaced: request.ReplacedValue }),
  };
}

/**
 * The latest request in the conversation that still waits for review, so a newer email cannot hide
 * it; without one, the request of the message the conversation is classified by. With its approval steps.
 */
export function changeRequestFields(
  requests: readonly ChangeRequestWithItems[],
  messageId: string,
  t: TFunction,
): Pick<SupplierConversation, "change" | "steps"> {
  const pending = requests.filter(
    ({ request }) => statusOf(request) === "PendingReview",
  );
  const shown =
    pending.length > 0
      ? pending
      : requests.filter(({ request }) => request.RefMessages === messageId);
  const latest = shown
    .toSorted((a, b) =>
      a.request.CreateTime.localeCompare(b.request.CreateTime),
    )
    .at(-1);
  if (latest == null) return {};
  const change = toSupplierChange(latest, t);
  return { change, steps: stepsFor(change.status, t) };
}
