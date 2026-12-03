import { renderHook } from '@testing-library/react';
import { getViewportForBounds, type InternalNode } from '@uipath/apollo-react/canvas/xyflow/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderNode } from '../utils/__fixtures__/nodeLabelDom';
import { recordNodeLabelOverflow } from '../utils/nodeLabelBounds';
import { useFitViewWithLabels } from './useFitViewWithLabels';

const setViewport = vi.fn((_viewport: unknown, _options?: unknown) => Promise.resolve(true));
let state: Record<string, unknown>;

vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useStoreApi: () => ({ getState: () => state }),
  useReactFlow: () => ({ setViewport }),
}));

function internalNode(
  id: string,
  x: number,
  y: number,
  {
    hidden = false,
    measured = { width: 96, height: 96 },
    width,
    height,
  }: {
    hidden?: boolean;
    measured?: InternalNode['measured'];
    width?: number;
    height?: number;
  } = {}
): InternalNode {
  const position = { x, y };
  return {
    id,
    position,
    hidden,
    data: {},
    measured,
    width,
    height,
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

/** Records, for node `id` in a new canvas root, a label hanging `below` px under its 96px box. */
function canvasWithLabel(id: string, below: number): Element {
  const { root, label } = renderNode({
    id,
    nodeWidth: 96,
    nodeRect: { left: 0, top: 0, width: 96, height: 96 },
    labelRect: { left: 0, top: 104, width: 96, height: below - 8 },
  });
  recordNodeLabelOverflow(label);
  return root;
}

let reducedMotion = false;

beforeEach(() => {
  setViewport.mockClear();
  reducedMotion = false;
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
});

afterEach(() => vi.unstubAllGlobals());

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
      internalNode('hidden', -5000, 0, { hidden: true }),
    ]);
    const { result } = renderHook(() => useFitViewWithLabels());

    await result.current({ nodes: [{ id: 'a' }, { id: 'hidden' }], maxZoom: 1 });

    expect(setViewport).toHaveBeenCalledWith(
      { x: 500 - 48, y: 400 - 48, zoom: 1 },
      { duration: 300 }
    );
  });

  it('skips nodes React Flow has not measured yet, as fitView does', async () => {
    setNodes([
      internalNode('a', 0, 0),
      // Just added, or renders nothing: no measured size, so not part of the fit.
      internalNode('unmeasured', 5000, 5000, { measured: {} }),
      internalNode('zero', -5000, 0, { measured: { width: 0, height: 0 } }),
    ]);
    const { result } = renderHook(() => useFitViewWithLabels());

    await expect(result.current({ maxZoom: 1 })).resolves.toBe(true);

    expect(setViewport).toHaveBeenCalledWith(
      { x: 500 - 48, y: 400 - 48, zoom: 1 },
      { duration: 300 }
    );
  });

  it('passes padding and zoom limits through for bounds larger than the container', async () => {
    // Two 96px nodes 2000px apart overflow the 1000px container, so padding and zoom limits count.
    setNodes([internalNode('a', 0, 0), internalNode('b', 1904, 0)]);
    const bounds = { x: 0, y: 0, width: 2000, height: 96 };
    const { result } = renderHook(() => useFitViewWithLabels());

    await result.current({ padding: 0.2 });
    expect(setViewport).toHaveBeenLastCalledWith(
      getViewportForBounds(bounds, 1000, 800, 0.2, 3, 0.2),
      { duration: 300 }
    );
    expect((setViewport.mock.lastCall?.[0] as { zoom: number }).zoom).toBeLessThan(0.5);

    await result.current({ minZoom: 0.8 });
    expect(setViewport.mock.lastCall?.[0]).toMatchObject({ zoom: 0.8 });

    setNodes([internalNode('a', 0, 0)]);
    await result.current({ maxZoom: 2 });
    expect(setViewport.mock.lastCall?.[0]).toMatchObject({ zoom: 2 });
  });

  it('treats an explicit undefined or null padding and duration as the defaults', async () => {
    // As `fitView` does; spreading options over the defaults would otherwise wipe them out.
    setNodes([internalNode('a', 0, 0), internalNode('b', 1904, 0)]);
    const bounds = { x: 0, y: 0, width: 2000, height: 96 };
    const expected = getViewportForBounds(bounds, 1000, 800, 0.2, 3, 0.1);
    const { result } = renderHook(() => useFitViewWithLabels());

    await result.current({ padding: undefined, duration: undefined });
    expect(setViewport).toHaveBeenLastCalledWith(
      expected,
      expect.objectContaining({ duration: 300 })
    );

    // Not allowed by the type, but a JavaScript caller can pass it.
    await result.current({ padding: null as unknown as number });
    expect(setViewport.mock.lastCall?.[0]).toEqual(expected);
  });

  it('passes ease and interpolate through to the viewport move', async () => {
    setNodes([internalNode('a', 0, 0)]);
    const ease = (t: number) => t;
    const { result } = renderHook(() => useFitViewWithLabels());

    await result.current({ ease, interpolate: 'linear' });

    expect(setViewport.mock.lastCall?.[1]).toEqual({ duration: 300, ease, interpolate: 'linear' });
  });

  it('fits hidden nodes at their declared size with includeHiddenNodes', async () => {
    setNodes([
      internalNode('a', 0, 0),
      // Hidden, so never drawn or measured; 96px wide by its declared size.
      internalNode('hidden', 1904, 0, { hidden: true, measured: {}, width: 96, height: 96 }),
    ]);
    const { result } = renderHook(() => useFitViewWithLabels());

    await result.current({ includeHiddenNodes: true });

    expect(setViewport.mock.lastCall?.[0]).toEqual(
      getViewportForBounds({ x: 0, y: 0, width: 2000, height: 96 }, 1000, 800, 0.2, 3, 0.1)
    );
  });

  it('animates by default and jumps under reduced motion', async () => {
    setNodes([internalNode('a', 0, 0)]);
    const { result } = renderHook(() => useFitViewWithLabels());

    await result.current();
    expect(setViewport.mock.lastCall?.[1]).toMatchObject({ duration: 300 });

    reducedMotion = true;
    await result.current({ duration: 500 });
    expect(setViewport.mock.lastCall?.[1]).toMatchObject({ duration: 0 });
  });

  it('resolves false without moving when no node is measured yet', async () => {
    setNodes([
      internalNode('a', 0, 0, { measured: {} }),
      internalNode('b', 200, 0, { measured: {} }),
    ]);
    const { result } = renderHook(() => useFitViewWithLabels());

    await expect(result.current()).resolves.toBe(false);
    expect(setViewport).not.toHaveBeenCalled();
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
