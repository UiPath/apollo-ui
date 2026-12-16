import { useMemo } from 'react';
import { useSafeLingui } from '../i18n/useSafeLingui';
import type { DocumentCitationsViewerLabels } from './DocumentCitationsViewer.types';

/** The citations viewer's own strings in the active locale. */
export const useDocumentCitationsLabels = (): DocumentCitationsViewerLabels => {
  const { _ } = useSafeLingui();
  return useMemo(
    (): DocumentCitationsViewerLabels => ({
      document: _({ id: 'document-citations.document', message: 'Cited document' }),
      documents: _({ id: 'document-citations.documents', message: 'Source documents' }),
      formatBadge: (format) => {
        switch (format.kind) {
          case 'pdf':
            return _({ id: 'document-citations.format_pdf', message: 'PDF' });
        }
      },
      documentSummary: (pages, citations) =>
        pages === undefined
          ? _({
              id: 'document-citations.document_citations',
              message: '{citations, plural, one {# citation} other {# citations}}',
              values: { citations },
            })
          : _({
              id: 'document-citations.document_pages_citations',
              message:
                '{pages, plural, one {# page} other {# pages}} · {citations, plural, one {# citation} other {# citations}}',
              values: { pages, citations },
            }),
      documentTools: _({ id: 'document-citations.document_tools', message: 'Document tools' }),
      back: _({ id: 'document-citations.back', message: 'Back' }),
      openDocument: _({ id: 'document-citations.open_document', message: 'Open document' }),
      addDocument: _({ id: 'document-citations.add_document', message: 'Add document…' }),
      clearCitation: _({
        id: 'document-citations.clear_citation',
        message: 'Stop showing this citation',
      }),
      previousPage: _({ id: 'document-citations.previous_page', message: 'Previous page' }),
      nextPage: _({ id: 'document-citations.next_page', message: 'Next page' }),
      pageOfTotal: (page, total) =>
        _({
          id: 'document-citations.page_of_total',
          message: 'Page {page} of {total}',
          values: { page, total },
        }),
      citedBy: _({ id: 'document-citations.cited_by', message: 'Cited by' }),
      citationTools: _({ id: 'document-citations.citation_tools', message: 'Citation tools' }),
      previousCitation: _({
        id: 'document-citations.previous_citation',
        message: 'Previous citation',
      }),
      nextCitation: _({ id: 'document-citations.next_citation', message: 'Next citation' }),
      citationOfTotal: (index, total) =>
        _({
          id: 'document-citations.citation_of_total',
          message: '{index} of {total}',
          values: { index, total },
        }),
      close: _({ id: 'document-citations.close', message: 'Close' }),
      loading: _({ id: 'document-citations.loading', message: 'Loading document' }),
      loadFailed: _({
        id: 'document-citations.load_failed',
        message: "Couldn't load the document",
      }),
      reload: _({ id: 'document-citations.reload', message: 'Reload' }),
      unsupportedFormat: _({
        id: 'document-citations.unsupported_format',
        message: "This document type can't be shown",
      }),
      noDocuments: _({ id: 'document-citations.no_documents', message: 'No document is cited' }),
    }),
    [_]
  );
};
