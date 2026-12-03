"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useVertexTranslation } from "@/lib/vertex-translation";

interface UnsavedReplyDialogProps {
  open: boolean;
  onCancel: () => void;
  onSaveAndSend: () => void;
  onSendSaved: () => void;
}

export function UnsavedReplyDialog({
  open,
  onCancel,
  onSaveAndSend,
  onSendSaved,
}: UnsavedReplyDialogProps) {
  const { t } = useVertexTranslation();

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onCancel();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("supplier_comms_unsaved_reply_title")}</DialogTitle>
          <DialogDescription>
            {t("supplier_comms_unsaved_reply_description")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t("cancel")}
          </Button>
          <Button variant="secondary" onClick={onSendSaved}>
            {t("supplier_comms_send_saved_version")}
          </Button>
          <Button onClick={onSaveAndSend}>
            {t("supplier_comms_save_and_send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
