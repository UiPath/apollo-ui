import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Citation,
  CitationDocumentFormat,
  DocumentCitationsViewerTheme,
} from './DocumentCitationsViewer.types';
import { DU_DOCUMENT_VIEWER_ELEMENT } from './duDocumentViewerElement';
import type { DuContentReference, DuDocumentViewerElement } from './duDocumentViewerTypes';

// The frame around it owns the page navigation.
const VIEWER_OPTIONS: DuDocumentViewerElement['options'] = {
  disableSelection: true,
  floatingButtonsOptions: {
    hideTextView: true,
    hideSearch: true,
    hidePageNavigation: true,
    hideExtractedTokensToggle: true,
    hideKeyboardShortcutsButton: true,
    hideSwitchPanelSidesButton: true,
    hideRotate: true,
  },
};

// Set inline on the element, so a host overrides them through these variables on an ancestor.
const PASSIVE = 'var(--document-citations-passive-color, var(--color-primary))';
const HIGHLIGHT = 'var(--document-citations-highlight-color, var(--color-warning-icon))';
const HIGHLIGHT_STYLE: Record<string, string> = {
  '--document-viewer-passive-color': PASSIVE,
  '--document-viewer-passive-width': '1px',
  '--document-viewer-passive-fill': `color-mix(in srgb, ${PASSIVE} 18%, transparent)`,
  '--document-viewer-highlight-color': HIGHLIGHT,
  '--document-viewer-highlight-width': '2px',
  '--document-viewer-highlight-fill': `color-mix(in srgb, ${HIGHLIGHT} 35%, transparent)`,
};

/** A citation as a DU content reference: page index from 0, boxes as `[top, left, width, height]` on the viewer's `referenceScale`. */
const referenceOf = ({ anchor }: Citation): DuContentReference | null =>
  anchor.kind === 'pageRegions' && anchor.regions.length > 0
    ? {
        TextStartIndex: 0,
        TextLength: 0,
        Tokens: [
          {
            TextStartIndex: 0,
            TextLength: 0,
            Page: anchor.page - 1,
            Boxes: anchor.regions.map(({ top, left, width, height }) => [top, left, width, height]),
          },
        ],
      }
    : null;

export interface CitationRendererProps {
  content: Blob;
  format: Extract<CitationDocumentFormat, { kind: 'pdf' }>;
  /** The shown document's citations. */
  citations: readonly Citation[];
  selected: Citation | null;
  /** False while the viewer shows another document than this one: the view is then left alone. */
  active: boolean;
  /** Each new value brings the selected citation into view again, wherever the user scrolled. */
  revealRequest?: number;
  onCitationSelect?: (citationId: string) => void;
  /** The page a newly drawn document opens at, where the user left it; null opens it at the selected citation. */
  openAtPage: number | null;
  /** A request to bring a page into view. Each new object is a new request. */
  goTo: { page: number } | null;
  /** Each new value loads the viewer again if it failed to load. */
  reloadRequest: number;
  loadViewer: () => Promise<void>;
  onViewerLoaded: () => void;
  theme: DocumentCitationsViewerTheme;
  language: string;
  onPageCountChange: (count: number) => void;
  onCurrentPageChange: (page: number) => void;
  onError: (stage: 'viewer' | 'render', error: unknown) => void;
}

/** A document drawn by the DU document viewer web component. One element serves every document it is given. */
export const CitationRenderer = ({
  content,
  format,
  citations,
  selected,
  active,
  revealRequest,
  onCitationSelect,
  openAtPage,
  goTo,
  reloadRequest,
  loadViewer,
  onViewerLoaded,
  theme,
  language,
  onPageCountChange,
  onCurrentPageChange,
  onError,
}: CitationRendererProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [viewer, setViewer] = useState<DuDocumentViewerElement | null>(null);
  // The content the element last finished drawing: a highlight or page assigned before that is not scrolled to.
  const [drawn, setDrawn] = useState<Blob | null>(null);
  // The content whose view was moved to where it opens: page events count only from then.
  const positionedRef = useRef<Blob | null>(null);
  // The element drops a highlight on a page it has not drawn yet, although it reported `ready`.
  // So the selection's highlight waits until its page was brought into view.
  const pendingHighlightRef = useRef<{ reference: DuContentReference; page: number } | null>(null);
  const passiveRef = useRef<DuContentReference[]>([]);
  const latest = useRef({
    content,
    active,
    loadViewer,
    onViewerLoaded,
    onPageCountChange,
    onCurrentPageChange,
    onError,
    onCitationSelect,
  });
  latest.current = {
    content,
    active,
    loadViewer,
    onViewerLoaded,
    onPageCountChange,
    onCurrentPageChange,
    onError,
    onCitationSelect,
  };

  const [loadAttempt, setLoadAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: each new attempt loads the element again.
  useEffect(() => {
    let cancelled = false;
    let created: DuDocumentViewerElement | undefined;
    // A loader that throws before it returns a promise fails the same way as one that rejects.
    Promise.resolve()
      .then(() => latest.current.loadViewer())
      .then(
        () => {
          const host = hostRef.current;
          if (cancelled || !host) return;
          if (!customElements.get(DU_DOCUMENT_VIEWER_ELEMENT)) {
            setLoadFailed(true);
            latest.current.onError(
              'viewer',
              new Error(`loadViewer resolved, but ${DU_DOCUMENT_VIEWER_ELEMENT} is not defined.`)
            );
            return;
          }
          // The persistent element survives the moves between properties panels, which detach it.
          created = window.document.createElement(DU_DOCUMENT_VIEWER_ELEMENT);
          created.style.display = 'block';
          created.style.height = '100%';
          for (const [name, value] of Object.entries(HIGHLIGHT_STYLE))
            created.style.setProperty(name, value);
          created.options = VIEWER_OPTIONS;
          host.appendChild(created);
          setViewer(created);
          latest.current.onViewerLoaded();
        },
        (error: unknown) => {
          if (cancelled) return;
          console.error('Citation viewer failed to load the DU document viewer:', error);
          setLoadFailed(true);
          latest.current.onError('viewer', error);
        }
      );
    return () => {
      cancelled = true;
      if (created) {
        created.forceDestroy();
        created.remove();
      }
    };
  }, [loadAttempt]);

  // An element that loaded is kept; only a failed load is tried again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on each reload request.
  useEffect(() => {
    if (!loadFailed) return;
    setLoadFailed(false);
    setLoadAttempt((attempt) => attempt + 1);
  }, [reloadRequest]);

  useEffect(() => {
    if (!viewer) return;
    const onDrawn = () => setDrawn(latest.current.content);
    const onPageCount = (event: CustomEvent<number>) =>
      latest.current.onPageCountChange(event.detail);
    // Until the view is moved to where the user left it, the page shown is not theirs and would overwrite it.
    const onCurrentPage = (event: CustomEvent<number>) => {
      if (!latest.current.active || positionedRef.current !== latest.current.content) return;
      latest.current.onCurrentPageChange(event.detail);
      // A newly drawn page may be one the other highlights were dropped from.
      viewer.passiveReferences = [...passiveRef.current];
    };
    const onPageReached = (event: CustomEvent<{ pageNumber: number }>) => {
      const pending = pendingHighlightRef.current;
      if (!pending || (event.detail.pageNumber !== pending.page && event.detail.pageNumber !== -1))
        return;
      pendingHighlightRef.current = null;
      viewer.highlightReference = pending.reference;
    };
    const onLoadError = (event: CustomEvent<{ message: string }>) => {
      console.error('Citation viewer could not load the document:', event.detail.message);
      latest.current.onError('render', new Error(event.detail.message));
    };
    viewer.addEventListener('ready', onDrawn);
    viewer.addEventListener('pageCountChange', onPageCount);
    viewer.addEventListener('currentPageChange', onCurrentPage);
    viewer.addEventListener('goToPageResult', onPageReached);
    viewer.addEventListener('loadError', onLoadError);
    return () => {
      viewer.removeEventListener('ready', onDrawn);
      viewer.removeEventListener('pageCountChange', onPageCount);
      viewer.removeEventListener('currentPageChange', onCurrentPage);
      viewer.removeEventListener('goToPageResult', onPageReached);
      viewer.removeEventListener('loadError', onLoadError);
    };
  }, [viewer]);

  useEffect(() => {
    if (!viewer) return;
    viewer.theme = theme;
    viewer.language = language;
  }, [viewer, theme, language]);

  useEffect(() => {
    if (viewer) viewer.referenceScale = format.scale;
  }, [viewer, format.scale]);

  useEffect(() => {
    if (!viewer) return;
    positionedRef.current = null;
    setDrawn(null);
    viewer.document = content;
  }, [viewer, content]);

  const references = useMemo(() => {
    const byReference = new Map<DuContentReference, Citation['id']>();
    for (const citation of citations) {
      if (citation.id === selected?.id) continue;
      const reference = referenceOf(citation);
      if (reference) byReference.set(reference, citation.id);
    }
    return byReference;
  }, [citations, selected]);
  // A new reference object is what makes the element scroll to a highlight it already shows.
  // biome-ignore lint/correctness/useExhaustiveDependencies: each reveal request makes a new reference.
  const selectedReference = useMemo(
    () => selected && referenceOf(selected),
    [selected, revealRequest]
  );
  const ready = active && viewer !== null && drawn === content;

  useEffect(() => {
    if (!viewer) return;
    viewer.clickableHighlights = onCitationSelect !== undefined;
    const onReferenceClick = (event: CustomEvent<{ reference: DuContentReference }>) => {
      // A click on the shown highlight is passed on too: a passage several rules cite steps to the next of them.
      const citationId =
        event.detail.reference === selectedReference
          ? selected?.id
          : references.get(event.detail.reference);
      if (citationId !== undefined) latest.current.onCitationSelect?.(citationId);
    };
    viewer.addEventListener('referenceClick', onReferenceClick);
    return () => viewer.removeEventListener('referenceClick', onReferenceClick);
  }, [viewer, references, selected, selectedReference, onCitationSelect]);

  useEffect(() => {
    if (!ready || !viewer) return;
    passiveRef.current = [...references.keys()];
    viewer.passiveReferences = passiveRef.current;
  }, [ready, viewer, references]);

  // Only a new selection or a newly drawn document moves the view, so the page it opens at is read then and not followed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: openAtPage changes as the user scrolls; a reveal request moves the view again.
  useEffect(() => {
    if (!ready || !viewer) return;
    positionedRef.current = content;
    const page = selected?.anchor.page ?? 1;
    if (selectedReference && openAtPage === null) {
      // The highlight scrolls to itself once its page is drawn.
      pendingHighlightRef.current = { reference: selectedReference, page };
      viewer.highlightReference = null;
      viewer.goToPage = { target: page };
      return;
    }
    pendingHighlightRef.current = null;
    viewer.highlightReference = selectedReference;
    if (openAtPage !== null) viewer.goToPage = { target: openAtPage };
    // A whole-page citation has no highlight to scroll to.
    else if (!selectedReference) viewer.goToPage = { target: page };
  }, [ready, viewer, selected, selectedReference, revealRequest]);

  // A request is run once: drawn again, the document opens where the selection or the user's page puts it.
  const ranGoTo = useRef<CitationRendererProps['goTo']>(null);
  useEffect(() => {
    if (!ready || !viewer || !goTo || goTo === ranGoTo.current) return;
    ranGoTo.current = goTo;
    // The requested page wins over the highlight's page, so the highlight does not wait for it.
    const pending = pendingHighlightRef.current;
    pendingHighlightRef.current = null;
    if (pending) viewer.highlightReference = pending.reference;
    viewer.goToPage = { target: goTo.page };
  }, [ready, viewer, goTo]);

  return <div ref={hostRef} className="h-full w-full" data-testid="pdf-citation-renderer" />;
};
