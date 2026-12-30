import { useNodesData } from '@xyflow/react';
import type { Position } from '@xyflow/system';
import { useMemo } from 'react';
import type { HandleGroupManifest } from '../../schema/node-definition';
import { resolveHandles } from '../../utils/manifest-resolver';
import { useConnectedHandles } from '../BaseCanvas/ConnectedHandlesContext';
import type { HandleActionEvent, HandleMouseEvent } from '../ButtonHandle';
import { ButtonHandles } from '../ButtonHandle';

export const useButtonHandles = ({
  handleConfigurations,
  shouldShowHandles,
  handleAction,
  handleMouseEnter,
  handleMouseLeave,
  nodeId,
  selected,
  hovered,
  showAddButton,
  isLocked,
  showNotches,
  shouldShowAddButtonFn,
  nodeWidth,
  nodeHeight,
  portalActions,
  addButtonTitle,
}: {
  handleConfigurations: HandleGroupManifest[];
  shouldShowHandles: boolean;
  nodeId: string;
  selected: boolean;
  hovered?: boolean;
  handleAction?: (event: HandleActionEvent) => void;
  handleMouseEnter?: (event: HandleMouseEvent) => void;
  handleMouseLeave?: (event: HandleMouseEvent) => void;
  showAddButton?: boolean;
  isLocked?: boolean;
  showNotches?: boolean;
  nodeWidth?: number;
  nodeHeight?: number;
  portalActions?: boolean;
  /** Native tooltip for the handles' add buttons (sources, and targets with `incomingAddButton`). */
  addButtonTitle?: string;

  /**
   * Allows for consumers to control the predicate for showing the add button from the props that's passed in
   *
   * Defaults to:
   * ```ts
   * ({ showAddButton, selected, hovered }) => showAddButton && (selected || hovered)
   * ```
   */
  shouldShowAddButtonFn?: ({
    showAddButton,
    selected,
    hovered,
  }: {
    showAddButton: boolean;
    selected: boolean;
    hovered: boolean;
  }) => boolean;
}) => {
  const connectedHandleIds = useConnectedHandles(nodeId);
  const node = useNodesData(nodeId);

  const handleElements = useMemo(() => {
    if (
      !handleConfigurations ||
      !Array.isArray(handleConfigurations) ||
      handleConfigurations.length === 0
    )
      return <></>;

    const resolvedHandles = resolveHandles(handleConfigurations, node?.data ?? {});

    const elements = resolvedHandles.map((config, i) => {
      const groupVisible = shouldShowHandles && (config.visible ?? true);

      const enhancedHandles = config.handles.map((handle) => ({
        ...handle,
        // Per-handle opacity: connected handles are always shown (opacity 1),
        // others follow the group hover/selection state.
        // `handle.visible` (config-level) is left untouched — it controls
        // whether the handle is rendered at all in ButtonHandlesBase.
        showHandle: connectedHandleIds.has(handle.id) || groupVisible,
        // A hidden group keeps its handles hidden, whatever their `handleVisibility`.
        handleVisibility: (config.visible ?? true) ? handle.handleVisibility : undefined,
        // Still drawn to anchor its edges, but with connectAnywhere takes no drops on the node.
        inHiddenGroup: !(config.visible ?? true),
        // Preserve individual handle's onAction if it exists, otherwise use global handleAction
        onAction: handle.onAction || handleAction,
        onMouseEnter: handle.onMouseEnter || handleMouseEnter,
        onMouseLeave: handle.onMouseLeave || handleMouseLeave,
      }));

      return (
        <ButtonHandles
          key={`${i}:${config.position}:${config.handles.map((h) => h.id).join(',')}`}
          nodeId={nodeId}
          handles={enhancedHandles}
          position={config.position as Position}
          selected={selected}
          hovered={hovered}
          showAddButton={showAddButton}
          isLocked={isLocked}
          showNotches={showNotches}
          customPositionAndOffsets={config.customPositionAndOffsets}
          shouldShowAddButtonFn={shouldShowAddButtonFn}
          nodeWidth={nodeWidth}
          nodeHeight={nodeHeight}
          portalActions={portalActions}
          addButtonTitle={addButtonTitle}
        />
      );
    });

    return elements;
  }, [
    handleConfigurations,
    selected,
    hovered,
    shouldShowHandles,
    connectedHandleIds,
    handleAction,
    handleMouseEnter,
    handleMouseLeave,
    nodeId,
    showAddButton,
    isLocked,
    showNotches,
    shouldShowAddButtonFn,
    nodeWidth,
    nodeHeight,
    portalActions,
    addButtonTitle,
    node?.data,
  ]);

  return handleElements;
};
