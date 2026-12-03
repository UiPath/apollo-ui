"use client";

import { useId, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { DisabledReason } from "./disabled-reason";
import { useForwardToProcurement } from "./use-forward-to-procurement";

interface ForwardToProcurementProps {
  conversationId: string;
  messageId: string;
  subject: string;
}

export function ForwardToProcurement({
  conversationId,
  messageId,
  subject,
}: ForwardToProcurementProps) {
  const { t } = useVertexTranslation();
  const forward = useForwardToProcurement({
    conversationId,
    messageId,
    subject,
  });
  const [note, setNote] = useState(() =>
    t("supplier_comms_forward_note_default"),
  );
  const noteId = useId();
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!forward.isPending) setOpen(next);
      }}
    >
      <DisabledReason
        reason={forward.isPending ? t("supplier_comms_forwarding") : null}
      >
        <AlertDialogTrigger asChild>
          <Button size="sm" variant="outline" disabled={forward.isPending}>
            {t("supplier_comms_forward_to_procurement")}
          </Button>
        </AlertDialogTrigger>
      </DisabledReason>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("supplier_comms_forward_confirm_title")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("supplier_comms_forward_confirm_description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <label htmlFor={noteId} className="text-sm font-medium">
          {t("supplier_comms_forward_note")}
        </label>
        <Textarea
          id={noteId}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={6}
        />
        <AlertDialogFooter>
          <AlertDialogCancel disabled={forward.isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={forward.isPending}
            onClick={(event) => {
              // The action closes the dialog on click; it closes once the forward is recorded.
              event.preventDefault();
              forward.mutate(note, { onSuccess: () => setOpen(false) });
            }}
          >
            {forward.isPending ? <Spinner className="size-4" /> : null}
            {t("supplier_comms_forward_to_procurement")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
