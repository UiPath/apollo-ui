// A collection row holds the choice name; an SDK write takes the NumberId.

export const CommunicationConversationStatus = {
  Open: 0,
  Closed: 1,
} as const;

export type CommunicationConversationStatusName =
  keyof typeof CommunicationConversationStatus;

export const CommunicationMessageDirection = {
  Inbound: 0,
  Outbound: 1,
} as const;

export type CommunicationMessageDirectionName =
  keyof typeof CommunicationMessageDirection;

export const SupplierCommunicationCategory = {
  StatusInquiry: 0,
  VendorMasterChange: 1,
  Other: 2,
  AutoReply: 3,
} as const;

export type SupplierCommunicationCategoryName =
  keyof typeof SupplierCommunicationCategory;

export const SupplierCommunicationMessageException = {
  SenderNotVerified: 0,
  SupplierNotFound: 2,
  SupplierAmbiguous: 3,
} as const;

export type SupplierCommunicationMessageExceptionName =
  keyof typeof SupplierCommunicationMessageException;

export const CommunicationMessageStatus = {
  Draft: 0,
  Approved: 1,
  Sent: 2,
  Redrafting: 3,
} as const;

export type CommunicationMessageStatusName =
  keyof typeof CommunicationMessageStatus;

export const CommunicationMessageResolution = {
  Open: 0,
  Solved: 2,
} as const;

export type CommunicationMessageResolutionName =
  keyof typeof CommunicationMessageResolution;

export const CommunicationChangeRequestStatus = {
  PendingReview: 0,
  Approved: 1,
  Applied: 2,
  Rejected: 3,
  Failed: 4,
} as const;

export type CommunicationChangeRequestStatusName =
  keyof typeof CommunicationChangeRequestStatus;

type JsonText = string;

interface CommunicationSystemFields {
  Id: string;
  CreateTime: string;
  CreatedBy: string;
  UpdateTime?: string | null;
  UpdatedBy?: string | null;
}

export interface CommunicationConversation extends CommunicationSystemFields {
  ConversationKey: string;
  Subject?: string | null;
  Participants?: JsonText | null;
  AssigneeUserIds?: JsonText | null;
  Status?: CommunicationConversationStatusName | null;
  FirstReceived?: string | null;
  LastReceived?: string | null;
}

export interface CommunicationMessage extends CommunicationSystemFields {
  RefConversations?: string | null;
  InternetMessageId?: string | null;
  EmailId?: string | null;
  FromEmail?: string | null;
  ToRecipients?: JsonText | null;
  CcRecipients?: JsonText | null;
  BccRecipients?: JsonText | null;
  Subject?: string | null;
  Direction?: CommunicationMessageDirectionName | null;
  SentDateTime?: string | null;
  Received?: string | null;
  MessageBody?: string | null;
  Category?: SupplierCommunicationCategoryName | null;
  WorkflowMetadata?: JsonText | null;
  Exception?: SupplierCommunicationMessageExceptionName | null;
  Status?: CommunicationMessageStatusName | null;
  Resolution?: CommunicationMessageResolutionName | null;
  InstanceId?: string | null;
  FolderKey?: string | null;
  IsDelivered?: boolean | null;
}

export interface CommunicationChangeRequest extends CommunicationSystemFields {
  RefMessages: string;
  Status?: CommunicationChangeRequestStatusName | null;
  ReviewedBy?: string | null;
  ResolutionNote?: string | null;
  ReplacedValue?: JsonText | null;
  WorkflowMetadata?: JsonText | null;
}

export interface CommunicationChangeRequestItem
  extends CommunicationSystemFields {
  RefChangeRequests: string;
  Field?: string | null;
  CurrentValue?: JsonText | null;
  ProposedValue?: JsonText | null;
  TargetId?: string | null;
}

export interface CommunicationSetting extends CommunicationSystemFields {
  Key: string;
  Value: JsonText;
}
