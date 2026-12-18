import type React from 'react';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { isRendered, scrollRootsOf } from './renderedTree';
import { addConditionOf, cardOf, cellOf, valueChipOf } from './sentenceTargets';
import type { SentenceValueId } from './sentenceTypes';
import type { RuleWindow } from './useRuleWindow';

/** What the editor hangs from, found in the scroll container. */
export type EditorAnchor = (section: HTMLElement) => HTMLElement | undefined;

export interface EditorPlacementParams {
  container: RuleWindow['container'];
  anchor: EditorAnchor;
}

/** Where the editor overlay sits in the viewport. */
export interface EditorPlacement {
  top: number;
  left: number;
}

export interface EditorPlacementResult<Element extends HTMLElement = HTMLDialogElement> {
  overlayRef: React.RefObject<Element | null>;
  /** Null until the empty overlay is measured, so the editor mounts and takes focus already placed. */
  placement: EditorPlacement | null;
  /** Whether the anchor is no longer rendered: its view hidden, detached or gone. */
  hidden: boolean;
}

/** What the editor of a value hangs from: its chip, else its cell's first chip, else its rule's add-condition button. */
export const valueAnchor =
  (target: SentenceValueId): EditorAnchor =>
  (section) => {
    const card = cardOf(section, target.rowId);
    return (
      card &&
      (valueChipOf(card, target) ?? cellOf(card, target.columnId) ?? addConditionOf(card) ?? card)
    );
  };

/** The overlay's size and top margin at the window's origin, so they never depend on where it was placed. */
const unplacedSizeOf = (overlay: HTMLElement) => {
  const { top, left } = overlay.style;
  overlay.style.top = '0px';
  overlay.style.left = '0px';
  const size = {
    width: overlay.offsetWidth,
    height: overlay.offsetHeight,
    margin: Number.parseFloat(getComputedStyle(overlay).marginTop) || 0,
  };
  overlay.style.top = top;
  overlay.style.left = left;
  return size;
};

/** Under the anchor, or above it when only that fits the window, else at the window's bottom, its margin counted; kept inside the container's width and the window. */
const placementOf = (
  section: HTMLElement | null,
  element: HTMLElement | null | undefined,
  overlay: HTMLElement
): EditorPlacement => {
  if (!section || !element) return { top: 0, left: 0 };
  const frame = section.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  const { innerWidth, innerHeight } = window;
  const { width, height: overlayHeight, margin } = unplacedSizeOf(overlay);
  const height = overlayHeight + margin;
  const top =
    box.bottom + height <= innerHeight
      ? box.bottom
      : box.top - height >= 0
        ? box.top - height - margin
        : Math.max(0, innerHeight - height);
  const left = Math.min(box.left, frame.left + section.clientWidth - width, innerWidth - width);
  return { top, left: Math.max(0, left) };
};

const samePlacement = (left: EditorPlacement | null, right: EditorPlacement): boolean =>
  left?.top === right.top && left?.left === right.left;

/** Places the editor overlay at its anchor, and finds whether the anchor is rendered, after every render, and again when the container, the overlay or the window resizes, anything around the container scrolls, or a web font loads. */
export const useEditorPlacement = <Element extends HTMLElement = HTMLDialogElement>({
  container,
  anchor,
}: EditorPlacementParams): EditorPlacementResult<Element> => {
  const overlayRef = useRef<Element | null>(null);
  const [placement, setPlacement] = useState<EditorPlacement | null>(null);
  const [hidden, setHidden] = useState(false);
  const anchorRef = useRef(anchor);
  anchorRef.current = anchor;
  const place = useCallback(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const section = container();
    const element = section && anchorRef.current(section);
    const next = placementOf(section, element, overlay);
    setPlacement((current) => (samePlacement(current, next) ? current : next));
    if (section) setHidden(!element || !isRendered(element));
  }, [container]);

  useLayoutEffect(() => place());

  useLayoutEffect(() => {
    const section = container();
    const overlay = overlayRef.current;
    const resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
    if (section) resizes?.observe(section);
    if (overlay) resizes?.observe(overlay);
    let frame = 0;
    const placeNextFrame = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    const scrollRoots = scrollRootsOf(section ?? document);
    for (const root of scrollRoots) root.addEventListener('scroll', placeNextFrame, true);
    window.addEventListener('resize', placeNextFrame);
    const fonts = document.fonts;
    fonts?.addEventListener('loadingdone', placeNextFrame);
    return () => {
      resizes?.disconnect();
      for (const root of scrollRoots) root.removeEventListener('scroll', placeNextFrame, true);
      window.removeEventListener('resize', placeNextFrame);
      fonts?.removeEventListener('loadingdone', placeNextFrame);
      cancelAnimationFrame(frame);
    };
  }, [container, place]);

  return { overlayRef, placement, hidden };
};
