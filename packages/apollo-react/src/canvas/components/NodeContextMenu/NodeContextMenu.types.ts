import type { ReactNode } from 'react';

export interface NodeMenuAction {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** Called with `true` while the item is under the pointer or focused, then `false`. */
  onHover?: (hovered: boolean) => void;
  /** Whether the panel the action opens is open, read out as `aria-expanded`. */
  isExpanded?: boolean;
  /** A toggle's state: the item reads as a checkbox item, checked when true. */
  isToggled?: boolean;
  /** `data-testid` on the rendered item. */
  testId?: string;
}

export interface NodeMenuDivider {
  type: 'divider';
}

export type NodeMenuItem = NodeMenuAction | NodeMenuDivider;

export interface NodeContextMenuProps {
  menuItems?: NodeMenuItem[];
  isVisible?: boolean;
}
