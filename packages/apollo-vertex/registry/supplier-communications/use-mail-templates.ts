"use client";
/* oxlint-disable unicorn/prefer-top-level-await -- zod's .catch() sets a fallback value; it is no promise chain. */

import { z } from "zod";
import { DEFAULT_MAIL_TEMPLATES, type MailTemplateId } from "./mail-templates";
import {
  useCommunicationSetting,
  useSaveCommunicationSetting,
} from "./use-communication-setting";

// Stored text loads as-is, so the form flags a template that breaks the rules instead of
// silently replacing it with the default on the next save. Only a non-text value falls back.
// The settings editor is the only reader of these templates, so no other path gets unchecked text.
const storedTemplatesSchema = z.object({
  StatusInquiry: z.string().catch(DEFAULT_MAIL_TEMPLATES.StatusInquiry),
  VendorMasterChange: z
    .string()
    .catch(DEFAULT_MAIL_TEMPLATES.VendorMasterChange),
  ApprovalReminder: z.string().catch(DEFAULT_MAIL_TEMPLATES.ApprovalReminder),
} satisfies Record<MailTemplateId, z.ZodType<string>>);

export function useMailTemplates() {
  return useCommunicationSetting("MailTemplates", storedTemplatesSchema);
}

export function useSaveMailTemplates() {
  return useSaveCommunicationSetting("MailTemplates", {
    track: (track) => track("SupplierCommunications.ReplyTemplatesSaved", {}),
    saved: "supplier_comms_mail_templates_saved",
    failed: "supplier_comms_mail_templates_save_failed",
  });
}
