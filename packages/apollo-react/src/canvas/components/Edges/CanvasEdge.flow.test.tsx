import {
  type Edge,
  type Node,
  Position,
  ReactFlow,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '../../utils/testing';
import { BaseCanvasModeProvider } from '../BaseCanvas/BaseCanvasModeProvider';
import { CanvasEdge } from './CanvasEdge';

// On a real canvas, so a click on the portalled label goes through xyflow's own edge wrapper.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

const node = (id: string, x: number, type: 'source' | 'target', position: Position): Node => ({
  id,
  position: { x, y: 0 },
  width: 100,
  height: 80,
  data: {},
  handles: [{ id: null, type, position, x: 0, y: 0, width: 1, height: 1 }],
});
const nodes = [node('a', 0, 'source', Position.Right), node('b', 300, 'target', Position.Left)];
const edges: Edge[] = [
  { id: 'e1', source: 'a', target: 'b', type: 'canvas', data: { label: 'Alpha' } },
];
const edgeTypes = { canvas: CanvasEdge };

const renderFlow = (flowProps: Partial<React.ComponentProps<typeof ReactFlow>>) =>
  render(
    <div style={{ width: 800, height: 600 }}>
      <BaseCanvasModeProvider mode="design">
        <ReactFlow nodes={nodes} edges={edges} edgeTypes={edgeTypes} {...flowProps} />
      </BaseCanvasModeProvider>
    </div>
  );

const label = () => document.querySelector('[data-edge-label="e1"]') as HTMLElement;

describe('Flow edge label on a canvas', () => {
  it("selects its edge once and calls the host's edge click, as a click on the path does", () => {
    const onEdgeClick = vi.fn();
    const onEdgesChange = vi.fn();
    renderFlow({ onEdgeClick, onEdgesChange });

    fireEvent.click(label());

    expect(onEdgesChange).toHaveBeenCalledTimes(1);
    expect(onEdgesChange.mock.calls[0]?.[0]).toEqual([
      { id: 'e1', type: 'select', selected: true },
    ]);
    expect(onEdgeClick).toHaveBeenCalledTimes(1);
    expect(onEdgeClick.mock.calls[0]?.[1]).toMatchObject({ id: 'e1' });
  });

  it('still calls the edge click, and selects nothing, where elements are not selectable', () => {
    const onEdgeClick = vi.fn();
    const onEdgesChange = vi.fn();
    renderFlow({ onEdgeClick, onEdgesChange, elementsSelectable: false });

    fireEvent.click(label());

    expect(onEdgesChange).not.toHaveBeenCalled();
    expect(onEdgeClick).toHaveBeenCalledTimes(1);
  });
});
