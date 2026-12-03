import { Position, ReactFlowProvider, useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render } from '../../../../utils/testing';
import type { Waypoint } from '../types';
import { useNodeDragRebalance } from './useNodeDragRebalance';

// The shared setup mocks XYFlow; the hook reads drags from the real store.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

const BENDS: Waypoint[] = [
  { id: 'w1', x: 160, y: 40 },
  { id: 'w2', x: 160, y: 60 },
];

let store: ReturnType<typeof useStoreApi>;
function Edge({ sourceY, onChange }: { sourceY: number; onChange: (next: Waypoint[]) => void }) {
  store = useStoreApi();
  useNodeDragRebalance({
    edgeId: 'e',
    source: 'a',
    target: 'b',
    sourceX: 100,
    sourceY,
    sourcePosition: Position.Right,
    targetX: 220,
    targetY: 60,
    targetPosition: Position.Left,
    waypoints: BENDS,
    enabled: true,
    onChange,
  });
  return null;
}

const tree = (sourceY: number, onChange: (next: Waypoint[]) => void) => (
  <StrictMode>
    <ReactFlowProvider>
      <Edge sourceY={sourceY} onChange={onChange} />
    </ReactFlowProvider>
  </StrictMode>
);

const setDragging = (dragging: boolean) =>
  act(() => store.setState({ nodeLookup: new Map([['a', { dragging }]]) as never }));

describe('useNodeDragRebalance', () => {
  it('stores the bends that followed the node when the drag ends, under StrictMode', () => {
    const onChange = vi.fn();
    const { rerender } = render(tree(40, onChange));

    setDragging(true);
    rerender(tree(70, onChange));
    setDragging(false);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0]).toEqual([
      { id: 'w1', x: 160, y: 70 },
      { id: 'w2', x: 160, y: 60 },
    ]);
  });
});
