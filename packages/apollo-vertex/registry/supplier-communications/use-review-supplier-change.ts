"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { useSupplierCommunicationsConfig } from "./context";
import { CommunicationChangeRequestStatus } from "./types";
import { useEntityRecords } from "./use-entity-records";

export type SupplierChangeDecision = "Approved" | "Rejected";

/** Deciding sets the request's Status, which starts apply-supplier-change. */
export function useReviewSupplierChange() {
  const requests = useEntityRecords("CommunicationChangeRequests");
  const { t } = useVertexTranslation();
  const { track } = useSupplierCommunicationsConfig();

  return useMutation({
    mutationFn: async ({
      id,
      decision,
      replaced,
    }: {
      id: string;
      decision: SupplierChangeDecision;
      /** The account on file the new one replaces, when the reviewer had to choose. */
      replaced: string | null;
    }) => {
      const Status = CommunicationChangeRequestStatus[decision];
      // Only a single-record update raises the Data Fabric event that starts the apply function,
      // so the choice travels in the same update as the decision. apply-supplier-change reads
      // ReplacedValue and passes it to the source-system write as the account to replace.
      await requests.update(
        id,
        replaced ? { Status, ReplacedValue: replaced } : { Status },
      );
    },
    onSuccess: (_data, { decision }) => {
      requests.refetch();
      track?.("SupplierCommunications.ChangeReviewed", { Decision: decision });
      toast.success(
        decision === "Approved"
          ? t("supplier_comms_change_approved")
          : t("supplier_comms_change_rejected"),
      );
    },
    onError: () => {
      toast.error(t("supplier_comms_change_review_failed"));
    },
  });
}
