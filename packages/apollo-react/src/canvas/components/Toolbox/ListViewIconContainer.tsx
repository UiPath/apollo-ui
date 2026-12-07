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
        'flex size-[var(--toolbox-icon-tile,calc(var(--spacing)*6))] shrink-0 [&_svg]:max-h-[var(--toolbox-icon-size,none)] [&_svg]:max-w-[var(--toolbox-icon-size,none)] items-center justify-center overflow-[var(--toolbox-icon-overflow,visible)] rounded-md [z-index:-1] future:rounded-lg',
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
