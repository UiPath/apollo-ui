import type { NodeIconSize, NodeLabelLines, NodeShadowType, NodeShape } from '../../schema';
import type { SuggestionType } from '../../types';
import type { ExecutionState } from '../../types/execution';
import type { ValidationState } from '../../types/validation';

export type FooterVariant = 'none' | 'button' | 'single' | 'double';

export interface BaseNodeData extends Record<string, unknown> {
  /**
   * Marks this node as part of a pending suggestion or diff: `add` renders a
   * success border, `update` a warning glow, `delete` an error glow (see
   * `getStatusBorder`). Serializable counterpart of
   * `BaseNodeOverrideConfig.suggestionType`, which takes precedence when set (`null` suppresses both).
   */
  suggestionType?: SuggestionType;
  display?: {
    label?: string;
    /**
     * Canvas-side label override. Independent of `label`, which serves the panel /
     * properties view. When set, takes precedence over `manifest.canvasLabel`,
     * `instance.label`, and `manifest.label` for the canvas chip.
     */
    canvasLabel?: string;
    subLabel?: string;
    shape?: NodeShape;
    color?: string;
    background?: string;
    icon?: string;
    iconBackground?: string;
    iconBackgroundDark?: string;
    iconColor?: string;
    /** Per-node override of the manifest's `display.height` (64 to 160, in 32px steps). */
    height?: number;
    /** Per-node override of the manifest's `display.iconSize`. */
    iconSize?: NodeIconSize;
    /** Per-node override of the manifest's `display.labelLines`. */
    labelLines?: NodeLabelLines;
    /** Per-node override of the manifest's `display.shadowType`. */
    shadowType?: NodeShadowType;
    /** Per-node override of the manifest's `display.singleLineSubLabel`. */
    singleLineSubLabel?: boolean;
  };

  /**
   * When true, uses SmartHandle instead of ButtonHandle for dynamic handle positioning.
   * SmartHandle positions handles based on connected node locations.
   * @default false
   */
  useSmartHandles?: boolean;

  /**
   * Whether the node is collapsed.
   * @default false
   */
  isCollapsed?: boolean;

  /**
   * `row` draws the node as a list row: icon and label in a 36px pill, like a StageNode task.
   * `collapseContainer` sets it on a collapsed container's children. The row shows the run status
   * in its border, the top-left (breakpoint) and top-right (status) adornments, and the toolbar's
   * actions in a "more" menu, and renames in place. No floating toolbar or add buttons.
   * The bottom-left adornment (the run's start point, or a StageNode task's entry condition) sits
   * before the icon, and the bottom-right one (pinned output, or a mocked task) on the top-right
   * corner. While `loading`, the icon is a skeleton and the menu is hidden.
   */
  layout?: 'row';

  /**
   * `dashed` draws the border dashed, such as a StageNode placeholder task that is not set up yet.
   * @default 'solid'
   */
  borderStyle?: 'solid' | 'dashed';

  /**
   * When true, the icon area displays a skeleton shimmer placeholder.
   * Other node elements (labels, handles, adornments) render normally.
   * @default false
   */
  loading?: boolean;
}

export interface NodeAdornments {
  topLeft?: React.ReactNode;
  topRight?: React.ReactNode;
  bottomLeft?: React.ReactNode;
  bottomRight?: React.ReactNode;
}

export interface NodeStatusContext {
  nodeId: string;
  executionState?: ExecutionState;
  validationState?: ValidationState;
  isHovered?: boolean;
  isConnecting?: boolean;
  isSelected?: boolean;
  isDragging?: boolean;
}
