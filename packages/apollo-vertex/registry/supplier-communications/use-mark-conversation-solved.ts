"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { useSupplierCommunicationsConfig } from "./context";
import { CommunicationConversationStatus } from "./types";
import { useEntityRecords } from "./use-entity-records";

export function useMarkConversationSolved(conversationId: string) {
  const conversations = useEntityRecords("CommunicationConversations");
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();

  return useMutation({
    mutationFn: async () => {
      // The status change raises the Data Fabric event that files the thread's messages.
      await conversations.update(conversationId, {
        Status: CommunicationConversationStatus.Closed,
      });
    },
    onSuccess: () => {
      conversations.refetch();
      track?.("SupplierCommunications.ConversationSolved", {
        ConversationId: conversationId,
      });
      toast.success(t("supplier_comms_conversation_solved"));
    },
    onError: () => {
      toast.error(t("supplier_comms_mark_solved_failed"));
    },
  });
}
