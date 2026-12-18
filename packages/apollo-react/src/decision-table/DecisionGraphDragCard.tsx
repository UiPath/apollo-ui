import { DragOverlay, useDraggable, useDroppable } from '@dnd-kit/core';
import { GripVertical } from 'lucide-react';
import type React from 'react';
import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createDropStore, type DropStore } from './decisionGraphDrop';
import {
  GRAPH_DRAG_GRIP_CLASS,
  GRAPH_DRAG_HANDLE_CLASS,
  GRAPH_DRAG_PATH_CLASS,
  GRAPH_DRAG_PREVIEW_CLASS,
  GRAPH_DRAG_WRAPPER_CLASS,
  GRAPH_DROP_LINE_AFTER_CLASS,
  GRAPH_DROP_LINE_BEFORE_CLASS,
  GRAPH_DROP_NEST_CHIP_CLASS,
  GRAPH_DROP_REFUSED_CHIP_CLASS,
  PREVIEW_MAX_HEIGHT_PX,
  PREVIEW_OPACITY,
} from './decisionGraphStyles';
import type { DecisionGraphDragLabels } from './useDecisionGraphStrings';

/** A drag's state, created once for the view. */
export const useDropStore = (): DropStore => useState(createDropStore)[0];

export interface DecisionGraphDragCardProps {
  store: DropStore;
  decisionId: string;
  name: string;
  /** The decision's position as numbers, e.g. "1.2". */
  path: string;
  labels: DecisionGraphDragLabels;
  dataTestId: string;
  /** The card, created by the view so that it does not render again when a drag changes this wrapper. */
  children: React.ReactNode;
}

/** A card's drag handle and drop zone; it renders again as a drag moves, its card does not. */
export const DecisionGraphDragCard = ({
  store,
  decisionId,
  name,
  path,
  labels,
  dataTestId,
  children,
}: DecisionGraphDragCardProps): React.ReactElement => {
  const visual = useSyncExternalStore(
    store.subscribe,
    () => store.visualOf(decisionId),
    () => 'none'
  );
  const chipName = useSyncExternalStore(
    store.subscribe,
    () => store.chipNameOf(decisionId),
    () => ''
  );
  const { setNodeRef: setDropRef } = useDroppable({ id: decisionId });
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    setActivatorNodeRef,
  } = useDraggable({ id: decisionId });
  const wrapperRef = useCallback(
    (element: HTMLElement | null) => {
      setDropRef(element);
      setDragRef(element);
    },
    [setDropRef, setDragRef]
  );
  const dragLabel = labels.dragHandle(name);
  return (
    <div
      ref={wrapperRef}
      className={GRAPH_DRAG_WRAPPER_CLASS}
      data-drop={visual === 'none' ? undefined : visual}
      data-graph-drag
      data-testid={`${dataTestId}-drag-${decisionId}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        className={GRAPH_DRAG_HANDLE_CLASS}
        title={dragLabel}
        aria-label={dragLabel}
        data-graph-drag-handle
        data-testid={`${dataTestId}-drag-handle-${decisionId}`}
      >
        <span className={GRAPH_DRAG_PATH_CLASS}>{path}</span>
        <span className={GRAPH_DRAG_GRIP_CLASS}>
          <GripVertical aria-hidden className="size-3" />
        </span>
      </button>
      {visual === 'before' && <span aria-hidden className={GRAPH_DROP_LINE_BEFORE_CLASS} />}
      {children}
      {visual === 'after' && <span aria-hidden className={GRAPH_DROP_LINE_AFTER_CLASS} />}
      {visual === 'nest' && (
        <span className={GRAPH_DROP_NEST_CHIP_CLASS}>{labels.dragWillUse(name, chipName)}</span>
      )}
      {visual === 'refused' && (
        <span className={GRAPH_DROP_REFUSED_CHIP_CLASS}>{labels.dragLoop(chipName)}</span>
      )}
    </div>
  );
};

const ATTRIBUTES_TO_DROP = [
  'id',
  'data-testid',
  'tabindex',
  'aria-controls',
  'aria-describedby',
  'aria-labelledby',
];

/** A copy of a card for the preview, without the attributes that would repeat an id or a test id on the page. */
const previewOf = (card: HTMLElement): HTMLElement => {
  const copy = card.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    for (const attribute of ATTRIBUTES_TO_DROP) element.removeAttribute(attribute);
  }
  return copy;
};

export interface DecisionGraphDragGhostProps {
  store: DropStore;
  cardOf: (decisionId: string) => HTMLElement | undefined;
}

/** A DOM copy of the dragged card, made once at the drag start, so neither the card nor the view renders for it. */
const DecisionGraphDragPreview = ({
  store,
  cardOf,
}: DecisionGraphDragGhostProps): React.ReactElement | null => {
  const draggedId = useSyncExternalStore(store.subscribe, store.draggedIdOf, () => '');
  const containerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const container = containerRef.current;
    const card = draggedId === '' ? undefined : cardOf(draggedId);
    if (!container || !card) return;
    container.replaceChildren(previewOf(card));
    container.toggleAttribute('data-cut', container.scrollHeight > PREVIEW_MAX_HEIGHT_PX);
    return () => container.replaceChildren();
  }, [draggedId, cardOf]);
  if (draggedId === '') return null;
  return (
    <div
      ref={containerRef}
      aria-hidden
      inert
      className={GRAPH_DRAG_PREVIEW_CLASS}
      style={{ opacity: PREVIEW_OPACITY, maxHeight: PREVIEW_MAX_HEIGHT_PX }}
      data-graph-drag-preview
    />
  );
};

/** The preview that follows the pointer; the overlay takes its size and grab offset from the dragged wrapper. */
export const DecisionGraphDragGhost = ({
  store,
  cardOf,
}: DecisionGraphDragGhostProps): React.ReactElement => (
  <DragOverlay dropAnimation={null} style={{ height: 'auto' }}>
    <DecisionGraphDragPreview store={store} cardOf={cardOf} />
  </DragOverlay>
);
