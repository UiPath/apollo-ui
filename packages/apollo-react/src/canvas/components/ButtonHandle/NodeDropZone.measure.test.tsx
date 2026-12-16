import { act, render, waitFor } from '@testing-library/react';
import {
  Handle,
  type NodeProps,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { NodeDropZone } from './NodeDropZone';

// Cancels the global xyflow stub from `src/test/canvas-mocks.ts`: these need React Flow itself.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@uipath/apollo-react/canvas/xyflow/react')>()),
}));

/**
 * A whole React Flow canvas, measured the way xyflow measures it, to show that a zone stored as a
 * handle mid-drag is gone once the drag ends: with the real re-measure, not a stub of it.
 */
describe('NodeDropZone measured mid-drag', () => {
  // happy-dom has no layout; React Flow only measures elements with a size.
  const sizes = {
    offsetWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth'),
    offsetHeight: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight'),
  };
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: () => 200,
    });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get: () => 80,
    });
  });
  afterAll(() => {
    for (const [name, descriptor] of Object.entries(sizes)) {
      if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
    }
  });

  let storeApi: ReturnType<typeof useStoreApi> | undefined;
  const CaptureStore = () => {
    storeApi = useStoreApi();
    return null;
  };
  const Card = ({ id }: NodeProps) => (
    <div style={{ width: 200, height: 80 }}>
      <Handle type="source" position={Position.Top} id="out" />
      <Handle type="target" position={Position.Bottom} id="in" />
      <NodeDropZone nodeId={id} handleId="in" type="target" />
    </div>
  );
  const nodeTypes = { card: Card };
  const nodes = [
    { id: 'policy', type: 'card', position: { x: 0, y: 0 }, data: {} },
    { id: 'decision', type: 'card', position: { x: 0, y: 400 }, data: {} },
  ];

  const state = () => {
    if (!storeApi) throw new Error('store not captured');
    return storeApi.getState();
  };
  const targetHandles = (id: string) => state().nodeLookup.get(id)?.internals.handleBounds?.target;
  /** What xyflow does when a node resizes: reads every handle element in it again. */
  const measure = (id: string) => {
    const nodeElement = document.querySelector<HTMLDivElement>(
      `.react-flow__node[data-id="${id}"]`
    );
    if (!nodeElement) throw new Error(`no node ${id}`);
    act(() => state().updateNodeInternals(new Map([[id, { id, nodeElement, force: true }]])));
  };
  const startDragFromPolicy = () => {
    const fromNode = state().nodeLookup.get('policy');
    const fromHandle = fromNode?.internals.handleBounds?.source?.[0];
    if (!fromNode || !fromHandle) throw new Error('policy not measured');
    act(() =>
      storeApi?.setState({
        connection: {
          inProgress: true,
          isValid: null,
          from: { x: 0, y: 0 },
          fromHandle,
          fromPosition: Position.Top,
          fromNode,
          to: { x: 0, y: 0 },
          toHandle: null,
          toPosition: Position.Bottom,
          toNode: null,
          pointer: { x: 0, y: 0 },
        },
      })
    );
  };

  const renderCanvas = async () => {
    const view = render(
      <div style={{ width: 1000, height: 1000 }}>
        <ReactFlowProvider>
          <CaptureStore />
          <ReactFlow nodes={nodes} edges={[]} nodeTypes={nodeTypes} />
        </ReactFlowProvider>
      </div>
    );
    await waitFor(() =>
      expect(document.querySelector('.react-flow__node[data-id="decision"]')).not.toBeNull()
    );
    measure('policy');
    measure('decision');
    return view;
  };

  it('is stored as a second handle, and gone once the drag ends', async () => {
    await renderCanvas();
    expect(targetHandles('decision')).toHaveLength(1);

    startDragFromPolicy();
    measure('decision');
    expect(targetHandles('decision')).toHaveLength(2);
    expect(targetHandles('decision')?.[1]).toMatchObject({ id: 'in', position: null });

    act(() => state().cancelConnection());
    // The re-measure waits for a microtask and a frame.
    await waitFor(() =>
      expect(targetHandles('decision')).toEqual([
        expect.objectContaining({ id: 'in', position: Position.Bottom }),
      ])
    );
  });

  it('cleans up without error when the canvas goes away mid-drag', async () => {
    const view = await renderCanvas();
    startDragFromPolicy();
    measure('decision');

    const errors = vi.spyOn(console, 'error');
    view.unmount();
    // React Flow empties its store before the zone's cleanup runs: the node is already gone.
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
