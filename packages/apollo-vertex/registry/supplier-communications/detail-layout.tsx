import { Fragment, type ReactNode } from "react";
import { AiCaveat } from "@/components/ui/ai-caveat";
import { AiMark } from "@/components/ui/ai-mark";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const EYEBROW =
  "text-sm font-semibold uppercase tracking-wider text-muted-foreground";

export const MEASURE = "max-w-[68ch]";

interface SuggestionCardProps {
  title: ReactNode;
  children: ReactNode;
}

/** A card for what the agent suggests, headed by the AI mark. */
export function SuggestionCard({ title, children }: SuggestionCardProps) {
  return (
    <Card
      variant="glass"
      className="relative bg-[var(--ai-glass)] dark:bg-[var(--ai-glass)]"
    >
      <CardContent className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <AiMark size={14} variant="gradient" className="shrink-0" />
          <h2 className="text-sm font-bold text-foreground">{title}</h2>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

/** The review caveat, once per suggestion, beside the reviewer's actions; the primary action goes last. */
export function SuggestionFooter({ children }: { children: ReactNode }) {
  return (
    <footer className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <AiCaveat className="mt-0" />
      {children}
    </footer>
  );
}

type FieldRow = readonly [label: string, value: ReactNode, key?: string];

interface FieldsProps {
  rows: readonly FieldRow[];
  className?: string;
}

/** Labelled values, as in an e-mail header: each label beside its value. */
export function Fields({ rows, className }: FieldsProps) {
  return (
    <dl
      className={cn(
        "grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm",
        className,
      )}
    >
      {rows.map(([label, value, key = label]) => (
        <Fragment key={key}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-foreground">{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

export function MarginNote({ children }: { children: ReactNode }) {
  return (
    <p
      className={cn(
        "border-l-2 border-l-warning py-1 pl-4 text-sm leading-relaxed text-muted-foreground",
        MEASURE,
      )}
    >
      {children}
    </p>
  );
}

export function Sender({
  supplier,
  sender,
}: {
  supplier: string;
  sender: string | undefined;
}) {
  return (
    <span className="flex min-w-0 flex-wrap gap-x-1.5">
      <span className="font-semibold">{supplier}</span>
      {sender != null && sender !== "" && sender !== supplier && (
        <span className="text-muted-foreground">{`<${sender}>`}</span>
      )}
    </span>
  );
}
