"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { useSupplierCommunicationsConfig } from "./context";
import { recordApprovedOutbound } from "./approved-outbound";
import { useMessageRecords } from "./use-entity-records";

export function useForwardToProcurement({
  conversationId,
  messageId,
  subject,
}: Readonly<{ conversationId: string; messageId: string; subject: string }>) {
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();
  const records = useMessageRecords();

  return useMutation({
    mutationFn: (note: string) =>
      recordApprovedOutbound(records, {
        RefConversations: conversationId,
        InternetMessageId: `forward:${crypto.randomUUID()}`,
        Subject: `Fw: ${subject}`,
        MessageBody: note,
        WorkflowMetadata: JSON.stringify({
          in_reply_to: messageId,
          forward: true,
        }),
      }),
    onSuccess: () => {
      records.refetch();
      track?.("SupplierCommunications.ForwardedToProcurement", {
        MessageId: messageId,
      });
      toast.success(t("supplier_comms_forward_queued"));
    },
    onError: () => {
      toast.error(t("supplier_comms_forward_failed"));
    },
  });
}
