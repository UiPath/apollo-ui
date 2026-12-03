"use client";

import type { ParseKeys } from "react-i18next";
import { TimelineMarker, TimelineRowLayout } from "@/components/ui/timeline";
import { formatRelativeTime } from "@/lib/relative-time";
import { cn } from "@/lib/utils";
import { useVertexTranslation } from "@/lib/vertex-translation";
import { auditMarkerVariant } from "./audit-marker-variant";
import type { AuditActor, AuditEntry } from "./supplier-conversations";
import { initialsOf } from "./initials";

const ACTOR_LABEL_KEYS = {
  agent: "supplier_comms_actor_agent",
  person: "supplier_comms_actor_person",
  system: "system",
} as const satisfies Record<AuditActor, ParseKeys>;

interface AuditRowProps {
  entry: AuditEntry;
  last: boolean;
}

function AuditRow({ entry, last }: AuditRowProps) {
  const { t, i18n } = useVertexTranslation();

  return (
    <li>
      <TimelineRowLayout
        isLast={last}
        marker={
          <TimelineMarker
            variant={auditMarkerVariant(entry)}
            {...(entry.name ? { initials: initialsOf(entry.name) } : {})}
          />
        }
      >
        <div className={cn("min-w-0 flex-1 pt-0.5", last ? "pb-0" : "pb-4")}>
          <div className="flex min-h-6 items-baseline justify-between gap-4">
            <p className="min-w-0 text-sm leading-relaxed text-foreground">
              <span className="sr-only">
                {t("supplier_comms_actor_prefix", {
                  actor: t(ACTOR_LABEL_KEYS[entry.actor]),
                })}
              </span>
              {entry.text}
            </p>
            <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
              {formatRelativeTime(entry.at, { locale: i18n.language })}
            </span>
          </div>
          {entry.source && (
            <p className="text-sm text-muted-foreground">{entry.source}</p>
          )}
        </div>
      </TimelineRowLayout>
    </li>
  );
}

interface AuditListProps {
  audit: readonly AuditEntry[];
}

export function AuditList({ audit }: AuditListProps) {
  return (
    <ol className="pt-5">
      {audit.map((entry, i) => (
        <AuditRow
          key={`${entry.at}-${entry.text}`}
          entry={entry}
          last={i === audit.length - 1}
        />
      ))}
    </ol>
  );
}
