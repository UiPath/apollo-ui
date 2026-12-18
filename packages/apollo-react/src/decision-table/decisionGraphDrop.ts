import type { DragMoveEvent } from '@dnd-kit/core';
import type { Coordinates } from '@dnd-kit/utilities';
import type { DecisionGraphMove, DecisionGraphPlace } from './decisionGraphActionTypes';
import { type DecisionGraphPosition, decisionIdOf, placeOf } from './decisionGraphPositions';
import type { DecisionGraphNode } from './decisionGraphTypes';

/** Where over a card's heading a drop lands: above the card, below it, or under it as an input. */
export type DropZone = 'before' | 'after' | 'nest';

/** What a card shows during a drag. */
export type DropVisual = 'none' | 'dragged' | DropZone | 'refused';

export interface DropTarget {
  decisionId: string;
  zone: DropZone;
  refused: boolean;
}

export interface DraggedDecision {
  decisionId: string;
  name: string;
  path: string;
}

/** How far into a heading from its top or bottom edge a drop still moves the card rather than nesting it. */
const DROP_EDGE_PX = 8;

/** `offset` is the pointer's distance below the heading's top. Below an open card's heading is its body, which also means after. */
export const zoneOf = (offset: number, headingHeight: number, open: boolean): DropZone => {
  if (offset < DROP_EDGE_PX) return 'before';
  if (offset > (open ? headingHeight : headingHeight - DROP_EDGE_PX)) return 'after';
  return 'nest';
};

/** A position as 1-based indices from the top, e.g. "1.2". */
export const pathOf = (position: DecisionGraphPosition): string =>
  position.kind === 'top'
    ? String(position.index + 1)
    : `${pathOf(position.parentPosition)}.${position.index + 1}`;

/** The decisions each decision requires directly, references counted by the decision they repeat. */
export const requirementsOf = (
  nodes: readonly DecisionGraphNode[]
): ReadonlyMap<string, readonly string[]> => {
  const requirements = new Map<string, readonly string[]>();
  const visit = (node: DecisionGraphNode) => {
    if (node.kind !== 'decision') return;
    requirements.set(node.id, node.children.map(decisionIdOf));
    for (const child of node.children) visit(child);
  };
  for (const node of nodes) visit(node);
  return requirements;
};

/** Whether the destination parent is the dragged decision or one it requires, which would make a loop. */
export const refusesDrop = (
  requirements: ReadonlyMap<string, readonly string[]>,
  draggedId: string,
  parentId: string | null
): boolean => {
  if (parentId === null) return false;
  const seen = new Set<string>();
  const pending = [draggedId];
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    if (next === parentId) return true;
    if (seen.has(next)) continue;
    seen.add(next);
    pending.push(...(requirements.get(next) ?? []));
  }
  return false;
};

export interface DropPlace {
  node: DecisionGraphNode;
  position: DecisionGraphPosition;
}

const sameList = (first: DecisionGraphPlace, second: DecisionGraphPlace): boolean =>
  first.kind === 'top'
    ? second.kind === 'top'
    : second.kind === 'under' && second.parentId === first.parentId;

/** The move a drop proposes; `to.index` counts the new list without the dragged decision. Null when it would stay where it is. */
export const dropMoveOf = (
  dragged: DropPlace,
  target: DropPlace,
  zone: DropZone
): DecisionGraphMove | null => {
  const from = placeOf(dragged.position);
  let to: DecisionGraphPlace;
  if (zone === 'nest') {
    if (target.node.kind !== 'decision') return null;
    const alreadyChild = from.kind === 'under' && from.parentId === target.node.id;
    to = {
      kind: 'under',
      parentId: target.node.id,
      index: target.node.children.length - (alreadyChild ? 1 : 0),
    };
  } else {
    const raw = target.position.index + (zone === 'after' ? 1 : 0);
    const shifted = sameList(from, placeOf(target.position)) && dragged.position.index < raw;
    to = placeOf(target.position, shifted ? raw - 1 : raw);
  }
  if (sameList(from, to) && from.index === to.index) return null;
  return { decisionId: decisionIdOf(dragged.node), from, to };
};

/** The pointer's Y in the viewport, as collision detection last saw it; for a key drag, the dragged handle's centre, which is `handleOffset` below the top of the dragged card. */
export const pointerYOf = (
  event: DragMoveEvent,
  pointer: Coordinates | null,
  handleOffset: number
): number | null => {
  if (pointer) return pointer.y;
  const rect = event.active.rect.current.translated;
  return rect ? rect.top + handleOffset : null;
};

export interface DropState {
  dragged: DraggedDecision | null;
  target: DropTarget | null;
}

const IDLE: DropState = { dragged: null, target: null };

/** A drag's state outside React, so a change re-renders only the cards' wrappers that read a changed value. */
export const createDropStore = () => {
  let state: DropState = IDLE;
  let settled: DropState = IDLE;
  const listeners = new Set<() => void>();
  const set = (next: DropState) => {
    state = next;
    for (const listener of listeners) listener();
  };
  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    begin: (dragged: DraggedDecision) => {
      settled = IDLE;
      set({ dragged, target: null });
    },
    setTarget: (target: DropTarget | null) => {
      const current = state.target;
      if (
        current === target ||
        (current &&
          target &&
          current.decisionId === target.decisionId &&
          current.zone === target.zone &&
          current.refused === target.refused)
      ) {
        return;
      }
      set({ ...state, target });
    },
    end: () => {
      if (state === IDLE) return;
      settled = state;
      set(IDLE);
    },
    state: (): DropState => state,
    /** The last drag's final state, readable after `end` for the announcement that follows it. */
    settled: () => settled,
    visualOf: (decisionId: string): DropVisual => {
      const { dragged, target } = state;
      if (dragged?.decisionId === decisionId) return 'dragged';
      if (target?.decisionId !== decisionId) return 'none';
      return target.refused ? 'refused' : target.zone;
    },
    /** The dragged decision's name while `decisionId` shows a nest or refusal chip, else empty. */
    chipNameOf: (decisionId: string): string => {
      const { dragged, target } = state;
      return dragged &&
        target?.decisionId === decisionId &&
        (target.refused || target.zone === 'nest')
        ? dragged.name
        : '';
    },
    draggedIdOf: (): string => state.dragged?.decisionId ?? '',
  };
};

export type DropStore = ReturnType<typeof createDropStore>;
