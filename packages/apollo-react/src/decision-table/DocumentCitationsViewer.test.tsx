import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useEffect } from 'react';
import { vi } from 'vitest';
import type { CitationRendererProps } from './CitationRenderer';
import { DocumentCitationsViewer } from './DocumentCitationsViewer';
import type {
  Citation,
  CitationDocument,
  DocumentCitationsViewerProps,
} from './DocumentCitationsViewer.types';

const renderer = vi.hoisted(() => ({
  props: null as CitationRendererProps | null,
  pageCount: 24,
  viewerLoads: true,
}));

vi.mock('./CitationRenderer', () => ({
  // It never says it drew, as the element does not while its password form waits for input.
  CitationRenderer: (props: CitationRendererProps) => {
    const { content, selected, onPageCountChange } = props;
    renderer.props = props;
    // biome-ignore lint/correctness/useExhaustiveDependencies: the element is created once per renderer.
    useEffect(() => {
      if (renderer.viewerLoads) props.onViewerLoaded();
    }, []);
    // biome-ignore lint/correctness/useExhaustiveDependencies: the viewer hands new callbacks on each render; the real renderer calls them once per drawn content.
    useEffect(() => {
      onPageCountChange(renderer.pageCount);
    }, [content]);
    return (
      <div
        data-testid="pdf-renderer"
        data-selected={selected?.id ?? ''}
        data-content-size={content.size}
      />
    );
  },
}));

const loadViewer = () => Promise.resolve();

const documentNamed = (id: string): CitationDocument => ({
  id,
  name: `${id}.pdf`,
  format: { kind: 'pdf', scale: 1000 },
  contentKey: id,
  load: () => Promise.resolve(new Blob([id])),
});

const citationOf = (id: string, documentId: string, page: number): Citation => ({
  id,
  documentId,
  anchor: { kind: 'page', page },
});

const DOCUMENTS = [documentNamed('policy'), documentNamed('appendix')];
const CITATIONS = [
  citationOf('first', 'policy', 1),
  citationOf('second', 'policy', 3),
  citationOf('third', 'appendix', 2),
];

const renderViewer = (props: Partial<DocumentCitationsViewerProps> = {}) =>
  render(
    <DocumentCitationsViewer
      documents={DOCUMENTS}
      citations={CITATIONS}
      selectedCitationId={null}
      theme="light"
      loadViewer={loadViewer}
      language="en"
      {...props}
    />
  );

const viewer = 'document-citations-viewer';

it('shows the first document and its page count with nothing selected, and no cited-by bar', async () => {
  renderViewer();

  expect(await screen.findByTestId(`${viewer}-page-label`)).toHaveTextContent('Page 1 of 24');
  expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('PDFpolicy.pdf');
  expect(screen.queryByTestId(`${viewer}-cited-by`)).not.toBeInTheDocument();
});

it('says no document is cited when there is none, instead of loading', () => {
  renderViewer({ documents: [], citations: [] });

  expect(screen.getByTestId(`${viewer}-no-documents`)).toHaveTextContent('No document is cited');
  expect(screen.queryByTestId(`${viewer}-loading`)).not.toBeInTheDocument();
  expect(screen.queryByTestId(`${viewer}-document-picker`)).not.toBeInTheDocument();
});

it('lists each document with its citations, and its pages once it was drawn', async () => {
  renderViewer();
  await screen.findByTestId(`${viewer}-page-label`);

  await act(async () => {
    fireEvent.keyDown(screen.getByTestId(`${viewer}-document-picker`), { key: 'Enter' });
  });

  expect(screen.getByText('Source documents')).toBeInTheDocument();
  expect(
    screen.getAllByTestId(`${viewer}-document-option`).map((option) => option.textContent)
  ).toEqual(['policy.pdf24 pages · 2 citations', 'appendix.pdf1 citation']);
});

it('shows what cites the selection, with no stepper for a single citation', async () => {
  renderViewer({
    selectedCitationId: 'first',
    selectedSource: { label: 'Minors', citationIds: ['first'] },
    onCitationStep: vi.fn(),
  });

  expect(await screen.findByTestId(`${viewer}-cited-by`)).toHaveTextContent('Cited by Minors');
  expect(screen.getByTestId(`${viewer}-source-icon`)).toBeInTheDocument();
  expect(screen.queryByTestId(`${viewer}-citation-label`)).not.toBeInTheDocument();
});

it('steps through the citations of what cites the selection', async () => {
  const onCitationStep = vi.fn();
  renderViewer({
    selectedCitationId: 'second',
    selectedSource: { label: 'Minors', citationIds: ['first', 'second', 'third'] },
    onCitationStep,
  });

  expect(await screen.findByTestId(`${viewer}-citation-label`)).toHaveTextContent('2 of 3');
  fireEvent.click(screen.getByTestId(`${viewer}-previous-citation`));
  fireEvent.click(screen.getByTestId(`${viewer}-next-citation`));

  expect(onCitationStep.mock.calls).toEqual([['first'], ['third']]);
});

it('steps through the citations of a source with no label, without "Cited by"', async () => {
  renderViewer({
    selectedCitationId: 'second',
    selectedSource: { citationIds: ['first', 'second', 'third'] },
    onCitationStep: vi.fn(),
  });

  expect(await screen.findByTestId(`${viewer}-citation-label`)).toHaveTextContent('2 of 3');
  expect(screen.getByTestId(`${viewer}-cited-by`)).not.toHaveTextContent('Cited by');
  expect(screen.queryByTestId(`${viewer}-source-label`)).not.toBeInTheDocument();
  expect(screen.queryByTestId(`${viewer}-source-icon`)).not.toBeInTheDocument();
});

it.each([
  undefined,
  '',
])('hides the bar for a single citation of a source labelled %j', async (label) => {
  renderViewer({
    selectedCitationId: 'first',
    selectedSource: { label, citationIds: ['first'] },
    onCitationStep: vi.fn(),
  });

  await screen.findByTestId(`${viewer}-page-label`);
  expect(screen.queryByTestId(`${viewer}-cited-by`)).not.toBeInTheDocument();
});

it('shows a label that is an element', async () => {
  renderViewer({
    selectedCitationId: 'first',
    selectedSource: { label: <a href="#rule-1">Rule 1</a>, citationIds: ['first'] },
  });

  expect(await screen.findByRole('link', { name: 'Rule 1' })).toHaveAttribute('href', '#rule-1');
  expect(screen.getByTestId(`${viewer}-cited-by`)).toHaveTextContent('Cited by Rule 1');
});

it('shows no stepper when the selection is not among the citations of what cites it', async () => {
  renderViewer({
    selectedCitationId: 'third',
    selectedSource: { label: 'Minors', citationIds: ['first', 'second'] },
    onCitationStep: vi.fn(),
  });

  expect(await screen.findByTestId(`${viewer}-cited-by`)).toHaveTextContent('Cited by Minors');
  expect(screen.queryByTestId(`${viewer}-citation-label`)).not.toBeInTheDocument();
});

it('offers no step past the first or the last citation', async () => {
  const onCitationStep = vi.fn();
  renderViewer({
    selectedCitationId: 'first',
    selectedSource: { label: 'Minors', citationIds: ['first', 'second'] },
    onCitationStep,
  });

  const previous = await screen.findByTestId(`${viewer}-previous-citation`);
  fireEvent.click(previous);

  expect(previous).toHaveAttribute('aria-disabled', 'true');
  expect(onCitationStep).not.toHaveBeenCalled();
});

it('shows the document of a citation stepped to in another document', async () => {
  const { rerender } = renderViewer({ selectedCitationId: 'second' });
  await waitFor(() =>
    expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-selected', 'second')
  );

  rerender(
    <DocumentCitationsViewer
      documents={DOCUMENTS}
      citations={CITATIONS}
      selectedCitationId="third"
      theme="light"
      loadViewer={loadViewer}
      language="en"
    />
  );

  await waitFor(() =>
    expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('appendix.pdf')
  );
  await waitFor(() =>
    expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-selected', 'third')
  );
});

it('shows the cited document again when the same citation opens again after the user picked another', async () => {
  const props = {
    documents: DOCUMENTS,
    citations: CITATIONS,
    selectedCitationId: 'first',
    theme: 'light',
    language: 'en',
    loadViewer,
  } as const;
  const { rerender } = render(<DocumentCitationsViewer {...props} openRequest={1} />);
  await screen.findByTestId(`${viewer}-page-label`);

  await act(async () => {
    fireEvent.keyDown(screen.getByTestId(`${viewer}-document-picker`), { key: 'Enter' });
  });
  await act(async () => {
    fireEvent.click(
      within(screen.getAllByTestId(`${viewer}-document-option`)[1] as HTMLElement).getByText(
        'appendix.pdf'
      )
    );
  });
  await waitFor(() =>
    expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('appendix.pdf')
  );

  rerender(<DocumentCitationsViewer {...props} openRequest={2} />);

  await waitFor(() =>
    expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('policy.pdf')
  );
  await waitFor(() =>
    expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-selected', 'first')
  );
});

it('loads a document again when its content changes under the same id, hiding the old content meanwhile', async () => {
  const { rerender } = renderViewer();
  await waitFor(() =>
    expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-content-size', '6')
  );
  let resolveMoved: (blob: Blob) => void = () => undefined;
  const moved: CitationDocument = {
    ...documentNamed('policy'),
    contentKey: 'policy-moved',
    load: () =>
      new Promise((resolve) => {
        resolveMoved = resolve;
      }),
  };

  rerender(
    <DocumentCitationsViewer
      documents={[moved, DOCUMENTS[1] as CitationDocument]}
      citations={CITATIONS}
      selectedCitationId={null}
      theme="light"
      loadViewer={loadViewer}
      language="en"
    />
  );

  expect(await screen.findByTestId(`${viewer}-loading`)).toBeInTheDocument();
  await act(async () => resolveMoved(new Blob(['moved document'])));
  await waitFor(() =>
    expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-content-size', '14')
  );
  expect(screen.queryByTestId(`${viewer}-loading`)).not.toBeInTheDocument();
});

it("uncovers the renderer once it has the bytes, so the element's own password form can be reached", async () => {
  renderViewer();

  expect(await screen.findByTestId('pdf-renderer')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByTestId(`${viewer}-loading`)).not.toBeInTheDocument());
});

it('reports a document that failed to load, and shows Reload', async () => {
  const error = new Error('offline');
  const onLoadError = vi.fn();
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  renderViewer({
    documents: [{ ...documentNamed('policy'), load: () => Promise.reject(error) }],
    onLoadError,
  });

  expect(await screen.findByTestId(`${viewer}-load-failed`)).toBeInTheDocument();
  expect(onLoadError).toHaveBeenCalledWith('document', error);
  consoleError.mockRestore();
});

describe('header and bar actions', () => {
  const actions = ['back', 'close', 'open-document', 'clear-citation'] as const;

  it('shows no action button when the host passes no handler', async () => {
    renderViewer({
      selectedCitationId: 'first',
      selectedSource: { label: 'Minors', citationIds: ['first'] },
    });

    await screen.findByTestId(`${viewer}-page-label`);
    for (const action of actions)
      expect(screen.queryByTestId(`${viewer}-${action}`)).not.toBeInTheDocument();
  });

  it('calls each handler from its button, and opens the shown document by its id', async () => {
    const onBack = vi.fn();
    const onClose = vi.fn();
    const onOpenDocument = vi.fn();
    const onCitationClear = vi.fn();
    renderViewer({
      selectedCitationId: 'third',
      selectedSource: { label: 'Minors', citationIds: ['third'] },
      onBack,
      onClose,
      onOpenDocument,
      onCitationClear,
    });

    for (const action of actions) fireEvent.click(await screen.findByTestId(`${viewer}-${action}`));

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpenDocument).toHaveBeenCalledWith('appendix');
    expect(onCitationClear).toHaveBeenCalledTimes(1);
  });

  it('hides the bar when it would hold only its clear button', async () => {
    renderViewer({
      selectedCitationId: 'first',
      selectedSource: { citationIds: ['first'] },
      onCitationClear: vi.fn(),
    });

    await screen.findByTestId(`${viewer}-page-label`);
    expect(screen.queryByTestId(`${viewer}-cited-by`)).not.toBeInTheDocument();
  });

  it('offers to add a document in the empty state', () => {
    const onAddDocument = vi.fn();
    renderViewer({ documents: [], citations: [], onAddDocument });

    fireEvent.click(
      within(screen.getByTestId(`${viewer}-no-documents`)).getByRole('button', {
        name: 'Add document…',
      })
    );

    expect(onAddDocument).toHaveBeenCalledTimes(1);
  });

  it('offers to add a document at the end of the picker', async () => {
    const onAddDocument = vi.fn();
    renderViewer({ onAddDocument });
    await screen.findByTestId(`${viewer}-page-label`);

    await act(async () => {
      fireEvent.keyDown(screen.getByTestId(`${viewer}-document-picker`), { key: 'Enter' });
    });
    await act(async () => {
      fireEvent.click(screen.getByTestId(`${viewer}-add-document`));
    });

    expect(onAddDocument).toHaveBeenCalledTimes(1);
  });
});

const pickDocument = async (name: string) => {
  await act(async () => {
    fireEvent.keyDown(screen.getByTestId(`${viewer}-document-picker`), { key: 'Enter' });
  });
  const option = screen
    .getAllByTestId(`${viewer}-document-option`)
    .find((candidate) => within(candidate).queryByText(name));
  await act(async () => {
    fireEvent.click(option as HTMLElement);
  });
};

it('draws a picked document that shares its content key with the shown one, with its own page tools', async () => {
  const shared = (id: string): CitationDocument => ({ ...documentNamed(id), contentKey: 'shared' });
  renderViewer({ documents: [shared('policy'), shared('copy')], selectedCitationId: 'first' });
  await screen.findByTestId(`${viewer}-page-label`);
  const previousContent = renderer.props?.content;

  await pickDocument('copy.pdf');

  await waitFor(() =>
    expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('copy.pdf')
  );
  await waitFor(() => expect(screen.queryByTestId(`${viewer}-loading`)).not.toBeInTheDocument());
  await waitFor(() =>
    expect(screen.getByTestId(`${viewer}-page-label`)).toHaveTextContent('Page 1 of 24')
  );
  expect(renderer.props?.content).not.toBe(previousContent);
});

it("shows the selection's document when the selection moves away and back after a pick", async () => {
  const { rerender } = renderViewer({ selectedCitationId: 'first' });
  await screen.findByTestId(`${viewer}-page-label`);
  await pickDocument('appendix.pdf');
  await waitFor(() =>
    expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('appendix.pdf')
  );
  const rerenderWith = (selectedCitationId: string) =>
    rerender(
      <DocumentCitationsViewer
        documents={DOCUMENTS}
        citations={CITATIONS}
        selectedCitationId={selectedCitationId}
        theme="light"
        loadViewer={loadViewer}
        language="en"
      />
    );

  rerenderWith('second');
  rerenderWith('first');

  await waitFor(() =>
    expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('policy.pdf')
  );
});

it('marks the shown document in the picker with a check, not a dot', async () => {
  renderViewer({ selectedCitationId: 'third' });
  await screen.findByTestId(`${viewer}-page-label`);

  await act(async () => {
    fireEvent.keyDown(screen.getByTestId(`${viewer}-document-picker`), { key: 'Enter' });
  });

  const checks = screen.getAllByTestId(`${viewer}-document-check`);
  expect(checks.map((check) => check.classList.contains('invisible'))).toEqual([true, false]);
  expect(
    screen
      .getAllByTestId(`${viewer}-document-option`)
      .map((option) => option.getAttribute('aria-checked'))
  ).toEqual(['false', 'true']);
});

describe('state left by an earlier document', () => {
  afterEach(() => {
    renderer.pageCount = 24;
  });

  it('shows the loading state, not an earlier render failure, for the next document picked', async () => {
    const pending: CitationDocument = {
      ...documentNamed('appendix'),
      load: () => new Promise(() => {}),
    };
    renderViewer({ documents: [documentNamed('policy'), pending] });
    await screen.findByTestId(`${viewer}-page-label`);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    act(() => renderer.props?.onError('render', new Error('Invalid PDF structure')));
    expect(screen.getByTestId(`${viewer}-load-failed`)).toBeInTheDocument();

    await pickDocument('appendix.pdf');

    expect(await screen.findByTestId(`${viewer}-loading`)).toBeInTheDocument();
    expect(screen.queryByTestId(`${viewer}-load-failed`)).not.toBeInTheDocument();
    consoleError.mockRestore();
  });

  it('keeps the page inside a shorter file that replaced the document', async () => {
    const { rerender } = renderViewer();
    await screen.findByTestId(`${viewer}-page-label`);
    act(() => renderer.props?.onCurrentPageChange(10));
    expect(screen.getByTestId(`${viewer}-page-label`)).toHaveTextContent('Page 10 of 24');

    renderer.pageCount = 3;
    rerender(
      <DocumentCitationsViewer
        documents={[
          { ...documentNamed('policy'), contentKey: 'policy-short' },
          documentNamed('appendix'),
        ]}
        citations={CITATIONS}
        selectedCitationId={null}
        theme="light"
        loadViewer={loadViewer}
        language="en"
      />
    );

    await waitFor(() =>
      expect(screen.getByTestId(`${viewer}-page-label`)).toHaveTextContent('Page 3 of 3')
    );
    expect(renderer.props?.openAtPage).toBe(3);
  });
});

describe('loading and failures', () => {
  afterEach(() => {
    renderer.viewerLoads = true;
  });

  const baseProps = {
    citations: CITATIONS,
    selectedCitationId: null,
    theme: 'light',
    language: 'en',
    loadViewer,
  } as const;

  it('keeps the loading state until the viewer scripts loaded', async () => {
    renderer.viewerLoads = false;
    renderViewer();
    await screen.findByTestId('pdf-renderer');
    expect(screen.getByTestId(`${viewer}-loading`)).toBeInTheDocument();

    act(() => renderer.props?.onViewerLoaded());

    expect(screen.queryByTestId(`${viewer}-loading`)).not.toBeInTheDocument();
  });

  it('clears a viewer failure once the viewer loads', async () => {
    renderViewer();
    await screen.findByTestId(`${viewer}-page-label`);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    act(() => renderer.props?.onError('viewer', new Error('script blocked')));
    expect(screen.getByTestId(`${viewer}-load-failed`)).toBeInTheDocument();

    act(() => renderer.props?.onViewerLoaded());

    expect(screen.queryByTestId(`${viewer}-load-failed`)).not.toBeInTheDocument();
    consoleError.mockRestore();
  });

  it('leaves the drawn document alone while the next one loads', async () => {
    const pending: CitationDocument = {
      ...documentNamed('appendix'),
      load: () => new Promise(() => {}),
    };
    const { rerender } = render(
      <DocumentCitationsViewer {...baseProps} documents={[documentNamed('policy'), pending]} />
    );
    await screen.findByTestId(`${viewer}-page-label`);
    expect(renderer.props?.active).toBe(true);

    rerender(
      <DocumentCitationsViewer
        {...baseProps}
        documents={[documentNamed('policy'), pending]}
        selectedCitationId="third"
      />
    );

    expect(await screen.findByTestId(`${viewer}-loading`)).toBeInTheDocument();
    expect(renderer.props?.active).toBe(false);
  });

  it('loads a removed document again after it returns', async () => {
    const load = vi.fn(() => Promise.resolve(new Blob(['policy'])));
    const documents = [{ ...documentNamed('policy'), load }, documentNamed('appendix')];
    const { rerender } = render(<DocumentCitationsViewer {...baseProps} documents={documents} />);
    await screen.findByTestId('pdf-renderer');
    expect(load).toHaveBeenCalledTimes(1);

    rerender(<DocumentCitationsViewer {...baseProps} documents={documents.slice(1)} />);
    await waitFor(() =>
      expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-content-size', '8')
    );

    rerender(<DocumentCitationsViewer {...baseProps} documents={documents} />);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });

  it('drops a late failure of a load that a newer load replaced', async () => {
    let rejectFirst: (error: unknown) => void = () => undefined;
    const onLoadError = vi.fn();
    const load = vi
      .fn<() => Promise<Blob>>()
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectFirst = reject;
          })
      )
      .mockResolvedValue(new Blob(['new policy']));
    const documents = [{ ...documentNamed('policy'), load }, documentNamed('appendix')];
    const props = { ...baseProps, onLoadError };
    const { rerender } = render(<DocumentCitationsViewer {...props} documents={documents} />);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));

    rerender(<DocumentCitationsViewer {...props} documents={documents.slice(1)} />);
    await waitFor(() =>
      expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-content-size', '8')
    );
    rerender(<DocumentCitationsViewer {...props} documents={documents} />);
    await waitFor(() =>
      expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-content-size', '10')
    );
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await act(async () => rejectFirst(new Error('obsolete')));

    expect(onLoadError).not.toHaveBeenCalled();
    expect(screen.queryByTestId(`${viewer}-load-failed`)).not.toBeInTheDocument();
    expect(screen.getByTestId('pdf-renderer')).toHaveAttribute('data-content-size', '10');
    consoleError.mockRestore();
  });

  it('reports nothing for a load that fails after the viewer closed', async () => {
    let rejectLoad: (error: unknown) => void = () => undefined;
    const onLoadError = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { unmount } = renderViewer({
      documents: [
        {
          ...documentNamed('policy'),
          load: () =>
            new Promise((_resolve, reject) => {
              rejectLoad = reject;
            }),
        },
      ],
      onLoadError,
    });
    await screen.findByTestId(`${viewer}-loading`);

    unmount();
    await act(async () => rejectLoad(new Error('offline')));

    expect(onLoadError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('shows Reload for a document loader that throws before it returns a promise', async () => {
    const error = new Error('signed out');
    const onLoadError = vi.fn();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderViewer({
      documents: [
        {
          ...documentNamed('policy'),
          load: () => {
            throw error;
          },
        },
      ],
      onLoadError,
    });

    expect(await screen.findByTestId(`${viewer}-load-failed`)).toBeInTheDocument();
    expect(onLoadError).toHaveBeenCalledWith('document', error);
    consoleError.mockRestore();
  });

  it('fetches the bytes again on Reload after they failed to draw', async () => {
    const load = vi.fn(() => Promise.resolve(new Blob(['policy'])));
    renderViewer({ documents: [{ ...documentNamed('policy'), load }] });
    await screen.findByTestId(`${viewer}-page-label`);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    act(() => renderer.props?.onError('render', new Error('Invalid PDF structure')));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    });

    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    consoleError.mockRestore();
  });

  it('keeps the shown document when its citation is cleared', async () => {
    const { rerender } = render(
      <DocumentCitationsViewer {...baseProps} documents={DOCUMENTS} selectedCitationId="third" />
    );
    await waitFor(() =>
      expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('appendix.pdf')
    );

    rerender(<DocumentCitationsViewer {...baseProps} documents={DOCUMENTS} />);

    expect(screen.getByTestId(`${viewer}-document-picker`)).toHaveTextContent('appendix.pdf');
  });
});

it.each([
  { selectedCitationId: 'second', openRequest: 1 },
  { selectedCitationId: 'first', openRequest: 2 },
])('drops a page jump not yet run when a citation is selected or opened again: %j', async (next) => {
  const props = {
    documents: DOCUMENTS,
    citations: CITATIONS,
    theme: 'light',
    language: 'en',
    loadViewer,
  } as const;
  const { rerender } = render(
    <DocumentCitationsViewer {...props} selectedCitationId="first" openRequest={1} />
  );
  await screen.findByTestId(`${viewer}-page-label`);
  fireEvent.click(screen.getByTestId(`${viewer}-next-page`));
  expect(renderer.props?.goTo?.page).toBe(2);

  rerender(<DocumentCitationsViewer {...props} {...next} />);

  expect(renderer.props?.goTo).toBeNull();
});
