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
};

/**
 * Covers the node with a drop target for `handleId` while a connection is dragged from another
 * node (see `connectAnywhere` in `handleManifestSchema`). xyflow takes the element under the
 * pointer as the target handle when it has the `react-flow__handle` class, reading it off
 * `data-nodeid`, `data-handleid` and the type class; the zone is not a `Handle`, so it never
 * starts a connection.
 */
const NodeDropZoneBase = ({ nodeId, handleId, type }: NodeDropZoneProps) => {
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
  const active = dragging && connectable;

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
