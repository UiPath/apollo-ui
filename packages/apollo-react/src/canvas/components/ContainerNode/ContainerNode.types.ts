import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import type { ReactNode } from 'react';
import type { SuggestionType } from '../../types';
import type { ElementStatusValues } from '../../types/execution';
import type { BaseNodeData } from '../BaseNode';
import type { NodeAdornments } from '../BaseNode/BaseNode.types';
import type { NodeToolbarConfig } from '../Toolbar';

export type ContainerNodeData = BaseNodeData;

export interface ContainerNodeResizeSize {
  width: number;
  height: number;
}

export type ContainerBorderStyle = 'solid' | 'dashed';
export type ContainerAccent = 'default' | 'info' | 'warning' | 'error' | 'success';
export type ContainerRadius = 'default' | 'lg' | 'xl';
export type ContainerBodyFrame = 'dashed' | 'solid' | 'none';

export interface ContainerNodeAppearance {
  /** Outer frame border style. `dashed` is the BPMN event sub-process look. */
  borderStyle?: ContainerBorderStyle;
  /** Outer frame accent, drawn from the semantic status tokens. */
  accent?: ContainerAccent;
  /** Outer frame corner radius. */
  radius?: ContainerRadius;
}

/** The default header pieces, passed to `renderHeader` so callers can recompose them. */
export interface ContainerHeaderParts {
  icon: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  badges?: ReactNode;
  end?: ReactNode;
  /** The expand or collapse button, when the node has `onToggleCollapsed`. */
  collapseToggle?: ReactNode;
  /** The add button, when the node has `onAddChild` and can be edited. */
  addChild?: ReactNode;
}

export interface ContainerEmptyStateContext {
  onAddFirstChild?: () => void;
  isLoading: boolean;
}

/**
 * Lowest-precedence values, used by presets such as `LoopNode`. Props on
 * `ContainerNode` win over `display.container` in the manifest, which wins over these.
 */
export interface ContainerNodeDefaults {
  kind?: string;
  /** Title used when the manifest has no label. */
  title?: string;
  /** Icon used when the manifest has no icon. */
  icon?: string;
  headerBadges?: ReactNode | null;
  headerEnd?: ReactNode;
  subtitle?: ReactNode;
  emptyStateLabel?: string;
  bodyFrame?: ContainerBodyFrame;
  appearance?: ContainerNodeAppearance;
  labelEditable?: boolean;
}

export interface ContainerNodeConfig {
  toolbarConfig?: NodeToolbarConfig | null;
  adornments?: NodeAdornments;
  executionStatusOverride?: ElementStatusValues;
  suggestionType?: SuggestionType;

  /**
   * Replaces the header content. It receives the default parts so callers can
   * recompose them. The header shell (drag cursor, adornment spacing) is kept.
   */
  renderHeader?: (parts: ContainerHeaderParts) => ReactNode;
  /** Shown to the right of the title. `null` means no badge. */
  headerBadges?: ReactNode | null;
  /** Shown before the badges, for example an execution counter. */
  headerEnd?: ReactNode;
  /**
   * Second line under the title. Passing it overrides the node's own
   * `display.subLabel`, and the subtitle is then not editable inline.
   */
  subtitle?: ReactNode;
  /**
   * Lets users double-click the title or subtitle to rename it in design mode,
   * like BaseNode. Edits write `data.display.label` / `data.display.subLabel`.
   * Off by default.
   */
  labelEditable?: boolean;

  /** Tooltip and accessible name of the add-first-step button. */
  emptyStateLabel?: string;
  /** Replaces the add-first-step button shown while the container has no children. */
  renderEmptyState?: (ctx: ContainerEmptyStateContext) => ReactNode;
  /** Inner body frame style. */
  bodyFrame?: ContainerBodyFrame;

  /** Visual preset for the outer frame. Fields merge over `display.container`. */
  appearance?: ContainerNodeAppearance;
  /**
   * Shows the collapsed look, a list card like StageNode's: the header, a divider and the outer
   * handles. Inner handles, the body frame, the empty state and the resize controls are hidden,
   * and the height is the node's own `height` or else fits the header. Falls back to
   * `data.collapsed`. `collapseContainer` and `expandContainer` lay the children out as rows
   * and back. Collapsed, the card also draws the section titles and group brackets in
   * `data.collapsedDecorations`, which `collapseContainer` writes when given sections or groups.
   * Graph helpers (such as add-node placement) read only `data.collapsed`, which
   * `collapseContainer` sets, so a host passing this prop keeps the two in step.
   */
  collapsed?: boolean;
  /** Adds an expand or collapse button to the header that calls this. The host flips `collapsed`. */
  onToggleCollapsed?: () => void;
  /**
   * Adds a "+" button to the header, expanded and collapsed, in design mode when the node is not
   * read-only or loading. The host opens its own picker and adds the picked node to the container.
   * Unlike `onAddFirstChild`, which links the new node between the inner handles, this is for
   * children outside that sequence.
   */
  onAddChild?: () => void;
  /** Tooltip and accessible name of the header add button. */
  addChildLabel?: string;

  /** Added to the root element. */
  className?: string;
  /** Set on the root as `data-container-kind`. */
  kind?: string;
  /** Preset defaults with the lowest precedence. */
  defaults?: ContainerNodeDefaults;
}

export interface ContainerNodeProps
  extends NodeProps<Node<ContainerNodeData>>,
    ContainerNodeConfig {
  onAddFirstChild?: () => void;
  onResize?: (size: ContainerNodeResizeSize) => void;
  onResizeStart?: () => void;
  onResizeEnd?: () => void;
}
