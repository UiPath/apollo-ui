import {
  type Edge,
  type Node,
  Position,
  type ReactFlowInstance,
} from '@uipath/apollo-react/canvas/xyflow/react';
import type { HandleGroupManifest, NodeManifest } from '../../schema/node-definition';
import {
  CONTAINER_FRAME_INSET_PX,
  getContainerSafeArea,
  isContainerNodeManifest,
  resolveContainerPreview,
} from '../../utils/container';
import type { PreviewEndpoint, PreviewGraphOverrides } from '../../utils/createPreviewGraph';
import { getOppositePosition } from '../../utils/createPreviewNode';
import type { ResolutionContext, ResolvedHandleGroup } from '../../utils/manifest-resolver';
import { resolveHandles } from '../../utils/manifest-resolver';
import { snapToGrid } from '../../utils/NodeUtils';

export type ContainerHandleBoundary = 'outer' | 'inner';
export type ContainerHandleGroup = ResolvedHandleGroup & {
  boundary: ContainerHandleBoundary;
  connectionPosition: Position;
  /**
   * Collapsed only. On the one handle a side shows: every handle id stacked under it, so it shows
   * while any of them has an edge. On the others: `[]`, so they are never shown but still anchor
   * their edges.
   */
  stackedHandleIds?: string[];
};

/** Size of the one handle a collapsed side shows, centered on the header. */
const COLLAPSED_HANDLE_SIZE = 24;

/**
 * Collapsed, each side's outer handles stack into one handle centered on the header. The first
 * handle shows, without its label or notch color; the rest, and the inner handles, stay at the
 * same point, hidden, so their edges still attach. Top and bottom groups are unchanged.
 */
export function stackCollapsedHandleGroups(
  groups: ContainerHandleGroup[],
  headerCenterY: number
): ContainerHandleGroup[] {
  const offsets = { top: headerCenterY - COLLAPSED_HANDLE_SIZE / 2, height: COLLAPSED_HANDLE_SIZE };
  const result: ContainerHandleGroup[] = [];
  for (const side of [Position.Left, Position.Right]) {
    const sideGroups = groups.filter(
      (group) => group.boundary === 'outer' && group.position === side
    );
    const entries = sideGroups.flatMap((group) =>
      group.handles
        .filter((handle) => handle.visible !== false)
        .map((handle) => ({ group, handle: { ...handle, label: undefined, notch: undefined } }))
    );
    const shown = entries.find(({ group }) => group.visible !== false);
    for (const entry of entries) {
      result.push({
        ...entry.group,
        visible: true,
        handles: [entry.handle],
        customPositionAndOffsets: offsets,
        stackedHandleIds: entry === shown ? entries.map(({ handle }) => handle.id) : [],
      });
    }
  }
  // Inner handles stay mounted, hidden at the same point, so an edge that still names one keeps
  // its anchor. `collapseContainer` hides the child edges into them.
  const inner = groups
    .filter((group) => group.boundary === 'inner')
    .map((group) => ({
      ...group,
      handles: group.handles.map((handle) => ({ ...handle, label: undefined, notch: undefined })),
      customPositionAndOffsets: offsets,
      stackedHandleIds: [],
    }));
  const stacked = new Set<string>([Position.Left, Position.Right]);
  return [
    ...groups.filter((group) => group.boundary === 'outer' && !stacked.has(group.position)),
    ...result,
    ...inner,
  ];
}

export interface ContainerPreviewConnectionHandles {
  sourceHandleId: string;
  sourceHandlePosition: Position;
  /** Inner handle the last child reconnects to. Absent for entry-only containers. */
  targetHandleId?: string;
}

export type ContainerPreviewManifestResolver = (
  node: Node
) => Pick<NodeManifest, 'display' | 'handleConfiguration'> | undefined;

/**
 * Normalizes manifest handle groups for container rendering. Inner handles are
 * inset from the frame and expose their connection position on the opposite side
 * because edges visually connect from inside the container body.
 */
export function resolveContainerHandleGroups(
  groups: ResolvedHandleGroup[]
): ContainerHandleGroup[] {
  return groups.map((group) => {
    const boundary = group.boundary ?? 'outer';
    const position = group.position as Position;

    return {
      ...group,
      boundary,
      connectionPosition: boundary === 'inner' ? getOppositePosition(position) : position,
      customPositionAndOffsets:
        boundary === 'inner' ? insetInnerGroup(group) : group.customPositionAndOffsets,
    };
  });
}

/**
 * Returns the center of the container's child-safe body area in local
 * coordinates. Used to place empty-state affordances and first children.
 */
export function getContainerRelativeBodyCenter(
  containerNode: Pick<Node, 'width' | 'height' | 'measured' | 'style'>
) {
  const safeArea = getContainerSafeArea(containerNode);

  return {
    x: snapToGrid(safeArea.x + safeArea.width / 2),
    y: snapToGrid(safeArea.y + safeArea.height / 2),
  };
}

function insetInnerGroup(group: ResolvedHandleGroup) {
  const offsets = group.customPositionAndOffsets ?? {};

  switch (group.position) {
    case Position.Left:
      return { ...offsets, left: (offsets.left ?? 0) + CONTAINER_FRAME_INSET_PX };
    case Position.Right:
      return { ...offsets, right: (offsets.right ?? 0) + CONTAINER_FRAME_INSET_PX };
    case Position.Top:
      return { ...offsets, top: (offsets.top ?? 0) + CONTAINER_FRAME_INSET_PX };
    case Position.Bottom:
      return { ...offsets, bottom: (offsets.bottom ?? 0) + CONTAINER_FRAME_INSET_PX };
    default:
      return offsets;
  }
}

/**
 * Finds the visible inner handles used by container preview edges. Only the
 * inner source (entry) handle is required; without an inner target handle the
 * preview wires `entry -> new node` and draws no return edge. Returns null when
 * the manifest has no visible inner source handle.
 */
export function resolveContainerPreviewConnectionHandles(
  manifest: Pick<NodeManifest, 'handleConfiguration'> | undefined,
  context: ResolutionContext
): ContainerPreviewConnectionHandles | null {
  if (!manifest) return null;

  const innerGroups = resolveHandles(manifest.handleConfiguration, context).filter(
    (group) => group.boundary === 'inner' && (group.visible ?? true)
  );
  const sourceHandle = pickPreferredInnerHandle(innerGroups, 'source');
  const targetHandle = pickPreferredInnerHandle(innerGroups, 'target');

  if (!sourceHandle) return null;

  return {
    sourceHandleId: sourceHandle.handle.id,
    sourceHandlePosition: getOppositePosition(sourceHandle.group.position as Position),
    ...(targetHandle ? { targetHandleId: targetHandle.handle.id } : {}),
  };
}

function pickPreferredInnerHandle(
  groups: ResolvedHandleGroup[],
  type: 'source' | 'target'
): { group: ResolvedHandleGroup; handle: ResolvedHandleGroup['handles'][number] } | null {
  for (const group of groups) {
    const handle = group.handles.find((candidate) => candidate.type === type && candidate.visible);
    if (handle) {
      return { group, handle };
    }
  }

  return null;
}

function resolveClickedHandle({
  source,
  reactFlowInstance,
  getManifestForNode,
}: {
  source: PreviewEndpoint;
  reactFlowInstance: ReactFlowInstance;
  getManifestForNode: ContainerPreviewManifestResolver;
}): { boundary: ContainerHandleBoundary; handleType?: string } | undefined {
  if (!source.handleId) return undefined;

  const sourceNode = reactFlowInstance.getNode(source.nodeId);
  if (!sourceNode) return undefined;

  const sourceManifest = getManifestForNode(sourceNode);
  const dataHandleConfiguration = (sourceNode.data as Record<string, unknown>)
    ?.handleConfigurations;
  const handleConfiguration = Array.isArray(dataHandleConfiguration)
    ? (dataHandleConfiguration as HandleGroupManifest[])
    : sourceManifest?.handleConfiguration;
  if (!handleConfiguration) return undefined;

  const sourceHandles = resolveHandles(handleConfiguration, {
    ...sourceNode.data,
    nodeId: sourceNode.id,
  });

  for (const group of sourceHandles) {
    const handle = group.handles.find((candidate) => candidate.id === source.handleId);
    if (handle) {
      return {
        boundary: (group.boundary ?? 'outer') as ContainerHandleBoundary,
        handleType: handle.handleType,
      };
    }
  }

  return undefined;
}

/**
 * Produces preview-graph overrides for Add Node operations that interact with a
 * loop/container node.
 */
export function resolveContainerAddNodePreview({
  source,
  sourceHandleType,
  reactFlowInstance,
  getManifestForNode,
  replacedEdge,
}: {
  source: PreviewEndpoint;
  sourceHandleType: 'source' | 'target';
  reactFlowInstance: ReactFlowInstance;
  getManifestForNode: ContainerPreviewManifestResolver;
  replacedEdge?: Edge;
}): PreviewGraphOverrides | null {
  const clickedHandle = resolveClickedHandle({
    source,
    reactFlowInstance,
    getManifestForNode,
  });

  // Container sequence insertion is reserved for workflow outputs. Resource
  // handles and unresolved runtime handles keep the generic attachment preview,
  // scoped by the source node's parent container when one exists.
  if (clickedHandle?.handleType !== 'output') {
    return null;
  }

  const sourceNode = reactFlowInstance.getNode(source.nodeId);
  const sourceIsContainer =
    sourceNode !== undefined && isContainerNodeManifest(getManifestForNode(sourceNode));
  const allowedContainerId =
    sourceIsContainer && clickedHandle.boundary !== 'inner' ? sourceNode?.parentId : undefined;

  if (sourceIsContainer && clickedHandle.boundary !== 'inner' && !allowedContainerId) {
    return null;
  }

  return resolveContainerPreview({
    source,
    sourceHandleType,
    reactFlowInstance,
    replacedEdge,
    allowedContainerId,
    isContainerNode: (node) => isContainerNodeManifest(getManifestForNode(node)),
    getContainerSafeArea,
    getContainerContinuationTarget: ({ containerNode }) => {
      // Appending from a child reconnects to the container's inner target handle
      // so the preview edge shows the continuation back into the container.
      const previewHandles = resolveContainerPreviewConnectionHandles(
        getManifestForNode(containerNode),
        {
          ...containerNode.data,
          nodeId: containerNode.id,
        }
      );

      return previewHandles?.targetHandleId
        ? {
            nodeId: containerNode.id,
            handleId: previewHandles.targetHandleId,
          }
        : null;
    },
  });
}

/**
 * Connect-end drags from a container's own inner handle should keep the
 * user's drop position and the preview should be parented.
 */
export function getInnerHandleContainerId({
  source,
  reactFlowInstance,
  getManifestForNode,
}: {
  source: PreviewEndpoint;
  reactFlowInstance: ReactFlowInstance;
  getManifestForNode: ContainerPreviewManifestResolver;
}): string | undefined {
  const sourceNode = reactFlowInstance.getNode(source.nodeId);
  if (!sourceNode || !isContainerNodeManifest(getManifestForNode(sourceNode))) {
    return undefined;
  }

  const clickedHandle = resolveClickedHandle({
    source,
    reactFlowInstance,
    getManifestForNode,
  });

  return clickedHandle?.boundary === 'inner' ? sourceNode.id : undefined;
}
