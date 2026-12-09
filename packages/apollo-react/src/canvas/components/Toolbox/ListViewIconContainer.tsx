import { cx } from '@uipath/apollo-react/canvas/utils';
import { memo, type ReactNode, useMemo } from 'react';

interface ListViewIconContainerProps {
  /**
   * Tile background resolved from the item's `color` / `colorDark`. Left
   * transparent when absent, so plain rows read as icon + text without a tile.
   */
  background?: string;
  /** Overrides the inherited icon color (from `ListItem.contentColor`). */
  color?: string;
  children?: ReactNode;
}

/**
 * The 24px leading tile of a {@link ListView} row. Sits below the row's inset
 * focus outline so the outline stays unbroken across the icon.
 *
 * A host profile can make the tile smaller (`--toolbox-icon-tile`) and the icon smaller
 * (`--apollo-icon-size`). Then a `div` or `span` child that is a tile of its own (for example a
 * `TaskIcon`, a fixed 24px box with a gradient) gets the tile size as its maximum, an svg or img
 * icon gets the icon size as its maximum, and the tile cuts what is outside it
 * (`--toolbox-icon-overflow`). Without these variables the maximums are the defaults (`none`, and
 * `100%` for an img as in the preflight), and nothing is cut.
 */
export const ListViewIconContainer = memo(function ListViewIconContainer({
  background,
  color,
  children,
}: ListViewIconContainerProps) {
  // Undefined rather than {} when there's nothing dynamic, so React skips the
  // style attribute entirely.
  const style = useMemo(
    () => (background || color ? { background, color } : undefined),
    [background, color]
  );

  return (
    <div
      className={cx(
        'flex size-[min(calc(var(--spacing)*6),var(--toolbox-icon-tile,calc(var(--spacing)*6)))] shrink-0 [&>:is(div,span)]:max-h-[var(--toolbox-icon-tile,none)] [&>:is(div,span)]:max-w-[var(--toolbox-icon-tile,none)] [&_svg]:max-h-[var(--apollo-icon-size,none)] [&_svg]:max-w-[var(--apollo-icon-size,none)] [&_img]:max-h-[var(--apollo-icon-size,none)] [&_img]:max-w-[var(--apollo-icon-size,100%)] items-center justify-center [overflow:var(--toolbox-icon-overflow,visible)] rounded-md [z-index:-1] future:rounded-lg',
        // A bare icon is muted below the row's name so the name reads first;
        // on a colored tile it keeps the stronger color for contrast.
        background ? 'text-(--canvas-foreground-emp)' : 'text-(--canvas-foreground-de-emp)',
        // Explicit colors keep the softening they always had.
        (background || color) && 'opacity-90'
      )}
      style={style}
      data-testid="list-item-icon"
    >
      {children}
    </div>
  );
});
