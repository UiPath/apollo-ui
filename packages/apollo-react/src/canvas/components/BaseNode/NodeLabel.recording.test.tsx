import { type InternalNode, useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { domRect, renderNode, type ScreenRect } from '../../utils/__fixtures__/nodeLabelDom';
import { getRecordedNodeLabelOverflow } from '../../utils/nodeLabelBounds';
import { act, render } from '../../utils/testing';
import { NodeLabel } from './NodeLabel';

vi.mock('../CanvasTooltip', () => ({
  CanvasTooltip: ({ children }: { children: React.ReactNode }) => children,
}));

// The label mounts inside the test, so its rect comes from the prototype; the node's own stub wins.
let labelRect: ScreenRect;
let root: HTMLElement;
let node: HTMLElement;

beforeEach(() => {
  labelRect = { left: -25, top: 108, width: 150, height: 36 };
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() =>
    domRect(labelRect)
  );
  ({ root, node } = renderNode({
    id: 'n1',
    nodeWidth: 100,
    nodeRect: { left: 0, top: 0, width: 100, height: 100 },
  }));
  document.body.append(root);
});

afterEach(() => {
  vi.restoreAllMocks();
  root.remove();
});

function renderLabel(): HTMLElement {
  render(<NodeLabel label="Name" />, { container: node });
  return node.querySelector<HTMLElement>('[data-node-part="label"]')!;
}

/** Runs `body` with the mocked React Flow store holding `nodes`. */
async function withStoreNodes(
  nodes: Map<string, Partial<InternalNode>>,
  body: () => void | Promise<void>
): Promise<void> {
  const original = vi.mocked(useStoreApi).getMockImplementation();
  vi.mocked(useStoreApi).mockImplementation(
    () => ({ getState: () => ({ nodeLookup: nodes }) }) as unknown as ReturnType<typeof useStoreApi>
  );
  try {
    await body();
  } finally {
    vi.mocked(useStoreApi).mockImplementation(original!);
  }
}

/** Lets the label's MutationObserver, which reports in a microtask, run. */
async function flushMutations(): Promise<void> {
  await act(async () => {});
}

function transition(target: Element, type: string, propertyName: string): void {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, 'propertyName', { value: propertyName });
  act(() => {
    target.dispatchEvent(event);
  });
}

describe('NodeLabel overflow recording', () => {
  it('records the label overflow for its node once rendered inside a canvas', () => {
    renderLabel();

    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)).toEqual({
      top: 0,
      right: 25,
      bottom: 44,
      left: 25,
    });
  });

  it("re-records when the label's own move ends or is cancelled", () => {
    const label = renderLabel();

    // Tailwind 4 moves the label with `translate`.
    labelRect = { left: -25, top: 108, width: 150, height: 52 };
    transition(label, 'transitionend', 'translate');
    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)?.bottom).toBe(60);

    labelRect = { left: -25, top: 108, width: 150, height: 72 };
    transition(label, 'transitioncancel', 'translate');
    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)?.bottom).toBe(80);

    labelRect = { left: -25, top: 108, width: 150, height: 92 };
    transition(label, 'transitionend', 'transform');
    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)?.bottom).toBe(100);
  });

  it('ignores other transitions in and on the label', async () => {
    const label = renderLabel();
    const child = document.createElement('span');
    label.append(child);
    // Let the re-record the new child causes happen before the label "moves".
    await flushMutations();

    labelRect = { left: -25, top: 108, width: 150, height: 52 };
    transition(child, 'transitionend', 'translate');
    transition(label, 'transitionend', 'opacity');

    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)?.bottom).toBe(44);
  });

  it('re-records with the new selection when the node is selected', async () => {
    const nodes = new Map<string, Partial<InternalNode>>([['n1', { id: 'n1', selected: false }]]);
    await withStoreNodes(nodes, async () => {
      renderLabel();
      expect(getRecordedNodeLabelOverflow(root, 'n1', 100, { selected: false })).toBeDefined();

      nodes.set('n1', { id: 'n1', selected: true });
      labelRect = { left: -25, top: 108, width: 150, height: 52 };
      node.classList.add('selected');
      await flushMutations();

      expect(getRecordedNodeLabelOverflow(root, 'n1', 100, { selected: true })?.bottom).toBe(60);
    });
  });

  it('keeps the record of a node that only went off screen', async () => {
    const nodes = new Map<string, Partial<InternalNode>>([['n1', { id: 'n1' }]]);
    await withStoreNodes(nodes, () => {
      // Unmounted while still in the store, as `onlyRenderVisibleElements` does off screen.
      render(<NodeLabel label="Name" />, { container: node }).unmount();

      expect(getRecordedNodeLabelOverflow(root, 'n1', 100)).toBeDefined();
    });
  });

  it('drops the record of a node removed from the canvas', async () => {
    const nodes = new Map<string, Partial<InternalNode>>([['n1', { id: 'n1' }]]);
    await withStoreNodes(nodes, () => {
      const { unmount } = render(<NodeLabel label="Name" />, { container: node });
      expect(getRecordedNodeLabelOverflow(root, 'n1', 100)).toBeDefined();

      // React Flow updates the store before it unmounts a removed node.
      nodes.delete('n1');
      unmount();

      expect(getRecordedNodeLabelOverflow(root, 'n1', 100)).toBeUndefined();
    });
  });

  it('drops the record of a node deleted after it went off screen', async () => {
    const nodes = new Map<string, Partial<InternalNode>>([
      ['n1', { id: 'n1' }],
      ['n2', { id: 'n2' }],
    ]);
    await withStoreNodes(nodes, () => {
      // Off screen first, so its label unmounts while the node is still in the store.
      render(<NodeLabel label="Name" />, { container: node }).unmount();
      nodes.delete('n1');
      expect(getRecordedNodeLabelOverflow(root, 'n1', 100)).toBeDefined();

      // The next label to record clears it.
      const other = renderNode({
        id: 'n2',
        root,
        nodeWidth: 100,
        nodeRect: { left: 0, top: 200, width: 100, height: 100 },
      });
      render(<NodeLabel label="Other" />, { container: other.node });

      expect(getRecordedNodeLabelOverflow(root, 'n1', 100)).toBeUndefined();
      expect(getRecordedNodeLabelOverflow(root, 'n2', 100)).toBeDefined();
    });
  });

  describe('with ResizeObserver', () => {
    let observed: Set<Element>;
    let onResize: ResizeObserverCallback;

    beforeEach(() => {
      observed = new Set();
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback: ResizeObserverCallback) {
            onResize = callback;
          }
          observe(target: Element) {
            observed.add(target);
          }
          disconnect() {
            observed.clear();
          }
        }
      );
    });

    afterEach(() => vi.unstubAllGlobals());

    function resize(): void {
      act(() => onResize([], {} as ResizeObserver));
    }

    it('watches the node, the label and the text in it, and re-records on a resize', () => {
      const label = renderLabel();

      expect(observed).toEqual(new Set([node, label, ...label.children]));

      labelRect = { left: -25, top: 108, width: 150, height: 52 };
      resize();
      expect(getRecordedNodeLabelOverflow(root, 'n1', 100)?.bottom).toBe(60);
    });

    it('watches a child added to the label', async () => {
      const label = renderLabel();
      const added = document.createElement('div');

      await act(async () => {
        label.append(added);
        // MutationObserver callbacks run as a microtask.
        await Promise.resolve();
      });

      expect(observed).toContain(added);
    });
  });
});
