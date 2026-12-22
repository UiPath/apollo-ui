import { act, fireEvent, render } from '@testing-library/react';
import type { Node, NodeChange } from '@uipath/apollo-react/canvas/xyflow/react';
import { ReactFlowProvider } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { BaseCanvas } from './BaseCanvas';
import type { BaseCanvasProps } from './BaseCanvas.types';

// Real React Flow, not the global stub: the bug lives in how it marks draggable nodes `nopan`.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

const nodes: Node[] = [{ id: 'a', type: 'plain', position: { x: 0, y: 0 }, data: {} }];
const nodeTypes = { plain: () => <div>node</div> };

const renderCanvas = (props: Partial<BaseCanvasProps> = {}) =>
  render(
    <ReactFlowProvider>
      <BaseCanvas
        nodes={nodes}
        edges={[]}
        nodeTypes={nodeTypes}
        mode="design"
        onlyRenderVisibleElements={false}
        {...props}
      />
    </ReactFlowProvider>
  );

const getNode = (container: HTMLElement) => {
  const node = container.querySelector('.react-flow__node');
  if (!node) throw new Error('node not rendered');
  return node;
};

const press = (type: 'keyDown' | 'keyUp', key: string, code: string) =>
  act(() => {
    fireEvent[type](window, { key, code });
  });

describe('BaseCanvas pan key', () => {
  it('lets a pan-key drag over a node pan the canvas instead of moving the node', () => {
    const { container } = renderCanvas();
    expect(getNode(container)).toHaveClass('nopan');

    press('keyDown', ' ', 'Space');
    expect(getNode(container)).not.toHaveClass('nopan');

    press('keyUp', ' ', 'Space');
    expect(getNode(container)).toHaveClass('nopan');
  });

  it('also pans over a node that sets its own draggable: true', () => {
    const { container } = renderCanvas({
      nodes: [{ ...nodes[0], draggable: true }],
    });
    expect(getNode(container)).toHaveClass('nopan');

    press('keyDown', ' ', 'Space');
    expect(getNode(container)).not.toHaveClass('nopan');

    press('keyUp', ' ', 'Space');
    expect(getNode(container)).toHaveClass('nopan');
  });

  it('follows a custom panActivationKeyCode', () => {
    const { container } = renderCanvas({ panActivationKeyCode: 'Alt' });

    press('keyDown', ' ', 'Space');
    expect(getNode(container)).toHaveClass('nopan');
    press('keyUp', ' ', 'Space');

    press('keyDown', 'Alt', 'AltLeft');
    expect(getNode(container)).not.toHaveClass('nopan');
  });

  it('keeps the pan-key copy out of replace changes', async () => {
    type FlowInstance = Parameters<NonNullable<BaseCanvasProps['onInit']>>[0];
    const changes: NodeChange[] = [];
    let instance: FlowInstance | undefined;
    renderCanvas({
      nodes: [{ ...nodes[0], draggable: true }],
      onInit: (flow) => {
        instance = flow;
      },
      onNodesChange: (batch) => changes.push(...batch),
    });
    await vi.waitFor(() => expect(instance).toBeDefined());

    press('keyDown', ' ', 'Space');
    await act(async () => {
      instance?.updateNodeData('a', { updated: true });
    });
    press('keyUp', ' ', 'Space');

    const change = changes.find((entry) => entry.type === 'replace' && entry.id === 'a');
    expect(change).toMatchObject({
      item: { draggable: true, data: { updated: true } },
    });
  });

  it('keeps a deliberate draggable: false set while the pan key is held', async () => {
    type FlowInstance = Parameters<NonNullable<BaseCanvasProps['onInit']>>[0];
    const changes: NodeChange[] = [];
    let instance: FlowInstance | undefined;
    renderCanvas({
      nodes: [{ ...nodes[0], draggable: true }],
      onInit: (flow) => {
        instance = flow;
      },
      onNodesChange: (batch) => changes.push(...batch),
    });
    await vi.waitFor(() => expect(instance).toBeDefined());

    press('keyDown', ' ', 'Space');
    await act(async () => {
      instance?.updateNode('a', { draggable: false });
    });
    press('keyUp', ' ', 'Space');

    const change = changes.find((entry) => entry.type === 'replace' && entry.id === 'a');
    expect(change).toMatchObject({ item: { draggable: false } });
  });
});
