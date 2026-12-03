"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { ADDRESS_FIELDS_CLASS, copyRows, useCopiesField } from "./copy-fields";
import { Fields, Sender } from "./detail-layout";
import { DisabledReason } from "./disabled-reason";
import { APPROVE_BLOCKED_KEYS } from "./status-tone";
import type {
  ConversationTurn,
  SupplierConversation,
} from "./supplier-conversations";
import { useSendManualReply } from "./use-send-manual-reply";

/** The turn of the latest email, which a reply the reviewer writes answers. */
export const latestTurnOf = (c: SupplierConversation): ConversationTurn =>
  c.messages.findLast((m) => m.turn != null)?.turn ?? c;

interface ManualReplyFormProps {
  conversation: SupplierConversation;
  onSent: () => void;
  onPendingChange: (pending: boolean) => void;
}

function ManualReplyForm({
  conversation: c,
  onSent,
  onPendingChange,
}: ManualReplyFormProps) {
  const { t } = useVertexTranslation();
  const latest = latestTurnOf(c);
  const send = useSendManualReply({
    conversationId: c.id,
    messageId: latest.messageId,
    recipient: latest.sender,
    subject: c.subject,
  });
  const [body, setBody] = useState("");
  const copies = useCopiesField(latest.suggestedCopies ?? { cc: [], bcc: [] });
  const bodyId = useId();
  // A newer email can arrive while the dialog is open and block the reply.
  const blockedReason =
    latest.exception == null ? null : t(APPROVE_BLOCKED_KEYS[latest.exception]);
  const sendReason = blockedReason ?? copies.invalidReason;

  return (
    <>
      <Fields
        className={ADDRESS_FIELDS_CLASS}
        rows={[
          [
            t("supplier_comms_to_label"),
            <Sender
              key="to"
              supplier={latest.supplier}
              sender={latest.sender}
            />,
          ],
          ...copyRows(copies, true, t),
        ]}
      />
      <div className="space-y-2">
        <Label htmlFor={bodyId}>{t("supplier_comms_message")}</Label>
        <Textarea
          id={bodyId}
          className="min-h-40"
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={send.isPending}>
            {t("cancel")}
          </Button>
        </DialogClose>
        <DisabledReason reason={sendReason}>
          <Button
            type="button"
            disabled={
              send.isPending || body.trim() === "" || sendReason != null
            }
            data-vs-track="supplier_comms_manual_reply_send"
            onClick={() => {
              onPendingChange(true);
              send.mutate(
                { body: body.trim(), ...copies.copies },
                {
                  onSuccess: () => {
                    onPendingChange(false);
                    onSent();
                  },
                  onError: () => onPendingChange(false),
                },
              );
            }}
          >
            {send.isPending ? <Spinner className="size-4" /> : null}
            {t("supplier_comms_send")}
          </Button>
        </DisabledReason>
      </DialogFooter>
    </>
  );
}

interface ManualReplyDialogProps {
  conversation: SupplierConversation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** A reply the reviewer writes, sent in the thread of the latest email. Each opening starts from the suggested copies. */
export function ManualReplyDialog({
  conversation,
  open,
  onOpenChange,
}: ManualReplyDialogProps) {
  const { t } = useVertexTranslation();
  const [pending, setPending] = useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pending) onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("supplier_comms_manual_reply_title")}</DialogTitle>
          <DialogDescription>
            {t("supplier_comms_manual_reply_description")}
          </DialogDescription>
        </DialogHeader>
        <ManualReplyForm
          conversation={conversation}
          onSent={() => onOpenChange(false)}
          onPendingChange={setPending}
        />
      </DialogContent>
    </Dialog>
  );
}
