"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { useSupplierCommunicationsConfig } from "./context";
import { recordApprovedOutbound } from "./approved-outbound";
import type { ReplyDraft } from "./supplier-conversations";
import { useMessageRecords } from "./use-entity-records";

const replySubject = (subject: string) =>
  /^re:/iu.test(subject) ? subject : `RE: ${subject}`;

export function useSendManualReply({
  conversationId,
  messageId,
  recipient,
  subject,
}: Readonly<{
  conversationId: string;
  messageId: string;
  recipient: string | undefined;
  subject: string;
}>) {
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();
  const records = useMessageRecords();

  return useMutation({
    mutationFn: ({ body, cc, bcc }: ReplyDraft) =>
      recordApprovedOutbound(records, {
        RefConversations: conversationId,
        InternetMessageId: `manual:${crypto.randomUUID()}`,
        ToRecipients: JSON.stringify(recipient ? [recipient] : []),
        CcRecipients: JSON.stringify(cc),
        BccRecipients: JSON.stringify(bcc),
        Subject: replySubject(subject),
        MessageBody: body,
        WorkflowMetadata: JSON.stringify({
          in_reply_to: messageId,
          manual: true,
        }),
      }),
    onSuccess: () => {
      records.refetch();
      track?.("SupplierCommunications.ManualReplySent", {
        ConversationId: conversationId,
      });
      toast.success(t("supplier_comms_manual_reply_queued"));
    },
    onError: () => {
      toast.error(t("supplier_comms_manual_reply_failed"));
    },
  });
}
