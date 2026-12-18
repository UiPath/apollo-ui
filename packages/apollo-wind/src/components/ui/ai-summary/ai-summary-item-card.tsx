import { Info, OctagonAlert, TriangleAlert, X } from 'lucide-react';

import { cn } from '@/lib/index';
import { Button } from '../button';
import type { AiSummaryItem, AiSummaryLabels, AiSummarySeverity } from './types';

const SEVERITY_ICONS = {
  info: Info,
  warning: TriangleAlert,
  error: OctagonAlert,
} satisfies Record<AiSummarySeverity, unknown>;

const SEVERITY_COLORS = {
  info: 'text-info',
  warning: 'text-warning',
  error: 'text-destructive',
} satisfies Record<AiSummarySeverity, string>;

interface AiSummaryItemCardProps {
  item: AiSummaryItem;
  onDismiss?: (item: AiSummaryItem) => void;
  labels: AiSummaryLabels;
}

export function AiSummaryItemCard({ item, onDismiss, labels: s }: AiSummaryItemCardProps) {
  const Icon = SEVERITY_ICONS[item.severity];

  return (
    <li
      data-slot="ai-summary-item"
      data-severity={item.severity}
      className="group/item relative flex gap-2 rounded-lg border border-border-subtle bg-card p-4 text-card-foreground"
    >
      <Icon aria-hidden className={cn('mt-0.5 size-4 shrink-0', SEVERITY_COLORS[item.severity])} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h4 className="break-words pr-6 text-sm font-semibold leading-snug">
          <span className="sr-only">{`${s.severity[item.severity]}:`}</span> {item.title}
        </h4>
        {item.body != null && (
          <div className="break-words text-xs text-muted-foreground">{item.body}</div>
        )}
      </div>

      {onDismiss != null && (
        <Button
          type="button"
          size="2xs"
          icon
          variant="ghost"
          aria-label={s.dismiss(item.title)}
          onClick={() => onDismiss(item)}
          className="absolute right-2 top-2 opacity-0 transition-opacity focus-visible:opacity-100 group-hover/item:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <X aria-hidden />
        </Button>
      )}
    </li>
  );
}
