import { act, render } from '@testing-library/react';
import {
  type ConnectionState,
  ReactFlowProvider,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { ConnectionMode, XYHandle } from '@uipath/apollo-react/canvas/xyflow/system';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NodeDropZone } from './NodeDropZone';

// Cancels the global xyflow stub from `src/test/canvas-mocks.ts`: these need the real store.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@uipath/apollo-react/canvas/xyflow/react')>()),
}));

const updateNodeInternals = vi.hoisted(() => vi.fn());
vi.mock('../../hooks/useBatchedUpdateNodeInternals', () => ({
  useBatchedUpdateNodeInternals: () => updateNodeInternals,
}));

/**
 * Against xyflow itself, not a mock: the drop zone only works while xyflow keeps reading the
 * element under the pointer as the handle a drag ends on. These fail if an upgrade stops that.
 */

let storeApi: ReturnType<typeof useStoreApi> | undefined;
const CaptureStore = () => {
  storeApi = useStoreApi();
  return null;
};

const renderZone = (props: React.ComponentProps<typeof NodeDropZone>) =>
  render(
    <ReactFlowProvider>
      <CaptureStore />
      <div className="relative">
        <NodeDropZone {...props} />
      </div>
    </ReactFlowProvider>
  );

/** Starts a drag in the store from `nodeId`'s handle `handleId` of type `type`. */
const startDrag = (
  nodeId: string,
  handleId: string,
  type: 'source' | 'target',
  parentId?: string
) => {
  const handle = { id: handleId, nodeId, type, position: 'top', x: 0, y: 0, width: 1, height: 1 };
  const connection = {
    inProgress: true,
    isValid: null,
    from: { x: 0, y: 0 },
    fromHandle: handle,
    fromPosition: 'top',
    fromNode: { id: nodeId, parentId },
    to: { x: 0, y: 0 },
    toHandle: null,
    toPosition: 'bottom',
    toNode: null,
    pointer: { x: 0, y: 0 },
  } as unknown as ConnectionState;
  act(() => storeApi?.setState({ connection }));
};

const zone = () => document.querySelector<HTMLElement>('[data-node-drop-zone]');

/** What xyflow makes of the pointer being over the zone, as it checks on every pointer move. */
const dropOnZone = (
  from: { nodeId: string; handleId: string; type: 'source' | 'target' },
  isValidConnection: (connection: unknown) => boolean = () => true
) => {
  vi.spyOn(document, 'elementFromPoint').mockReturnValue(zone());
  return XYHandle.isValid(new MouseEvent('mousemove', { clientX: 10, clientY: 10 }), {
    handle: null,
    connectionMode: ConnectionMode.Strict,
    fromNodeId: from.nodeId,
    fromHandleId: from.handleId,
    fromType: from.type,
    doc: document,
    lib: 'react',
    flowId: '1',
    isValidConnection,
    nodeLookup: new Map(),
  });
};

describe('NodeDropZone', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    updateNodeInternals.mockClear();
    storeApi = undefined;
  });

  it('renders nothing until a connection is dragged', () => {
    renderZone({ nodeId: 'decision', handleId: 'in', type: 'target' });
    expect(zone()).toBeNull();
  });

  it('connects a line dragged from a source to the real target handle', () => {
    renderZone({ nodeId: 'decision', handleId: 'in', type: 'target' });
    startDrag('policy', 'out', 'source');

    const result = dropOnZone({ nodeId: 'policy', handleId: 'out', type: 'source' });
    expect(result.isValid).toBe(true);
    expect(result.connection).toEqual({
      source: 'policy',
      sourceHandle: 'out',
      target: 'decision',
      targetHandle: 'in',
    });
  });

  it('connects a line dragged from a target with this node as the source', () => {
    renderZone({ nodeId: 'policy', handleId: 'out', type: 'source' });
    startDrag('decision', 'in', 'target');

    const result = dropOnZone({ nodeId: 'decision', handleId: 'in', type: 'target' });
    expect(result.isValid).toBe(true);
    expect(result.connection).toEqual({
      source: 'policy',
      sourceHandle: 'out',
      target: 'decision',
      targetHandle: 'in',
    });
  });

  describe('on a container', () => {
    // loop > task > step: `step` sits inside `task`, which sits inside `loop`.
    const nest = () =>
      act(() =>
        storeApi?.setState({
          nodeLookup: new Map([
            ['loop', { id: 'loop', internals: {} }],
            ['task', { id: 'task', parentId: 'loop', internals: {} }],
            ['step', { id: 'step', parentId: 'task', internals: {} }],
          ]) as never,
        })
      );

    it.each([
      ['a child', 'task', 'loop'],
      ['a deeper descendant', 'step', 'task'],
    ])('stays off for a line dragged from %s, so it is not connected to its own container', (_, from, parent) => {
      renderZone({ nodeId: 'loop', handleId: 'in', type: 'target' });
      nest();
      startDrag(from, 'out', 'source', parent);
      expect(zone()).toBeNull();
    });

    it('takes a line dragged from a node outside it', () => {
      renderZone({ nodeId: 'loop', handleId: 'in', type: 'target' });
      nest();
      startDrag('policy', 'out', 'source');
      expect(zone()).not.toBeNull();
    });

    it('takes a line dragged from a child when it stands for an inner handle', () => {
      renderZone({
        nodeId: 'loop',
        handleId: 'continue',
        type: 'target',
        takesDropsFromInside: true,
      });
      nest();
      startDrag('task', 'out', 'source', 'loop');
      expect(zone()).not.toBeNull();
    });
  });

  it("lets the host's isValidConnection refuse the drop", () => {
    renderZone({ nodeId: 'model', handleId: 'in', type: 'target' });
    startDrag('decision', 'out', 'source');
    const isValidConnection = vi.fn(() => false);

    const result = dropOnZone(
      { nodeId: 'decision', handleId: 'out', type: 'source' },
      isValidConnection
    );
    expect(isValidConnection).toHaveBeenCalledWith({
      source: 'decision',
      sourceHandle: 'out',
      target: 'model',
      targetHandle: 'in',
    });
    expect(result.isValid).toBe(false);
  });

  it('stays away from a node the canvas does not let connect', () => {
    renderZone({ nodeId: 'decision', handleId: 'in', type: 'target' });
    act(() => storeApi?.setState({ nodesConnectable: false }));
    startDrag('policy', 'out', 'source');
    expect(zone()).toBeNull();
  });

  it('goes away when the drag ends', () => {
    renderZone({ nodeId: 'decision', handleId: 'in', type: 'target' });
    startDrag('policy', 'out', 'source');
    expect(zone()).not.toBeNull();

    act(() => storeApi?.getState().cancelConnection());
    expect(zone()).toBeNull();
  });

  describe('in a whole drag, as BaseCanvas runs it (ConnectionMode.Loose)', () => {
    type Bounds = { id: string; type: 'source' | 'target'; position: string | null; y: number };
    /** A 200 x 80 node at (0, `y`) as xyflow's store holds it once measured. */
    const measured = (id: string, y: number, handles: Bounds[]) => ({
      id,
      position: { x: 0, y },
      measured: { width: 200, height: 80 },
      internals: {
        positionAbsolute: { x: 0, y },
        z: 0,
        userNode: { id, position: { x: 0, y }, data: {} },
        handleBounds: {
          source: handles
            .filter((h) => h.type === 'source')
            .map((h) => ({ ...h, nodeId: id, x: 94, width: 12, height: 12 })),
          target: handles
            .filter((h) => h.type === 'target')
            .map((h) => ({ ...h, nodeId: id, x: 94, width: 12, height: 12 })),
        },
      },
    });
    // `policy` at the top, `decision` 400px below it, each with a "+" on top and a target below.
    const baseLookup = new Map([
      [
        'policy',
        measured('policy', 0, [
          { id: 'out', type: 'source', position: 'top', y: -6 },
          { id: 'in', type: 'target', position: 'bottom', y: 74 },
        ]),
      ],
      [
        'decision',
        measured('decision', 400, [
          { id: 'out', type: 'source', position: 'top', y: -6 },
          { id: 'in', type: 'target', position: 'bottom', y: 74 },
        ]),
      ],
    ]);
    /**
     * As xyflow holds `decision` after measuring it mid-drag: the zone is a second entry for `in`,
     * after the real one, node-sized and with no position.
     */
    const withMeasuredZone = () => {
      const decision = measured('decision', 400, [
        { id: 'out', type: 'source', position: 'top', y: -6 },
        { id: 'in', type: 'target', position: 'bottom', y: 74 },
      ]);
      decision.internals.handleBounds.target.push({
        id: 'in',
        type: 'target',
        position: null,
        nodeId: 'decision',
        x: 0,
        y: 0,
        width: 200,
        height: 80,
      });
      return new Map([...baseLookup, ['decision', decision]]);
    };

    /**
     * Drags `policy`'s "+" (or, with `reconnect`, the far end of a line from it) and lets go over
     * the middle of `decision`, 40px from either of its handles: outside xyflow's 20px connection
     * radius, so only the zone can take the drop.
     */
    const dragOntoDecision = (
      isValidConnection: (connection: unknown) => boolean,
      { reconnect = false, measuredZone = false } = {}
    ) => {
      const nodeLookup = measuredZone ? withMeasuredZone() : baseLookup;
      renderZone({ nodeId: 'decision', handleId: 'in', type: 'target' });
      startDrag('policy', 'out', 'source');
      const onConnect = vi.fn();
      const onConnectEnd = vi.fn();
      const onReconnectEnd = vi.fn();
      const updateConnection = vi.fn();
      // A reconnect starts on the line's end, not a handle; xyflow is told the fixed end's type.
      const handleElement = document.createElement('div');
      handleElement.className = reconnect ? 'react-flow__edgeupdater' : 'react-flow__handle source';
      document.body.append(handleElement);
      const press = new MouseEvent('mousedown', { clientX: 100, clientY: 0 });
      Object.defineProperty(press, 'target', { value: handleElement });

      XYHandle.onPointerDown(press, {
        connectionMode: ConnectionMode.Loose,
        connectionRadius: 20,
        handleId: 'out',
        nodeId: 'policy',
        isTarget: false,
        domNode: document.body,
        handleDomNode: handleElement,
        nodeLookup,
        lib: 'react',
        autoPanOnConnect: false,
        flowId: '1',
        panBy: vi.fn(),
        cancelConnection: vi.fn(),
        updateConnection,
        getTransform: () => [0, 0, 1],
        getFromHandle: () => nodeLookup.get('policy')?.internals.handleBounds.source[0],
        isValidConnection,
        onConnect,
        onConnectEnd,
        ...(reconnect && { edgeUpdaterType: 'source', onReconnectEnd }),
      } as unknown as Parameters<typeof XYHandle.onPointerDown>[1]);
      vi.spyOn(document, 'elementFromPoint').mockReturnValue(zone());
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 440 }));
      document.dispatchEvent(new MouseEvent('mouseup', { clientX: 100, clientY: 440 }));
      handleElement.remove();
      return {
        onConnect,
        onConnectEnd,
        onReconnectEnd,
        updateConnection,
        state: onConnectEnd.mock.calls[0]?.[1],
      };
    };

    it('connects to the real handle, reports the card and snaps the line to that handle', () => {
      const { onConnect, state } = dragOntoDecision(() => true);

      expect(onConnect).toHaveBeenCalledWith({
        source: 'policy',
        sourceHandle: 'out',
        target: 'decision',
        targetHandle: 'in',
      });
      expect(state.isValid).toBe(true);
      expect(state.toNode.id).toBe('decision');
      expect(state.toHandle).toMatchObject({ id: 'in', nodeId: 'decision', type: 'target' });
      // The centre of the real handle, not the pointer at (100, 440).
      expect(state.to).toEqual({ x: 100, y: 480 });
    });

    it('still connects and snaps to the real handle after the zone was measured mid-drag', () => {
      const { onConnect, updateConnection, state } = dragOntoDecision(() => true, {
        measuredZone: true,
      });

      // While the line is over the card, and once it is dropped.
      const whileDragging = updateConnection.mock.calls.at(-1)?.[0];
      expect(whileDragging.toHandle).toMatchObject({ id: 'in', position: 'bottom' });
      expect(whileDragging.to).toEqual({ x: 100, y: 480 });
      expect(onConnect).toHaveBeenCalledWith({
        source: 'policy',
        sourceHandle: 'out',
        target: 'decision',
        targetHandle: 'in',
      });
      expect(state.toHandle).toMatchObject({ id: 'in', position: 'bottom' });
      expect(state.to).toEqual({ x: 100, y: 480 });
    });

    it('moves the far end of a line onto the real handle', () => {
      const { onConnect, onReconnectEnd } = dragOntoDecision(() => true, { reconnect: true });

      expect(onConnect).toHaveBeenCalledWith({
        source: 'policy',
        sourceHandle: 'out',
        target: 'decision',
        targetHandle: 'in',
      });
      expect(onReconnectEnd.mock.calls[0]?.[1]).toMatchObject({
        isValid: true,
        toHandle: { id: 'in', nodeId: 'decision' },
      });
    });

    it('on a refused drop, reports the card with isValid not true (null, not false)', () => {
      const { onConnect, state } = dragOntoDecision(() => false);

      expect(onConnect).not.toHaveBeenCalled();
      expect(state.isValid).toBeNull();
      // The card and its handle are both reported, so hosts can tell this from a drop on empty space.
      expect(state.toNode.id).toBe('decision');
      expect(state.toHandle).toMatchObject({ id: 'in', nodeId: 'decision' });
    });
  });

  describe('when the drag ends', () => {
    const measureDecision = (handles: { id: string; position: string | null }[]) => {
      storeApi?.getState().nodeLookup.set('decision', {
        id: 'decision',
        internals: { handleBounds: { target: handles } },
      } as never);
    };

    it('leaves the node alone when the zone was never measured', () => {
      renderZone({ nodeId: 'decision', handleId: 'in', type: 'target' });
      startDrag('policy', 'out', 'source');
      measureDecision([{ id: 'in', position: 'bottom' }]);

      act(() => storeApi?.getState().cancelConnection());
      expect(updateNodeInternals).not.toHaveBeenCalled();
    });
  });
});
