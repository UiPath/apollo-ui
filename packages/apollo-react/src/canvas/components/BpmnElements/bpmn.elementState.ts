import type { ReactFlowState } from '@uipath/apollo-react/canvas/xyflow/react';
import type { SuggestionType } from '../../types';
import { cx } from '../../utils/CssUtil';
import type { BpmnNodeData } from './bpmn.model';

// A host-driven state only sets these variables, which the border, fill, label and glyphs read:
// one rule colors every part, in the node and in its overlay, and a host stylesheet can
// override it.
const GLYPH_TINT = 'text-(color:--bpmn-element-icon)';
// What each state sets, and so which of the element's own colors it replaces. Written out in
// full, since Tailwind only generates the classes it finds in the source.
const TINT = {
  primary: {
    className: `[--bpmn-element-border:var(--canvas-primary)] [--bpmn-element-foreground:var(--canvas-primary)] [--bpmn-element-icon:var(--canvas-primary)] [--bpmn-element-fill:color-mix(in_srgb,var(--canvas-primary)_5%,var(--canvas-background,var(--color-background)))] ${GLYPH_TINT}`,
    border: true,
    fill: true,
  },
  success: {
    className: `[--bpmn-element-border:var(--canvas-success-icon)] [--bpmn-element-foreground:var(--canvas-success-icon)] [--bpmn-element-icon:var(--canvas-success-icon)] [--bpmn-element-fill:color-mix(in_srgb,var(--canvas-success-icon)_5%,var(--canvas-background,var(--color-background)))] ${GLYPH_TINT}`,
    border: true,
    fill: true,
  },
  error: {
    className: `[--bpmn-element-border:var(--canvas-error-text)] [--bpmn-element-foreground:var(--canvas-error-text)] [--bpmn-element-icon:var(--canvas-error-text)] [--bpmn-element-fill:color-mix(in_srgb,var(--canvas-error-text)_10%,var(--canvas-background,var(--color-background)))] ${GLYPH_TINT}`,
    border: true,
    fill: true,
  },
  wash: {
    className: '[--bpmn-element-fill:color-mix(in_srgb,var(--canvas-primary)_10%,transparent)]',
    border: false,
    fill: true,
  },
  ring: { className: '[--bpmn-element-border:var(--canvas-primary)]', border: true, fill: false },
} as const;
const DROP_TINT = { invalid: 'error', valid: 'wash', 'valid-border': 'ring' } as const;
const CONNECTION_TINT = { target: 'primary', 'target-picked': 'success' } as const;
// Important, since handles set their own pointer events and xyflow sets the node wrapper's
// inline. The wrapper (`[data-id]`, the direct parent) would still select and drag the node.
const UNAVAILABLE =
  'opacity-30 delay-100 pointer-events-none [&_*]:pointer-events-none! [[data-id]:has(>&)]:pointer-events-none!';
/** What an element's parts read, each falling back to its own color with no state on. */
export const ELEMENT_BORDER =
  'border-[color:var(--bpmn-element-border,var(--color-foreground-muted))]';
export const ELEMENT_FOREGROUND =
  'text-[color:var(--bpmn-element-foreground,var(--color-foreground))]';
export const ELEMENT_GLYPH = 'text-[color:var(--bpmn-element-icon,var(--color-foreground))]';
/** For elements with no card. Only while a state is on, so it does not fight a selection fill. */
export const ELEMENT_STATE_FILL = 'bg-(--bpmn-element-fill)';

// `BaseContainer` colors a card for its modification. An element with no card takes the border
// and fill variables instead, as BPMN diff views mark them today.
// Border and fill apart, so a host state that tints only one of them leaves the other.
export const MODIFICATION_TINT: Record<SuggestionType, { border: string; fill: string }> = {
  add: {
    border: '[--bpmn-element-border:var(--canvas-success-icon)]',
    fill: '[--bpmn-element-fill:color-mix(in_srgb,var(--canvas-success-icon)_5%,var(--canvas-background,var(--color-background)))]',
  },
  update: {
    border: '[--bpmn-element-border:var(--canvas-warning-icon)]',
    fill: '[--bpmn-element-fill:color-mix(in_srgb,var(--canvas-warning-icon)_10%,var(--canvas-background,var(--color-background)))]',
  },
  delete: {
    border: '[--bpmn-element-border:var(--canvas-error-icon)]',
    fill: '[--bpmn-element-fill:color-mix(in_srgb,var(--canvas-error-icon)_10%,var(--canvas-background,var(--color-background)))]',
  },
};

/** Whether a card-less element shows its modification. A host's connection or drop state wins. */
export const showsModification = (data: BpmnNodeData) =>
  !!data.modification && !resolveElementState(data).tintsBorder;

/** How the host's connection and drop states show on an element. A drop state wins. */
export function resolveElementState({ connectionState, dropState }: BpmnNodeData) {
  const key = dropState
    ? DROP_TINT[dropState]
    : connectionState === 'target' || connectionState === 'target-picked'
      ? CONNECTION_TINT[connectionState]
      : undefined;
  const tint = key && TINT[key];
  return {
    tintsBorder: !!tint?.border,
    tintsFill: !!tint?.fill,
    ring: key === 'ring',
    className: cx(tint?.className, !dropState && connectionState === 'unavailable' && UNAVAILABLE),
  };
}

// A multi-selection, of nodes, flows or both, hides every element's toolbar, "+" and handles, as
// in BPMN today. Read from the store, since a BPMN host renders its own ReactFlow without Flow's
// selection provider.
const countSelected = (items: readonly { selected?: boolean }[], count: number) => {
  for (const item of items) {
    if (item.selected && ++count > 1) break;
  }
  return count;
};
// Every selected or hovered element reads this on each store update, a pan or zoom included, so
// it is worked out once for the nodes and flows the store holds.
const severalCache = new WeakMap<ReactFlowState['nodes'], { edges: unknown; several: boolean }>();
export const selectSeveralSelected = ({ nodes, edges }: ReactFlowState) => {
  const cached = severalCache.get(nodes);
  if (cached?.edges === edges) return cached.several;
  const several = countSelected(edges, countSelected(nodes, 0)) > 1;
  severalCache.set(nodes, { edges, several });
  return several;
};
// For an element that could show none of them, so it does not scan the selection.
export const selectNotSeveral = () => false;
