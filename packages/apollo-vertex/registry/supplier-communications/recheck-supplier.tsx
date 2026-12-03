"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { DisabledReason } from "./disabled-reason";
import { useRecheckSupplier } from "./use-recheck-supplier";

interface RecheckSupplierProps {
  conversationId: string;
  messageId: string;
  /** The Flow has the check in hand. */
  checking: boolean;
}

export function RecheckSupplier({
  conversationId,
  messageId,
  checking,
}: RecheckSupplierProps) {
  const { t } = useVertexTranslation();
  const recheck = useRecheckSupplier(conversationId);

  return (
    <DisabledReason
      reason={
        recheck.isPending
          ? t("supplier_comms_recheck_supplier_requesting")
          : null
      }
    >
      <Button
        size="sm"
        variant="outline"
        disabled={recheck.isPending}
        onClick={() => recheck.mutate(messageId)}
      >
        {checking ? <Spinner className="size-4" /> : null}
        {t(
          checking
            ? "supplier_comms_recheck_supplier_checking"
            : "supplier_comms_recheck_supplier",
        )}
      </Button>
    </DisabledReason>
  );
}
