"use client";

import { ApprovalAction, NothingToReview } from "./approval-action";
import { DraftingCard } from "./compose-card";
import { ApprovedReplyAction, ReplyAction } from "./reply-action";
import type { ConversationTurn } from "./supplier-conversations";

interface ConversationActionProps {
  conversation: ConversationTurn;
}

export function ConversationAction({
  conversation: c,
}: ConversationActionProps) {
  if (c.drafting) return <DraftingCard />;
  if (c.reply) {
    const instance = c.flowInstances.find((i) => i.messageId === c.messageId);
    const { updatedAt } = c.reply;
    // The textarea and the copies start from the stored reply, so remount them for each stored revision.
    const revision = `${c.reply.id}:${updatedAt ?? ""}`;
    if (c.reply.status === "Approved" && instance && updatedAt) {
      return (
        <ApprovedReplyAction
          key={revision}
          conversation={c}
          reply={c.reply}
          instance={instance}
          updatedAt={updatedAt}
        />
      );
    }
    return <ReplyAction key={revision} conversation={c} reply={c.reply} />;
  }
  // A decided request keeps this block: its steps show the outcome, and its decision is no longer offered.
  if (c.steps) {
    return (
      <ApprovalAction
        // Remount for each request, so a newer one starts without the earlier replaced-account choice.
        key={c.change?.id}
        steps={c.steps}
        change={c.change}
        exception={c.exception}
      />
    );
  }
  if (c.nothingToReview) return <NothingToReview />;
  return null;
}
