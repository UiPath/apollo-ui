import {
  type ConnectionState,
  type ReactFlowState,
  useConnection,
  useStore,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useCallback, useEffect } from 'react';
import { useBatchedUpdateNodeInternals } from '../../hooks/useBatchedUpdateNodeInternals';

type NodeDropZoneProps = {
  nodeId: string;
  /** The real handle a drop on the zone connects to. */
  handleId: string;
  type: 'source' | 'target';
  /**
   * Whether a drag from a node inside this one (a container's child, at any depth) turns the zone
   * on. Off for a container's outer handles, so a child dropped on empty space inside its own
   * container isn't connected to it; on for inner handles, which connect to children.
   */
  takesDropsFromInside?: boolean;
};

/**
 * Covers the node with a drop target for `handleId` while a connection is dragged from another
 * node (see `connectAnywhere` in `handleManifestSchema`). xyflow takes the element under the
 * pointer as the target handle when it has the `react-flow__handle` class, reading it off
 * `data-nodeid`, `data-handleid` and the type class; the zone is not a `Handle`, so it never
 * starts a connection.
 */
const NodeDropZoneBase = ({
  nodeId,
  handleId,
  type,
  takesDropsFromInside = false,
}: NodeDropZoneProps) => {
  const dragging = useConnection(
    useCallback(
      (connection: ConnectionState) =>
        connection.inProgress &&
        connection.fromNode.id !== nodeId &&
        connection.fromHandle.type !== type,
      [nodeId, type]
    )
  );
  // xyflow's own rule for whether a node is connectable.
  const connectable = useStore(
    useCallback(
      (state: ReactFlowState) => {
        const node = state.nodeLookup.get(nodeId);
        return !!(node?.connectable || (state.nodesConnectable && node?.connectable === undefined));
      },
      [nodeId]
    )
  );
  const fromInside = useStore(
    useCallback(
      (state: ReactFlowState) => {
        if (takesDropsFromInside || !state.connection.inProgress) return false;
        const seen = new Set<string>();
        let parentId = state.connection.fromNode.parentId;
        while (parentId && !seen.has(parentId)) {
          if (parentId === nodeId) return true;
          seen.add(parentId);
          parentId = state.nodeLookup.get(parentId)?.parentId;
        }
        return false;
      },
      [nodeId, takesDropsFromInside]
    )
  );
  const active = dragging && connectable && !fromInside;

  // If xyflow measured the zone mid-drag, it stored it as a handle with no position: measure the
  // node again once the zone is gone, so later drags can't snap to it.
  const store = useStoreApi();
  const updateNodeInternals = useBatchedUpdateNodeInternals();
  useEffect(() => {
    if (!active) return;
    return () => {
      const bounds = store.getState().nodeLookup.get(nodeId)?.internals.handleBounds?.[type];
      if (bounds?.some((handle) => handle.id === handleId && handle.position == null)) {
        updateNodeInternals(nodeId);
      }
    };
  }, [active, store, nodeId, handleId, type, updateNodeInternals]);

  if (!active) return null;

  return (
    <div
      data-node-drop-zone=""
      data-nodeid={nodeId}
      data-handleid={handleId}
      className={`react-flow__handle ${type} connectable connectableend nodrag nopan absolute! inset-0! z-30! size-full! min-h-0! min-w-0! rounded-none! border-0! bg-transparent! pointer-events-auto!`}
    />
  );
};

export const NodeDropZone = memo(NodeDropZoneBase);
