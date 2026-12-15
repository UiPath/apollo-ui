import { memo, useCallback, useMemo } from 'react';
import { useSafeLingui } from '../../../i18n';
import { useOptionalNodeTypeRegistry } from '../../core';
import { usePreviewNode } from '../../hooks';
import { type ListItem, Toolbox } from '../Toolbox';
import type { AddNodePanelProps } from './AddNodePanel.types';

/**
 * Panel component that displays available nodes for adding to the canvas.
 *
 * This component filters nodes based on connection constraints when adding nodes
 * from existing handles. It uses a two-stage filtering approach for optimal performance:
 * 1. Category-level filtering to quickly eliminate entire invalid categories
 * 2. Node-level filtering for comprehensive constraint validation
 */
export const AddNodePanel = memo(function AddNodePanel({
  onNodeSelect,
  onClose,
  onSearch,
  onNodeHover,
  items,
  title,
  headerVariant,
  loading,
  renderEmptyState,
  renderItemTooltip,
  getSearchEmptySuggestions,
  renderBelowSearch,
  searchPlaceholder,
}: AddNodePanelProps) {
  const { _ } = useSafeLingui();
  const registry = useOptionalNodeTypeRegistry();
  const { previewNodeConnectionInfo } = usePreviewNode();

  /**
   * Compute the list of available node options with constraint-based filtering.
   *
   * Uses the registry's getAvailableNodes API with:
   * - Connection constraint filtering
   * - List item format for UI rendering
   * - UI optimizations (single path flattening)
   * - Icon resolution
   */
  const nodeListOptions = useMemo((): ListItem[] => {
    if (items) return items;
    // Prevent premature access to registry during loading state
    if (loading || !registry) return [];

    return registry.getNodeOptions({
      connections: previewNodeConnectionInfo,
      flattenSinglePath: true,
    });
  }, [items, registry, previewNodeConnectionInfo, loading]);

  const handleSearch = useCallback(
    (
      query: string,
      isTopLevelSearch: boolean,
      { currentItems, category }: { currentItems?: ListItem[]; category?: string }
    ) => {
      if (!onSearch && registry) {
        const listItems = registry.getNodeOptions({
          connections: previewNodeConnectionInfo,
          category,
          search: query,
          flattenAll: true,
        });
        return Promise.resolve(listItems);
      }

      return (
        onSearch?.(query, isTopLevelSearch, currentItems ?? [], category)?.then((nodes) => {
          return nodes;
        }) ?? Promise.resolve([])
      );
    },
    [registry, previewNodeConnectionInfo, onSearch]
  );

  const handleNodeListItemSelect = useCallback(
    (item: ListItem) => {
      onNodeSelect(item);
    },
    [onNodeSelect]
  );

  return (
    <Toolbox
      title={title ?? 'Add node'}
      headerVariant={headerVariant}
      initialItems={nodeListOptions}
      loading={loading}
      onItemSelect={handleNodeListItemSelect}
      onSearch={handleSearch}
      onClose={onClose}
      onItemHover={onNodeHover}
      renderEmptyState={renderEmptyState}
      renderItemTooltip={renderItemTooltip}
      getSearchEmptySuggestions={getSearchEmptySuggestions}
      renderBelowSearch={renderBelowSearch}
      searchPlaceholder={
        searchPlaceholder ??
        _({ id: 'add-node-panel.search-all-nodes', message: 'Search all nodes' })
      }
    />
  );
});
