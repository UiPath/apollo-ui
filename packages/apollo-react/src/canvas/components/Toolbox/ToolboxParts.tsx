import { cn, Skeleton } from '@uipath/apollo-wind';
import type { CSSProperties, ReactElement, ReactNode } from 'react';
import { CanvasTooltip } from '../CanvasTooltip';

/**
 * The pieces a Toolbox row is drawn from, for content a consumer renders inside the Toolbox (an empty
 * state, a details card) so it reads as part of the list.
 */

/** A row's layout: icon, then text, 10px apart, inset 6px from the row's edge. */
// The horizontal inset reads the row inset of a compact host (Studio Desktop), with 6px as the fallback.
export const TOOLBOX_ROW_CLASS =
  'flex items-center gap-2.5 px-[min(calc(var(--spacing)*1.5),var(--apollo-row-padding-x,calc(var(--spacing)*1.5)))]';

/**
 * The row outline. Its geometry is reserved while invisible, so showing it only changes the colour;
 * otherwise the outline falls back to the browser's 3px default and flashes thick under transition.
 */
export const TOOLBOX_FOCUS_RING_CLASS =
  'rounded-lg outline-1 outline-transparent [outline-offset:-1px] focus-visible:outline-(--canvas-primary)';

export const TOOLBOX_SECTION_LABEL_CLASS = 'text-xs font-bold uppercase text-foreground-muted';

/**
 * Spread on the elements of a details view that ArrowUp and ArrowDown should stop on: the
 * focusable element itself, not a wrapper around it. When any element carries it, only those are
 * walked, so a view can leave out controls Tab still reaches and include a row that only shows
 * information, given `tabIndex={-1}` so it can take focus. A view that marks none keeps the
 * default walk over its Tab stops. Hidden, inert and disabled elements are skipped either way.
 */
export const TOOLBOX_NAV_ITEM_PROPS = { 'data-toolbox-nav-item': '' } as const;

export interface ListItemTooltipProps {
  name: string;
  description?: string;
  detail?: string;
  /** Replaces the name, description and detail; `null` shows no tooltip. */
  content?: ReactNode;
  /** Holds the tooltip open, as the keyboard-highlighted row does. */
  isOpen?: boolean;
  hide?: boolean;
  children: ReactElement;
}

/** A row's tooltip: its whole name, then its description and detail. */
export const ListItemTooltip = ({
  name,
  description,
  detail,
  content,
  isOpen,
  hide,
  children,
}: ListItemTooltipProps) => (
  <CanvasTooltip
    content={
      content !== undefined ? (
        content
      ) : (
        <div className="flex flex-col gap-0.5">
          <span className="text-sm">{name}</span>
          {!!description && (
            <span className="break-words text-xs text-foreground-muted">{description}</span>
          )}
          {!!detail && <span className="text-xs">{detail}</span>}
        </div>
      )
    }
    placement="right"
    delay
    isOpen={isOpen}
    hide={hide}
    contentClassName="max-w-64"
    disableSkipDelay
  >
    {children}
  </CanvasTooltip>
);

export const ListItemDivider = ({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) => (
  <div
    role="presentation"
    aria-hidden="true"
    data-testid="list-item-divider"
    style={style}
    // The same inset as the rows (`TOOLBOX_ROW_CLASS`), so the line stays aligned with them in a compact host.
    className={cn(
      'box-border flex items-center px-[min(calc(var(--spacing)*1.5),var(--apollo-row-padding-x,calc(var(--spacing)*1.5)))]',
      className
    )}
  >
    <div className="w-full border-t border-border-de-emp" />
  </div>
);

/** A loading row, the size of a one-line row, so the layout holds when the real rows arrive. */
export const ListItemSkeleton = () => (
  <div
    // The same height and tile size as a real row in a host profile (`--apollo-row-height`).
    className={cn(
      TOOLBOX_ROW_CLASS,
      'h-[min(calc(var(--spacing)*8),var(--apollo-row-height,calc(var(--spacing)*8)))]'
    )}
    role="presentation"
    aria-hidden="true"
    data-testid="list-item-skeleton"
  >
    <Skeleton className="size-[min(calc(var(--spacing)*6),var(--toolbox-icon-tile,calc(var(--spacing)*6)))] shrink-0 rounded-md future:rounded-lg" />
    <Skeleton className="h-3.5 w-1/2" />
  </div>
);
