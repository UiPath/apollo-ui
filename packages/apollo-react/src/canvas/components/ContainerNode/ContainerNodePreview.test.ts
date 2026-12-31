import type { Node, ReactFlowInstance } from '@uipath/apollo-react/canvas/xyflow/react';
import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockShowPreviewGraph } = vi.hoisted(() => ({ mockShowPreviewGraph: vi.fn() }));

vi.mock('../../utils/createPreviewGraph', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/createPreviewGraph')>()),
  showPreviewGraph: mockShowPreviewGraph,
}));

import { PREVIEW_NODE_ID } from '../../constants';
import { showCenteredContainerPreview, showContainerChildPreview } from './ContainerNodePreview';

const container: Node = {
  id: 'container',
  position: { x: 0, y: 0 },
  data: {},
  width: 560,
  height: 320,
};

const reactFlowInstance = {
  getNode: (id: string) => (id === container.id ? container : undefined),
  getNodes: () => [container],
} as unknown as ReactFlowInstance;

beforeEach(() => {
  mockShowPreviewGraph.mockClear();
});

describe('showCenteredContainerPreview', () => {
  it('draws a return edge to the inner target handle when there is one', () => {
    showCenteredContainerPreview({
      containerId: 'container',
      reactFlowInstance,
      previewHandles: {
        sourceHandleId: 'start',
        sourceHandlePosition: Position.Right,
        targetHandleId: 'continue',
      },
    });

    expect(mockShowPreviewGraph).toHaveBeenCalledWith(
      expect.objectContaining({
        source: { nodeId: 'container', handleId: 'start' },
        target: { nodeId: 'container', handleId: 'continue' },
      })
    );
  });

  it('wires only the entry edge for an entry-only container', () => {
    showCenteredContainerPreview({
      containerId: 'container',
      reactFlowInstance,
      previewHandles: { sourceHandleId: 'entry', sourceHandlePosition: Position.Right },
    });

    const options = mockShowPreviewGraph.mock.calls[0]?.[0];
    expect(options.source).toEqual({ nodeId: 'container', handleId: 'entry' });
    expect(options.target).toBeUndefined();
    expect(options.containerId).toBe('container');
  });
});

describe('showContainerChildPreview', () => {
  const instanceWith = (nodes: Node[]) => {
    const setNodes = vi.fn();
    const setEdges = vi.fn();
    const instance = {
      getNode: (id: string) => nodes.find((node) => node.id === id),
      getNodes: () => nodes,
      setNodes,
      setEdges,
    } as unknown as ReactFlowInstance;
    return { instance, setNodes, setEdges };
  };
  const previewOf = (setNodes: ReturnType<typeof vi.fn>, nodes: Node[]) => {
    vi.runAllTimers();
    const update = setNodes.mock.calls[0]?.[0] as (current: Node[]) => Node[];
    return update(nodes).find((node) => node.id === PREVIEW_NODE_ID);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    return () => vi.useRealTimers();
  });

  it('puts the preview below the children of an expanded container, with no edges', () => {
    const child: Node = {
      id: 'a',
      parentId: 'container',
      position: { x: 64, y: 96 },
      width: 96,
      height: 96,
      data: {},
    };
    const nodes = [container, child];
    const { instance, setNodes, setEdges } = instanceWith(nodes);

    showContainerChildPreview({ containerId: 'container', reactFlowInstance: instance });

    const preview = previewOf(setNodes, nodes);
    expect(preview).toMatchObject({
      parentId: 'container',
      extent: 'parent',
      selected: true,
      data: { placement: { containerId: 'container', mode: 'unconnected' } },
    });
    expect(preview?.position.x).toBe(64);
    expect(preview?.position.y).toBeGreaterThanOrEqual(96 + 96);
    const edgesUpdate = setEdges.mock.calls[0]?.[0] as (current: unknown[]) => unknown[];
    expect(edgesUpdate([])).toEqual([]);
  });

  it('puts the preview below a collapsed card, outside the container', () => {
    const collapsed: Node = { ...container, data: { collapsed: true }, height: 200 };
    const { instance, setNodes } = instanceWith([collapsed]);

    showContainerChildPreview({ containerId: 'container', reactFlowInstance: instance });

    const preview = previewOf(setNodes, [collapsed]);
    expect(preview?.parentId).toBeUndefined();
    expect(preview?.position.y).toBeGreaterThan(200);
  });
});
