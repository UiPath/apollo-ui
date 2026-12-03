"use client";

import { useEffect, useEffectEvent } from "react";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { ActivityLog } from "./activity-log";
import { useSupplierCommunicationsConfig } from "./context";
import { ConversationHeader } from "./conversation-header";
import { ConversationThread } from "./conversation-thread";
import type { SupplierConversation } from "./supplier-conversations";

function ConversationBody({
  conversation: c,
}: {
  conversation: SupplierConversation;
}) {
  const { track } = useSupplierCommunicationsConfig();

  const trackOpened = useEffectEvent((conversationId: string) => {
    track?.("SupplierCommunications.ConversationOpened", {
      ConversationId: conversationId,
    });
  });

  useEffect(() => {
    trackOpened(c.id);
  }, [c.id]);

  return (
    <div className="relative size-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[800px] flex-col px-8 pt-8 pb-14">
        <ConversationHeader conversation={c} />
        <ConversationThread messages={c.messages} />
        <ActivityLog conversation={c} />
      </div>
    </div>
  );
}

interface ConversationDetailProps {
  conversation: SupplierConversation | null;
}

/** The selected conversation with its actions, or a hint to pick one. */
export function ConversationDetail({ conversation }: ConversationDetailProps) {
  const { t } = useVertexTranslation();

  if (!conversation) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <p className="text-sm text-muted-foreground">
          {t("supplier_comms_pick_conversation")}
        </p>
      </div>
    );
  }

  return <ConversationBody key={conversation.id} conversation={conversation} />;
}
