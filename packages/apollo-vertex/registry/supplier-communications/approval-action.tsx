"use client";

import { useState } from "react";
import type { ParseKeys } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { ApprovalSteps } from "./approval-steps";
import { ChangeReview } from "./change-review";
import { SuggestionCard, SuggestionFooter } from "./detail-layout";
import { DisabledReason } from "./disabled-reason";
import type {
  ApprovalStep,
  ConversationException,
  SupplierChange,
} from "./supplier-conversations";
import {
  type SupplierChangeDecision,
  useReviewSupplierChange,
} from "./use-review-supplier-change";

/** Why the change cannot be decided now, or null when it can. */
function decisionBlocker(
  change: SupplierChange | undefined,
  saving: boolean,
): ParseKeys | null {
  if (change == null) return "supplier_comms_approval_unavailable";
  if (change.status !== "PendingReview") return "supplier_comms_change_decided";
  if (change.fields.length === 0) return "supplier_comms_change_recording";
  return saving ? "supplier_comms_change_saving" : null;
}

function approveBlocker(
  change: SupplierChange | undefined,
  chosen: string | undefined,
  exception: ConversationException | undefined,
): ParseKeys | null {
  if (change?.unreadable) return "supplier_comms_change_unreadable_note";
  if (exception != null) return "supplier_comms_change_blocked_unverified";
  const needsChoice = change?.fields.some(
    (field) => field.candidates.length > 0,
  );
  return needsChoice && !chosen ? "supplier_comms_change_pick_replaced" : null;
}

interface ApprovalActionProps {
  steps: readonly ApprovalStep[];
  change: SupplierChange | undefined;
  exception: ConversationException | undefined;
}

export function ApprovalAction({
  steps,
  change,
  exception,
}: ApprovalActionProps) {
  const { t } = useVertexTranslation();
  const review = useReviewSupplierChange();
  const [picked, setPicked] = useState<string>();
  const chosen = picked ?? change?.replaced;
  const rejectKey = decisionBlocker(change, review.isPending);
  const approveKey = rejectKey ?? approveBlocker(change, chosen, exception);
  const rejectReason = rejectKey ? t(rejectKey) : null;
  const approveReason = approveKey ? t(approveKey) : null;
  const decide = (decision: SupplierChangeDecision) => {
    if (!change) return;
    review.mutate({
      id: change.id,
      decision,
      replaced: decision === "Approved" ? (chosen ?? null) : null,
    });
  };

  return (
    <SuggestionCard title={t("supplier_comms_proposed_change")}>
      <div className="mt-4 flex flex-col gap-6">
        <div>
          <ChangeReview
            change={change}
            chosen={chosen}
            onChoose={rejectKey ? null : setPicked}
          />
        </div>
        <ApprovalSteps steps={steps} />
      </div>
      <SuggestionFooter>
        <div className="flex flex-wrap gap-2">
          <DisabledReason reason={rejectReason}>
            <Button
              variant="outline"
              disabled={rejectReason != null}
              onClick={() => decide("Rejected")}
            >
              {t("supplier_comms_reject")}
            </Button>
          </DisabledReason>
          <DisabledReason reason={approveReason}>
            <Button
              disabled={approveReason != null}
              onClick={() => decide("Approved")}
            >
              {t("supplier_comms_approve_change")}
            </Button>
          </DisabledReason>
        </div>
      </SuggestionFooter>
    </SuggestionCard>
  );
}

export function NothingToReview() {
  const { t } = useVertexTranslation();

  return (
    <p role="status" className="text-base text-muted-foreground">
      {t("supplier_comms_change_nothing_to_review")}
    </p>
  );
}
