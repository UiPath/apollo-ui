import { describe, expect, it, vi } from 'vitest';
import { getRecordedNodeLabelOverflow } from '../../utils/node-label-bounds';
import { render } from '../../utils/testing';
import { NodeLabel } from './NodeLabel';

vi.mock('../CanvasTooltip', () => ({
  CanvasTooltip: ({ children }: { children: React.ReactNode }) => children,
}));

function stubRect(
  element: Element,
  left: number,
  top: number,
  width: number,
  height: number
): void {
  element.getBoundingClientRect = () =>
    ({
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      x: left,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
}

describe('NodeLabel overflow recording', () => {
  it('records the label overflow for its node once rendered inside a canvas', () => {
    const root = document.createElement('div');
    root.className = 'react-flow';
    const node = document.createElement('div');
    node.className = 'react-flow__node';
    node.dataset.id = 'n1';
    Object.defineProperty(node, 'offsetWidth', { value: 100 });
    stubRect(node, 0, 0, 100, 100);
    root.append(node);
    document.body.append(root);
    // Stub the label rect before it mounts, so the layout effect measures it.
    const getRect = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockImplementation(function (this: HTMLElement) {
        return this === node
          ? ({
              left: 0,
              top: 0,
              width: 100,
              height: 100,
              right: 100,
              bottom: 100,
              x: 0,
              y: 0,
              toJSON: () => ({}),
            } as DOMRect)
          : ({
              left: -25,
              top: 108,
              width: 150,
              height: 36,
              right: 125,
              bottom: 144,
              x: -25,
              y: 108,
              toJSON: () => ({}),
            } as DOMRect);
      });

    render(<NodeLabel label="Name" />, { container: node });

    expect(getRecordedNodeLabelOverflow(root, 'n1', 100)).toEqual({
      top: 0,
      right: 25,
      bottom: 44,
      left: 25,
    });
    getRect.mockRestore();
    root.remove();
  });
});
