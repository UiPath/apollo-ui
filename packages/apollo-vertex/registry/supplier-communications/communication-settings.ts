/** The `CommunicationSettings` rows by Key. The deploy seeds them with these defaults. */
export interface CommunicationSettings {
  MailTemplates: {
    StatusInquiry: string;
    VendorMasterChange: string;
    ApprovalReminder: string;
  };
  Mailbox: string;
  /** In hours; `null` sends no reminders. */
  ApprovalReminderAfter: number | null;
}

export const COMMUNICATION_SETTING_DEFAULTS: CommunicationSettings = {
  MailTemplates: {
    StatusInquiry:
      "Hello {{supplier_name}},\n\n{{reply_body}}\n\nKind regards,\nAccounts Payable",
    VendorMasterChange:
      "Hello {{supplier_name}},\n\n{{reply_body}}\n\nKind regards,\nAccounts Payable",
    ApprovalReminder:
      'Hello,\n\nThe supplier email "{{subject}}" waits for your approval.\n\nReview it here: {{message_link}}\n\nKind regards,\nAccounts Payable',
  },
  Mailbox: "",
  ApprovalReminderAfter: null,
};

export type CommunicationSettingKey = keyof CommunicationSettings;
