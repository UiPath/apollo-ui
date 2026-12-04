import { renderHook } from '@testing-library/react';
import type { InternalNode } from '@uipath/apollo-react/canvas/xyflow/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { recordNodeLabelOverflow } from '../utils/node-label-bounds';
import { useFitViewWithLabels } from './useFitViewWithLabels';

const setViewport = vi.fn((_viewport: unknown, _options?: unknown) => Promise.resolve(true));
let state: Record<string, unknown>;

vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useStoreApi: () => ({ getState: () => state }),
  useReactFlow: () => ({ setViewport }),
}));

function internalNode(id: string, x: number, y: number, hidden = false): InternalNode {
  const position = { x, y };
  return {
    id,
    position,
    hidden,
    data: {},
    measured: { width: 96, height: 96 },
    internals: { positionAbsolute: position, z: 0, userNode: { id, position, data: {} } },
  } as InternalNode;
}

function setNodes(
  nodes: InternalNode[],
  size = { width: 1000, height: 800 },
  domNode: Element | null = null
): void {
  state = {
    nodeLookup: new Map(nodes.map((node) => [node.id, node])),
    nodeOrigin: [0, 0],
    domNode,
    minZoom: 0.2,
    maxZoom: 3,
    ...size,
  };
}

function rect(left: number, top: number, width: number, height: number): () => DOMRect {
  return () =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
}

/** Records, for node `id` in a new canvas root, a label hanging `below` px under its 96px box. */
function canvasWithLabel(id: string, below: number): Element {
  const root = document.createElement('div');
  root.className = 'react-flow';
  const node = document.createElement('div');
  node.className = 'react-flow__node';
  node.dataset.id = id;
  Object.defineProperty(node, 'offsetWidth', { value: 96 });
  node.getBoundingClientRect = rect(0, 0, 96, 96);
  const label = document.createElement('div');
  label.getBoundingClientRect = rect(0, 104, 96, below - 8);
  node.append(label);
  root.append(node);
  recordNodeLabelOverflow(label);
  return root;
}

beforeEach(() => setViewport.mockClear());

describe('useFitViewWithLabels', () => {
  it('fits the node boxes plus their recorded labels', async () => {
    // A 96px node at the origin with a label recorded 40px below it: bounds x 0..96, y 0..136.
    // At maxZoom 1 the bounds centre (48, 68) lands at the container centre (500, 400).
    setNodes([internalNode('a', 0, 0)], undefined, canvasWithLabel('a', 40));
    const { result } = renderHook(() => useFitViewWithLabels());

    await expect(result.current({ padding: 0.1, maxZoom: 1, duration: 300 })).resolves.toBe(true);

    expect(setViewport).toHaveBeenCalledWith(
      { x: 500 - 48, y: 400 - 68, zoom: 1 },
      { duration: 300 }
    );
  });

  it('fits only the nodes asked for and skips hidden ones', async () => {
    setNodes([
      internalNode('a', 0, 0),
      internalNode('far', 5000, 5000),
      internalNode('hidden', -5000, 0, true),
    ]);
    const { result } = renderHook(() => useFitViewWithLabels());

    await result.current({ nodes: [{ id: 'a' }, { id: 'hidden' }], maxZoom: 1 });

    expect(setViewport).toHaveBeenCalledWith(
      { x: 500 - 48, y: 400 - 48, zoom: 1 },
      { duration: undefined }
    );
  });

  it('resolves false with nothing to fit or no container size', async () => {
    setNodes([]);
    const { result } = renderHook(() => useFitViewWithLabels());
    await expect(result.current()).resolves.toBe(false);

    setNodes([internalNode('a', 0, 0)], { width: 0, height: 0 });
    await expect(result.current()).resolves.toBe(false);
    expect(setViewport).not.toHaveBeenCalled();
  });
});
