import { DU_DOCUMENT_VIEWER_ELEMENT } from '../duDocumentViewerElement';

/** Loads the real DU document viewer, as a host's `loadViewer` would. */
export const loadStoryDocumentViewer = async () => {
  await import('./duDocumentViewerEntry');
  await customElements.whenDefined(DU_DOCUMENT_VIEWER_ELEMENT);
};
