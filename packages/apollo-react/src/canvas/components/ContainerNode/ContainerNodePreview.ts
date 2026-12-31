import type { Node, ReactFlowInstance } from '@uipath/apollo-react/canvas/xyflow/react';
import { DEFAULT_NODE_SIZE, PREVIEW_NODE_ID } from '../../constants';
import { type ContainerPlacement, getNodeDimensions } from '../../utils/container';
import { applyPreviewGraphToReactFlow, showPreviewGraph } from '../../utils/createPreviewGraph';
import { getAbsolutePosition, snapToGrid } from '../../utils/NodeUtils';
import {
  type ContainerPreviewConnectionHandles,
  getContainerRelativeBodyCenter,
} from './ContainerNode.helpers';

export function showCenteredContainerPreview({
  containerId,
  reactFlowInstance,
  previewHandles,
  trailingEdgeId,
}: {
  containerId: string;
  reactFlowInstance: ReactFlowInstance;
  previewHandles: ContainerPreviewConnectionHandles;
  trailingEdgeId?: string;
}) {
  const containerNode = reactFlowInstance.getNode(containerId);
  if (!containerNode) return;

  const allNodes = reactFlowInstance.getNodes();
  const containerAbsolutePosition = getAbsolutePosition(containerNode, allNodes);
  const relativeCenter = getContainerRelativeBodyCenter(containerNode);
  const containerSize = getNodeDimensions(containerNode);
  // Y aligns with the inner source handle's rail (50% of container height) so
  // the preview shows on the same row as the Start handle and the empty-state
  // button. X stays at the body's horizontal center.
  const previewCenter = {
    x: snapToGrid(containerAbsolutePosition.x + relativeCenter.x),
    y: snapToGrid(containerAbsolutePosition.y + containerSize.height / 2),
  };
  const placement: ContainerPlacement = {
    containerId,
    sourceNodeId: containerId,
    targetNodeId: containerId,
    mode: 'first-child',
  };

  showPreviewGraph({
    source: {
      nodeId: containerId,
      handleId: previewHandles.sourceHandleId,
    },
    reactFlowInstance,
    position: previewCenter,
    positionMode: 'center',
    handlePosition: previewHandles.sourceHandlePosition,
    target: previewHandles.targetHandleId
      ? {
          nodeId: containerId,
          handleId: previewHandles.targetHandleId,
        }
      : undefined,
    data: { placement },
    containerId,
    trailingEdgeId,
  });
}

/** Room between the add preview and the children above it, or the collapsed card. */
const CHILD_PREVIEW_GAP = 48;

/**
 * Shows the add-node preview for a child with no edges, such as from the container header's "+".
 * Expanded, it sits below the other children, inside the container. Collapsed, it sits below the
 * card, and the picked node becomes the card's last row. Picking a node from the panel adds it
 * with placement mode `unconnected`.
 */
export function showContainerChildPreview({
  containerId,
  reactFlowInstance,
}: {
  containerId: string;
  reactFlowInstance: ReactFlowInstance;
}) {
  const containerNode = reactFlowInstance.getNode(containerId);
  if (!containerNode) return;

  const allNodes = reactFlowInstance.getNodes();
  const size = getNodeDimensions(containerNode);
  const preview = DEFAULT_NODE_SIZE;
  const collapsed = (containerNode.data as { collapsed?: unknown }).collapsed === true;
  const placement: ContainerPlacement = { containerId, mode: 'unconnected' };

  let scope: Pick<Node, 'parentId' | 'extent'> = {};
  let position: { x: number; y: number };
  if (collapsed) {
    const absolute = getAbsolutePosition(containerNode, allNodes);
    position = {
      x: snapToGrid(absolute.x + (size.width - preview) / 2),
      y: snapToGrid(absolute.y + size.height + CHILD_PREVIEW_GAP),
    };
  } else {
    const children = allNodes.filter(
      (node) => node.parentId === containerId && node.id !== PREVIEW_NODE_ID
    );
    const bottom = Math.max(
      CHILD_PREVIEW_GAP,
      ...children.map(
        (child) => child.position.y + getNodeDimensions(child).height + CHILD_PREVIEW_GAP
      )
    );
    position = {
      x: snapToGrid(
        children.length > 0
          ? Math.min(...children.map((child) => child.position.x))
          : (size.width - preview) / 2
      ),
      y: snapToGrid(bottom),
    };
    scope = { parentId: containerId, extent: 'parent' };
  }

  applyPreviewGraphToReactFlow(
    {
      node: {
        id: PREVIEW_NODE_ID,
        type: 'preview',
        position,
        width: preview,
        height: preview,
        selected: true,
        data: { placement },
        ...scope,
      },
      edges: [],
    },
    reactFlowInstance
  );
}
