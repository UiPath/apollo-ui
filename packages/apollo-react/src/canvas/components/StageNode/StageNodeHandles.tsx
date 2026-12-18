import { Position, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useMemo } from 'react';
import type { HandleGroupManifest } from '../../schema/node-definition';
import { resolveNodeHandleAffordances, selectIsConnecting } from '../../utils/NodeUtils';
import { useBaseCanvasModeOr } from '../BaseCanvas/BaseCanvasModeProvider';
import { useConnectedHandles } from '../BaseCanvas/ConnectedHandlesContext';
import { useSelectionState } from '../BaseCanvas/SelectionStateContext';
import type { HandleActionEvent, HandleMouseEvent } from '../ButtonHandle';
import { HANDLE_CROSS_AXIS_SIZE_PX } from '../ButtonHandle/ButtonHandleStyleUtils';
import { useButtonHandles } from '../ButtonHandle/useButtonHandles';
import type { StageNodeHandleIds } from './StageNode.types';

const StageNodeHandlesInner = ({
  id,
  isReadOnly,
  selected,
  isHovered,
  isException,
  dragging,
  onHandleAction,
  onHandleMouseEnter,
  onHandleMouseLeave,
  handleAddButtonTitle,
  handleIds,
}: {
  id: string;
  isReadOnly: boolean;
  selected: boolean;
  isHovered: boolean;
  isException?: boolean;
  dragging?: boolean;
  onHandleAction?: (event: HandleActionEvent) => void;
  onHandleMouseEnter?: (event: HandleMouseEvent) => void;
  onHandleMouseLeave?: (event: HandleMouseEvent) => void;
  handleAddButtonTitle?: string;
  handleIds?: StageNodeHandleIds;
}) => {
  const isConnecting = useStore(selectIsConnecting);
  const { multipleNodesSelected } = useSelectionState();
  // A stage rendered outside a canvas has no mode to defer to, so it keeps today's editability.
  const mode = useBaseCanvasModeOr('design');
  const { showAddButton } = resolveNodeHandleAffordances({
    isConnecting,
    selected,
    hovered: isHovered,
    dragging,
    canEdit: mode === 'design' && !isReadOnly,
    multipleNodesSelected,
  });
  const connectedHandleIds = useConnectedHandles(id);
  const hasConnections = connectedHandleIds.size > 0;
  const shouldShowHandles = useMemo(() => {
    return !isReadOnly && (selected || isHovered || isConnecting || hasConnections);
  }, [hasConnections, isConnecting, selected, isHovered, isReadOnly]);

  const handleConfigurations: HandleGroupManifest[] = useMemo(
    () =>
      isException
        ? []
        : [
            {
              position: Position.Left,
              handles: [
                {
                  id: handleIds?.targetLeft ?? `${id}____target____left`,
                  type: 'target',
                  handleType: 'input',
                },
              ],
              visible: selected || isHovered || isConnecting,
              customPositionAndOffsets: {
                top: 0,
                height: 64,
              },
            },
            {
              position: Position.Right,
              handles: [
                {
                  id: handleIds?.sourceRight ?? `${id}____source____right`,
                  type: 'source',
                  handleType: 'output',
                },
              ],
              visible: selected || isHovered || isConnecting,
              customPositionAndOffsets: {
                top: 0,
                height: 64,
              },
            },
            {
              position: Position.Bottom,
              handles: [
                {
                  id: handleIds?.targetBottom ?? `${id}____target____bottom`,
                  type: 'target',
                  handleType: 'input',
                },
              ],
              visible: selected || isHovered || isConnecting,
              customPositionAndOffsets: {
                width: HANDLE_CROSS_AXIS_SIZE_PX,
              },
            },
            {
              position: Position.Bottom,
              handles: [
                {
                  id: handleIds?.sourceBottom ?? `${id}____source____bottom`,
                  type: 'source',
                  handleType: 'output',
                  // Only the right handle adds the next stage; this one re-enters.
                  showButton: false,
                },
              ],
              visible: selected || isHovered || isConnecting,
            },
          ],
    [isException, id, handleIds, selected, isHovered, isConnecting]
  );

  const handleElements = useButtonHandles({
    handleConfigurations,
    shouldShowHandles,
    nodeId: id,
    selected,
    hovered: isHovered,
    handleAction: onHandleAction,
    handleMouseEnter: onHandleMouseEnter,
    handleMouseLeave: onHandleMouseLeave,
    showAddButton,
    isLocked: mode !== 'design' || isReadOnly,
    addButtonTitle: handleAddButtonTitle,
  });

  return handleElements;
};

export const StageNodeHandles = memo(StageNodeHandlesInner);
