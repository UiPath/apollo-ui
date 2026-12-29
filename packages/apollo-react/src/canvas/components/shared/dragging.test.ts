import type { ReactFlowState } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { selectAnyNodeDragging } from './dragging';

const stateOf = (nodes: object[]) => ({ nodes }) as unknown as ReactFlowState;

describe('selectAnyNodeDragging', () => {
  it('is true while any node is dragged', () => {
    expect(selectAnyNodeDragging(stateOf([{ id: 'a' }, { id: 'b' }]))).toBe(false);
    expect(selectAnyNodeDragging(stateOf([{ id: 'a' }, { id: 'b', dragging: true }]))).toBe(true);
    expect(selectAnyNodeDragging(stateOf([{ id: 'a' }, { id: 'b', dragging: false }]))).toBe(false);
  });

  it('scans the nodes once however many elements read it', () => {
    const dragging = vi.fn(() => false);
    const nodes = [Object.defineProperty({ id: 'a' }, 'dragging', { get: dragging })];

    for (let i = 0; i < 5; i++) selectAnyNodeDragging(stateOf(nodes));

    expect(dragging).toHaveBeenCalledTimes(1);
  });
});
