"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { useSupplierCommunicationsConfig } from "./context";
import { useMessageRecords } from "./use-entity-records";
import { withMetadataFields } from "./workflow-metadata";

export function useRecheckSupplier(conversationId: string) {
  const messages = useMessageRecords();
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();

  return useMutation({
    mutationFn: async (messageId: string) => {
      const record = await messages.get(messageId);
      await messages.update(messageId, {
        WorkflowMetadata: withMetadataFields(record["WorkflowMetadata"], {
          recheck_supplier: true,
        }),
      });
    },
    onSuccess: () => {
      messages.refetch();
      track?.("SupplierCommunications.SupplierRechecked", {
        ConversationId: conversationId,
      });
      toast.success(t("supplier_comms_recheck_supplier_queued"));
    },
    onError: () => {
      toast.error(t("supplier_comms_recheck_supplier_failed"));
    },
  });
}
