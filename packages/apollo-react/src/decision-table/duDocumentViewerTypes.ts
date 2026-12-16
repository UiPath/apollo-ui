// Types only: the host loads the viewer. Keep this file out of the public exports, so a host without the DU
// package still type-checks.
import type { IPersistentDocumentViewerWcElement } from '@uipath/du-document-viewer-wc';
import type { ResultsContentReference } from '@uipath/uipath-typescript/document-understanding';

export type DuDocumentViewerElement = IPersistentDocumentViewerWcElement;

/** A highlight: page index from 0, boxes as `[top, left, width, height]` on `referenceScale`. */
export type DuContentReference = ResultsContentReference;
