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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { DisabledReason } from "./disabled-reason";
import { useVerifySender } from "./use-verify-sender";

interface VerifySenderProps {
  conversationId: string;
  messageId: string;
  supplier: string;
  sender?: string;
}

export function VerifySender({
  conversationId,
  messageId,
  supplier,
  sender,
}: VerifySenderProps) {
  const { t } = useVertexTranslation();
  const verify = useVerifySender(conversationId);

  return (
    <AlertDialog>
      <DisabledReason
        reason={verify.isPending ? t("supplier_comms_verifying_sender") : null}
      >
        <AlertDialogTrigger asChild>
          <Button size="sm" variant="outline" disabled={verify.isPending}>
            {t("supplier_comms_verify_sender")}
          </Button>
        </AlertDialogTrigger>
      </DisabledReason>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("supplier_comms_verify_sender_confirm_title")}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("supplier_comms_verify_sender_confirm_description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <dl className="divide-y divide-border rounded-lg border border-border px-4 text-sm">
          {[
            [t("supplier_comms_supplier"), supplier],
            [t("supplier_comms_email"), sender],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-2">
              <dt className="shrink-0 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-all text-right text-foreground">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => verify.mutate(messageId)}>
            {t("supplier_comms_verify_sender")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
