"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { useSupplierCommunicationsConfig } from "./context";
import { useMessageRecords } from "./use-entity-records";

export function useVerifySender(conversationId: string) {
  const messages = useMessageRecords();
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();

  return useMutation({
    mutationFn: async (messageId: string) => {
      await messages.update(messageId, { Exception: null });
    },
    onSuccess: () => {
      messages.refetch();
      track?.("SupplierCommunications.SenderVerified", {
        ConversationId: conversationId,
      });
      toast.success(t("supplier_comms_sender_verified"));
    },
    onError: () => {
      toast.error(t("supplier_comms_sender_verify_failed"));
    },
  });
}
