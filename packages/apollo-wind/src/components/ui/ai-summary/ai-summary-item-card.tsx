import { Check, ChevronRight, Info, OctagonAlert, TriangleAlert, Undo2, X } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/index';
import { Button } from '../button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../collapsible';
import type { AiSummaryItem, AiSummarySeverity, AiSummaryStrings } from './types';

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
  onReveal?: (item: AiSummaryItem) => void;
  onDismiss?: (item: AiSummaryItem) => void;
  strings: AiSummaryStrings;
}

export function AiSummaryItemCard({
  item,
  onReveal,
  onDismiss,
  strings: s,
}: AiSummaryItemCardProps) {
  const Icon = SEVERITY_ICONS[item.severity];
  const ActionIcon = item.action?.icon;
  const hasSteps = item.steps != null && item.steps.length > 0;
  const isDone = item.done != null;

  // The action or Undo button that had focus unmounts when `done` flips, so focus is handed on.
  const cardRef = React.useRef<HTMLLIElement>(null);
  const actionRef = React.useRef<HTMLButtonElement>(null);
  const undoRef = React.useRef<HTMLButtonElement>(null);
  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const hadFocusInside = React.useRef(false);
  hadFocusInside.current =
    typeof document !== 'undefined' && (cardRef.current?.contains(document.activeElement) ?? false);
  const wasDone = React.useRef(isDone);

  React.useEffect(() => {
    const flipped = wasDone.current !== isDone;
    wasDone.current = isDone;
    const lostFocus = document.activeElement == null || document.activeElement === document.body;
    if (flipped && hadFocusInside.current && lostFocus) {
      (isDone ? undoRef : actionRef).current?.focus();
      if (document.activeElement === document.body) titleRef.current?.focus();
    }
  }, [isDone]);

  return (
    <li
      ref={cardRef}
      data-slot="ai-summary-item"
      data-severity={item.severity}
      className="group/item relative flex gap-2 rounded-lg border border-border-subtle bg-card p-4 text-card-foreground"
    >
      <Icon aria-hidden className={cn('mt-0.5 size-4 shrink-0', SEVERITY_COLORS[item.severity])} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h4
          ref={titleRef}
          tabIndex={-1}
          className="break-words rounded-sm pr-6 text-sm font-semibold leading-snug outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="sr-only">{`${s.severity[item.severity]}:`}</span>{' '}
          <span className={cn(isDone && 'font-normal text-muted-foreground line-through')}>
            {item.title}
          </span>
        </h4>
        {item.done != null && (
          <div className="flex items-center gap-2 pt-1">
            <Check aria-hidden className="size-3.5 shrink-0 text-success" />
            {/* biome-ignore lint/a11y/useSemanticElements: role="status" announces the result; <output> is for results of a calculation */}
            <div role="status" className="min-w-0 flex-1 break-words text-sm text-success">
              {item.done.message}
            </div>
            {item.done.onUndo != null && (
              <Button
                ref={undoRef}
                type="button"
                size="2xs"
                variant="ghost"
                onClick={item.done.onUndo}
              >
                <Undo2 aria-hidden />
                {s.undoLabel}
              </Button>
            )}
          </div>
        )}
        {!isDone && item.body != null && (
          <div className="break-words text-xs text-muted-foreground">{item.body}</div>
        )}

        {!isDone && (
          <Collapsible className="flex flex-col gap-2 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              {item.action != null && (
                <Button
                  ref={actionRef}
                  type="button"
                  size="2xs"
                  variant={item.action.variant ?? 'default'}
                  disabled={item.action.disabled}
                  onClick={item.action.onClick}
                >
                  {ActionIcon != null && <ActionIcon />}
                  {item.action.label}
                </Button>
              )}
              {hasSteps && (
                <CollapsibleTrigger asChild>
                  <Button type="button" size="2xs" variant="outline" className="group/steps">
                    <ChevronRight
                      aria-hidden
                      className="transition-transform group-data-[state=open]/steps:rotate-90"
                    />
                    {s.howToFix}
                  </Button>
                </CollapsibleTrigger>
              )}
              {onReveal != null && (
                <Button type="button" size="2xs" variant="ghost" onClick={() => onReveal(item)}>
                  {s.reveal}
                </Button>
              )}
            </div>
            {hasSteps && (
              <CollapsibleContent>
                <ol className="list-decimal space-y-1 break-words pl-5 text-xs text-muted-foreground">
                  {item.steps?.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>
              </CollapsibleContent>
            )}
          </Collapsible>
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
