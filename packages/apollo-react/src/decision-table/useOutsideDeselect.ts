import { useEffect } from 'react';
import { activeElementOf } from './gridEvents';
import { renderedParentOf } from './renderedTree';
import type { SentenceSelection } from './sentenceTypes';

/** Menus, popovers, editors and confirmations portal out of the view, so a press in one is not a press outside it. */
const LAYER_SELECTOR =
  'dialog, [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]';

const DRAFT_FIELD = 'input, textarea, [contenteditable]:not([contenteditable="false"])';

/** What the view renders inside, across shadow roots and slots: a dialog that holds the view is not a layer over it. */
const holdersOf = (view: Node): Set<Node> => {
  const holders = new Set<Node>();
  for (let at = renderedParentOf(view); at; at = renderedParentOf(at)) holders.add(at);
  return holders;
};

/** Put this attribute on a host control that acts on the selection, such as a reveal button, so a press on it keeps the selection. */
export const KEEP_RULE_SELECTION_ATTRIBUTE = 'data-keep-rule-selection';

/** A press on the view's own scrollbar scrolls it and is not a press outside; client coordinates, since `offsetX` is relative to the retargeted shadow host. A right-to-left page can put the scrollbar at the left, inside `clientLeft`. */
const onScrollbar = (view: HTMLElement, target: Element, event: PointerEvent): boolean => {
  if (target !== view || view.clientWidth === 0) return false;
  const box = view.getBoundingClientRect();
  const left = event.clientX - box.left;
  return (
    left < view.clientLeft ||
    left - view.clientLeft >= view.clientWidth ||
    event.clientY - box.top - view.clientTop >= view.clientHeight
  );
};

interface OutsideDeselectOptions {
  /** The view's own element, which holds its `[data-decision-card]` column. */
  container: () => HTMLElement | null;
  /** Inside a graph card, whose heading belongs to the same decision. */
  inCard: boolean;
  selected: SentenceSelection | null;
  onSelect: ((selection: SentenceSelection | null) => void) | undefined;
}

/** Clears the selection on a press outside the decision's card: the view's own bordered column, or the graph card that holds the view. */
export const useOutsideDeselect = ({
  container,
  inCard,
  selected,
  onSelect,
}: OutsideDeselectOptions): void => {
  const holding = selected !== null && onSelect !== undefined;
  useEffect(() => {
    if (!holding) return;
    const onPointerDown = (event: PointerEvent) => {
      const view = container();
      // A document listener sees a shadow host as the target of a press inside its shadow root, so read the path.
      const path = event.composedPath();
      const target = path[0];
      // In an iframe the view's nodes come from that frame's own `Element` and `HTMLElement`.
      const frame = view?.ownerDocument.defaultView ?? window;
      if (!view || !(target instanceof frame.Element)) return;
      const decision =
        (inCard
          ? view.parentElement?.closest('[data-decision-id]')
          : view.querySelector(':scope > [data-decision-card]')) ?? view;
      if (path.includes(decision) || onScrollbar(view, target, event)) return;
      const holders = holdersOf(view);
      const keeps = (node: EventTarget) =>
        node instanceof frame.Element &&
        (node.matches(`[${KEEP_RULE_SELECTION_ATTRIBUTE}]`) ||
          (!holders.has(node) && node.matches(LAYER_SELECTOR)));
      if (path.some(keeps)) return;
      // Focus moves only after pointerdown, so a field's draft commits on this blur before the deselect unmounts it.
      const focused = activeElementOf(view);
      if (
        focused instanceof frame.HTMLElement &&
        focused.matches(DRAFT_FIELD) &&
        decision.contains(focused)
      ) {
        focused.blur();
      }
      onSelect?.(null);
    };
    const ownDocument = container()?.ownerDocument ?? document;
    ownDocument.addEventListener('pointerdown', onPointerDown);
    return () => ownDocument.removeEventListener('pointerdown', onPointerDown);
  }, [holding, container, inCard, onSelect]);
};
