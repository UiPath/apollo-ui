"use client";

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { catchError } from "./catch-error";
import { IconButton } from "./icon-button";

interface RefreshButtonProps {
  onRefresh: () => Promise<unknown>;
}

export function RefreshButton({ onRefresh }: RefreshButtonProps) {
  const { t } = useVertexTranslation();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    const [error] = await catchError(onRefresh());
    setRefreshing(false);
    if (error) toast.error(t("supplier_comms_refresh_failed"));
  };

  return (
    <IconButton
      label={t("supplier_comms_refresh")}
      disabledReason={refreshing ? t("supplier_comms_refreshing") : null}
      data-vs-track="supplier_comms_refresh"
      onClick={() => {
        void refresh();
      }}
    >
      {refreshing ? (
        <Spinner className="size-4" />
      ) : (
        <RefreshCw className="size-4" />
      )}
    </IconButton>
  );
}
