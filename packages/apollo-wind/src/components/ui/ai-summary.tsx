'use client';

import {
  ChevronRight,
  ChevronUp,
  Info,
  OctagonAlert,
  RefreshCw,
  TriangleAlert,
  X,
} from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/index';
import { badgeVariants } from './badge';
import { Button, type ButtonProps } from './button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible';
import { Skeleton } from './skeleton';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from './tooltip';

/** How much an attention item matters. Each one has its own icon, not just its own color. */
export type AiSummarySeverity = 'info' | 'warning' | 'error';

/** What the summary shows. `loading` is the source data arriving; `generating` is the model writing. */
export type AiSummaryStatus = 'loading' | 'generating' | 'ready' | 'empty' | 'error';

/** One line of "Where it stands": a label, its value, and optional detail beside the value. */
export interface AiSummaryFact {
  /** Unique among the facts: it is the row's React key. */
  id: string;
  /** The row's name, e.g. "Stage". */
  label: React.ReactNode;
  /** The row's main value, e.g. "Approval". */
  value: React.ReactNode;
  /** Detail shown smaller beside the value, e.g. "Stage 3 of 4". */
  meta?: React.ReactNode;
}

/** A one-click fix on an attention item. */
export interface AiSummaryAction {
  /** The button text. */
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** An icon shown before the label. */
  icon?: React.ComponentType<{ className?: string }>;
  /** The button variant. */
  variant?: ButtonProps['variant'];
}

/** Something that needs attention. `action` is a one-click fix; `steps` are how to fix it by hand. */
export interface AiSummaryItem {
  /** Unique among the items, and stable across regenerations: dismissal is tracked by it. */
  id: string;
  /** Picks the icon and color. Screen readers hear it before the title. */
  severity: AiSummarySeverity;
  title: string;
  /** The explanation under the title. */
  body?: React.ReactNode;
  /** A one-click fix shown as the primary button. */
  action?: AiSummaryAction;
  /** How to fix it by hand: an ordered list in a collapsible under "How to fix". */
  steps?: React.ReactNode[];
}

export interface AiSummaryStrings {
  title: string;
  aiGenerated: string;
  collapseLabel: string;
  closeLabel: string;
  regenerateLabel: string;
  collapseTooltip: string;
  closeTooltip: string;
  regenerateTooltip: string;
  loading: string;
  generating: string;
  error: string;
  empty: string;
  disclaimer: string;
  whereItStands: string;
  needsAttention: string;
  checkAgain: string;
  checkingAgain: string;
  howToFix: string;
  reveal: string;
  dismiss: (title: string) => string;
  severity: Record<AiSummarySeverity, string>;
}

// apollo-wind ships no i18n: a host localizes by passing `strings`.
export const DEFAULT_AI_SUMMARY_STRINGS: AiSummaryStrings = {
  title: 'AI summary',
  aiGenerated: 'AI generated',
  collapseLabel: 'Collapse AI summary',
  closeLabel: 'Close AI summary',
  regenerateLabel: 'Regenerate summary',
  collapseTooltip: 'Collapse',
  closeTooltip: 'Hide summary',
  regenerateTooltip: 'Regenerate',
  loading: 'Loading details…',
  generating: 'Generating summary…',
  error: 'The summary could not be generated.',
  empty: 'There is nothing to summarize yet.',
  disclaimer: 'AI can make mistakes. Check important details.',
  whereItStands: 'Where it stands',
  needsAttention: 'Needs attention',
  checkAgain: 'Check again',
  checkingAgain: 'Checking for items that need attention',
  howToFix: 'How to fix',
  reveal: 'Show',
  dismiss: (title) => `Dismiss ${title}`,
  severity: { info: 'Info', warning: 'Warning', error: 'Error' },
};

// The agent gradient tokens are pale tints meant for backgrounds, so white text on them is unreadable.
// The chip uses a saturated fill that holds white text in every theme; the text and tints adapt.
function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={cn('shrink-0', className)}>
      <path d="M12.983 21.186a1 1 0 0 1-1.966 0 10 10 0 0 0-8.203-8.203 1 1 0 0 1 0-1.966 10 10 0 0 0 8.203-8.203 1 1 0 0 1 1.966 0 10 10 0 0 0 8.203 8.203 1 1 0 0 1 0 1.966 10 10 0 0 0-8.203 8.203" />
    </svg>
  );
}

// The card is tinted, so the ghost hover (bg-accent) barely shows on it. A card-colored square reads.
const ICON_BUTTON_CLASS = 'hover:bg-card hover:text-foreground hover:shadow-xs';

function TipButton({ tip, children }: { tip: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top">{tip}</TooltipContent>
    </Tooltip>
  );
}

const AI_PALETTE = [
  '[--ai-start:#6c5aef] [--ai-end:#0a7f91] [--ai-text:#5846d6] [--ai-tint-a:#efedfe] [--ai-tint-b:#e4f4fb]',
  'dark:[--ai-text:#b9afff] dark:[--ai-tint-a:#2a2557] dark:[--ai-tint-b:#163842]',
].join(' ');

/** Widths, not equal bars: equal bars read as a table loading, not a paragraph. */
const SKELETON_LINES = ['w-full', 'w-3/5', 'w-2/5', 'w-4/5', 'w-1/2'] as const;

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

// `false`, `true`, '', `[]` and an empty fragment render nothing, so a conditional headline built
// from them must not count as content. A component that returns null cannot be detected.
function hasContent(node: React.ReactNode): boolean {
  if (node == null || typeof node === 'boolean' || node === '') return false;
  if (Array.isArray(node)) return node.some(hasContent);
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.type === React.Fragment) {
    return hasContent(node.props.children);
  }
  return true;
}

const NO_FACTS: AiSummaryFact[] = [];
const NO_ITEMS: AiSummaryItem[] = [];
const NO_IDS: string[] = [];

export interface AiSummaryProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /**
   * What to show. `loading` is the source data arriving, `generating` is the model writing,
   * `ready` shows the content, `empty` and `error` show a message. A `ready` summary with no
   * headline, facts or attention items renders as `empty`.
   */
  status: AiSummaryStatus;
  /** One sentence on where things stand. Shown when `status` is `ready`. */
  headline?: React.ReactNode;
  /** The "Where it stands" rows: a label, a value and optional detail beside the value. */
  facts?: AiSummaryFact[];
  /** The "Needs attention" cards. Each carries a severity, a title and optional body, action and steps. */
  attentionItems?: AiSummaryItem[];
  /** Replaces the default copy of the `empty` and `error` states. */
  statusMessage?: React.ReactNode;
  /** A note under a `ready` summary, e.g. why regenerating it was refused. */
  footnote?: React.ReactNode;
  /** When the summary was generated, already formatted: "Updated just now". */
  updatedLabel?: React.ReactNode;
  /** Replaces the default fallibility disclaimer in the footer. */
  disclaimer?: React.ReactNode;
  /** Controlled open state: `true` shows the card, `false` shows the badge. Pair it with `onOpenChange`. */
  open?: boolean;
  /** Initial open state when `open` is not passed. Defaults to `true`. */
  defaultOpen?: boolean;
  /** Called with the new state when the user collapses the card or opens the badge. */
  onOpenChange?: (open: boolean) => void;
  /** Shows a close button. The host decides how the summary comes back. */
  onClose?: () => void;
  /** Shows a regenerate button in the footer. */
  onRegenerate?: () => void;
  /** Spins the regenerate icon and disables the button while a regeneration runs. Defaults to `false`. */
  isRegenerating?: boolean;
  /** Called with the item when its reveal button is clicked, e.g. to jump to it in a trail. */
  onReveal?: (item: AiSummaryItem) => void;
  /** Ids of dismissed items. Omit to let the component keep them itself. */
  dismissedIds?: string[];
  /** Shows a dismiss button on each item. Defaults to `false`. */
  dismissible?: boolean;
  /** Called with the item when it is dismissed. */
  onDismiss?: (item: AiSummaryItem) => void;
  /**
   * Called by Check again, shown once every item is dismissed. Check again also restores the
   * dismissed items the component keeps itself; with `dismissedIds`, it needs this handler.
   */
  onCheckAgain?: () => void;
  /** Replaces the Needs attention items with a skeleton while the host fetches them afresh. Defaults to `false`. */
  isRefreshingItems?: boolean;
  /** Overrides any of the English strings. Merged over `DEFAULT_AI_SUMMARY_STRINGS`. */
  strings?: Partial<AiSummaryStrings>;
}

function AiSummary({
  status,
  headline,
  facts = NO_FACTS,
  attentionItems = NO_ITEMS,
  statusMessage,
  footnote,
  updatedLabel,
  disclaimer,
  open,
  defaultOpen = true,
  onOpenChange,
  onClose,
  onRegenerate,
  isRegenerating = false,
  onReveal,
  dismissedIds,
  dismissible = false,
  onDismiss,
  onCheckAgain,
  isRefreshingItems = false,
  strings,
  className,
  ...props
}: AiSummaryProps) {
  const s = { ...DEFAULT_AI_SUMMARY_STRINGS, ...strings };
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const [ownDismissedIds, setOwnDismissedIds] = React.useState(NO_IDS);
  const isCollapsed = !(open ?? ownOpen);
  const hasNothingToShow =
    !hasContent(headline) &&
    facts.length === 0 &&
    attentionItems.length === 0 &&
    !isRefreshingItems;
  const shownStatus = status === 'ready' && hasNothingToShow ? 'empty' : status;
  const dismissed = dismissedIds ?? ownDismissedIds;
  const isBusy = status === 'loading' || status === 'generating';

  // The control that had focus unmounts on each of these, so focus is handed on explicitly.
  const toggleRef = React.useRef<HTMLButtonElement | null>(null);
  const rootRef = React.useRef<HTMLElement | null>(null);
  const attentionRef = React.useRef<HTMLHeadingElement>(null);
  const pendingFocus = React.useRef<'toggle' | 'attention' | null>(null);

  // Read in render, while the old tree and its focus are still in the DOM: a collapse the host
  // drives through `open` unmounts the focused control, and focus is gone by the time effects run.
  const hadFocusInside = React.useRef(false);
  hadFocusInside.current =
    typeof document !== 'undefined' && (rootRef.current?.contains(document.activeElement) ?? false);
  const previousCollapsed = React.useRef(isCollapsed);

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after the renders that unmount the focused control
  React.useEffect(() => {
    const changedByHost = previousCollapsed.current !== isCollapsed && pendingFocus.current == null;
    previousCollapsed.current = isCollapsed;
    const lostFocus = document.activeElement == null || document.activeElement === document.body;
    const target =
      pendingFocus.current ??
      (changedByHost && hadFocusInside.current && lostFocus ? 'toggle' : null);
    pendingFocus.current = null;
    if (target === 'toggle') toggleRef.current?.focus();
    if (target === 'attention') attentionRef.current?.focus();
  }, [isCollapsed, dismissed]);

  const setCollapsed = (next: boolean) => {
    pendingFocus.current = 'toggle';
    setOwnOpen(!next);
    onOpenChange?.(!next);
  };

  const dismiss = (item: AiSummaryItem) => {
    pendingFocus.current = 'attention';
    setOwnDismissedIds((ids) => [...ids, item.id]);
    onDismiss?.(item);
  };

  const checkAgain = () => {
    pendingFocus.current = 'attention';
    setOwnDismissedIds(NO_IDS);
    onCheckAgain?.();
  };

  if (isCollapsed) {
    return (
      <button
        {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        ref={(node) => {
          toggleRef.current = node;
          rootRef.current = node;
        }}
        type="button"
        data-slot="ai-summary-collapsed"
        aria-expanded={false}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented) setCollapsed(false);
        }}
        className={cn(
          badgeVariants({ variant: 'outline' }),
          AI_PALETTE,
          'h-6 cursor-pointer gap-1.5 border-transparent px-2.5 font-medium text-(--ai-text) shadow-sm [background:linear-gradient(var(--card),var(--card))_padding-box,linear-gradient(to_right,color-mix(in_oklab,var(--ai-start)_55%,transparent),color-mix(in_oklab,var(--ai-end)_45%,transparent))_border-box] hover:text-(--ai-text)',
          className
        )}
      >
        <SparkleIcon className="size-3" />
        {s.title}
      </button>
    );
  }

  return (
    <TooltipProvider>
      <section
        ref={rootRef}
        data-slot="ai-summary"
        data-status={shownStatus}
        aria-label={s.title}
        aria-busy={isBusy}
        className={cn(
          AI_PALETTE,
          'flex min-h-0 flex-col overflow-hidden rounded-xl border border-(--ai-start)/40 bg-card bg-linear-to-br from-(--ai-tint-a) to-(--ai-tint-b) text-card-foreground shadow-md',
          className
        )}
        {...props}
      >
        <header className="flex items-center gap-2 px-4 pt-3">
          <span
            className={cn(
              badgeVariants(),
              'gap-1 border-transparent bg-linear-to-r from-(--ai-start) to-(--ai-end) text-white hover:bg-transparent'
            )}
          >
            <SparkleIcon className="size-3" />
            {s.aiGenerated}
          </span>
          <span className="ml-auto truncate text-xs text-muted-foreground">{updatedLabel}</span>
          <TipButton tip={s.collapseTooltip}>
            <Button
              ref={toggleRef}
              type="button"
              size="2xs"
              icon
              variant="ghost"
              className={ICON_BUTTON_CLASS}
              aria-label={s.collapseLabel}
              aria-expanded
              onClick={() => setCollapsed(true)}
            >
              <ChevronUp aria-hidden />
            </Button>
          </TipButton>
          {onClose != null && (
            <TipButton tip={s.closeTooltip}>
              <Button
                type="button"
                size="2xs"
                icon
                variant="ghost"
                className={ICON_BUTTON_CLASS}
                aria-label={s.closeLabel}
                onClick={onClose}
              >
                <X aria-hidden />
              </Button>
            </TipButton>
          )}
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4 pt-2">
          <AiSummaryBody
            status={shownStatus}
            headline={headline}
            facts={facts}
            items={attentionItems.filter((item) => !dismissed.includes(item.id))}
            hasDismissedEverything={
              attentionItems.length > 0 &&
              attentionItems.every((item) => dismissed.includes(item.id))
            }
            statusMessage={statusMessage}
            footnote={footnote}
            attentionRef={attentionRef}
            onReveal={onReveal}
            onDismiss={dismissible ? dismiss : undefined}
            onCheckAgain={onCheckAgain == null && dismissedIds != null ? undefined : checkAgain}
            isRefreshingItems={isRefreshingItems}
            strings={s}
          />
        </div>

        <footer className="flex items-center gap-2 border-t border-border-subtle px-4 py-2">
          <p className="flex-1 text-xs text-muted-foreground">{disclaimer ?? s.disclaimer}</p>
          {/* biome-ignore lint/a11y/useSemanticElements: role="status" announces progress; <output> is for results of a calculation */}
          <span role="status" className="sr-only">
            {isRegenerating ? s.generating : ''}
          </span>
          {onRegenerate != null && (
            <TipButton tip={s.regenerateTooltip}>
              <Button
                type="button"
                size="3xs"
                icon
                variant="ghost"
                className={cn(ICON_BUTTON_CLASS, '[&_svg]:size-3.5')}
                aria-label={s.regenerateLabel}
                disabled={isRegenerating || isBusy}
                onClick={onRegenerate}
              >
                <RefreshCw
                  aria-hidden
                  className={cn(isRegenerating && 'motion-safe:animate-spin')}
                />
              </Button>
            </TipButton>
          )}
        </footer>
      </section>
    </TooltipProvider>
  );
}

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

function AiSummaryBody({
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

interface AiSummaryItemCardProps {
  item: AiSummaryItem;
  onReveal?: (item: AiSummaryItem) => void;
  onDismiss?: (item: AiSummaryItem) => void;
  strings: AiSummaryStrings;
}

function AiSummaryItemCard({ item, onReveal, onDismiss, strings: s }: AiSummaryItemCardProps) {
  const Icon = SEVERITY_ICONS[item.severity];
  const ActionIcon = item.action?.icon;
  const hasSteps = item.steps != null && item.steps.length > 0;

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
          <p className="break-words text-xs text-muted-foreground">{item.body}</p>
        )}

        <Collapsible className="flex flex-col gap-2 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            {item.action != null && (
              <Button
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

export { AiSummary };
