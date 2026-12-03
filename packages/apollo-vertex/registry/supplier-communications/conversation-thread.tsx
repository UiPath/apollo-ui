"use client";

import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { useState } from "react";
import type { TFunction } from "react-i18next";
import { Trans } from "react-i18next";
import {
  MessageThread,
  type MessageThreadMessage,
  type MessageThreadMessageBadge,
} from "@/components/ui/message-thread";
import {
  useVertexTranslation,
  VERTEX_NAMESPACE,
} from "@/lib/vertex-translation";
import { AgentAnalysis } from "./agent-analysis";
import { ConversationAction } from "./conversation-action";
import { EXCEPTION_ACTIONS } from "./exception-actions";
import { FollowUpRecipients } from "./internal-follow-up";
import {
  EXCEPTION_DESCRIPTION_KEYS,
  EXCEPTION_LABEL_KEYS,
  EXCEPTION_TONE,
  isSuggestion,
  PENDING_LABEL_KEYS,
} from "./status-tone";
import type { ConversationTurn, ThreadMessage } from "./supplier-conversations";

function MessageTurn({ turn }: { turn: ConversationTurn }) {
  const suggestionInAnalysis = isSuggestion(turn);
  const action = <ConversationAction conversation={turn} />;

  return (
    <>
      <AgentAnalysis conversation={turn}>
        {suggestionInAnalysis && action}
      </AgentAnalysis>
      {!suggestionInAnalysis && <div className="pt-6">{action}</div>}
    </>
  );
}

const hasFooter = (m: ThreadMessage) =>
  (m.followUpsSent?.length ?? 0) > 0 || m.turn != null;

function MessageFooter({ message: m }: { message: ThreadMessage }) {
  const followUps = m.followUpsSent ?? [];

  return (
    <>
      {followUps.length > 0 && (
        <p className="text-sm text-muted-foreground">
          <Trans
            ns={VERTEX_NAMESPACE}
            i18nKey="supplier_comms_follow_up_sent"
            components={{
              recipients: <FollowUpRecipients followUps={followUps} />,
            }}
          />
        </p>
      )}
      {m.turn && <MessageTurn turn={m.turn} />}
    </>
  );
}

function badgesOf(m: ThreadMessage, t: TFunction): MessageThreadMessageBadge[] {
  const badges: MessageThreadMessageBadge[] = [];
  // An expanded message shows its pending reply or change as a card, so only the collapsed row says it waits.
  if (m.pending) {
    badges.push({
      label: t(PENDING_LABEL_KEYS[m.pending]),
      status: "warning",
      icon: CircleAlert,
      collapsedOnly: true,
    });
  }
  if (m.turn?.actionDone) {
    badges.push({
      label: t("supplier_comms_action_done"),
      status: "success",
      icon: CircleCheck,
    });
  }
  if (m.autoReply) badges.push({ label: t("supplier_comms_auto_reply") });
  if (m.notDelivered) {
    badges.push({
      label: t("supplier_comms_not_delivered"),
      status: "error",
      icon: CircleX,
    });
  }
  return badges;
}

function noticeOf(m: ThreadMessage, t: TFunction) {
  const turn = m.turn;
  const exception = turn?.exception;
  if (turn == null || exception == null) return;
  return {
    status: EXCEPTION_TONE[exception],
    label: t(EXCEPTION_LABEL_KEYS[exception]),
    description: t(EXCEPTION_DESCRIPTION_KEYS[exception]),
    content: EXCEPTION_ACTIONS[exception]?.(turn),
  };
}

function threadMessageOf(m: ThreadMessage, t: TFunction): MessageThreadMessage {
  return {
    id: m.id,
    sender: m.from,
    ...(m.sender != null && m.sender !== "" && m.sender !== m.from
      ? { senderEmail: m.sender }
      : {}),
    recipients: [m.recipients ?? t("supplier_comms_ap_team")],
    sentAt: m.receivedAt,
    subject: m.subject,
    body: m.body,
    notice: noticeOf(m, t),
    badges: badgesOf(m, t),
    // A collapsed message unmounts its footer, so collapsing it drops unsaved reply edits.
    ...(hasFooter(m) ? { footer: <MessageFooter message={m} /> } : {}),
  };
}

interface ConversationThreadProps {
  /** Oldest first. */
  messages: readonly ThreadMessage[];
}

/** Newest first; the latest message starts expanded, and so does each newer one that arrives. Auto-replies start collapsed. */
export function ConversationThread({ messages }: ConversationThreadProps) {
  const { t } = useVertexTranslation();
  const latestId = messages.findLast((m) => m.autoReply !== true)?.id;
  const [expanded, setExpanded] = useState<readonly string[]>(() =>
    latestId == null ? [] : [latestId],
  );
  const [shownLatestId, setShownLatestId] = useState(latestId);
  if (latestId !== shownLatestId) {
    setShownLatestId(latestId);
    if (latestId != null && !expanded.includes(latestId)) {
      setExpanded([...expanded, latestId]);
    }
  }

  return (
    <MessageThread
      messages={messages.map((m) => threadMessageOf(m, t))}
      expandedIds={expanded}
      onExpandedChange={setExpanded}
    />
  );
}
