import type {
  Edge,
  Node,
  Position,
  ReactFlowInstance,
} from '@uipath/apollo-react/canvas/xyflow/react';
import type { CSSProperties } from 'react';
import { DEFAULT_SOURCE_HANDLE_ID, PREVIEW_NODE_ID } from '../constants';
import {
  createPreviewNode,
  isPreviewEdge,
  PREVIEW_EDGE_STYLE,
  type PreviewNodePositionMode,
} from './createPreviewNode';
import { getAbsolutePosition, getAddNodeHostId, type HandleBoundaryResolver } from './NodeUtils';

/** Preview node plus the temporary edges that should be rendered with it. */
export interface PreviewGraph {
  node: Node;
  edges: Edge[];
}

export interface PreviewApplicationOptions {
  /**
   * Re-checks the live edge list just before the preview lands and drops it entirely if the edge the user
   * targeted has since been deleted, rewired, or made read-only.
   */
  canApply?: (edges: Edge[]) => boolean;
}

/** Node/handle pair used for preview graph endpoints. */
export interface PreviewEndpoint {
  nodeId: string;
  handleId?: string | null;
}

/**
 * Options for building a preview graph. The primary edge is always created; the
 * optional target creates a trailing preview edge from the preview node onward.
 */
export interface CreatePreviewGraphOptions {
  reactFlowInstance: ReactFlowInstance;
  source: PreviewEndpoint;
  target?: PreviewEndpoint;
  position?: { x: number; y: number };
  data?: Record<string, unknown>;
  sourceHandleType?: 'source' | 'target';
  previewNodeSize?: { width: number; height: number };
  handlePosition?: Position;
  ignoredNodeTypes?: string[];
  positionMode?: PreviewNodePositionMode;
  containerId?: string;
  trailingEdgeId?: string;
  trailingEdgeStyle?: CSSProperties;
  /**
   * Manifest-aware boundary resolver for the source node's handles. Used so
   * the preview's auto-position math counts only handles that share a visual
   * rail with the clicked one — important for container nodes where inner
   * handles are flipped to the opposite side via `connectionPosition`.
   */
  sourceBoundaryOf?: HandleBoundaryResolver;
}

export type PreviewGraphOverrides = Partial<
  Pick<
    CreatePreviewGraphOptions,
    | 'containerId'
    | 'data'
    | 'position'
    | 'positionMode'
    | 'target'
    | 'trailingEdgeId'
    | 'trailingEdgeStyle'
  >
>;

function inferPreviewContainerId(sourceNode: Node, targetNode?: Node): string | undefined {
  if (!targetNode) {
    return sourceNode.parentId;
  }

  if (sourceNode.parentId === targetNode.parentId) {
    return sourceNode.parentId;
  }

  if (targetNode.parentId === sourceNode.id) {
    return sourceNode.id;
  }

  if (sourceNode.parentId === targetNode.id) {
    return targetNode.id;
  }

  return undefined;
}

/**
 * Converts an absolute preview position into container-local coordinates and
 * parents the preview to the container with `extent: 'parent'`. When the
 * preview's handle-aware position lands past the container's body (e.g.
 * Decision +True spread above the container), xyflow's clamp pulls it back
 * to the nearest edge of the container body — the preview shows the
 * approximate landing area inside the current container; the materialize
 * pass then grows the container and places the real node at its true
 * post-spread position.
 */
export function reparentPreviewNodeToContainer(
  previewNode: Node,
  containerId: string,
  reactFlowInstance: ReactFlowInstance
): Node | null {
  const containerNode = reactFlowInstance.getNode(containerId);
  if (!containerNode) return null;

  const containerAbsolutePosition = getAbsolutePosition(
    containerNode,
    reactFlowInstance.getNodes()
  );

  return {
    ...previewNode,
    position: {
      x: previewNode.position.x - containerAbsolutePosition.x,
      y: previewNode.position.y - containerAbsolutePosition.y,
    },
    parentId: containerId,
    extent: 'parent',
  };
}

function createPreviewNodeForGraph({
  source,
  reactFlowInstance,
  position,
  data,
  sourceHandleType,
  previewNodeSize,
  handlePosition,
  ignoredNodeTypes,
  positionMode,
  sourceBoundaryOf,
}: CreatePreviewGraphOptions) {
  return createPreviewNode({
    sourceNodeId: source.nodeId,
    sourceHandleId: source.handleId ?? DEFAULT_SOURCE_HANDLE_ID,
    reactFlowInstance,
    position,
    data,
    sourceHandleType,
    previewNodeSize,
    handlePosition,
    ignoredNodeTypes,
    positionMode,
    sourceBoundaryOf,
  });
}

function createTrailingPreviewEdge({
  target,
  trailingEdgeId,
  trailingEdgeStyle = PREVIEW_EDGE_STYLE,
}: {
  target?: PreviewEndpoint;
  trailingEdgeId?: string;
  trailingEdgeStyle?: CSSProperties;
}): Edge | null {
  if (!target) return null;

  return {
    id: trailingEdgeId ?? `${PREVIEW_NODE_ID}-${target.nodeId}`,
    source: PREVIEW_NODE_ID,
    sourceHandle: DEFAULT_SOURCE_HANDLE_ID,
    target: target.nodeId,
    targetHandle: target.handleId,
    type: 'default',
    style: trailingEdgeStyle,
  };
}

/**
 * Creates a preview node and its temporary edge(s), optionally scoped to a
 * container. Container previews use this to show both the incoming and outgoing
 * side of an insertion before the node is materialized.
 */
export function createPreviewGraph(options: CreatePreviewGraphOptions): PreviewGraph | null {
  const { reactFlowInstance, target, containerId, source } = options;

  const preview = createPreviewNodeForGraph(options);
  if (!preview) return null;

  const sourceNode = reactFlowInstance.getNode(source.nodeId)!;
  const targetNode = target ? reactFlowInstance.getNode(target.nodeId) : undefined;
  const resolvedContainerId = getAddNodeHostId(
    containerId ?? inferPreviewContainerId(sourceNode, targetNode),
    (id) => reactFlowInstance.getNode(id)
  );
  const finalPreviewNode = resolvedContainerId
    ? reparentPreviewNodeToContainer(preview.node, resolvedContainerId, reactFlowInstance)
    : preview.node;
  if (!finalPreviewNode) return null;

  const trailingEdge = createTrailingPreviewEdge(options);
  const edges = trailingEdge ? [preview.edge, trailingEdge] : [preview.edge];

  return {
    node: finalPreviewNode,
    edges,
  };
}

/**
 * Creates and shows a preview graph in React Flow.
 * Returns the created preview graph when successful so callers can still
 * inspect the result if needed.
 */
export function showPreviewGraph(
  options: CreatePreviewGraphOptions,
  applicationOptions: PreviewApplicationOptions = {}
): PreviewGraph | null {
  const preview = createPreviewGraph(options);
  if (preview) {
    applyPreviewGraphToReactFlow(preview, options.reactFlowInstance, applicationOptions);
  }
  return preview;
}

/**
 * Applies a preview graph to React Flow.
 * This supports both the classic single-edge preview and multi-edge previews
 * such as container/loop insertion flows.
 */
export function applyPreviewGraphToReactFlow(
  preview: PreviewGraph,
  reactFlowInstance: ReactFlowInstance,
  { canApply }: PreviewApplicationOptions = {}
): void {
  const originalEdge = preview.node.data?.originalEdge as Edge | undefined;

  const applyNodes = () => {
    reactFlowInstance.setNodes((nodes) => [
      ...nodes
        .filter((node) => node.id !== PREVIEW_NODE_ID)
        .map((node) => ({ ...node, selected: false })),
      preview.node,
    ]);
  };

  const applyEdges = (edges: Edge[]) => [
    ...edges.filter((edge) => !isPreviewEdge(edge) && edge.id !== originalEdge?.id),
    ...preview.edges,
  ];

  setTimeout(() => {
    if (canApply?.(reactFlowInstance.getEdges()) === false) return;

    applyNodes();
    reactFlowInstance.setEdges(applyEdges);
  }, 0);
}
