import { badgeVariants, cn } from '@uipath/apollo-wind';
import { type ComponentPropsWithoutRef, memo } from 'react';

export type ListItemBadgeProps = ComponentPropsWithoutRef<'span'>;

/**
 * The compact uppercase tag a Toolbox row shows for `ListItem.badge`. Use it in
 * `ListItem.trailing` to show more than one, or in content drawn beside the rows.
 */
export const ListItemBadge = memo(function ListItemBadge({
  className,
  ...props
}: ListItemBadgeProps) {
  return (
    // Wind's badge styling on a span rather than <Badge>, which renders a div:
    // a row is a button, which only admits phrasing content.
    <span
      className={cn(
        badgeVariants({ variant: 'outline' }),
        'shrink-0 rounded border-border px-1 py-1 text-[8px] uppercase text-foreground-muted',
        className
      )}
      data-testid="list-item-badge"
      {...props}
    />
  );
});
