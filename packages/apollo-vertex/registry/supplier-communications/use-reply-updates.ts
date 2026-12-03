"use client";

import { useMutation } from "@tanstack/react-query";
import type { ParseKeys } from "react-i18next";
import { toast } from "sonner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import type { TrackSupplierCommunicationsEvent } from "./config";
import { useSupplierCommunicationsConfig } from "./context";
import type { ReplyDraft } from "./supplier-conversations";
import { CommunicationMessageStatus } from "./types";
import { useMessageRecords } from "./use-entity-records";

interface ReplyInput {
  messageId: string;
}

interface ReplyEditInput extends ReplyInput, ReplyDraft {}

const draftFields = ({ body, cc, bcc }: ReplyEditInput) => ({
  MessageBody: body,
  CcRecipients: JSON.stringify(cc),
  BccRecipients: JSON.stringify(bcc),
});

interface ReplyApprovalInput extends ReplyEditInput {
  /** The draft's WorkflowMetadata to store with the approval, when the reviewer changed it. */
  metadata?: string;
}

interface ReplyUpdate<TInput extends ReplyInput> {
  fields: (input: TInput) => Record<string, unknown>;
  track: (
    track: TrackSupplierCommunicationsEvent,
    ConversationId: string,
  ) => void;
  successKey: ParseKeys;
  failureKey: ParseKeys;
}

function useUpdateReply<TInput extends ReplyInput>(
  conversationId: string,
  update: ReplyUpdate<TInput>,
) {
  const messages = useMessageRecords();
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();

  return useMutation({
    mutationFn: async (input: TInput) => {
      await messages.update(input.messageId, update.fields(input));
    },
    onSuccess: () => {
      messages.refetch();
      if (track) update.track(track, conversationId);
      toast.success(t(update.successKey));
    },
    onError: () => {
      toast.error(t(update.failureKey));
    },
  });
}

/** Approving saves the reviewed text and copies too: the send function sends what is stored. */
export function useApproveReply(conversationId: string) {
  return useUpdateReply<ReplyApprovalInput>(conversationId, {
    // Only a single-record update raises the Data Fabric event that starts the send.
    fields: ({ metadata, ...input }) => ({
      ...draftFields(input),
      Status: CommunicationMessageStatus.Approved,
      ...(metadata == null ? {} : { WorkflowMetadata: metadata }),
    }),
    track: (track, ConversationId) =>
      track("SupplierCommunications.ReplyApproved", { ConversationId }),
    successKey: "supplier_comms_reply_approved",
    failureKey: "supplier_comms_reply_approve_failed",
  });
}

export function useSaveReply(conversationId: string) {
  return useUpdateReply<ReplyEditInput>(conversationId, {
    // A reply whose send failed can still be Approved, and the Flow sends any Approved reply it hears updated.
    fields: (input) => ({
      ...draftFields(input),
      Status: CommunicationMessageStatus.Draft,
    }),
    track: (track, ConversationId) =>
      track("SupplierCommunications.ReplySaved", { ConversationId }),
    successKey: "supplier_comms_reply_saved",
    failureKey: "supplier_comms_reply_save_failed",
  });
}

export function useRedraftReply(conversationId: string) {
  return useUpdateReply<ReplyInput>(conversationId, {
    // The status change raises the Data Fabric event that starts the inquiry agent.
    fields: () => ({ Status: CommunicationMessageStatus.Redrafting }),
    track: (track, ConversationId) =>
      track("SupplierCommunications.RedraftRequested", { ConversationId }),
    successKey: "supplier_comms_redraft_requested",
    failureKey: "supplier_comms_redraft_failed",
  });
}
