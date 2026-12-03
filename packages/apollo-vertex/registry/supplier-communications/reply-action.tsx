"use client";

import { useRef, useState } from "react";
import type { TFunction } from "react-i18next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { ComposeCard } from "./compose-card";
import { Sender } from "./detail-layout";
import { NotifyFollowUp } from "./internal-follow-up";
import { type SendFailure, withoutFollowUps } from "./reply-metadata";
import { APPROVE_BLOCKED_KEYS, EXCEPTION_TONE_ICON } from "./status-tone";
import type {
  ConversationTurn,
  FlowInstance,
  ReplyDraft,
} from "./supplier-conversations";
import { type FailedSend, useFailedSend } from "./use-flow-trail";
import {
  useApproveReply,
  useRedraftReply,
  useSaveReply,
} from "./use-reply-updates";

function solvedReason(c: ConversationTurn, t: TFunction): string | null {
  return c.status === "Closed"
    ? t("supplier_comms_approve_blocked_solved")
    : null;
}

function approveBlockedReason(
  c: ConversationTurn,
  t: TFunction,
): string | null {
  const solved = solvedReason(c, t);
  if (solved != null) return solved;
  return c.exception == null ? null : t(APPROVE_BLOCKED_KEYS[c.exception]);
}

type Reply = NonNullable<ConversationTurn["reply"]>;

type ReplyFailure = SendFailure & Partial<Pick<FailedSend, "resendable">>;

function SendFailedAlert({ failure }: { failure: ReplyFailure }) {
  const { t } = useVertexTranslation();
  const Icon = EXCEPTION_TONE_ICON.error;

  return (
    <Alert status="error" visual="tinted">
      <Icon aria-hidden />
      <AlertTitle>{t("supplier_comms_send_failed")}</AlertTitle>
      <AlertDescription>
        <p>{failure.reason}</p>
        {failure.uncertain && (
          <p>{t("supplier_comms_send_failed_uncertain")}</p>
        )}
        {failure.resendable === false && (
          <p>{t("supplier_comms_send_failed_stopped")}</p>
        )}
      </AlertDescription>
    </Alert>
  );
}

/** A failed send is a draft again, unless whatever would send it has stopped. */
function replyStateOf(reply: Reply, failure: ReplyFailure | undefined) {
  if (failure == null) {
    return { status: reply.status, sending: reply.status === "Approved" };
  }
  return failure.resendable === false
    ? { status: reply.status, sending: false }
    : { status: "Draft" as const, sending: false };
}

interface ReplyActionProps {
  conversation: ConversationTurn;
  reply: Reply;
  failure?: ReplyFailure;
}

export function ReplyAction({
  conversation: c,
  reply,
  failure = reply.sendError,
}: ReplyActionProps) {
  const { t } = useVertexTranslation();
  const replyRef = useRef<HTMLTextAreaElement>(null);
  const [notify, setNotify] = useState(true);
  const approve = useApproveReply(c.id);
  const save = useSaveReply(c.id);
  const redraft = useRedraftReply(c.id);

  const pendingKey = (
    [
      [approve.isPending, "supplier_comms_approving_reply"],
      [save.isPending, "supplier_comms_saving_edit"],
      [redraft.isPending, "supplier_comms_requesting_redraft"],
    ] as const
  ).find(([isPending]) => isPending)?.[1];
  const pendingReason = pendingKey ? t(pendingKey) : null;
  const blockedReason = approveBlockedReason(c, t);
  const editReason = pendingReason ?? solvedReason(c, t);
  const followUps = reply.followUps ?? [];

  const { status, sending } = replyStateOf(reply, failure);

  // Unticking drops the follow-ups from the draft as it is approved, so the send function mails nobody.
  const onApprove = (draft: ReplyDraft) =>
    approve.mutate({
      messageId: reply.id,
      ...draft,
      ...(notify ? {} : { metadata: withoutFollowUps(reply.metadata ?? "") }),
    });

  return (
    <ComposeCard
      draft={reply.body}
      copies={reply.copies}
      recipient={<Sender supplier={c.supplier} sender={c.sender} />}
      textareaRef={replyRef}
      status={status}
      sending={sending}
      approveDisabledReason={pendingReason ?? blockedReason}
      saveDisabledReason={editReason}
      redraftDisabledReason={editReason}
      onApprove={onApprove}
      onSave={(draft) => save.mutate({ messageId: reply.id, ...draft })}
      onRedraft={() => redraft.mutate({ messageId: reply.id })}
    >
      {failure && <SendFailedAlert failure={failure} />}
      {status === "Draft" && followUps.length > 0 && (
        <NotifyFollowUp
          followUps={followUps}
          notify={notify}
          onNotifyChange={setNotify}
          disabled={pendingReason != null}
        />
      )}
    </ComposeCard>
  );
}

interface ApprovedReplyActionProps {
  conversation: ConversationTurn;
  reply: Reply;
  instance: FlowInstance;
  updatedAt: string;
}

/** An approved reply the Flow may have failed to send without the send function recording it. */
export function ApprovedReplyAction({
  conversation,
  reply,
  instance,
  updatedAt,
}: ApprovedReplyActionProps) {
  const failure = useFailedSend(instance, updatedAt);

  return (
    <ReplyAction
      conversation={conversation}
      reply={reply}
      {...(failure ? { failure } : {})}
    />
  );
}
