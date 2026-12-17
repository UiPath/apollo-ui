'use client';

import { ChevronUp, RefreshCw, X } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/index';
import { badgeVariants } from '../badge';
import { Button } from '../button';
import {
  Tooltip,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipTrigger,
} from '../tooltip';
import { AiSummaryBody } from './ai-summary-body';
import { AiSummaryResizeHandle } from './ai-summary-resize-handle';
import {
  type AiSummaryDetail,
  type AiSummaryItem,
  type AiSummaryLabels,
  type AiSummaryStatus,
  DEFAULT_AI_SUMMARY_LABELS,
} from './types';
import { hasContent } from './utils';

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
      <TooltipPortal>
        <TooltipContent side="top">{tip}</TooltipContent>
      </TooltipPortal>
    </Tooltip>
  );
}

const AI_PALETTE = [
  '[--ai-start:#6c5aef] [--ai-end:#0a7f91] [--ai-text:#5846d6] [--ai-tint-a:#efedfe] [--ai-tint-b:#e4f4fb]',
  'dark:[--ai-text:#b9afff] dark:[--ai-tint-a:#2a2557] dark:[--ai-tint-b:#163842]',
].join(' ');

const DEFAULT_MIN_HEIGHT = 160;
const DEFAULT_MAX_HEIGHT = 720;
const NO_DETAILS: AiSummaryDetail[] = [];
const NO_ITEMS: AiSummaryItem[] = [];
const NO_IDS: string[] = [];

export interface AiSummaryProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /**
   * What to show. `loading` is the source data arriving, `generating` is the model writing,
   * `ready` shows the content, `empty` and `error` show a message. A `ready` summary with no
   * headline, details or attention items renders as `empty`.
   */
  status: AiSummaryStatus;
  /** One sentence on where things stand. Shown when `status` is `ready`. */
  headline?: React.ReactNode;
  /** The "Where it stands" rows: a label, a value and optional detail beside the value. */
  details?: AiSummaryDetail[];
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
  /**
   * Adds a handle on the bottom edge that resizes the card. Drag it, or focus it and use the arrow
   * keys (16px), Page Up and Page Down (64px), Home and End. Defaults to `false`.
   */
  resizable?: boolean;
  /** Controlled card height in pixels. Pair it with `onHeightChange`. Without it the card sizes to its content. */
  height?: number;
  /** Initial height in pixels when `height` is not passed. Without it the card sizes to its content until resized. */
  defaultHeight?: number;
  /** Called with the new height in pixels while the card is resized. Use it to remember the size. */
  onHeightChange?: (height: number) => void;
  /** The smallest height the card can be resized to, in pixels. Defaults to `160`. */
  minHeight?: number;
  /** The tallest height the card can be resized to, in pixels. Defaults to `720`. */
  maxHeight?: number;
  /** Overrides any of the English text. Merged over `DEFAULT_AI_SUMMARY_LABELS`. */
  labels?: Partial<AiSummaryLabels>;
}

function AiSummary({
  status,
  headline,
  details = NO_DETAILS,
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
  resizable = false,
  height,
  defaultHeight,
  onHeightChange,
  minHeight = DEFAULT_MIN_HEIGHT,
  maxHeight = DEFAULT_MAX_HEIGHT,
  labels,
  className,
  ...props
}: AiSummaryProps) {
  const s = { ...DEFAULT_AI_SUMMARY_LABELS, ...labels };
  const [ownOpen, setOwnOpen] = React.useState(defaultOpen);
  const [ownDismissedIds, setOwnDismissedIds] = React.useState(NO_IDS);
  const [ownHeight, setOwnHeight] = React.useState(defaultHeight);
  const requestedHeight = height ?? ownHeight;
  const appliedHeight =
    requestedHeight == null ? undefined : Math.min(maxHeight, Math.max(minHeight, requestedHeight));
  const isCollapsed = !(open ?? ownOpen);
  const hasNothingToShow =
    !hasContent(headline) &&
    details.length === 0 &&
    attentionItems.length === 0 &&
    !isRefreshingItems;
  const shownStatus = status === 'ready' && hasNothingToShow ? 'empty' : status;
  const dismissed = dismissedIds ?? ownDismissedIds;
  const isBusy = status === 'loading' || status === 'generating';
  const progressMessage = isBusy
    ? status === 'generating'
      ? s.generating
      : s.loading
    : isRegenerating
      ? s.generating
      : '';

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
    const focusFellOut = hadFocusInside.current && lostFocus;
    const requestedFocus =
      pendingFocus.current === 'attention' && dismissedIds != null && !focusFellOut
        ? null
        : pendingFocus.current;
    const target =
      requestedFocus ??
      (changedByHost && focusFellOut
        ? 'toggle'
        : isRefreshingItems && focusFellOut
          ? 'attention'
          : null);
    pendingFocus.current = null;
    if (target === 'toggle') toggleRef.current?.focus();
    if (target === 'attention') (attentionRef.current ?? toggleRef.current)?.focus();
  }, [isCollapsed, dismissed, isRefreshingItems]);

  const setCollapsed = (next: boolean) => {
    if (open == null) pendingFocus.current = 'toggle';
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
      {/* Outside the aria-busy section, which would hold this announcement back until it ends. */}
      {/* biome-ignore lint/a11y/useSemanticElements: role="status" announces progress; <output> is for results of a calculation */}
      <span role="status" className="sr-only">
        {progressMessage}
      </span>
      <section
        ref={rootRef}
        data-slot="ai-summary"
        data-status={shownStatus}
        aria-label={s.title}
        aria-busy={isBusy}
        className={cn(
          AI_PALETTE,
          'relative flex min-h-0 flex-col overflow-hidden rounded-xl border border-(--ai-start)/40 bg-card bg-linear-to-br from-(--ai-tint-a) to-(--ai-tint-b) text-card-foreground shadow-md',
          className
        )}
        {...props}
        style={{ ...props.style, height: appliedHeight ?? props.style?.height }}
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
            details={details}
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
            labels={s}
          />
        </div>

        <footer className="flex items-center gap-2 border-t border-border-subtle px-4 py-2">
          <div className="flex-1 text-xs text-muted-foreground">{disclaimer ?? s.disclaimer}</div>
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
        {resizable && (
          <AiSummaryResizeHandle
            cardRef={rootRef}
            height={appliedHeight}
            minHeight={minHeight}
            maxHeight={maxHeight}
            label={s.resizeLabel}
            onResize={(next) => {
              setOwnHeight(next);
              onHeightChange?.(next);
            }}
          />
        )}
      </section>
    </TooltipProvider>
  );
}

export { AiSummary };
