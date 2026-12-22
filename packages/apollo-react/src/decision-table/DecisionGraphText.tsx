import {
  type Announcements,
  closestCenter,
  type CollisionDetection,
  DndContext,
  type DragMoveEvent,
  type DragStartEvent,
  KeyboardCode,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  type UniqueIdentifier,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { Coordinates } from '@dnd-kit/utilities';
import { Button, cn } from '@uipath/apollo-wind';
import { Plus } from 'lucide-react';
import type React from 'react';
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  DecisionGraphDragCard,
  DecisionGraphDragGhost,
  useDropStore,
} from './DecisionGraphDragCard';
import {
  DecisionGraphCard,
  type DecisionGraphCardProps,
  DecisionGraphReference,
} from './DecisionGraphCard';
import {
  DecisionGraphMinimapSlot,
  type DecisionGraphMinimapSlotProps,
} from './DecisionGraphMinimapSlot';
import { type DecisionTextProps, DecisionTextView, policyTitleOf } from './DecisionText';
import { HitPolicyChip, showsPolicy } from './DecisionTextHeader';
import type { DecisionGraphMode } from './decisionGraphActionTypes';
import {
  type DropPlace,
  type DropState,
  dropMoveOf,
  pathOf,
  pointerYOf,
  refusesDrop,
  requirementsOf,
  zoneOf,
} from './decisionGraphDrop';
import {
  childPositionsOf,
  type DecisionGraphPosition,
  decisionsOf,
  topPositionsOf,
  usersOf,
} from './decisionGraphPositions';
import {
  GRAPH_BRANCH_CLASS,
  GRAPH_COLUMN_CLASS,
  GRAPH_EMPTY_CLASS,
  GRAPH_FRAME_CLASS,
  GRAPH_MINIMAP_GAP_PX,
  GRAPH_NEST_CLASS,
  GRAPH_OUTPUT_HUE_CLASS,
  GRAPH_SCROLLER_CLASS,
  GRAPH_COLUMN_DRAG_INSET,
  graphColumnInsetOf,
} from './decisionGraphStyles';
import type {
  DecisionGraphBodyContext,
  DecisionGraphCitations,
  DecisionGraphDecisionNode,
  DecisionGraphExpansion,
  DecisionGraphNode,
  DecisionGraphRevealRequest,
  DecisionGraphTarget,
} from './decisionGraphTypes';
import { isComposing, isRedoKey, isUndoKey } from './gridEvents';
import { policyHeaderOf } from './hitPolicyMenu';
import { revealIn } from './revealIn';
import { markSeverity } from './sentenceMarks';
import { SENTENCE_MIN_RULE_HEIGHT_PX } from './sentenceRuleHeights';
import { ADD_RULE_LINK_CLASS } from './sentenceStyles';
import { cellOf } from './sentenceTargets';
import { useDecisionGraphActions } from './useDecisionGraphActions';
import { useDecisionGraphLabels } from './useDecisionGraphStrings';
import { useDecisionTextLabels } from './useDecisionTextStrings';
import type { UndoChanges } from './UndoChangesButton';
import { useTextAnnouncements } from './useTextAnnouncements';

const NO_CITATIONS: DecisionGraphCitations = { kind: 'none' };

/** An open decision's body: its table, shown as a `DecisionText` in the graph's scroll container with its links revealing decisions in the graph, or the host's own content for logic that is not a table. */
export type DecisionGraphBody<Op, Policy, Total, Type, TextRefusal> =
  | {
      kind: 'table';
      text: Omit<
        DecisionTextProps<Op, Policy, Total, Type, TextRefusal>,
        'scroll' | 'onOpenDecision' | 'name'
      >;
    }
  | { kind: 'other'; content: React.ReactNode };

export interface DecisionGraphTextProps<Refusal, Logic, Op, Policy, Total, Type, TextRefusal> {
  /** The decisions in reading order, each with the decisions it requires as children; one already drawn is a reference. */
  nodes: readonly DecisionGraphNode[];
  /** Read only with the host's selected decision; `select` also tells the host what the view brought into view; `edit` adds the host's actions on the decisions, each shown in the cards' menus and keys only when listed; the host clears a selection whose rule or cell an edit removed, using `liveSelection`. */
  mode: DecisionGraphMode<Refusal, Logic>;
  /** The body of an open decision, its table in any `DecisionText` mode; also called for a folded table card near the scrollport, whose heading takes the table's policy chip and a worse mark, while a card further away shows the node's. `context.revealDecision` takes a link to another decision in other content in place. */
  renderBody: (
    decisionId: string,
    context: DecisionGraphBodyContext
  ) => DecisionGraphBody<Op, Policy, Total, Type, TextRefusal>;
  /** Where each decision was read from, on its heading and opened by the host; none when omitted. */
  citations?: DecisionGraphCitations;
  /** The view folded this decision, unmounting its body: close what the host had open in it, such as its editor. */
  onFold?: (decisionId: string) => void;
  /** The open decisions as the host keeps them; without it the view keeps them, all folded at first except a lone decision, which starts open. */
  expansion?: DecisionGraphExpansion;
  /** Opens a decision on its own, from a double-click on its heading or Alt+Enter on its toggle; a reference opens the decision it repeats. */
  onOpenDecision?: (decisionId: string) => void;
  /** A table's rules as its body words them, which the minimap lists and searches by outputs and conditions; read only while it is open, and without it the minimap lists decisions alone. */
  rules?: DecisionGraphMinimapSlotProps['rules'];
  /** Opens the decision, scrolls its rule or cell into view, flashes and focuses it; runs once per new `seq`, including the one given at mount. Selection stays with the host's body mode, so pass the selected rule or cell to have it kept mounted. */
  reveal?: DecisionGraphRevealRequest;
  /** Container testid; derived ids: `-scroller`, `-empty`, `-decision-{id}`, `-toggle-{id}`, `-hit-policy-{id}`, `-rule-count-{id}`, `-mark-{id}`, `-body-{id}`, `-reference-{id}`, `-reference-link-{id}`, `-menu-{id}`, `-reference-menu-{id}`, `-name-{id}-input`, `-add-decision`, `-delete-dialog`, `-links-dialog`, `-note-dialog`, `-live`, `-minimap` (and its `-trigger`, `-content`, `-search`, `-list`, `-row-decision-{id}`, `-row-rule-{id}-{rowId}`, `-row-reference-{id}`, `-no-match`). */
  dataTestId: string;
}

const NO_EXPANDED: ReadonlySet<string> = new Set();

/** Brought into view and told to the host, brought into view at the host's request, or opened and flashed where it stands. */
type RevealMode =
  | { kind: 'navigate'; focus: boolean; flash: boolean }
  | { kind: 'request' }
  | { kind: 'inPlace' };

/** A target, and for a rule the cell to show and focus in place of the whole rule. */
type PendingReveal = DecisionGraphTarget & { mode: RevealMode; columnId?: string };

const markTargetOf = ({ id, mark }: DecisionGraphDecisionNode): DecisionGraphTarget =>
  mark?.kind === 'rule'
    ? { kind: 'rule', decisionId: id, rowId: mark.rowId }
    : { kind: 'decision', decisionId: id };

const citationOf = (
  citations: DecisionGraphCitations,
  decisionId: string
): DecisionGraphCardProps['citations'] => {
  const cited = citations.kind === 'cited' ? (citations.decisions.get(decisionId) ?? []) : [];
  return citations.kind === 'cited' && cited.length > 0
    ? { citations: cited, onOpen: citations.onOpenCitation }
    : null;
};

const scrolls = (mode: RevealMode): boolean => mode.kind !== 'inPlace';

const focuses = (mode: RevealMode): boolean =>
  mode.kind === 'request' || (mode.kind === 'navigate' && mode.focus);

const flashes = (mode: RevealMode): boolean => mode.kind !== 'navigate' || mode.flash;

const prefersReducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const flash = (element: HTMLElement) => {
  if (prefersReducedMotion()) return;
  element.animate?.(
    [
      { boxShadow: '0 0 0 4px color-mix(in srgb, var(--color-primary) 40%, transparent)' },
      { boxShadow: '0 0 0 0 transparent' },
    ],
    { duration: 1400, easing: 'ease-out' }
  );
};

const DRAG_KEYS = {
  start: [KeyboardCode.Space],
  cancel: [KeyboardCode.Esc],
  end: [KeyboardCode.Space, KeyboardCode.Enter],
};

const NEAR_MARGIN = '100% 0px';

/** `current` with each crossing card's decision added while it is near the scrollport and dropped once it is not; the same set when none changed. */
const nearAfter = (
  current: ReadonlySet<string>,
  entries: readonly IntersectionObserverEntry[]
): ReadonlySet<string> => {
  let next: Set<string> | undefined;
  for (const { target, isIntersecting } of entries) {
    const decisionId = target instanceof HTMLElement ? target.dataset.decisionId : undefined;
    if (decisionId === undefined || (next ?? current).has(decisionId) === isIntersecting) continue;
    next ??= new Set(current);
    if (isIntersecting) next.add(decisionId);
    else next.delete(decisionId);
  }
  return next ?? current;
};

/** The height of a card's mounted body, or null while it shows a placeholder. */
const bodyHeightOf = (card: HTMLElement): number | null => {
  const body = card.querySelector<HTMLElement>(':scope > [data-graph-body]');
  if (!body || body.querySelector(':scope > [data-graph-placeholder]')) return null;
  return body.offsetHeight || null;
};

/** Each decision's rule count by id. */
const ruleCountsOf = (nodes: readonly DecisionGraphNode[]): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  const visit = (node: DecisionGraphNode) => {
    if (node.kind !== 'decision') return;
    if (node.logic.kind === 'table') counts.set(node.id, node.logic.ruleCount);
    for (const child of node.children) visit(child);
  };
  for (const node of nodes) visit(node);
  return counts;
};

/** A body's height per rule, averaged over the bodies measured. */
const perRuleHeightOf = (
  heights: ReadonlyMap<string, number>,
  ruleCounts: ReadonlyMap<string, number>
): number => {
  let height = 0;
  let rules = 0;
  for (const [decisionId, measured] of heights) {
    const count = ruleCounts.get(decisionId) ?? 0;
    if (count === 0) continue;
    height += measured;
    rules += count;
  }
  return rules === 0 ? SENTENCE_MIN_RULE_HEIGHT_PX : height / rules;
};

/** A decision graph as text: one folding card per decision in the order given, the decisions it requires nested under it. */
export const DecisionGraphText = <Refusal, Logic, Op, Policy, Total, Type, TextRefusal>({
  nodes,
  mode,
  renderBody,
  citations = NO_CITATIONS,
  expansion,
  onFold,
  onOpenDecision,
  rules,
  reveal: revealRequest,
  dataTestId,
}: DecisionGraphTextProps<
  Refusal,
  Logic,
  Op,
  Policy,
  Total,
  Type,
  TextRefusal
>): React.ReactElement => {
  const labels = useDecisionGraphLabels();
  const { selected } = mode;
  // Opening a card makes it active and folding clears it; a new host selection wins.
  const [activeCard, setActiveCard] = useState(selected);
  const [activeFrom, setActiveFrom] = useState(selected);
  if (activeFrom !== selected) {
    setActiveFrom(selected);
    setActiveCard(selected);
  }
  const textLabels = useDecisionTextLabels();
  const { announce, region } = useTextAnnouncements(textLabels, dataTestId);
  const idPrefix = useId();
  const [only, ...others] = decisionsOf(nodes);
  const lone = only && others.length === 0 ? only.id : null;
  const [ownExpanded, setOwnExpanded] = useState(
    (): ReadonlySet<string> => (lone === null ? NO_EXPANDED : new Set([lone]))
  );
  // A decision that becomes the only one opens once, as on mount; one the user folds stays folded.
  const [openedLone, setOpenedLone] = useState(lone);
  if (lone !== null && lone !== openedLone) {
    setOpenedLone(lone);
    setOwnExpanded((was) => new Set([...was, lone]));
  }
  const expanded = expansion?.expanded ?? ownExpanded;
  const users = useMemo(() => usersOf(nodes), [nodes]);
  const drawn = useMemo(() => new Set(decisionsOf(nodes).map(({ id }) => id)), [nodes]);
  const [scroller, setScroller] = useState<HTMLElement | null>(null);
  const [launcherEnd, setLauncherEnd] = useState(0);
  const cardsRef = useRef(new Map<string, HTMLElement>());
  const [pending, setPending] = useState<PendingReveal | null>(null);
  const [near, setNear] = useState<ReadonlySet<string> | null>(() =>
    typeof IntersectionObserver === 'undefined' ? null : NO_EXPANDED
  );
  const [revealed, setRevealed] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const heightsRef = useRef(new Map<string, number>());
  const observersRef = useRef<{
    near: IntersectionObserver;
    size: ResizeObserver | null;
  } | null>(null);
  const ruleCounts = useMemo(() => ruleCountsOf(nodes), [nodes]);

  const setExpanded = (next: ReadonlySet<string>) => {
    if (expansion) expansion.onChange(next);
    else setOwnExpanded(next);
  };
  const toggle = (decisionId: string) => {
    const next = new Set(expanded);
    const folds = next.delete(decisionId);
    if (!folds) next.add(decisionId);
    setExpanded(next);
    setActiveCard((current) => (folds ? (current === decisionId ? null : current) : decisionId));
    if (folds) onFold?.(decisionId);
  };
  const reveal = (target: PendingReveal) => {
    if (!expanded.has(target.decisionId)) setExpanded(new Set([...expanded, target.decisionId]));
    setActiveCard(target.decisionId);
    setPending(target);
    setRevealed(target.decisionId);
    if (target.mode.kind === 'navigate' && mode.kind !== 'read') {
      mode.onReveal(
        target.kind === 'rule'
          ? { kind: 'rule', decisionId: target.decisionId, rowId: target.rowId }
          : { kind: 'decision', decisionId: target.decisionId }
      );
    }
  };
  const revealedSeqRef = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    if (!revealRequest || revealRequest.seq === revealedSeqRef.current) return;
    revealedSeqRef.current = revealRequest.seq;
    const { decisionId, selection } = revealRequest;
    reveal({
      kind: 'rule',
      decisionId,
      rowId: selection.rowId,
      columnId: selection.kind === 'cell' ? selection.columnId : undefined,
      mode: { kind: 'request' },
    });
  });
  const bodyContext: DecisionGraphBodyContext = {
    revealDecision: (decisionId, byKey) => {
      if (!drawn.has(decisionId)) {
        onOpenDecision?.(decisionId);
        return;
      }
      reveal({
        kind: 'decision',
        decisionId,
        mode: { kind: 'navigate', focus: byKey, flash: true },
      });
    },
  };
  const openOf = (decisionId: string) => onOpenDecision && (() => onOpenDecision(decisionId));
  const actions = useDecisionGraphActions({
    mode,
    nodes,
    labels,
    openOf,
    cardOf: (decisionId) => cardsRef.current.get(decisionId),
    scroller,
    announce,
    dataTestId,
  });

  const dropStore = useDropStore();
  // A drag event's `delta` includes the scroll since the drag began, so it does not give the pointer's place in the viewport.
  const pointerRef = useRef<Coordinates | null>(null);
  const handleOffsetRef = useRef(0);
  /**
   * The card under the pointer, else the card nearest to it, so a gap between cards still has a target.
   * A key drag has no pointer, so it is hit-tested at the handle centre, the point `trackDrag` takes its zone from.
   * Neither test uses the centre of the overlay, which is as tall as the preview.
   */
  const collisionDetection = useCallback<CollisionDetection>((args) => {
    pointerRef.current = args.pointerCoordinates;
    const { collisionRect } = args;
    const probe = args.pointerCoordinates ?? {
      x: collisionRect.left + collisionRect.width / 2,
      y: collisionRect.top + handleOffsetRef.current,
    };
    const within = pointerWithin({ ...args, pointerCoordinates: probe });
    if (within.length > 0) return within;
    const probeRect = {
      top: probe.y,
      bottom: probe.y,
      left: probe.x,
      right: probe.x,
      width: 0,
      height: 0,
    };
    return closestCenter({ ...args, collisionRect: probeRect });
  }, []);
  const getCard = useCallback((decisionId: string) => cardsRef.current.get(decisionId), []);
  const heldNearRef = useRef<IntersectionObserverEntry[]>([]);
  const places = useMemo(() => {
    const map = new Map<string, DropPlace>();
    const visit = (node: DecisionGraphNode, position: DecisionGraphPosition) => {
      if (node.kind !== 'decision') return;
      map.set(node.id, { node, position });
      childPositionsOf(node, position).forEach((childPosition) => {
        const childNode = node.children[childPosition.index];
        if (childNode) visit(childNode, childPosition);
      });
    };
    topPositionsOf(nodes).forEach((position) => {
      const top = nodes[position.index];
      if (top) visit(top, position);
    });
    return map;
  }, [nodes]);
  const movedRef = useRef(false);
  const saidRef = useRef<string | undefined>(undefined);
  const requirements = useMemo(() => requirementsOf(nodes), [nodes]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { keyboardCodes: DRAG_KEYS })
  );
  const { drop } = actions;

  const trackDrag = (event: DragMoveEvent) => {
    const draggedId = String(event.active.id);
    const targetId = event.over ? String(event.over.id) : null;
    const target = targetId === null ? undefined : places.get(targetId);
    const card = targetId === null ? undefined : cardsRef.current.get(targetId);
    const heading = card?.firstElementChild;
    const pointerY = pointerYOf(event, pointerRef.current, handleOffsetRef.current);
    if (!target || !card || !heading || targetId === draggedId || pointerY === null) {
      dropStore.setTarget(null);
      return;
    }
    const rect = heading.getBoundingClientRect();
    const zone = zoneOf(pointerY - rect.top, rect.height, card.hasAttribute('data-open'));
    const parentId =
      zone === 'nest'
        ? target.node.id
        : target.position.kind === 'under'
          ? target.position.parent.id
          : null;
    dropStore.setTarget({
      decisionId: card.dataset.decisionId ?? target.node.id,
      zone,
      refused: refusesDrop(requirements, draggedId, parentId),
    });
  };
  const startDrag = (event: DragStartEvent) => {
    const dragged = places.get(String(event.active.id));
    if (!dragged) return;
    saidRef.current = undefined;
    const wrapper = cardsRef.current.get(dragged.node.id)?.parentElement;
    const handle = wrapper?.querySelector('[data-graph-drag-handle]')?.getBoundingClientRect();
    handleOffsetRef.current =
      wrapper && handle ? handle.top + handle.height / 2 - wrapper.getBoundingClientRect().top : 0;
    dropStore.begin({
      decisionId: dragged.node.id,
      name: dragged.node.label,
      path: pathOf(dragged.position),
    });
  };
  const releaseNear = () => {
    const held = heldNearRef.current;
    if (held.length === 0) return;
    heldNearRef.current = [];
    setNear((current) => nearAfter(current ?? NO_EXPANDED, held));
  };
  const cancelDrag = () => {
    dropStore.end();
    releaseNear();
  };
  const endDrag = () => {
    const { dragged, target } = dropStore.state();
    movedRef.current = false;
    dropStore.end();
    releaseNear();
    if (!drop || !dragged || !target || target.refused) return;
    const from = places.get(dragged.decisionId);
    const to = places.get(target.decisionId);
    const move = from && to && dropMoveOf(from, to, target.zone);
    if (!move) return;
    movedRef.current = drop(move);
  };
  const nameOf = (decisionId: UniqueIdentifier): string =>
    places.get(String(decisionId))?.node.label ?? String(decisionId);
  const sayTarget = ({ dragged, target }: DropState): string | undefined => {
    if (!dragged || !target) return undefined;
    const targetName = nameOf(target.decisionId);
    if (target.refused) return labels.dragLoop(dragged.name);
    if (target.zone === 'nest') return labels.dragWillUse(targetName, dragged.name);
    return target.zone === 'before'
      ? labels.dragBefore(dragged.name, targetName)
      : labels.dragAfter(dragged.name, targetName);
  };
  const sayChange = () => {
    const said = sayTarget(dropStore.state());
    if (said === saidRef.current) return undefined;
    saidRef.current = said;
    return said;
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => labels.dragPickedUp(nameOf(active.id)),
    onDragOver: sayChange,
    onDragMove: sayChange,
    onDragEnd: ({ active }) => {
      const { target } = dropStore.settled();
      if (target?.refused) return labels.dragLoop(nameOf(active.id));
      return movedRef.current ? labels.dragDropped(nameOf(active.id)) : labels.dragMovedNothing;
    },
    onDragCancel: () => labels.dragMovedNothing,
  };

  const cardRefsRef = useRef(new Map<string, (element: HTMLElement | null) => void>());
  const cardRef = useCallback((decisionId: string) => {
    const cached = cardRefsRef.current.get(decisionId);
    if (cached) return cached;
    const attach = (element: HTMLElement | null) => {
      const observers = observersRef.current;
      const previous = cardsRef.current.get(decisionId);
      if (previous && previous !== element) {
        observers?.near.unobserve(previous);
        observers?.size?.unobserve(previous);
      }
      if (!element) {
        cardsRef.current.delete(decisionId);
        return;
      }
      cardsRef.current.set(decisionId, element);
      observers?.near.observe(element);
      observers?.size?.observe(element);
    };
    cardRefsRef.current.set(decisionId, attach);
    return attach;
  }, []);

  useLayoutEffect(() => {
    if (!scroller || typeof IntersectionObserver === 'undefined') return;
    const remember = (card: Element) => {
      if (!(card instanceof HTMLElement)) return;
      const decisionId = card.dataset.decisionId;
      const height = bodyHeightOf(card);
      if (decisionId !== undefined && height !== null) heightsRef.current.set(decisionId, height);
    };
    const nearObserver = new IntersectionObserver(
      (entries) => {
        for (const { target } of entries) remember(target);
        if (dropStore.state().dragged) heldNearRef.current.push(...entries);
        else setNear((current) => nearAfter(current ?? NO_EXPANDED, entries));
      },
      { root: scroller, rootMargin: NEAR_MARGIN }
    );
    const sizeObserver =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver((entries) => {
            for (const { target } of entries) remember(target);
          });
    observersRef.current = { near: nearObserver, size: sizeObserver };
    for (const card of cardsRef.current.values()) {
      nearObserver.observe(card);
      sizeObserver?.observe(card);
    }
    return () => {
      nearObserver.disconnect();
      sizeObserver?.disconnect();
      observersRef.current = null;
    };
  }, [scroller, dropStore]);

  const perRuleHeight = perRuleHeightOf(heightsRef.current, ruleCounts);
  const isMounted = (decisionId: string): boolean =>
    near === null ||
    near.has(decisionId) ||
    decisionId === selected ||
    decisionId === revealed ||
    decisionId === focused;
  const bodyOf = (
    decisionId: string,
    scrollContainer: HTMLElement,
    built: DecisionGraphBody<Op, Policy, Total, Type, TextRefusal> | null
  ): React.ReactNode => {
    if (isMounted(decisionId)) {
      const body = built ?? renderBody(decisionId, bodyContext);
      return body.kind === 'table' ? (
        <DecisionTextView
          {...body.text}
          scroll={{ container: scrollContainer }}
          header={{ kind: 'card' }}
          onOpenDecision={bodyContext.revealDecision}
        />
      ) : (
        body.content
      );
    }
    const height =
      heightsRef.current.get(decisionId) ??
      Math.max(1, ruleCounts.get(decisionId) ?? 1) * perRuleHeight;
    return <div aria-hidden data-graph-placeholder style={{ height }} />;
  };
  const tableTextOf = (body: DecisionGraphBody<Op, Policy, Total, Type, TextRefusal> | null) =>
    body?.kind === 'table' ? body.text : null;
  /** The table's undo and redo keys, for a control of the card that sits outside its body. */
  const historyKeysOf =
    (textMode: { onUndo: () => void; onRedo: () => void }) => (event: React.KeyboardEvent) => {
      if (event.defaultPrevented || isComposing(event)) return;
      const step = isRedoKey(event) ? textMode.onRedo : isUndoKey(event) ? textMode.onUndo : null;
      if (!step) return;
      event.preventDefault();
      step();
    };
  const undoChangesOf = (
    node: DecisionGraphDecisionNode,
    text: ReturnType<typeof tableTextOf>
  ): UndoChanges | null => {
    const name = node.label;
    const fromNode = mode.kind === 'edit' ? node.onUndoChanges : undefined;
    const onUndoChanges =
      (text?.mode.kind === 'edit' ? text.mode.onUndoChanges : undefined) ?? fromNode;
    if (!onUndoChanges) return null;
    return {
      label: textLabels.undoChanges,
      name: textLabels.undoChangesOf(name),
      onKeyDown: text?.mode.kind === 'edit' ? historyKeysOf(text.mode) : undefined,
      onUndo: () => {
        onUndoChanges();
        announce(textLabels.changesUndone(name));
      },
    };
  };
  const policyOf = (
    decisionId: string,
    text: ReturnType<typeof tableTextOf>,
    hitPolicy: string
  ): React.ReactNode => {
    if (!text) return hitPolicy === '' ? null : hitPolicy;
    const { table, hitPolicies, mode: textMode } = text;
    const title = policyTitleOf(hitPolicies, table.hitPolicy, textMode, textLabels, hitPolicy);
    if (!showsPolicy(title)) return null;
    const hintId = `${idPrefix}-hint-${encodeURIComponent(decisionId)}`;
    const chip = (
      <>
        <HitPolicyChip
          title={title}
          describedBy={hintId}
          labels={textLabels}
          dataTestId={`${dataTestId}-${decisionId}`}
        />
        <span id={hintId} className="sr-only">
          {policyHeaderOf(hitPolicies, table.hitPolicy).hint}
        </span>
      </>
    );
    if (textMode.kind !== 'edit') return chip;
    return (
      <span className="contents" onKeyDown={historyKeysOf(textMode)}>
        {chip}
      </span>
    );
  };
  const onFocus = (event: React.FocusEvent<HTMLElement>) => {
    const card = event.target instanceof Element ? event.target.closest('[data-graph-card]') : null;
    const decisionId = card instanceof HTMLElement ? card.dataset.decisionId : undefined;
    if (decisionId !== undefined) setFocused(decisionId);
  };

  useLayoutEffect(() => {
    if (!pending) return;
    const apply = (): boolean => {
      const card = cardsRef.current.get(pending.decisionId);
      if (!scroller || !card) return false;
      if (pending.kind === 'decision') {
        const heading = card.querySelector<HTMLElement>('[data-graph-toggle]');
        if (scrolls(pending.mode)) {
          revealIn(scroller, { vertical: card, horizontal: heading ?? card, block: 'start' });
        }
        if (focuses(pending.mode)) heading?.focus({ preventScroll: true });
        if (flashes(pending.mode)) flash(card);
        return true;
      }
      const rule = card.querySelector<HTMLElement>(
        `li[data-row-id="${CSS.escape(pending.rowId)}"]`
      );
      if (!rule) return false;
      const cell = pending.columnId === undefined ? undefined : cellOf(rule, pending.columnId);
      if (scrolls(pending.mode)) {
        revealIn(scroller, { vertical: rule, horizontal: cell ?? rule, block: 'center' });
      }
      if (focuses(pending.mode)) {
        const stop = cell ?? rule;
        if (!stop.hasAttribute('tabindex')) stop.tabIndex = -1;
        stop.focus({ preventScroll: true });
      }
      if (flashes(pending.mode)) flash(rule);
      return true;
    };
    if (apply()) {
      setPending(null);
      return;
    }
    const frame = requestAnimationFrame(() => {
      const card = cardsRef.current.get(pending.decisionId);
      if (!apply() && flashes(pending.mode) && card) flash(card);
      setPending(null);
    });
    return () => cancelAnimationFrame(frame);
  });

  const branch = (
    node: DecisionGraphNode,
    depth: number,
    position: DecisionGraphPosition
  ): React.ReactNode => {
    if (node.kind === 'reference') {
      return (
        <DecisionGraphReference
          node={node}
          labels={labels}
          actions={actions.referenceOf(node, position)}
          onReveal={() =>
            reveal({
              kind: 'decision',
              decisionId: node.targetId,
              mode: { kind: 'navigate', focus: false, flash: false },
            })
          }
          onOpen={openOf(node.targetId)}
          dataTestId={dataTestId}
        />
      );
    }
    const open = expanded.has(node.id);
    const built =
      node.logic.kind === 'table' && scroller && isMounted(node.id)
        ? renderBody(node.id, bodyContext)
        : null;
    const text = tableTextOf(built);
    const textCitations = text?.citations;
    const textMark = text?.headerMark;
    const shown: DecisionGraphDecisionNode =
      textMark && (!node.mark || markSeverity(textMark) > markSeverity(node.mark.mark))
        ? { ...node, mark: { kind: 'decision', mark: textMark } }
        : node;
    const card = (
      <DecisionGraphCard
        node={shown}
        depth={depth}
        open={open}
        active={activeCard === node.id}
        usedBy={(users.get(node.id) ?? []).map((user) => user.label)}
        bodyId={`${idPrefix}-${encodeURIComponent(node.id)}`}
        body={open && scroller ? bodyOf(node.id, scroller, built) : null}
        policy={node.logic.kind === 'table' ? policyOf(node.id, text, node.logic.hitPolicy) : null}
        labels={labels}
        onToggle={() => toggle(node.id)}
        onShowProblem={(byKey) =>
          reveal({
            ...markTargetOf(shown),
            mode: byKey ? { kind: 'navigate', focus: true, flash: true } : { kind: 'inPlace' },
          })
        }
        onOpen={openOf(node.id)}
        actions={actions.cardOf(node, position)}
        citations={
          isMounted(node.id)
            ? (citationOf(citations, node.id) ??
              (textCitations?.kind === 'cited' && textCitations.decision.length > 0
                ? { citations: textCitations.decision, onOpen: textCitations.onOpenCitation }
                : null))
            : null
        }
        undoChanges={undoChangesOf(node, text)}
        cardRef={cardRef(node.id)}
        dataTestId={dataTestId}
      />
    );
    return (
      <>
        {drop ? (
          <DecisionGraphDragCard
            store={dropStore}
            decisionId={node.id}
            name={node.label}
            path={pathOf(position)}
            labels={labels}
            dataTestId={dataTestId}
          >
            {card}
          </DecisionGraphDragCard>
        ) : (
          card
        )}
        {node.children.length > 0 && (
          <div className={GRAPH_NEST_CLASS} data-graph-nest-of={node.id}>
            {childPositionsOf(node, position).map((childPosition) => {
              const child = node.children[childPosition.index];
              return (
                child && (
                  <div key={child.id} className={GRAPH_BRANCH_CLASS}>
                    {branch(child, depth + 1, childPosition)}
                  </div>
                )
              );
            })}
          </div>
        )}
      </>
    );
  };

  const column =
    nodes.length > 0 || actions.addTop ? (
      <div
        className={GRAPH_COLUMN_CLASS}
        style={{
          paddingLeft: graphColumnInsetOf(launcherEnd, drop ? GRAPH_COLUMN_DRAG_INSET : undefined),
        }}
        onFocus={onFocus}
      >
        {topPositionsOf(nodes).map((position) => {
          const node = nodes[position.index];
          return node && <div key={node.id}>{branch(node, 0, position)}</div>;
        })}
        {actions.addTop && (
          <Button
            variant="ghost"
            size="sm"
            className={ADD_RULE_LINK_CLASS}
            onClick={actions.addTop}
            data-graph-add
            data-testid={`${dataTestId}-add-decision`}
          >
            <Plus aria-hidden />
            {labels.addDecision}
          </Button>
        )}
      </div>
    ) : null;

  return (
    <div
      className={cn(GRAPH_FRAME_CLASS, GRAPH_OUTPUT_HUE_CLASS)}
      data-testid={dataTestId}
      {...actions.focusWithin}
    >
      {nodes.length > 0 && (
        <DecisionGraphMinimapSlot
          nodes={nodes}
          rules={rules}
          selected={selected}
          onPick={(target) =>
            reveal({ ...target, mode: { kind: 'navigate', focus: true, flash: true } })
          }
          onLauncherEnd={setLauncherEnd}
          labels={labels}
          dataTestId={`${dataTestId}-minimap`}
        />
      )}
      <section
        ref={setScroller}
        aria-label={labels.graph}
        className={GRAPH_SCROLLER_CLASS}
        style={{ scrollPaddingInlineStart: launcherEnd + GRAPH_MINIMAP_GAP_PX }}
        data-testid={`${dataTestId}-scroller`}
      >
        {nodes.length === 0 && (
          <p className={GRAPH_EMPTY_CLASS} data-testid={`${dataTestId}-empty`}>
            {labels.empty}
          </p>
        )}
        {drop && column ? (
          <DndContext
            sensors={sensors}
            collisionDetection={collisionDetection}
            onDragStart={startDrag}
            onDragMove={trackDrag}
            onDragOver={trackDrag}
            onDragEnd={endDrag}
            onDragCancel={cancelDrag}
            accessibility={{
              announcements,
              screenReaderInstructions: { draggable: labels.dragInstructions },
            }}
          >
            {column}
            <DecisionGraphDragGhost store={dropStore} cardOf={getCard} />
          </DndContext>
        ) : (
          column
        )}
      </section>
      {actions.dialogs}
      {region}
    </div>
  );
};
