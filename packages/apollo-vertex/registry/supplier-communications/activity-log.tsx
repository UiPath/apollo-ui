"use client";

import { ChevronRight } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { AuditList } from "./audit-list";
import { EYEBROW } from "./detail-layout";
import { mergeTrail } from "./flow-trail";
import type { SupplierConversation } from "./supplier-conversations";
import { useFlowTrail } from "./use-flow-trail";

interface ActivityLogProps {
  conversation: Pick<SupplierConversation, "audit" | "flowInstances">;
}

export function ActivityLog({ conversation }: ActivityLogProps) {
  const { t } = useVertexTranslation();
  const flowTrails = useFlowTrail(conversation.flowInstances);
  const audit = mergeTrail(conversation.audit, flowTrails);

  return (
    <Collapsible className="mt-8 border-t border-border pt-4">
      <CollapsibleTrigger
        className={cn(
          "group flex w-full items-center gap-1.5 rounded-md text-left",
          EYEBROW,
          "outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
        )}
      >
        <ChevronRight
          className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-90"
          aria-hidden
        />
        {t(
          audit.length === 1
            ? "supplier_comms_activity_log_one"
            : "supplier_comms_activity_log_other",
          { count: audit.length },
        )}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <AuditList audit={audit} />
      </CollapsibleContent>
    </Collapsible>
  );
}
