import type { ReactFlowState } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import { selectSeveralSelected } from './bpmn.elementState';

/** A store state over items that count how often their selection is read. */
const storeOf = (nodes: boolean[], edges: boolean[]) => {
  let reads = 0;
  const item = (selected: boolean) => ({
    get selected() {
      reads++;
      return selected;
    },
  });
  const state = { nodes: nodes.map(item), edges: edges.map(item) } as unknown as ReactFlowState;
  return { state, reads: () => reads };
};

describe('selectSeveralSelected', () => {
  it.each([
    ['one node', [true, false], [false], false],
    ['two nodes', [true, true], [], true],
    ['a node and a flow', [false, true], [true], true],
    ['two flows', [false], [true, true], true],
    ['one flow', [false], [true], false],
  ])('counts %s together', (_, nodes, edges, several) => {
    expect(selectSeveralSelected(storeOf(nodes, edges).state)).toBe(several);
  });

  it('scans the selection once for every element that reads the same store', () => {
    const store = storeOf(Array(50).fill(false).concat(true), [true]);
    for (let element = 0; element < 10; element++) selectSeveralSelected(store.state);

    expect(store.reads()).toBe(52);
  });

  it('scans again once the flows change', () => {
    const { state } = storeOf([true], [false]);
    expect(selectSeveralSelected(state)).toBe(false);

    expect(selectSeveralSelected({ ...state, edges: [{ selected: true }] } as never)).toBe(true);
  });
});
