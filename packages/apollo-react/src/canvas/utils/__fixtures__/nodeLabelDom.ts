/**
 * Synthetic layout for the node label overflow suites. happy-dom runs no layout, so every element
 * reports a zero rect and no overflow is ever recorded. These stub the node and label rects the
 * recording reads.
 */

export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function domRect({ left, top, width, height }: ScreenRect): DOMRect {
  const rect = {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
  };
  return { ...rect, toJSON: () => rect } as DOMRect;
}

export function stubRect(element: Element, rect: ScreenRect): void {
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => domRect(rect),
  });
}

/**
 * A `.react-flow` root holding one `.react-flow__node` with `offsetWidth` `nodeWidth` and the
 * given screen rect. With `labelRect`, the node also holds a `[data-node-part="label"]` element
 * at that rect, and with `textRects`, that label holds one child element per rect.
 */
export function renderNode(options: {
  id: string;
  root?: HTMLElement;
  nodeWidth: number;
  nodeRect: ScreenRect;
  labelRect?: ScreenRect;
  textRects?: ScreenRect[];
}): { root: HTMLElement; node: HTMLElement; label: HTMLElement } {
  const root = options.root ?? document.createElement('div');
  root.classList.add('react-flow');
  const node = document.createElement('div');
  node.className = 'react-flow__node';
  node.dataset.id = options.id;
  Object.defineProperty(node, 'offsetWidth', { configurable: true, value: options.nodeWidth });
  stubRect(node, options.nodeRect);
  const label = document.createElement('div');
  label.dataset.nodePart = 'label';
  if (options.labelRect) {
    stubRect(label, options.labelRect);
    for (const textRect of options.textRects ?? []) {
      const text = document.createElement('div');
      stubRect(text, textRect);
      label.append(text);
    }
    node.append(label);
  }
  root.append(node);
  return { root, node, label };
}
