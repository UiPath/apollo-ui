import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { domRect, renderNode, type ScreenRect } from '../../utils/__fixtures__/node-label-dom';
import { getRecordedNodeLabelOverflow } from '../../utils/node-label-bounds';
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

    labelRect = { left: -25, top: 108, width: 150, height: 52 };
    transition(label, 'transitionend', 'transform');
    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)?.bottom).toBe(60);

    labelRect = { left: -25, top: 108, width: 150, height: 72 };
    transition(label, 'transitioncancel', 'transform');
    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)?.bottom).toBe(80);
  });

  it('ignores other transitions in and on the label', () => {
    const label = renderLabel();
    const child = document.createElement('span');
    label.append(child);

    labelRect = { left: -25, top: 108, width: 150, height: 52 };
    transition(child, 'transitionend', 'transform');
    transition(label, 'transitionend', 'opacity');

    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)?.bottom).toBe(44);
  });
});
