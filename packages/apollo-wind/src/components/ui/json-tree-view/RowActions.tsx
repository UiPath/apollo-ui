import { MoreHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib';
import type { JsonTreeNode, NodeAction, NodeDecorationTone } from './JsonTree.types';
import { JsonTreeTooltip, useMenuTooltip } from './JsonTreeTooltip';
import { useJsonTreeViewStrings } from './strings';

// Revealed on hover and while focus is anywhere in the row, the row element
// itself included, so a keyboard user sees the actions Tab and the arrows reach.
const ACTION_BUTTON_CLASS =
  'shrink-0 rounded text-foreground-muted opacity-0 hover:text-foreground hover:bg-surface-raised group-hover/row:opacity-100 group-focus-within/row:opacity-100';

const ACTION_TONE_CLASS: Record<NodeDecorationTone, string> = {
  neutral: '',
  info: 'text-info hover:text-info',
  warning: 'text-warning hover:text-warning',
  error: 'text-error hover:text-error',
};

export interface RowActionsProps {
  node: JsonTreeNode;
  /** Resolved actions for the row, in display order. */
  actions: NodeAction[];
  /** When the action count exceeds this cap, all actions collapse into one menu. */
  maxInline: number;
  /** Decoration `meta`, rendered between the `start` and `end` actions. */
  meta?: ReactNode;
}

/**
 * The trailing icon-button group for a row. Renders `actions` uniformly (icon,
 * tooltip, aria, tone, active highlight). Up to `maxInline` actions render
 * inline; when the count exceeds that cap, every action moves into one menu so
 * the row has a single, predictable overflow state.
 */
export function RowActions({ node, actions, maxInline, meta }: RowActionsProps) {
  const strings = useJsonTreeViewStrings();
  const { menuOpen, onMenuOpenChange, tooltipHidden, triggerProps } = useMenuTooltip();
  if (actions.length === 0 && meta == null) return null;

  const overflowing = actions.length > maxInline;
  const inline = overflowing ? [] : actions;
  const overflow = overflowing ? actions : [];
  const moreLabel = strings.moreActions;

  const renderInline = (action: NodeAction) => (
    <JsonTreeTooltip key={action.id} content={action.tooltip ?? action.label} placement="top" delay>
      <Button
        variant="ghost"
        size="4xs"
        icon
        disabled={action.disabled}
        onClick={() => action.onSelect(node)}
        aria-label={action.label}
        className={cn(
          ACTION_BUTTON_CLASS,
          '[&_svg]:size-2.75',
          action.tone && ACTION_TONE_CLASS[action.tone],
          action.persistent && 'opacity-100',
          action.active && 'text-brand opacity-100 hover:text-brand'
        )}
      >
        {action.icon}
      </Button>
    </JsonTreeTooltip>
  );

  return (
    // Own wrapper with a tight gap: the buttons group together instead of
    // each picking up the row's wider item gap. The row's actions cell pins it
    // to the right edge. `start` actions, the meta, then `end` actions form one
    // cluster that never shrinks, so a truncating key or sublabel can't move it.
    <span className="flex shrink-0 items-center gap-0.5">
      {inline.filter((action) => action.placement === 'start').map(renderInline)}
      {/* mx-1.5 plus the 2px gap matches the row's 8px item gap around the meta. */}
      {meta != null && <span className="mx-1.5 flex shrink-0 items-center">{meta}</span>}
      {inline.filter((action) => action.placement !== 'start').map(renderInline)}
      {overflow.length > 0 && (
        <DropdownMenu open={menuOpen} onOpenChange={onMenuOpenChange}>
          <JsonTreeTooltip content={moreLabel} placement="top" delay hide={tooltipHidden}>
            <DropdownMenuTrigger asChild>
              <Button
                {...triggerProps}
                variant="ghost"
                size="4xs"
                icon
                aria-label={moreLabel}
                className={cn(ACTION_BUTTON_CLASS, '[&_svg]:size-2.75', menuOpen && 'opacity-100')}
              >
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
          </JsonTreeTooltip>
          {/* Clear of the trigger: it opens on pointerdown, so an item under the pointer would
              take the pointerup and select itself. */}
          <DropdownMenuContent side="bottom" align="end" className="min-w-40">
            {overflow.map((action) => (
              <DropdownMenuItem
                key={action.id}
                disabled={action.disabled}
                onClick={() => action.onSelect(node)}
                className={cn('gap-2 text-xs', action.tone === 'error' && 'text-error')}
              >
                <span className="grid size-3.5 shrink-0 place-items-center [&_svg]:size-3.5">
                  {action.icon}
                </span>
                {action.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </span>
  );
}
