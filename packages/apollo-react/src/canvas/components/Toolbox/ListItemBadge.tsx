import { badgeVariants, cn } from '@uipath/apollo-wind';
import { memo, type ReactNode } from 'react';

export interface ListItemBadgeProps {
  children: ReactNode;
}

/**
 * The compact uppercase tag a Toolbox row shows for `ListItem.badge`. Use it in
 * `ListItem.trailing` to show more than one.
 */
export const ListItemBadge = memo(function ListItemBadge({ children }: ListItemBadgeProps) {
  return (
    // Wind's badge styling on a span rather than <Badge>, which renders a div:
    // a row is a button, which only admits phrasing content.
    <span
      className={cn(
        badgeVariants({ variant: 'outline' }),
        'shrink-0 rounded border-border px-1 py-1 text-[8px] uppercase text-foreground-muted'
      )}
      data-testid="list-item-badge"
    >
      {children}
    </span>
  );
});
