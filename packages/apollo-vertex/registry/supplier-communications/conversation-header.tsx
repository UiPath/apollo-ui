"use client";

import { CircleCheck, Reply } from "lucide-react";
import { useState } from "react";
import { MessageThreadHeader } from "@/components/ui/message-thread";
import type { Action } from "@/lib/action";
import { formatRelativeTime } from "@/lib/relative-time";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { ConversationParticipants } from "./conversation-participants";
import { latestTurnOf, ManualReplyDialog } from "./manual-reply";
import { MarkSolvedDialog } from "./mark-solved-dialog";
import { STATUS_LABEL_KEYS, STATUS_TONE } from "./status-tone";
import type {
  ConversationTurn,
  SupplierConversation,
} from "./supplier-conversations";
import { useMarkConversationSolved } from "./use-mark-conversation-solved";

const isChangeInFlight = (turn: ConversationTurn) =>
  turn.change?.status === "PendingReview" || turn.change?.status === "Approved";

// Solving ends the instance of every message, so a send or change still under way would never finish.
function canMarkSolved(c: SupplierConversation): boolean {
  return !c.messages.some(
    ({ turn }) =>
      turn != null &&
      (turn.sending === true ||
        turn.reply?.status === "Approved" ||
        isChangeInFlight(turn)),
  );
}

interface ConversationHeaderProps {
  conversation: SupplierConversation;
}

export function ConversationHeader({
  conversation: c,
}: ConversationHeaderProps) {
  const { t, i18n } = useVertexTranslation();
  const markSolved = useMarkConversationSolved(c.id);
  const [replying, setReplying] = useState(false);
  const [confirmingSolved, setConfirmingSolved] = useState(false);
  const open = c.status === "Open";
  const solvable = open && canMarkSolved(c);

  const actions: Action[] = [];
  if (solvable) {
    actions.push({
      label: t("supplier_comms_mark_solved"),
      icon: CircleCheck,
      disabled: markSolved.isPending,
      onClick: () => setConfirmingSolved(true),
    });
  }
  if (open) {
    actions.push({
      label: t("supplier_comms_reply"),
      icon: Reply,
      // The exception notice of the latest email says why.
      disabled: latestTurnOf(c).exception != null,
      onClick: () => setReplying(true),
    });
  }

  const meta =
    c.thread &&
    [
      t("supplier_comms_thread_started", {
        age: formatRelativeTime(c.thread.startedAt, { locale: i18n.language }),
      }),
      t(
        c.thread.messageCount === 1
          ? "supplier_comms_thread_messages_one"
          : "supplier_comms_thread_messages_other",
        { count: c.thread.messageCount },
      ),
    ].join(" · ");

  return (
    <div className="pb-6">
      <MessageThreadHeader
        className="pb-0"
        title={c.subject}
        badge={{
          label: t(STATUS_LABEL_KEYS[c.status]),
          status: STATUS_TONE[c.status],
        }}
        meta={meta}
        actions={actions}
      />
      <ConversationParticipants
        emails={c.participants ?? []}
        assigneeIds={c.assigneeIds ?? []}
      />
      {open && (
        <>
          <ManualReplyDialog
            conversation={c}
            open={replying}
            onOpenChange={setReplying}
          />
          <MarkSolvedDialog
            // A send or change can start while the dialog is open.
            open={confirmingSolved && solvable}
            onOpenChange={setConfirmingSolved}
            onConfirm={() => {
              if (solvable) markSolved.mutate();
            }}
          />
        </>
      )}
    </div>
  );
}
