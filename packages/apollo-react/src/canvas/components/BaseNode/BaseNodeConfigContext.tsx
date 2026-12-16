import { createContext, useContext } from 'react';
import type { HandleGroupManifest } from '../../schema/node-definition';
import type { ElementStatusValues } from '../../types/execution';
import type { HandleActionEvent, HandleMouseEvent } from '../ButtonHandle/ButtonHandle';
import type { NodeToolbarConfig } from '../Toolbar';
import type { FooterVariant, NodeAdornments } from './BaseNode.types';

/**
 * Runtime configuration for BaseNode, provided via context.
 *
 * Separates non-serializable runtime concerns (callbacks, ReactNode, UI config)
 * from the serializable `BaseNodeData` in node.data.
 *
 * Parent node components (AgentNode, ResourceNode, etc.) wrap `<BaseNode>`
 * in a `<BaseNodeOverrideConfigProvider>` to supply these values.
 *
 * Consumers should not use this directly, as this is only a backwards compatibility layer for
 * AgentFlow nodes and CodedAgentFlow nodes.
 */
export interface BaseNodeOverrideConfig {
  // Callbacks (Runtime Behavior)
  onHandleAction?: (event: HandleActionEvent) => void;
  /**
   * Fired when the cursor enters a handle's inline add button: a source's, or a target's with
   * `incomingAddButton`.
   */
  onHandleMouseEnter?: (event: HandleMouseEvent) => void;
  /**
   * Fired when the cursor leaves a handle's inline add button: a source's, or a target's with
   * `incomingAddButton`.
   */
  onHandleMouseLeave?: (event: HandleMouseEvent) => void;
  onActionNeeded?: (nodeId: string) => void;
  shouldShowAddButtonFn?: (opts: { showAddButton: boolean; selected: boolean }) => boolean;
  shouldShowButtonHandleNotchesFn?: (opts: {
    isConnecting: boolean;
    isSelected: boolean;
    isHovered: boolean;
  }) => boolean;

  // UI Configuration (Non-Serializable)
  toolbarConfig?: NodeToolbarConfig | null;
  /**
   * Ids of toolbar actions to drop from this node's toolbar (bar and overflow menu), for
   * per-node rules a manifest action `condition` cannot express. Applies to both the
   * manifest-resolved toolbar and a `toolbarConfig` override. Keep the array reference
   * stable across renders.
   */
  hiddenToolbarActionIds?: readonly string[];
  handleConfigurations?: HandleGroupManifest[];
  adornments?: NodeAdornments;

  // Visual State
  /** `null` suppresses suggestion styling; `undefined` falls back to `data.suggestionType`. */
  suggestionType?: 'add' | 'update' | 'delete' | null;
  disabled?: boolean;
  executionStatusOverride?: ElementStatusValues;

  // Display Customization
  labelTooltip?: string;
  labelBackgroundColor?: string;
  /** Hint shown in the inline name editor while empty. Defaults to `"Name"`. */
  labelPlaceholder?: string;
  /** Hint shown in the inline description editor while empty. Defaults to `"Description"`. */
  subLabelPlaceholder?: string;
  /** When providing a `footerComponent`, also set `footerVariant` to a sized variant (`button` | `single` | `double`). */
  footerVariant?: FooterVariant;
  footerComponent?: React.ReactNode;
  subLabelComponent?: React.ReactNode;
  iconComponent?: React.ReactNode;
}

const EMPTY_CONFIG: BaseNodeOverrideConfig = {};

const BaseNodeOverrideConfigContext = createContext<BaseNodeOverrideConfig>(EMPTY_CONFIG);

export const BaseNodeOverrideConfigProvider = BaseNodeOverrideConfigContext.Provider;

/**
 * Access BaseNode runtime configuration from context.
 * Returns empty config when used outside a BaseNodeOverrideConfigProvider (graceful fallback).
 */
export function useBaseNodeOverrideConfig(): BaseNodeOverrideConfig {
  return useContext(BaseNodeOverrideConfigContext);
}
