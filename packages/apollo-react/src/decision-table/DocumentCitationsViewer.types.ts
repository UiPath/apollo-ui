import type { ReactNode } from 'react';

/** A rectangle on a page, from the page's top-left corner, on its document's `scale`. */
export interface CitationRegion {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** How a document is drawn, with what its citations' anchors are measured on. Each kind has its own renderer. */
export type CitationDocumentFormat = { kind: 'pdf'; scale: number };

/**
 * Where a citation is in its document. A `page` anchor, or one with no regions, cites the whole page: selecting it
 * scrolls to the page and marks nothing.
 */
export type CitationAnchor =
  | { kind: 'page'; page: number }
  | { kind: 'pageRegions'; page: number; regions: readonly CitationRegion[] };

export interface CitationDocument {
  id: string;
  name: string;
  format: CitationDocumentFormat;
  /** Names the bytes `load` returns: a document that keeps its id but gets a new key is loaded again. */
  contentKey: string;
  /** The document's bytes. Called again when the user reloads after a failure. */
  load: () => Promise<Blob>;
}

export interface Citation {
  id: string;
  /** One of the viewer's `documents`. */
  documentId: string;
  anchor: CitationAnchor;
}

/** The themes the DU document viewer draws in. */
export type DocumentCitationsViewerTheme =
  | 'light'
  | 'dark'
  | 'light-hc'
  | 'dark-hc'
  | 'future-light'
  | 'future-dark';

/** What cites the selected citation, such as a rule, and every citation it holds, in its order. */
export interface CitationSource {
  /** Shown after "Cited by". Absent or empty, the bar shows only the stepper, and hides with one citation. */
  label?: ReactNode;
  citationIds: readonly string[];
}

export interface DocumentCitationsViewerLabels {
  document: string;
  /** The heading of the document picker's list. */
  documents: string;
  /** The short name of a format, shown before the document's name. */
  formatBadge: (format: CitationDocumentFormat) => string;
  /** A document's line under its name in the picker; `pages` is unknown until the document is drawn. */
  documentSummary: (pages: number | undefined, citations: number) => string;
  documentTools: string;
  back: string;
  openDocument: string;
  addDocument: string;
  clearCitation: string;
  previousPage: string;
  nextPage: string;
  pageOfTotal: (page: number, total: number) => string;
  /** Before the source's label, as in "Cited by". */
  citedBy: string;
  citationTools: string;
  previousCitation: string;
  nextCitation: string;
  citationOfTotal: (index: number, total: number) => string;
  close: string;
  loading: string;
  loadFailed: string;
  reload: string;
  unsupportedFormat: string;
  /** Shown when there is no document to show. */
  noDocuments: string;
}

export interface DocumentCitationsViewerProps {
  documents: readonly CitationDocument[];
  /** Every citation of every document. The viewer highlights all citations of the shown document. */
  citations: readonly Citation[];
  /** Highlighted apart from the others and brought into view; its document is shown when it changes. */
  selectedCitationId: string | null;
  /** Each new value shows the selected citation's document again, over a document the user picked. */
  openRequest?: number;
  /** Absent, the highlights cannot be picked. */
  onCitationSelect?: (citationId: string) => void;
  /** What cites the selected citation, shown above the document. With more than one citation the viewer steps through them. */
  selectedSource?: CitationSource;
  /** A step to another citation of `selectedSource`. Absent, the viewer shows no stepper. */
  onCitationStep?: (citationId: string) => void;
  /**
   * Defines `DU_DOCUMENT_VIEWER_ELEMENT`. Called on every mount, and again on Reload after it failed: resolve at once if
   * the element is defined, and retry after a failure.
   */
  loadViewer: () => Promise<void>;
  theme: DocumentCitationsViewerTheme;
  language: string;
  /** The close button at the end of the header. Absent, there is none, as where a tab hosts the viewer. */
  onClose?: () => void;
  /** The back button before the document picker, for a viewer that covers what opened it. */
  onBack?: () => void;
  /** The button that clears the selected citation, at the end of the "Cited by" bar. */
  onCitationClear?: () => void;
  /** The button that opens the shown document elsewhere, such as in the app that holds it. */
  onOpenDocument?: (documentId: string) => void;
  /** The add action at the end of the document picker and in the empty state. */
  onAddDocument?: () => void;
  /** A document read, the viewer's scripts or a document's drawing failed; the viewer shows its own error and Reload. */
  onLoadError?: (stage: 'document' | 'viewer' | 'render', error: unknown) => void;
  'data-testid'?: string;
}
