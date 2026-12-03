"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useVertexTranslation } from "@/lib/vertex-translation";

interface MarkSolvedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function MarkSolvedDialog({
  open,
  onOpenChange,
  onConfirm,
}: MarkSolvedDialogProps) {
  const { t } = useVertexTranslation();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("supplier_comms_mark_solved_confirm_title")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("supplier_comms_mark_solved_confirm_description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            data-vs-track="supplier_comms_mark_solved_confirm"
          >
            {t("supplier_comms_mark_solved")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
