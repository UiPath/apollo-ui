import { onTestFinished, vi } from 'vitest';
import { renderedParentOf } from './renderedTree';

describe('renderedParentOf', () => {
  it("steps from a shadow root to its host, and from an element to its parent, as nodes of an iframe's window", () => {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const child = shadow.appendChild(document.createElement('span'));
    // Nodes of another window are not instances of this window's classes.
    vi.stubGlobal('ShadowRoot', class {});
    vi.stubGlobal('Element', class {});
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    expect(renderedParentOf(shadow)).toBe(host);
    expect(renderedParentOf(child)).toBe(shadow);
  });
});
