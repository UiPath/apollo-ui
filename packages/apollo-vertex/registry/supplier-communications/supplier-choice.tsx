"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { DisabledReason } from "./disabled-reason";
import type { SupplierConversation } from "./supplier-conversations";
import { useSelectSupplier } from "./use-select-supplier";

interface SupplierChoiceProps {
  conversationId: string;
  messageId: string;
  choice: NonNullable<SupplierConversation["supplierChoice"]>;
  /** The draft to redraft for the chosen supplier. */
  draftId?: string;
}

export function SupplierChoice({
  conversationId,
  messageId,
  choice,
  draftId,
}: SupplierChoiceProps) {
  const { t } = useVertexTranslation();
  const select = useSelectSupplier(conversationId);
  const [selectedId, setSelectedId] = useState("");
  const selected = choice.candidates.find((c) => c.id === selectedId);
  const savingReason = select.isPending
    ? t("supplier_comms_setting_supplier")
    : null;
  const useReason =
    savingReason ??
    (selected == null ? t("supplier_comms_choose_supplier_first") : null);

  return (
    <div>
      <div className="flex items-center gap-2">
        <Select
          value={selectedId}
          onValueChange={setSelectedId}
          disabled={savingReason != null}
        >
          <DisabledReason reason={savingReason}>
            <SelectTrigger
              size="sm"
              aria-label={t("supplier_comms_choose_supplier")}
              className="min-w-64"
            >
              <SelectValue placeholder={t("supplier_comms_choose_supplier")} />
            </SelectTrigger>
          </DisabledReason>
          <SelectContent>
            {choice.candidates.map((candidate) => (
              <SelectItem key={candidate.id} value={candidate.id}>
                {candidate.name}
                <span className="text-muted-foreground">{candidate.id}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DisabledReason reason={useReason}>
          <Button
            size="sm"
            disabled={useReason != null}
            onClick={() => {
              if (selected == null) return;
              select.mutate({ messageId, candidate: selected, draftId });
            }}
          >
            {t("supplier_comms_use_supplier")}
          </Button>
        </DisabledReason>
      </div>
      {selected && (
        <p className="mt-1.5 text-sm text-muted-foreground">
          {selected.senderVerified
            ? t("supplier_comms_candidate_sender_verified")
            : t("supplier_comms_candidate_sender_not_verified")}
        </p>
      )}
      {choice.matchCount > choice.candidates.length && (
        <p className="mt-1.5 text-sm text-muted-foreground">
          {t("supplier_comms_candidates_capped", {
            shown: choice.candidates.length,
            total: choice.matchCount,
          })}
        </p>
      )}
    </div>
  );
}
