import type { XYPosition } from '@uipath/apollo-react/canvas/xyflow/system';
import type { ToolbarActionItem } from '../shared/toolbar.types';

/**
 * Edge toolbar action extends the shared ToolbarActionItem but with a different callback signature.
 * The onAction callback receives the edgeId and the position along the edge where the action occurred.
 *
 * `color` and `isToggled` are omitted because the default `inline` variant renders
 * `CanvasInlineButton`, which has no tinted or toggled look.
 */
export interface EdgeToolbarActionItem
  extends Omit<ToolbarActionItem, 'onAction' | 'color' | 'isToggled' | 'onHoverChange'> {
  /** `trigger` is the button pressed, for a panel to anchor to and return focus to. */
  onAction: (edgeId: string, position: { x: number; y: number }, trigger?: HTMLElement) => void;
  /**
   * The pointer or keyboard focus entered or left the action, for a host that previews what it
   * will do. Always ends on `false`, also when the toolbar closes under the pointer.
   */
  onHoverChange?: (edgeId: string, hovered: boolean) => void;
}

/**
 * Configuration for the edge toolbar.
 */
export interface EdgeToolbarConfig {
  actions: EdgeToolbarActionItem[];
}

export interface EdgeToolbarPositionData {
  offsetPosition: XYPosition;
  pathPosition: XYPosition;
}

/**
 * Props for the EdgeToolbar component.
 */
export interface EdgeToolbarProps {
  edgeId: string;
  visible: boolean;
  positioning: EdgeToolbarPositionData;
  config: EdgeToolbarConfig;
  /**
   * `column` stacks the buttons, for a toolbar the host places beside a vertical run so it does
   * not grow back across the edge. Defaults to `row`.
   */
  layout?: 'row' | 'column';
  /**
   * `inline` (the default) draws each action as its own floating button. `bar` draws them in one
   * toolbar, as the node toolbar does, with its icon buttons and tooltips.
   */
  variant?: 'inline' | 'bar';
  /**
   * For a canvas that stacks nodes and edges together: the toolbar leaves xyflow's label layer,
   * whose own z-index would cap it below a lifted flow or node, and takes this one.
   */
  zIndex?: number;
  /**
   * An invisible strip of this many px on the given side, part of the toolbar's hover area, so
   * the pointer can cross the gap to the toolbar from what it floats beside (a label, the path).
   */
  hoverBridge?: { side: 'top' | 'right' | 'bottom' | 'left'; size: number };
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}
