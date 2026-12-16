import { act, render, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { CitationRenderer, type CitationRendererProps } from './CitationRenderer';
import type { Citation } from './DocumentCitationsViewer.types';

const fake = { answersPageJumps: true };

class FakeViewer extends HTMLElement {
  highlightReference: unknown;
  passiveReferences: unknown[] = [];
  pageJumps: unknown[] = [];
  assigned: Blob[] = [];
  set document(content: Blob) {
    this.assigned.push(content);
  }
  set goToPage(command: { target: unknown }) {
    this.pageJumps.push(command.target);
    if (fake.answersPageJumps) this.answerPageJump(Number(command.target));
  }
  answerPageJump(pageNumber: number) {
    this.dispatchEvent(
      new CustomEvent('goToPageResult', { detail: { success: true, pageNumber } })
    );
  }
  forceDestroy() {}
  clickReference(reference: unknown) {
    this.dispatchEvent(new CustomEvent('referenceClick', { detail: { reference } }));
  }
}
customElements.define('ui-du-document-viewer-wc-persistent-element', FakeViewer);

const citation = (id: string, top: number): Citation => ({
  id,
  documentId: 'doc',
  anchor: { kind: 'pageRegions', page: 1, regions: [{ top, left: 0, width: 10, height: 10 }] },
});
const FIRST = citation('first', 0);
const SECOND = citation('second', 50);
const CONTENT = new Blob(['%PDF']);
const noop = () => {};

const propsOf = (
  onCitationSelect: (citationId: string) => void,
  overrides: Partial<CitationRendererProps>
): CitationRendererProps => ({
  content: CONTENT,
  format: { kind: 'pdf', scale: 1000 },
  citations: [FIRST, SECOND],
  selected: FIRST,
  active: true,
  onCitationSelect,
  openAtPage: null,
  goTo: null,
  reloadRequest: 0,
  loadViewer: () => Promise.resolve(),
  onViewerLoaded: noop,
  theme: 'light',
  language: 'en',
  onPageCountChange: noop,
  onCurrentPageChange: noop,
  onError: noop,
  ...overrides,
});

const renderViewer = async (
  onCitationSelect: (citationId: string) => void,
  overrides: Partial<CitationRendererProps> = {}
) => {
  const props = propsOf(onCitationSelect, overrides);
  const { container, rerender } = render(<CitationRenderer {...props} />);
  const viewer = await waitFor(() => {
    const element = container.querySelector('ui-du-document-viewer-wc-persistent-element');
    if (!(element instanceof FakeViewer)) throw new Error('The viewer is not created yet');
    return element;
  });
  // The element is in the page before the renderer listens to it, so `ready` is sent until the renderer hears it.
  await waitFor(() => {
    act(() => {
      viewer.dispatchEvent(new CustomEvent('ready'));
    });
    expect(viewer.highlightReference).toBeDefined();
  });
  const redraw = (content: Blob) => {
    rerender(<CitationRenderer {...props} content={content} />);
    act(() => {
      viewer.dispatchEvent(new CustomEvent('ready'));
    });
  };
  const update = (changes: Partial<CitationRendererProps>) =>
    rerender(<CitationRenderer {...props} {...changes} />);
  return Object.assign(viewer, { redraw, update });
};

describe('CitationRenderer', () => {
  it('reports viewer scripts that failed to load', async () => {
    const error = new Error('script blocked');
    const onError = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <CitationRenderer {...propsOf(noop, { onError, loadViewer: () => Promise.reject(error) })} />
    );

    await waitFor(() => expect(onError).toHaveBeenCalledWith('viewer', error));
    consoleError.mockRestore();
  });

  it('reports a document the element could not load', async () => {
    const onError = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const viewer = await renderViewer(noop, { onError });

    act(() => {
      viewer.dispatchEvent(
        new CustomEvent('loadError', { detail: { message: 'Invalid PDF structure' } })
      );
    });

    expect(onError).toHaveBeenCalledWith('render', new Error('Invalid PDF structure'));
    consoleError.mockRestore();
  });

  it('colours the highlights from the theme, unless the host sets its own colours', async () => {
    const viewer = await renderViewer(noop, {});

    expect(viewer.style.getPropertyValue('--document-viewer-passive-color')).toBe(
      'var(--document-citations-passive-color, var(--color-primary))'
    );
    expect(viewer.style.getPropertyValue('--document-viewer-highlight-color')).toBe(
      'var(--document-citations-highlight-color, var(--color-warning-icon))'
    );
  });

  it("passes on a click on another citation's highlight", async () => {
    const onCitationSelect = vi.fn();
    const viewer = await renderViewer(onCitationSelect);
    act(() => viewer.clickReference(viewer.passiveReferences[0]));
    expect(onCitationSelect).toHaveBeenCalledWith('second');
  });

  it('passes on a click on the shown highlight, so several rules citing one passage can be stepped through', async () => {
    const onCitationSelect = vi.fn();
    const viewer = await renderViewer(onCitationSelect);
    act(() => viewer.clickReference(viewer.highlightReference));
    expect(onCitationSelect).toHaveBeenCalledWith('first');
  });

  it.each([
    true,
    false,
  ])('passes on an empty citation id when selected is %j', async (selectEmpty) => {
    const empty = citation('', 50);
    const onCitationSelect = vi.fn();
    const viewer = await renderViewer(onCitationSelect, {
      citations: [FIRST, empty],
      selected: selectEmpty ? empty : FIRST,
    });

    act(() =>
      viewer.clickReference(selectEmpty ? viewer.highlightReference : viewer.passiveReferences[0])
    );

    expect(onCitationSelect).toHaveBeenCalledWith('');
  });

  it('jumps to a requested page once, not again when the document is drawn again', async () => {
    const viewer = await renderViewer(noop, { goTo: { page: 3 } });
    expect(viewer.pageJumps.filter((page) => page === 3)).toHaveLength(1);

    viewer.redraw(new Blob(['%PDF again']));

    expect(viewer.pageJumps.filter((page) => page === 3)).toHaveLength(1);
  });

  // The element drops a highlight on a page it has not drawn yet, although it reported `ready`.
  describe('pages the element has not drawn yet', () => {
    afterEach(() => {
      fake.answersPageJumps = true;
    });

    it('highlights the selection only once its page was brought into view', async () => {
      fake.answersPageJumps = false;
      const onSecondPage: Citation = {
        id: 'second',
        documentId: 'doc',
        anchor: {
          kind: 'pageRegions',
          page: 2,
          regions: [{ top: 50, left: 0, width: 10, height: 10 }],
        },
      };
      const viewer = await renderViewer(noop, {
        citations: [FIRST, onSecondPage],
        selected: onSecondPage,
      });
      expect(viewer.pageJumps).toEqual([2]);
      expect(viewer.highlightReference).toBeNull();

      act(() => viewer.answerPageJump(2));

      expect(viewer.highlightReference).toMatchObject({ Tokens: [{ Page: 1 }] });
    });

    it('gives the element the other highlights again when another page comes into view', async () => {
      const viewer = await renderViewer(noop, {});
      const given = viewer.passiveReferences;

      act(() => {
        viewer.dispatchEvent(new CustomEvent('currentPageChange', { detail: 2 }));
      });

      expect(viewer.passiveReferences).not.toBe(given);
      expect(viewer.passiveReferences).toEqual(given);
    });
  });

  it('scrolls to the page of a page-only citation and marks nothing', async () => {
    const pageOnly = (id: string, page: number): Citation => ({
      id,
      documentId: 'doc',
      anchor: { kind: 'page', page },
    });
    const FOURTH_PAGE = pageOnly('fourth-page', 4);
    const SIXTH_PAGE = pageOnly('sixth-page', 6);
    const viewer = await renderViewer(noop, {
      citations: [FIRST, FOURTH_PAGE, SIXTH_PAGE],
      selected: FOURTH_PAGE,
    });

    expect(viewer.pageJumps).toEqual([4]);
    expect(viewer.highlightReference).toBeNull();
    expect(viewer.passiveReferences).toHaveLength(1);

    viewer.update({ citations: [FIRST, FOURTH_PAGE, SIXTH_PAGE], selected: SIXTH_PAGE });

    expect(viewer.pageJumps).toEqual([4, 6]);
  });

  it('brings the same selection into view again on each reveal request', async () => {
    const viewer = await renderViewer(noop, { revealRequest: 1 });
    const shown = viewer.highlightReference;

    viewer.update({ revealRequest: 2 });

    expect(viewer.highlightReference).not.toBe(shown);
    expect(viewer.highlightReference).toEqual(shown);
  });

  it('logs and reports nothing for a viewer load that fails after the renderer closed', async () => {
    let rejectLoad: (error: unknown) => void = () => undefined;
    const loadViewer = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectLoad = reject;
        })
    );
    const onError = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { unmount } = render(
      <CitationRenderer
        {...propsOf(noop, {
          onError,
          loadViewer,
        })}
      />
    );
    await waitFor(() => expect(loadViewer).toHaveBeenCalled());

    unmount();
    await act(async () => rejectLoad(new Error('script blocked')));

    expect(consoleError).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('reports a viewer loader that throws before it returns a promise', async () => {
    const error = new Error('not registered');
    const onError = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <CitationRenderer
        {...propsOf(noop, {
          onError,
          loadViewer: () => {
            throw error;
          },
        })}
      />
    );

    await waitFor(() => expect(onError).toHaveBeenCalledWith('viewer', error));
    consoleError.mockRestore();
  });

  it('keeps the page to restore when the element reports its first page right after it drew', async () => {
    const onCurrentPageChange = vi.fn();
    const viewer = await renderViewer(noop, { onCurrentPageChange, openAtPage: 5 });
    onCurrentPageChange.mockClear();

    viewer.update({ onCurrentPageChange, openAtPage: 5, content: new Blob(['%PDF other']) });
    act(() => {
      viewer.dispatchEvent(new CustomEvent('ready'));
      viewer.dispatchEvent(new CustomEvent('currentPageChange', { detail: 1 }));
    });

    expect(onCurrentPageChange).not.toHaveBeenCalledWith(1);
    expect(viewer.pageJumps.at(-1)).toBe(5);
  });

  it('leaves the view and its page alone while the viewer shows another document', async () => {
    const onCurrentPageChange = vi.fn();
    const viewer = await renderViewer(noop, { onCurrentPageChange });
    const jumps = [...viewer.pageJumps];

    viewer.update({ onCurrentPageChange, active: false, selected: null });
    act(() => {
      viewer.dispatchEvent(new CustomEvent('currentPageChange', { detail: 1 }));
    });

    expect(viewer.pageJumps).toEqual(jumps);
    expect(onCurrentPageChange).not.toHaveBeenCalled();
  });

  it('does not give the element the bytes again on reload, as bytes that failed to draw are fetched again', async () => {
    const viewer = await renderViewer(noop, {});

    viewer.update({ reloadRequest: 1 });

    expect(viewer.assigned).toEqual([CONTENT]);
  });
});
