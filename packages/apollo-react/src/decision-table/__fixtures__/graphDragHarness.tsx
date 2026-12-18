import { vi } from 'vitest';
import { DecisionGraphText } from '../DecisionGraphText';
import type { DecisionGraphAction } from '../decisionGraphActionTypes';
import type { DecisionGraphExpansion, DecisionGraphNode } from '../decisionGraphTypes';

export const ROW_PX = 100;
export const HEADING_PX = 46;
export const HANDLE_TOP_PX = 11;
export const HANDLE_HEIGHT_PX = 24;
export const DEFAULT_WIDTH_PX = 400;

export const rect = (top: number, height: number, width = DEFAULT_WIDTH_PX): DOMRect =>
  ({
    top,
    bottom: top + height,
    height,
    left: 0,
    right: width,
    width,
    x: 0,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

const rowOf = (element: Element): number => {
  const wrapper = element.closest('[data-graph-drag]');
  return wrapper ? [...document.querySelectorAll('[data-graph-drag]')].indexOf(wrapper) : -1;
};

export const scrollerOf = (): HTMLElement =>
  document.querySelector<HTMLElement>('[data-testid="graph-scroller"]') as HTMLElement;

/**
 * happy-dom has no layout, so each card wrapper sits at `ROW_PX` times its document order minus the scroller's
 * `scrollTop`. A card and the heading in it are `HEADING_PX` tall, and a wrapper is `wrapperWidth` wide. The drag overlay
 * is `overlayHeight` tall, as an open card's preview is.
 */
export const stubLayout = (wrapperWidth = DEFAULT_WIDTH_PX, overlayHeight = HEADING_PX) => {
  const rectOf = (element: HTMLElement): DOMRect => {
    const row = rowOf(element);
    if (row < 0) return rect(0, 0);
    const top = row * ROW_PX - (scrollerOf()?.scrollTop ?? 0);
    if (element.hasAttribute('data-graph-drag-handle'))
      return rect(top + HANDLE_TOP_PX, HANDLE_HEIGHT_PX);
    if (element.hasAttribute('data-graph-drag')) return rect(top, HEADING_PX, wrapperWidth);
    if (element.hasAttribute('data-graph-card')) return rect(top, HEADING_PX);
    if (element.parentElement?.hasAttribute('data-graph-card')) return rect(top, HEADING_PX);
    return rect(0, 0);
  };
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement
  ) {
    // dnd-kit measures its overlay, or the preview in it. A browser sizes and places the overlay from the dragged wrapper through its inline style.
    const overlay = this.hasAttribute('data-graph-drag-preview') ? this.parentElement : this;
    if (overlay?.style.position === 'fixed' && overlay.style.touchAction === 'none') {
      return rect(
        Number.parseFloat(overlay.style.top),
        overlayHeight,
        Number.parseFloat(overlay.style.width)
      );
    }
    return rectOf(this);
  });
};

export interface ObserverStub {
  callback: IntersectionObserverCallback | null;
}

/** Replaces `IntersectionObserver` with one that records its callback, so a test can report which cards are near. */
export const stubIntersectionObserver = (): ObserverStub => {
  const stub: ObserverStub = { callback: null };
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        stub.callback = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  return stub;
};

export const decision = (
  id: string,
  children: readonly DecisionGraphNode[] = []
): DecisionGraphNode => ({
  kind: 'decision',
  id,
  label: id,
  logic: { kind: 'other' },
  children,
});

export const editGraph = <Refusal, Logic>(
  nodes: readonly DecisionGraphNode[],
  actions: readonly DecisionGraphAction<Refusal, Logic>[],
  expansion?: DecisionGraphExpansion
) => (
  <DecisionGraphText
    nodes={nodes}
    expansion={expansion}
    mode={{
      kind: 'edit',
      selected: null,
      onReveal: () => {},
      edit: { actions, wordRefusal: String },
    }}
    renderBody={() => ({ kind: 'other', content: <p data-testid="graph-test-body">body</p> })}
    dataTestId="graph"
  />
);
