export interface SelectionToolbarAction {
  /** Unique action identifier; also the overflow item's `data-testid` suffix without a `testId`. */
  id: string;
  /** The button's or overflow item's `data-testid`. */
  testId?: string;
  /** An icon identifier resolved via the canvas icon registry, or a rendered React node. */
  icon: React.ReactNode;
  /** The button's accessible name and tooltip, or the overflow item's text. */
  label: string;
  /** Shown but not runnable, so the toolbar keeps its width. */
  disabled?: boolean;
  /** For an action that opens a panel or menu: whether it is open, as `aria-expanded`. */
  isExpanded?: boolean;
  onAction: (nodeIds: string[]) => void;
}

export interface SelectionToolbarProps {
  /** The selected nodes. The toolbar shows for two or more; one node keeps its own node toolbar. */
  nodeIds: string[];
  /** Icon buttons, in order. */
  actions: SelectionToolbarAction[];
  /** Items of the "⋮" menu, which opens to the right as the node toolbar's does. */
  overflowActions?: SelectionToolbarAction[];
  /** The toolbar's accessible name. */
  ariaLabel?: string;
  /** The "⋮" button's accessible name and tooltip. */
  overflowLabel?: string;
}
