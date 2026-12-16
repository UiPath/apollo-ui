import type { ToolbarAction } from '../shared/toolbar.types';

export interface NodeToolbarConfig {
  actions: ToolbarAction[];
  overflowActions?: ToolbarAction[]; // Actions shown in overflow menu (e.g., more options)
  overflowLabel?: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end'; // start = left/top, center = middle, end = right/bottom
  /** `data-testid` for the element that holds the toolbar's buttons. */
  testId?: string;
}

export interface NodeToolbarProps {
  nodeId: string;
  config: NodeToolbarConfig;
  expanded: boolean;
  /** When true, forcefully hides all toolbar actions including pinned items */
  hidden?: boolean;
  /**
   * Push the toolbar further from the node to clear a colliding handle affordance.
   * `'button'` clears an add button (larger offset): a source's, or a target's with
   * `incomingAddButton`. `'label'` clears a
   * label-only handle (smaller offset). Omit/`false` for no offset.
   * `'button-only'` clears an add button whose handle has no label.
   * A number is an explicit offset in px, for hosts whose handle affordances have other sizes. A
   * negative one brings the toolbar closer than its 12px rest, for a node with nothing to clear.
   * `true` is accepted as a back-compat alias for `'button'`.
   */
  offsetToolbar?: boolean | 'button' | 'button-only' | 'label' | number;
  /**
   * An add button shows on this side: a source's, or a target's with `incomingAddButton`. Its own
   * hover bridge spans the first 60px out from the node, so the toolbar bridges only the gap beyond
   * that, never over the "+". Implied by `'button'` and `'button-only'`; set it with a numeric
   * offset that also clears one.
   */
  clearsAddButton?: boolean;
  /** Scales the toolbar about the middle of its node-facing edge, so it grows away from the node. */
  scale?: number;
  /** Render the toolbar in the node overlay layer instead of inside the node wrapper. */
  portalToNodeOverlay?: boolean;
}
