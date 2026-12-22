import type { Edge, Node, ReactFlowInstance } from '@uipath/apollo-react/canvas/xyflow/react';
import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SOURCE_HANDLE_ID, PREVIEW_EDGE_ID, PREVIEW_NODE_ID } from '../constants';
import { applyPreviewGraphToReactFlow, createPreviewGraph } from './createPreviewGraph';

function createReactFlowInstance({
  nodes,
  edges = [],
}: {
  nodes: Node[];
  edges?: Edge[];
}): ReactFlowInstance {
  let currentNodes = nodes;
  let currentEdges = edges;

  return {
    getNode: (id: string) => currentNodes.find((node) => node.id === id),
    getInternalNode: () => undefined,
    getNodes: () => currentNodes,
    getEdges: () => currentEdges,
    setNodes: (updater: Node[] | ((nodes: Node[]) => Node[])) => {
      currentNodes = typeof updater === 'function' ? updater(currentNodes) : updater;
    },
    setEdges: (updater: Edge[] | ((edges: Edge[]) => Edge[])) => {
      currentEdges = typeof updater === 'function' ? updater(currentEdges) : updater;
    },
  } as unknown as ReactFlowInstance;
}

describe('createPreviewGraph', () => {
  const sourceNode: Node = {
    id: 'source-node',
    type: 'source',
    position: { x: 0, y: 0 },
    data: {},
  };
  const targetNode: Node = {
    id: 'target-node',
    type: 'target',
    position: { x: 400, y: 0 },
    data: {},
  };

  beforeEach(() => {
    vi.useRealTimers();
  });

  it('creates a trailing preview edge with the requested id and handles', () => {
    const reactFlowInstance = createReactFlowInstance({
      nodes: [sourceNode, targetNode],
    });

    const preview = createPreviewGraph({
      source: {
        nodeId: sourceNode.id,
        handleId: 'source-output',
      },
      reactFlowInstance,
      position: { x: 200, y: 100 },
      handlePosition: Position.Right,
      target: {
        nodeId: targetNode.id,
        handleId: 'target-input',
      },
      trailingEdgeId: 'preview-to-target',
    });

    expect(preview?.edges).toEqual([
      expect.objectContaining({
        id: PREVIEW_EDGE_ID,
        source: sourceNode.id,
        sourceHandle: 'source-output',
        target: PREVIEW_NODE_ID,
        targetHandle: 'input',
      }),
      expect.objectContaining({
        id: 'preview-to-target',
        source: PREVIEW_NODE_ID,
        sourceHandle: DEFAULT_SOURCE_HANDLE_ID,
        target: targetNode.id,
        targetHandle: 'target-input',
      }),
    ]);
  });

  it('converts preview positions from absolute coordinates to container-relative coordinates', () => {
    const containerNode: Node = {
      id: 'container-node',
      type: 'loop',
      position: { x: 100, y: 50 },
      data: {},
    };
    const reactFlowInstance = createReactFlowInstance({
      nodes: [containerNode, sourceNode],
    });

    const preview = createPreviewGraph({
      source: {
        nodeId: sourceNode.id,
        handleId: 'source-output',
      },
      reactFlowInstance,
      position: { x: 240, y: 170 },
      positionMode: 'center',
      previewNodeSize: { width: 80, height: 40 },
      handlePosition: Position.Right,
      containerId: containerNode.id,
    });

    expect(preview?.node).toMatchObject({
      id: PREVIEW_NODE_ID,
      parentId: containerNode.id,
      extent: 'parent',
      position: { x: 100, y: 100 },
    });
  });

  it('infers the source parent as the preview container for child node button handles', () => {
    const containerNode: Node = {
      id: 'loop-node',
      type: 'loop',
      position: { x: 100, y: 50 },
      data: {},
    };
    const childNode: Node = {
      id: 'child-node',
      type: 'activity',
      parentId: containerNode.id,
      position: { x: 80, y: 120 },
      measured: { width: 120, height: 64 },
      data: {},
    };
    const reactFlowInstance = createReactFlowInstance({
      nodes: [containerNode, childNode],
    });

    const preview = createPreviewGraph({
      source: {
        nodeId: childNode.id,
        handleId: 'output',
      },
      reactFlowInstance,
      handlePosition: Position.Right,
    });

    expect(preview?.node).toMatchObject({
      id: PREVIEW_NODE_ID,
      parentId: containerNode.id,
      extent: 'parent',
    });
    expect(preview?.node.position.x).toBeGreaterThan(childNode.position.x);
  });

  it('places the preview outside a collapsed container when adding from one of its rows', () => {
    const stageNode: Node = {
      id: 'stage-node',
      type: 'container',
      position: { x: 100, y: 50 },
      data: { collapsed: true },
    };
    const rowNode: Node = {
      id: 'row-node',
      type: 'activity',
      parentId: stageNode.id,
      position: { x: 14, y: 71 },
      measured: { width: 272, height: 36 },
      data: { layout: 'row' },
    };
    const reactFlowInstance = createReactFlowInstance({ nodes: [stageNode, rowNode] });

    const preview = createPreviewGraph({
      source: { nodeId: rowNode.id, handleId: 'output' },
      reactFlowInstance,
      position: { x: 600, y: 140 },
      handlePosition: Position.Right,
    });

    expect(preview).not.toBeNull();
    expect(preview?.node.parentId).toBeUndefined();
    expect(preview?.node.extent).toBeUndefined();
  });

  it('places the preview in the nearest container that is not collapsed', () => {
    const outerNode: Node = { id: 'outer', type: 'container', position: { x: 0, y: 0 }, data: {} };
    const stageNode: Node = {
      id: 'stage-node',
      type: 'container',
      parentId: outerNode.id,
      position: { x: 100, y: 50 },
      data: { collapsed: true },
    };
    const rowNode: Node = {
      id: 'row-node',
      type: 'activity',
      parentId: stageNode.id,
      position: { x: 14, y: 71 },
      measured: { width: 272, height: 36 },
      data: { layout: 'row' },
    };
    const reactFlowInstance = createReactFlowInstance({ nodes: [outerNode, stageNode, rowNode] });

    const preview = createPreviewGraph({
      source: { nodeId: rowNode.id, handleId: 'output' },
      reactFlowInstance,
      position: { x: 600, y: 140 },
      handlePosition: Position.Right,
    });

    expect(preview?.node).toMatchObject({ parentId: outerNode.id, extent: 'parent' });
  });

  it('places the preview outside a collapsed ancestor of an expanded container', () => {
    const stageNode: Node = {
      id: 'stage-node',
      type: 'container',
      position: { x: 100, y: 50 },
      data: { collapsed: true },
    };
    const innerNode: Node = {
      id: 'inner',
      type: 'container',
      parentId: stageNode.id,
      position: { x: 14, y: 71 },
      data: {},
    };
    const childNode: Node = {
      id: 'child',
      type: 'activity',
      parentId: innerNode.id,
      position: { x: 20, y: 20 },
      measured: { width: 96, height: 96 },
      data: {},
    };
    const reactFlowInstance = createReactFlowInstance({
      nodes: [stageNode, innerNode, childNode],
    });

    const preview = createPreviewGraph({
      source: { nodeId: childNode.id, handleId: 'output' },
      reactFlowInstance,
      handlePosition: Position.Right,
    });

    expect(preview).not.toBeNull();
    expect(preview?.node.parentId).toBeUndefined();
  });

  it('keeps child attachment previews in the parent container on the clicked handle side', () => {
    const containerNode: Node = {
      id: 'loop-node',
      type: 'loop',
      position: { x: 100, y: 50 },
      data: {},
    };
    const agentNode: Node = {
      id: 'agent-node',
      type: 'agent',
      parentId: containerNode.id,
      position: { x: 240, y: 120 },
      measured: { width: 288, height: 96 },
      data: {},
    };
    const reactFlowInstance = createReactFlowInstance({
      nodes: [containerNode, agentNode],
    });

    const bottomPreview = createPreviewGraph({
      source: {
        nodeId: agentNode.id,
        handleId: 'tools',
      },
      reactFlowInstance,
      handlePosition: Position.Bottom,
    });

    expect(bottomPreview?.node).toMatchObject({
      id: PREVIEW_NODE_ID,
      parentId: containerNode.id,
      extent: 'parent',
    });
    expect(bottomPreview?.node.position.y).toBeGreaterThan(agentNode.position.y + 96);
    expect(bottomPreview?.edges).toHaveLength(1);
    expect(bottomPreview?.edges[0]).toMatchObject({
      source: agentNode.id,
      sourceHandle: 'tools',
      target: PREVIEW_NODE_ID,
      targetHandle: 'input',
    });

    const topPreview = createPreviewGraph({
      source: {
        nodeId: agentNode.id,
        handleId: 'memory',
      },
      reactFlowInstance,
      handlePosition: Position.Top,
    });

    expect(topPreview?.node).toMatchObject({
      id: PREVIEW_NODE_ID,
      parentId: containerNode.id,
      extent: 'parent',
    });
    expect(topPreview?.node.position.y).toBeLessThan(agentNode.position.y);
    expect(topPreview?.edges).toHaveLength(1);
    expect(topPreview?.edges[0]).toMatchObject({
      source: agentNode.id,
      sourceHandle: 'memory',
      target: PREVIEW_NODE_ID,
      targetHandle: 'input',
    });
  });

  it('filters original edges only when the preview graph is applied', () => {
    vi.useFakeTimers();

    const replacedEdge: Edge = {
      id: 'edge-to-replace',
      source: sourceNode.id,
      sourceHandle: 'source-output',
      target: targetNode.id,
      targetHandle: 'target-input',
    };
    const retainedEdge: Edge = {
      id: 'edge-to-keep',
      source: 'other-source',
      target: 'other-target',
    };
    const reactFlowInstance = createReactFlowInstance({
      nodes: [sourceNode, targetNode],
      edges: [replacedEdge, retainedEdge],
    });

    const preview = createPreviewGraph({
      source: {
        nodeId: sourceNode.id,
        handleId: 'source-output',
      },
      reactFlowInstance,
      position: { x: 200, y: 100 },
      handlePosition: Position.Right,
      data: { originalEdge: replacedEdge },
      target: {
        nodeId: targetNode.id,
        handleId: 'target-input',
      },
    });

    expect(preview?.node.data?.originalEdge).toEqual(replacedEdge);
    expect(reactFlowInstance.getEdges()).toEqual([replacedEdge, retainedEdge]);

    applyPreviewGraphToReactFlow(preview!, reactFlowInstance);
    vi.runOnlyPendingTimers();

    expect(reactFlowInstance.getEdges()).toEqual([
      retainedEdge,
      expect.objectContaining({
        id: PREVIEW_EDGE_ID,
        source: sourceNode.id,
        target: PREVIEW_NODE_ID,
      }),
      expect.objectContaining({
        source: PREVIEW_NODE_ID,
        target: targetNode.id,
      }),
    ]);
  });

  it('keeps the existing canvas unchanged when an add-node preview is cancelled before opening', () => {
    vi.useFakeTimers();

    const replacedEdge: Edge = {
      id: 'edge-to-replace',
      source: sourceNode.id,
      sourceHandle: 'source-output',
      target: targetNode.id,
      targetHandle: 'target-input',
    };
    const originalNodes = [sourceNode, targetNode];
    const reactFlowInstance = createReactFlowInstance({
      nodes: originalNodes,
      edges: [replacedEdge],
    });
    const preview = createPreviewGraph({
      source: {
        nodeId: sourceNode.id,
        handleId: 'source-output',
      },
      reactFlowInstance,
      position: { x: 200, y: 100 },
      handlePosition: Position.Right,
      data: { originalEdge: replacedEdge },
      target: {
        nodeId: targetNode.id,
        handleId: 'target-input',
      },
    });

    applyPreviewGraphToReactFlow(preview!, reactFlowInstance, {
      canApply: () => false,
    });
    vi.runOnlyPendingTimers();

    expect(reactFlowInstance.getNodes()).toEqual(originalNodes);
    expect(reactFlowInstance.getEdges()).toEqual([replacedEdge]);
  });

  // `canApply` reads the store when the preview lands, not a snapshot from when
  // it was created, so edits made in between are visible to the guard.
  it('keeps a reconnected edge when reconnection occurs before an add-node preview opens', () => {
    vi.useFakeTimers();

    const replacedEdge: Edge = {
      id: 'edge-to-replace',
      source: sourceNode.id,
      sourceHandle: 'source-output',
      target: targetNode.id,
      targetHandle: 'target-input',
    };
    const reconnectedEdge: Edge = {
      ...replacedEdge,
      target: 'new-target',
      targetHandle: 'new-target-input',
    };
    const originalNodes = [sourceNode, targetNode];
    const reactFlowInstance = createReactFlowInstance({
      nodes: originalNodes,
      edges: [replacedEdge],
    });
    const preview = createPreviewGraph({
      source: {
        nodeId: sourceNode.id,
        handleId: 'source-output',
      },
      reactFlowInstance,
      position: { x: 200, y: 100 },
      handlePosition: Position.Right,
      data: { originalEdge: replacedEdge },
      target: {
        nodeId: targetNode.id,
        handleId: 'target-input',
      },
    });

    applyPreviewGraphToReactFlow(preview!, reactFlowInstance, {
      canApply: (edges) =>
        edges.some(
          (edge) =>
            edge.id === replacedEdge.id &&
            edge.target === replacedEdge.target &&
            edge.targetHandle === replacedEdge.targetHandle
        ),
    });
    reactFlowInstance.setEdges(() => [reconnectedEdge]);
    vi.runOnlyPendingTimers();

    expect(reactFlowInstance.getNodes()).toEqual(originalNodes);
    expect(reactFlowInstance.getEdges()).toEqual([reconnectedEdge]);
  });

  it.each([
    ['no guard', undefined],
    ['a passing canApply guard', () => true],
  ])('adds the preview node before the edges that point at it, with %s', (_label, canApply) => {
    vi.useFakeTimers();

    const reactFlowInstance = createReactFlowInstance({ nodes: [sourceNode, targetNode] });
    const calls: string[] = [];
    const setNodes: ReactFlowInstance['setNodes'] = (updater) => {
      calls.push('setNodes');
      reactFlowInstance.setNodes(updater);
    };
    const setEdges: ReactFlowInstance['setEdges'] = (updater) => {
      calls.push('setEdges');
      reactFlowInstance.setEdges(updater);
    };
    const instrumented = { ...reactFlowInstance, setNodes, setEdges } as ReactFlowInstance;

    const preview = createPreviewGraph({
      source: { nodeId: sourceNode.id, handleId: 'source-output' },
      reactFlowInstance,
      position: { x: 200, y: 100 },
      handlePosition: Position.Right,
      target: { nodeId: targetNode.id, handleId: 'target-input' },
    });

    applyPreviewGraphToReactFlow(preview!, instrumented, { canApply });
    vi.runOnlyPendingTimers();

    expect(calls).toEqual(['setNodes', 'setEdges']);
    expect(reactFlowInstance.getNodes()).toContainEqual(preview!.node);
    expect(reactFlowInstance.getEdges()).toEqual(preview!.edges);
  });
});
