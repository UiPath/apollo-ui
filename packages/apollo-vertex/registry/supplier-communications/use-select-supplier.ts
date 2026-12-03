"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { useSupplierCommunicationsConfig } from "./context";
import type { SupplierCandidate } from "./supplier-conversations";
import {
  CommunicationMessageStatus,
  SupplierCommunicationMessageException,
} from "./types";
import { useMessageRecords } from "./use-entity-records";
import { withMetadataFields } from "./workflow-metadata";

interface SelectSupplierInput {
  messageId: string;
  candidate: SupplierCandidate;
  /** The message's unsent draft reply, written before the supplier was known. */
  draftId?: string;
}

export function useSelectSupplier(conversationId: string) {
  const messages = useMessageRecords();
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();

  return useMutation({
    mutationFn: async ({
      messageId,
      candidate,
      draftId,
    }: SelectSupplierInput) => {
      const record = await messages.get(messageId);
      await messages.update(messageId, {
        WorkflowMetadata: withMetadataFields(record["WorkflowMetadata"], {
          supplier_id: candidate.id,
          supplier_name: candidate.name,
          match_confidence: "exact",
        }),
        Exception: candidate.senderVerified
          ? null
          : SupplierCommunicationMessageException.SenderNotVerified,
      });
      // The Flow redrafts it, now addressed to the chosen supplier.
      if (draftId) {
        await messages.update(draftId, {
          Status: CommunicationMessageStatus.Redrafting,
        });
      }
    },
    onSuccess: () => {
      messages.refetch();
      track?.("SupplierCommunications.SupplierSelected", {
        ConversationId: conversationId,
      });
      toast.success(t("supplier_comms_supplier_selected"));
    },
    onError: () => {
      toast.error(t("supplier_comms_supplier_select_failed"));
    },
  });
}
