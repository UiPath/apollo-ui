import { DateTime } from "luxon";
import { useId } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatRelativeTime } from "@/lib/relative-time";
import { cn } from "@/lib/utils";
import { useVertexTranslation } from "@/lib/vertex-translation";

/** Sits over the header, because a button can't hold a focusable element. */
function SentAt({
  date,
  onClick,
}: {
  date: DateTime;
  onClick: (() => void) | null;
}) {
  const { i18n } = useVertexTranslation();
  const descriptionId = useId();
  const absolute = date
    .setLocale(i18n.language)
    .toLocaleString(DateTime.DATETIME_MED);

  return (
    <span
      onClick={() => onClick?.()}
      className={cn(
        "absolute top-2.5 right-2 flex h-5 items-center",
        onClick != null && "cursor-pointer",
      )}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <time
            dateTime={date.toISO() ?? ""}
            // Relative text depends on the current time, so server and client can differ by a unit
            suppressHydrationWarning
            tabIndex={0}
            // Replaces the description Radix sets only while the tooltip is open
            aria-describedby={descriptionId}
            className="whitespace-nowrap rounded-sm text-xs text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {formatRelativeTime(date, { locale: i18n.language })}
          </time>
        </TooltipTrigger>
        <TooltipContent>{absolute}</TooltipContent>
      </Tooltip>
      <span
        id={descriptionId}
        // The full date uses the local time zone, so server and client can differ
        suppressHydrationWarning
        className="sr-only"
      >
        {absolute}
      </span>
    </span>
  );
}

/** Keeps room in the header for `SentAt`, which sits over the header outside the toggle button. */
function SentAtSpace({ date }: { date: DateTime }) {
  const { i18n } = useVertexTranslation();

  return (
    <span
      aria-hidden="true"
      suppressHydrationWarning
      className="invisible whitespace-nowrap text-xs"
    >
      {formatRelativeTime(date, { locale: i18n.language })}
    </span>
  );
}

export { SentAt, SentAtSpace };
