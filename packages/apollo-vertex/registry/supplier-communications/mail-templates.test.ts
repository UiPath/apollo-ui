import { describe, expect, it } from "vitest";

import {
  DEFAULT_MAIL_TEMPLATES,
  mailTemplatesSchema,
  TEMPLATE_RULES,
  templateProblems,
  templateSegments,
} from "./mail-templates";

const REPLY = TEMPLATE_RULES.StatusInquiry;
const REMINDER = TEMPLATE_RULES.ApprovalReminder;

const suggestionOf = (template: string, rules = REPLY) =>
  templateProblems(template, rules).map((problem) =>
    problem.kind === "unknownPlaceholder"
      ? (problem.suggestion?.text ?? null)
      : null,
  );

describe("templateProblems", () => {
  it("accepts a template with only known placeholders", () => {
    expect(
      templateProblems("Hello {{supplier_name}},\n\n{{reply_body}}", REPLY),
    ).toEqual([]);
  });

  it("requires the agent reply", () => {
    expect(templateProblems("Hello {{supplier_name}}", REPLY)).toEqual([
      { kind: "missingRequired" },
    ]);
  });

  it("requires the conversation link in the approval reminder", () => {
    expect(templateProblems("About {{subject}}", REMINDER)).toEqual([
      { kind: "missingRequired" },
    ]);
    expect(
      templateProblems(DEFAULT_MAIL_TEMPLATES.ApprovalReminder, REMINDER),
    ).toEqual([]);
  });

  it("accepts only the placeholders of the template's own email", () => {
    expect(
      templateProblems("{{message_link}} {{reply_body}}", REMINDER),
    ).toEqual([
      {
        kind: "unknownPlaceholder",
        text: "{{reply_body}}",
      },
    ]);
  });

  it("reports each unknown placeholder once", () => {
    expect(
      templateProblems("{{reply_body}} {{finding}} and {{finding}}", REPLY),
    ).toEqual([
      {
        kind: "unknownPlaceholder",
        text: "{{finding}}",
      },
    ]);
  });

  it.each([
    ["{{suplier_name}}", "{{supplier_name}}"],
    ["{{supplier}}", "{{supplier_name}}"],
    ["{{Supplier Name}}", "{{supplier_name}}"],
    ["{{reply}}", "{{reply_body}}"],
  ])("suggests the placeholder %s most likely means", (typed, expected) => {
    expect(suggestionOf(`{{reply_body}} ${typed}`)).toEqual([expected]);
  });

  it("suggests the link placeholder in the approval reminder", () => {
    expect(suggestionOf("{{message_link}} {{link}}", REMINDER)).toEqual([
      "{{message_link}}",
    ]);
  });

  it("suggests nothing for a name unlike any placeholder", () => {
    expect(suggestionOf("{{reply_body}} {{invoice_total}}")).toEqual([null]);
  });
});

describe("mailTemplatesSchema", () => {
  it("reports one issue per problem, on the workflow it belongs to", () => {
    const result = mailTemplatesSchema.safeParse({
      ...DEFAULT_MAIL_TEMPLATES,
      StatusInquiry: "Hi {{finding}}",
    });

    expect(result.success).toBe(false);
    expect(
      result.error?.issues.map((issue) => [issue.path, issue.message]),
    ).toEqual([
      [["StatusInquiry"], "missingRequired"],
      [["StatusInquiry"], "unknownPlaceholder"],
    ]);
  });
});

describe("templateSegments", () => {
  it("splits a template into text and known or unknown placeholders", () => {
    expect(
      templateSegments(
        "Hi {{supplier_name}}, {{finding}}!",
        REPLY.placeholders,
      ),
    ).toEqual([
      { start: 0, text: "Hi " },
      { start: 3, text: "{{supplier_name}}", placeholder: "known" },
      { start: 20, text: ", " },
      { start: 22, text: "{{finding}}", placeholder: "unknown" },
      { start: 33, text: "!" },
    ]);
  });

  it("returns nothing for an empty template", () => {
    expect(templateSegments("", REPLY.placeholders)).toEqual([]);
  });
});
