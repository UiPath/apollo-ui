import type { ParseKeys } from "react-i18next";
import { z } from "zod";

import { COMMUNICATION_SETTING_DEFAULTS } from "./communication-settings";
import type { WorkflowId } from "./supplier-conversations";

// A message that is not classified gets no reply, so it has no template.
const REPLY_WORKFLOW_IDS = [
  "StatusInquiry",
  "VendorMasterChange",
] as const satisfies readonly WorkflowId[];

export const MAIL_TEMPLATE_IDS = [
  ...REPLY_WORKFLOW_IDS,
  "ApprovalReminder",
] as const;

export type MailTemplateId = (typeof MAIL_TEMPLATE_IDS)[number];

export type MailTemplates = Record<MailTemplateId, string>;

export interface Placeholder {
  text: string;
  labelKey: ParseKeys;
}

export interface TemplateRules {
  placeholders: readonly Placeholder[];
  required: Placeholder;
  missingKey: ParseKeys;
}

const SUPPLIER_NAME = {
  text: "{{supplier_name}}",
  labelKey: "supplier_comms_placeholder_supplier_name",
} as const satisfies Placeholder;

const REPLY_BODY = {
  text: "{{reply_body}}",
  labelKey: "supplier_comms_placeholder_reply_body",
} as const satisfies Placeholder;

const SUBJECT = {
  text: "{{subject}}",
  labelKey: "supplier_comms_placeholder_subject",
} as const satisfies Placeholder;

const MESSAGE_LINK = {
  text: "{{message_link}}",
  labelKey: "supplier_comms_placeholder_message_link",
} as const satisfies Placeholder;

const REPLY_RULES: TemplateRules = {
  placeholders: [SUPPLIER_NAME, REPLY_BODY],
  required: REPLY_BODY,
  missingKey: "supplier_comms_mail_template_missing_reply_body",
};

export const TEMPLATE_RULES: Record<MailTemplateId, TemplateRules> = {
  StatusInquiry: REPLY_RULES,
  VendorMasterChange: REPLY_RULES,
  ApprovalReminder: {
    placeholders: [SUBJECT, MESSAGE_LINK],
    required: MESSAGE_LINK,
    missingKey: "supplier_comms_mail_template_missing_message_link",
  },
};

export const DEFAULT_MAIL_TEMPLATES: MailTemplates =
  COMMUNICATION_SETTING_DEFAULTS.MailTemplates;

export type TemplateProblem =
  | { kind: "missingRequired" }
  | {
      kind: "unknownPlaceholder";
      text: string;
      suggestion?: Placeholder;
    };

const PLACEHOLDER_PATTERN = /\{\{[^{}]*\}\}/gu;

const normalized = (token: string) =>
  token.toLowerCase().replaceAll(/[^a-z0-9]/gu, "");

// Both names are normalized to a-z0-9 first, so indexing by UTF-16 unit is safe.
function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 0; i < a.length; i++) {
    const current = [i + 1];
    for (let j = 0; j < b.length; j++) {
      const substitution = (previous[j] ?? 0) + (a[i] === b[j] ? 0 : 1);
      current.push(
        Math.min(
          (previous[j + 1] ?? 0) + 1,
          (current[j] ?? 0) + 1,
          substitution,
        ),
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}

function looksLike(typed: string, known: string): boolean {
  if (typed === "") return false;
  if (known.includes(typed) || typed.includes(known)) return true;
  return (
    editDistance(typed, known) <= Math.max(2, Math.floor(known.length / 3))
  );
}

function suggestPlaceholder(
  token: string,
  placeholders: readonly Placeholder[],
): Placeholder | undefined {
  const typed = normalized(token);
  return placeholders.find((placeholder) =>
    looksLike(typed, normalized(placeholder.text)),
  );
}

const isKnownPlaceholder = (
  token: string,
  placeholders: readonly Placeholder[],
) => placeholders.some((placeholder) => placeholder.text === token);

export interface TemplateSegment {
  start: number;
  text: string;
  placeholder?: "known" | "unknown";
}

export function templateSegments(
  template: string,
  placeholders: readonly Placeholder[],
): TemplateSegment[] {
  const segments: TemplateSegment[] = [];
  let start = 0;
  for (const { 0: token, index } of template.matchAll(PLACEHOLDER_PATTERN)) {
    if (index > start) {
      segments.push({ start, text: template.slice(start, index) });
    }
    segments.push({
      start: index,
      text: token,
      placeholder: isKnownPlaceholder(token, placeholders)
        ? "known"
        : "unknown",
    });
    start = index + token.length;
  }
  if (start < template.length) {
    segments.push({ start, text: template.slice(start) });
  }
  return segments;
}

export function templateProblems(
  template: string,
  rules: TemplateRules,
): TemplateProblem[] {
  const unknown = new Set(
    [...template.matchAll(PLACEHOLDER_PATTERN)]
      .map(([token]) => token)
      .filter((token) => !isKnownPlaceholder(token, rules.placeholders)),
  );
  const problems: TemplateProblem[] = [...unknown].map((token) => ({
    kind: "unknownPlaceholder",
    text: token,
    suggestion: suggestPlaceholder(token, rules.placeholders),
  }));
  return template.includes(rules.required.text)
    ? problems
    : [{ kind: "missingRequired" }, ...problems];
}

const templateSchema = (rules: TemplateRules) =>
  z.string().superRefine((template, ctx) => {
    for (const problem of templateProblems(template, rules)) {
      ctx.addIssue({ code: "custom", message: problem.kind });
    }
  });

export const mailTemplatesSchema = z.object({
  StatusInquiry: templateSchema(TEMPLATE_RULES.StatusInquiry),
  VendorMasterChange: templateSchema(TEMPLATE_RULES.VendorMasterChange),
  ApprovalReminder: templateSchema(TEMPLATE_RULES.ApprovalReminder),
} satisfies Record<MailTemplateId, z.ZodType<string>>);
