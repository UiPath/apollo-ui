import { RefreshCw } from 'lucide-react';
import type * as React from 'react';

import { cn } from '@/lib/index';
import { Button } from '../button';
import { Skeleton } from '../skeleton';
import { AiSummaryItemCard } from './ai-summary-item-card';
import type { AiSummaryFact, AiSummaryItem, AiSummaryStatus, AiSummaryStrings } from './types';
import { hasContent } from './utils';

/** Widths, not equal bars: equal bars read as a table loading, not a paragraph. */
const SKELETON_LINES = ['w-full', 'w-3/5', 'w-2/5', 'w-4/5', 'w-1/2'] as const;

interface AiSummaryBodyProps {
  status: AiSummaryStatus;
  headline: React.ReactNode;
  facts: AiSummaryFact[];
  items: AiSummaryItem[];
  hasDismissedEverything: boolean;
  statusMessage: React.ReactNode;
  footnote: React.ReactNode;
  attentionRef: React.Ref<HTMLHeadingElement>;
  onReveal?: (item: AiSummaryItem) => void;
  onDismiss?: (item: AiSummaryItem) => void;
  onCheckAgain?: () => void;
  isRefreshingItems: boolean;
  strings: AiSummaryStrings;
}

export function AiSummaryBody({
  status,
  headline,
  facts,
  items,
  hasDismissedEverything,
  statusMessage,
  footnote,
  attentionRef,
  onReveal,
  onDismiss,
  onCheckAgain,
  isRefreshingItems,
  strings: s,
}: AiSummaryBodyProps) {
  if (status === 'loading' || status === 'generating') {
    return (
      // biome-ignore lint/a11y/useSemanticElements: role="status" announces progress; <output> is for results of a calculation
      <div role="status" className="flex flex-col gap-2">
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          <span
            aria-hidden
            className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse"
          />
          {status === 'generating' ? s.generating : s.loading}
        </span>
        {SKELETON_LINES.map((width) => (
          <Skeleton key={width} className={cn('h-4', width)} />
        ))}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <p role="alert" className="break-words text-sm text-muted-foreground">
        {statusMessage ?? s.error}
      </p>
    );
  }

  if (status === 'empty') {
    return <p className="break-words text-sm text-muted-foreground">{statusMessage ?? s.empty}</p>;
  }

  return (
    <>
      {hasContent(headline) && (
        <p className="break-words text-base leading-snug text-foreground">{headline}</p>
      )}

      {facts.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold text-muted-foreground">{s.whereItStands}</h3>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {facts.map((fact) => (
              <div key={fact.id} className="contents">
                <dt className="text-muted-foreground">{fact.label}</dt>
                <dd className="min-w-0 break-words text-foreground">
                  {fact.value}
                  {fact.meta != null && (
                    <span className="ml-2 text-xs text-muted-foreground">{fact.meta}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {(items.length > 0 || hasDismissedEverything || isRefreshingItems) && (
        <div className="flex flex-col gap-2">
          <h3
            ref={attentionRef}
            tabIndex={-1}
            className="rounded-sm text-xs font-semibold text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {s.needsAttention}
          </h3>
          {isRefreshingItems ? (
            <AiSummaryItemsSkeleton label={s.checkingAgain} />
          ) : items.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {items.map((item) => (
                <AiSummaryItemCard
                  key={item.id}
                  item={item}
                  onReveal={onReveal}
                  onDismiss={onDismiss}
                  strings={s}
                />
              ))}
            </ul>
          ) : (
            onCheckAgain != null && (
              <Button
                type="button"
                size="2xs"
                variant="outline"
                className="self-start"
                onClick={onCheckAgain}
              >
                <RefreshCw aria-hidden className="size-3" />
                {s.checkAgain}
              </Button>
            )
          )}
        </div>
      )}

      {footnote != null && <p className="break-words text-xs text-muted-foreground">{footnote}</p>}
    </>
  );
}

function AiSummaryItemsSkeleton({ label }: { label: string }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: role="status" announces progress; <output> is for results of a calculation
    <div
      role="status"
      aria-label={label}
      className="flex items-start gap-2 rounded-lg border bg-card px-3.5 py-3"
    >
      <Skeleton className="mt-0.5 size-3.5 shrink-0 rounded-full" />
      <div aria-hidden className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <Skeleton className="mt-1 h-7 w-24" />
      </div>
    </div>
  );
}
