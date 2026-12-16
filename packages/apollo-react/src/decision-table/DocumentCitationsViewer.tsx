import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  Spinner,
} from '@uipath/apollo-wind';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Quote,
  SquareArrowUpRight,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CitationRenderer } from './CitationRenderer';
import type {
  Citation,
  CitationDocument,
  DocumentCitationsViewerLabels,
  DocumentCitationsViewerProps,
} from './DocumentCitationsViewer.types';
import { useDocumentCitationsLabels } from './useDocumentCitationsStrings';

// apollo-wind's Button sizes every icon inside it, so an icon's own size class has no effect.
const TOOL_CLASS = 'h-6.5 min-w-6.5 gap-1 px-1.5 text-xs text-foreground-de-emp [&_svg]:size-3.5';

const BAR_CLASS = 'flex h-10 shrink-0 items-center gap-1.5 border-b border-border-de-emp px-2';

const FormatBadge = ({ children }: { children: ReactNode }) => (
  <span className="grid h-4.5 shrink-0 place-items-center rounded bg-destructive/10 px-1 text-[11px] font-semibold text-destructive">
    {children}
  </span>
);

type Content = { status: 'loading' } | { status: 'loaded'; blob: Blob } | { status: 'failed' };

/** What the user left each document at, kept while the viewer lives. */
interface DocumentState {
  page: number;
}

/** The selection and open request last seen, and the document the user picked since. */
interface Shown {
  forSelection: string | null;
  forRequest: number | undefined;
  documentId: string;
  picked: boolean;
}

const documentOfSelection = (
  citations: readonly Citation[],
  selectedCitationId: string | null
): string | undefined => citations.find(({ id }) => id === selectedCitationId)?.documentId;

/** The content of `shownDocument`, loaded once per content key. A key no document uses is dropped. */
const useDocumentContent = (
  shownDocument: CitationDocument | undefined,
  documents: readonly CitationDocument[],
  onLoadError: DocumentCitationsViewerProps['onLoadError']
) => {
  const [contents, setContents] = useState<ReadonlyMap<string, Content>>(new Map());
  const onLoadErrorRef = useRef(onLoadError);
  onLoadErrorRef.current = onLoadError;
  const content = shownDocument ? contents.get(shownDocument.contentKey) : undefined;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const keys = useMemo(() => new Set(documents.map(({ contentKey }) => contentKey)), [documents]);
  const liveKeys = useRef(keys);
  liveKeys.current = keys;
  // A load is not cancelled when the documents change identity: the content it brings is still that key's.
  // The latest load of each key: an earlier one that ends late is dropped.
  const requested = useRef(new Map<string, object>());
  useEffect(() => {
    for (const key of requested.current.keys()) if (!keys.has(key)) requested.current.delete(key);
    setContents((last) => {
      const kept = new Map([...last].filter(([key]) => keys.has(key)));
      return kept.size === last.size ? last : kept;
    });
  }, [keys]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a reload clears the content, which loads the document again.
  useEffect(() => {
    if (!shownDocument || requested.current.has(shownDocument.contentKey)) return;
    const { contentKey, name } = shownDocument;
    const request = {};
    requested.current.set(contentKey, request);
    const isCurrent = () =>
      mounted.current &&
      liveKeys.current.has(contentKey) &&
      requested.current.get(contentKey) === request;
    const update = (next: Content) => {
      if (isCurrent()) setContents((last) => new Map(last).set(contentKey, next));
    };
    update({ status: 'loading' });
    Promise.resolve()
      .then(() => shownDocument.load())
      .then(
        (blob) => update({ status: 'loaded', blob }),
        (error: unknown) => {
          if (!isCurrent()) return;
          console.error(`Citation viewer failed to load "${name}":`, error);
          onLoadErrorRef.current?.('document', error);
          update({ status: 'failed' });
        }
      );
  }, [shownDocument, content]);

  /** Loads the shown document again if it failed, or if its bytes failed to draw. */
  const forget = (drawFailed: boolean) => {
    if (!shownDocument || (content?.status !== 'failed' && !drawFailed)) return;
    const { contentKey } = shownDocument;
    requested.current.delete(contentKey);
    setContents((last) => new Map([...last].filter(([loaded]) => loaded !== contentKey)));
  };
  return { content, forget };
};

interface OverlayState {
  shownDocument: CitationDocument | undefined;
  failed: boolean;
  showsShown: boolean;
  labels: DocumentCitationsViewerLabels;
  onReload: () => void;
  onAddDocument: (() => void) | undefined;
  testId: string;
}

/** What covers the renderer, or null when it shows the document. */
const overlayOf = ({
  shownDocument,
  failed,
  showsShown,
  labels,
  onReload,
  onAddDocument,
  testId,
}: OverlayState): ReactNode => {
  if (!shownDocument)
    return (
      <EmptyState
        size="compact"
        title={labels.noDocuments}
        action={onAddDocument && { label: labels.addDocument, onClick: onAddDocument }}
        data-testid={`${testId}-no-documents`}
      />
    );
  if (shownDocument.format.kind !== 'pdf')
    return (
      <EmptyState
        size="compact"
        title={labels.unsupportedFormat}
        data-testid={`${testId}-unsupported`}
      />
    );
  if (failed)
    return (
      <EmptyState
        size="compact"
        title={labels.loadFailed}
        action={{ label: labels.reload, onClick: onReload }}
        data-testid={`${testId}-load-failed`}
      />
    );
  if (showsShown) return null;
  return <Spinner label={labels.loading} data-testid={`${testId}-loading`} />;
};

/**
 * One renderer serves every document, and each document keeps its own page. The highlights follow the theme; a host
 * sets `--document-citations-passive-color` and `--document-citations-highlight-color` to change them.
 */
export const DocumentCitationsViewer = ({
  documents,
  citations,
  selectedCitationId,
  openRequest,
  onCitationSelect,
  selectedSource,
  onCitationStep,
  loadViewer,
  theme,
  language,
  onClose,
  onBack,
  onCitationClear,
  onOpenDocument,
  onAddDocument,
  onLoadError,
  'data-testid': testId = 'document-citations-viewer',
}: DocumentCitationsViewerProps) => {
  const labels = useDocumentCitationsLabels();
  const fallbackId = documentOfSelection(citations, selectedCitationId) ?? documents[0]?.id ?? '';
  const [shown, setShown] = useState<Shown>({
    forSelection: selectedCitationId,
    forRequest: openRequest,
    documentId: fallbackId,
    picked: false,
  });
  // Each change of selection or open request drops the user's pick, so a selection that comes back shows its document.
  // A cleared selection keeps the document that was shown.
  if (shown.forSelection !== selectedCitationId || shown.forRequest !== openRequest) {
    const cleared = selectedCitationId === null && shown.forSelection !== null;
    setShown({
      forSelection: selectedCitationId,
      forRequest: openRequest,
      documentId: cleared ? shown.documentId : fallbackId,
      picked: cleared,
    });
  }
  const userPicked =
    shown.picked &&
    shown.forSelection === selectedCitationId &&
    shown.forRequest === openRequest &&
    documents.some(({ id }) => id === shown.documentId);
  const documentId = userPicked ? shown.documentId : fallbackId;
  const shownDocument = documents.find(({ id }) => id === documentId);

  const [states, setStates] = useState<ReadonlyMap<string, DocumentState>>(new Map());
  const [pageCounts, setPageCounts] = useState<ReadonlyMap<string, number>>(new Map());
  // `blob` is what the renderer draws: a copy of `source` when another document shares it, so the renderer draws it anew.
  const [rendered, setRendered] = useState<{
    documentId: string;
    source: Blob;
    blob: Blob;
  } | null>(null);
  const [viewerLoaded, setViewerLoaded] = useState(false);
  // A viewer that failed to load fails every document; a failed drawing fails only its own content.
  const [renderFailure, setRenderFailure] = useState<
    { stage: 'viewer' } | { stage: 'render'; source: Blob } | null
  >(null);
  const [reloadRequest, setReloadRequest] = useState(0);
  // A page jump belongs to the selection it was asked under: a new selection or open request drops it.
  const [goTo, setGoTo] = useState<{
    documentId: string;
    page: number;
    forSelection: string | null;
    forRequest: number | undefined;
  } | null>(null);

  const { content, forget } = useDocumentContent(shownDocument, documents, onLoadError);

  useEffect(() => {
    if (
      shownDocument &&
      content?.status === 'loaded' &&
      (rendered?.source !== content.blob || rendered.documentId !== shownDocument.id)
    ) {
      const source = content.blob;
      const blob = rendered?.blob === source ? source.slice(0, source.size, source.type) : source;
      setRendered({ documentId: shownDocument.id, source, blob });
    }
  }, [shownDocument, content, rendered]);

  const renderedDocument: CitationDocument | undefined = documents.find(
    ({ id }) => id === rendered?.documentId
  );
  const mountsRenderer = rendered !== null && renderedDocument?.format.kind === 'pdf';
  if (!mountsRenderer && viewerLoaded) setViewerLoaded(false);
  const renderedCitations = useMemo(
    () => citations.filter((citation) => citation.documentId === renderedDocument?.id),
    [citations, renderedDocument]
  );
  const selected = renderedCitations.find(({ id }) => id === selectedCitationId) ?? null;

  const page = states.get(documentId)?.page ?? 1;
  const count = pageCounts.get(documentId) ?? 0;
  const setPage = (id: string, next: number) =>
    setStates((last) =>
      last.get(id)?.page === next ? last : new Map(last).set(id, { ...last.get(id), page: next })
    );
  const goToPage = (next: number) => {
    setPage(documentId, next);
    setGoTo({ documentId, page: next, forSelection: selectedCitationId, forRequest: openRequest });
  };

  const pickDocument = (id: string) =>
    setShown({
      forSelection: selectedCitationId,
      forRequest: openRequest,
      documentId: id,
      picked: true,
    });
  const citationCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { documentId: cited } of citations) counts.set(cited, (counts.get(cited) ?? 0) + 1);
    return counts;
  }, [citations]);
  const stepTotal = selectedSource?.citationIds.length ?? 0;
  const stepIndex =
    selectedSource && selectedCitationId !== null
      ? selectedSource.citationIds.indexOf(selectedCitationId)
      : -1;
  const previousCitationId = stepIndex > 0 ? selectedSource?.citationIds[stepIndex - 1] : undefined;
  const nextCitationId = stepIndex >= 0 ? selectedSource?.citationIds[stepIndex + 1] : undefined;
  const sourceLabel = selectedSource?.label;
  const hasSourceLabel =
    sourceLabel !== undefined &&
    sourceLabel !== null &&
    sourceLabel !== false &&
    sourceLabel !== '';
  const showsStepper = onCitationStep !== undefined && stepTotal > 1 && stepIndex >= 0;

  const drawFailed =
    renderFailure?.stage === 'render' &&
    content?.status === 'loaded' &&
    renderFailure.source === content.blob;
  const failed = content?.status === 'failed' || renderFailure?.stage === 'viewer' || drawFailed;

  const reload = () => {
    setRenderFailure(null);
    // Bytes that failed to draw may be cut short, so they are fetched again.
    forget(drawFailed);
    setReloadRequest((request) => request + 1);
  };

  // Covered only until the element has the bytes: it shows its own loading, and a password form must stay reachable.
  const showsShown =
    viewerLoaded &&
    content?.status === 'loaded' &&
    rendered?.documentId === documentId &&
    rendered.source === content.blob;
  const overlay = overlayOf({
    shownDocument,
    failed,
    showsShown,
    labels,
    onReload: reload,
    onAddDocument,
    testId,
  });

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-background" data-testid={testId}>
      <div className={BAR_CLASS}>
        {onBack && (
          <Button
            variant="ghost"
            className={TOOL_CLASS}
            aria-label={labels.back}
            title={labels.back}
            onClick={onBack}
            data-testid={`${testId}-back`}
          >
            <ChevronLeft aria-hidden />
          </Button>
        )}
        {shownDocument && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="h-7 min-w-0 shrink gap-1.5 px-1.5 text-sm font-medium text-foreground [&_svg]:size-3.5"
                aria-label={`${labels.document}: ${shownDocument.name}`}
                data-testid={`${testId}-document-picker`}
              >
                <FormatBadge>{labels.formatBadge(shownDocument.format)}</FormatBadge>
                <span className="min-w-0 truncate">{shownDocument.name}</span>
                <ChevronDown aria-hidden className="shrink-0 text-foreground-de-emp" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72 future:bg-surface-overlay">
              <DropdownMenuLabel className="text-xs font-normal text-foreground-de-emp">
                {labels.documents}
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup value={documentId} onValueChange={pickDocument}>
                {documents.map((document) => (
                  // The first span is apollo-wind's radio dot; a check mark in brand blue replaces it.
                  <DropdownMenuRadioItem
                    key={document.id}
                    value={document.id}
                    className="items-start gap-2 py-1.5 pl-2 [&>span:first-child]:hidden"
                    data-testid={`${testId}-document-option`}
                  >
                    <Check
                      aria-hidden
                      className={`mt-0.5 size-4 shrink-0 text-primary ${document.id === documentId ? '' : 'invisible'}`}
                      data-testid={`${testId}-document-check`}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm text-foreground">{document.name}</span>
                      <span className="text-xs text-foreground-de-emp">
                        {labels.documentSummary(
                          pageCounts.get(document.id),
                          citationCounts.get(document.id) ?? 0
                        )}
                      </span>
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              {onAddDocument && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={onAddDocument} data-testid={`${testId}-add-document`}>
                    {labels.addDocument}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <div className="ml-auto flex shrink-0 items-center">
          {count > 0 && (
            // biome-ignore lint/a11y/useSemanticElements: it groups buttons, not form controls; a <fieldset> adds form semantics and its own box.
            <div
              className="flex shrink-0 items-center"
              role="group"
              aria-label={labels.documentTools}
            >
              <Button
                variant="ghost"
                className={TOOL_CLASS}
                aria-label={labels.previousPage}
                title={labels.previousPage}
                aria-disabled={page <= 1}
                onClick={page <= 1 ? undefined : () => goToPage(page - 1)}
                data-testid={`${testId}-previous-page`}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <span
                className="whitespace-nowrap px-1 text-xs text-foreground-de-emp"
                data-testid={`${testId}-page-label`}
              >
                {labels.pageOfTotal(page, count)}
              </span>
              <Button
                variant="ghost"
                className={TOOL_CLASS}
                aria-label={labels.nextPage}
                title={labels.nextPage}
                aria-disabled={page >= count}
                onClick={page >= count ? undefined : () => goToPage(page + 1)}
                data-testid={`${testId}-next-page`}
              >
                <ChevronRight aria-hidden />
              </Button>
            </div>
          )}
          {onOpenDocument && shownDocument && (
            <Button
              variant="ghost"
              className={TOOL_CLASS}
              aria-label={labels.openDocument}
              title={labels.openDocument}
              onClick={() => onOpenDocument(shownDocument.id)}
              data-testid={`${testId}-open-document`}
            >
              <SquareArrowUpRight aria-hidden />
            </Button>
          )}
          {onClose && (
            <Button
              variant="ghost"
              className={TOOL_CLASS}
              aria-label={labels.close}
              title={labels.close}
              onClick={onClose}
              data-testid={`${testId}-close`}
            >
              <X aria-hidden />
            </Button>
          )}
        </div>
      </div>
      {selectedSource && (hasSourceLabel || showsStepper) && (
        <div
          className={`${BAR_CLASS} text-xs text-foreground-de-emp`}
          data-testid={`${testId}-cited-by`}
        >
          {hasSourceLabel && (
            <>
              <Quote
                aria-hidden
                className="size-2.5 shrink-0 text-warning-icon"
                data-testid={`${testId}-source-icon`}
              />
              <span className="min-w-0 truncate" data-testid={`${testId}-source-label`}>
                {labels.citedBy} <span className="font-medium text-foreground">{sourceLabel}</span>
              </span>
            </>
          )}
          {onCitationStep && showsStepper && (
            // biome-ignore lint/a11y/useSemanticElements: as above.
            <div
              className="ml-auto flex shrink-0 items-center"
              role="group"
              aria-label={labels.citationTools}
            >
              <Button
                variant="ghost"
                className={TOOL_CLASS}
                aria-label={labels.previousCitation}
                title={labels.previousCitation}
                aria-disabled={previousCitationId === undefined}
                onClick={
                  previousCitationId === undefined
                    ? undefined
                    : () => onCitationStep(previousCitationId)
                }
                data-testid={`${testId}-previous-citation`}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <span className="whitespace-nowrap px-1" data-testid={`${testId}-citation-label`}>
                {labels.citationOfTotal(stepIndex + 1, stepTotal)}
              </span>
              <Button
                variant="ghost"
                className={TOOL_CLASS}
                aria-label={labels.nextCitation}
                title={labels.nextCitation}
                aria-disabled={nextCitationId === undefined}
                onClick={
                  nextCitationId === undefined ? undefined : () => onCitationStep(nextCitationId)
                }
                data-testid={`${testId}-next-citation`}
              >
                <ChevronRight aria-hidden />
              </Button>
            </div>
          )}
          {onCitationClear && (
            <Button
              variant="ghost"
              className={`${TOOL_CLASS} ${showsStepper ? '' : 'ml-auto'}`}
              aria-label={labels.clearCitation}
              title={labels.clearCitation}
              onClick={onCitationClear}
              data-testid={`${testId}-clear-citation`}
            >
              <X aria-hidden />
            </Button>
          )}
        </div>
      )}
      <div className="relative flex min-h-0 flex-1 flex-col">
        {mountsRenderer && renderedDocument?.format.kind === 'pdf' && (
          <CitationRenderer
            content={rendered.blob}
            format={renderedDocument.format}
            citations={renderedCitations}
            selected={selected}
            active={showsShown}
            revealRequest={openRequest}
            onCitationSelect={onCitationSelect}
            openAtPage={
              userPicked || selected === null
                ? (states.get(rendered.documentId)?.page ?? null)
                : null
            }
            goTo={
              goTo?.documentId === rendered.documentId &&
              goTo.forSelection === selectedCitationId &&
              goTo.forRequest === openRequest
                ? goTo
                : null
            }
            reloadRequest={reloadRequest}
            loadViewer={loadViewer}
            onViewerLoaded={() => {
              setViewerLoaded(true);
              setRenderFailure((last) => (last?.stage === 'viewer' ? null : last));
            }}
            theme={theme}
            language={language}
            onPageCountChange={(total) => {
              setPageCounts((last) => new Map(last).set(rendered.documentId, total));
              setStates((last) => {
                const state = last.get(rendered.documentId);
                if (!state || state.page <= total) return last;
                return new Map(last).set(rendered.documentId, {
                  ...state,
                  page: Math.max(1, total),
                });
              });
            }}
            onCurrentPageChange={(current) => setPage(rendered.documentId, current)}
            onError={(stage, error) => {
              setRenderFailure(stage === 'viewer' ? { stage } : { stage, source: rendered.source });
              onLoadError?.(stage, error);
            }}
          />
        )}
        {overlay && (
          <div className="absolute inset-0 flex items-center justify-center bg-background">
            {overlay}
          </div>
        )}
      </div>
    </div>
  );
};
