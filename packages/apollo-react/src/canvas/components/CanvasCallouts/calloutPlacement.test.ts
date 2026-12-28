import type { InternalNode, Rect } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import { rectAround, rectContains, rectsOverlap } from './calloutGeometry';
import {
  type CalloutObstacles,
  type CalloutPlacementInput,
  collectObstacles,
  placeCallout,
} from './calloutPlacement';

const CANVAS = { width: 1600, height: 900 };
/** As a real card: the header and the padding, 80 x 88 px together, do not shrink. */
const getCardSize = (factor: number) => ({ width: 320 * factor + 80, height: 152 * factor + 88 });
const SOURCE = { x: 100, y: 400, width: 100, height: 60 };
const NONE: CalloutObstacles = { blocked: [], nodes: [], sources: [], edges: [] };

function place(
  obstacles: Partial<CalloutObstacles> = {},
  rest: Partial<CalloutPlacementInput> = {}
) {
  const { center, factor } = placeCallout({
    getCardSize,
    source: SOURCE,
    canvas: CANVAS,
    obstacles: { ...NONE, ...obstacles },
    minFactor: 0.6,
    ...rest,
  });
  return { factor, rect: rectAround(center, getCardSize(factor)) };
}

describe('placeCallout', () => {
  it('stays inside the canvas and beside its source', () => {
    const { rect, factor } = place();
    expect(factor).toBe(1);
    expect(rectContains({ x: 0, y: 0, ...CANVAS }, rect)).toBe(true);
    expect(rectsOverlap(rect, SOURCE)).toBe(false);
  });

  it('avoids nodes while there is free space', () => {
    // Everything but a free band at the right side of the canvas.
    const nodes = [{ x: 0, y: 0, width: 1100, height: 900 }];
    const { rect } = place({ nodes });
    expect(rectsOverlap(rect, nodes[0]!)).toBe(false);
  });

  it('never covers a panel, even when only nodes are left to cover', () => {
    const panel: Rect = { x: 220, y: 0, width: 900, height: 900 };
    const { rect } = place({
      blocked: [panel],
      nodes: [{ x: 1120, y: 0, width: 480, height: 900 }],
    });
    expect(rectsOverlap(rect, panel)).toBe(false);
  });

  it('takes a smaller card before it covers nodes', () => {
    // A free band 350 px wide: only the smaller cards fit.
    const nodes = [
      { x: 0, y: 0, width: 800, height: 900 },
      { x: 1150, y: 0, width: 450, height: 900 },
    ];
    const { rect, factor } = place({ nodes });
    expect(factor).toBeLessThan(1);
    expect(nodes.some((node) => rectsOverlap(rect, node))).toBe(false);
  });

  it('leaves room for the header and the padding of a smaller card', () => {
    // The band between the panels fits a card of 0.7 only if its header and padding shrink too.
    const panels = [
      { x: 0, y: 0, width: 1600, height: 320 },
      { x: 0, y: 512, width: 1600, height: 88 },
    ];
    const { rect } = place({
      blocked: panels,
      nodes: [{ x: 0, y: 600, width: 1600, height: 300 }],
    });
    expect(panels.some((panel) => rectsOverlap(rect, panel))).toBe(false);
  });

  it('keeps the wanted size when a smaller card would magnify too little', () => {
    const nodes = [
      { x: 0, y: 0, width: 800, height: 900 },
      { x: 1150, y: 0, width: 450, height: 900 },
    ];
    expect(place({ nodes }, { minFactor: 1 }).factor).toBe(1);
  });

  it('goes to the top centre when every place is blocked', () => {
    const { rect } = place({ blocked: [{ x: 0, y: 0, ...CANVAS }] });
    expect(rect).toMatchObject({ x: 600, y: 16 });
  });
});

describe('collectObstacles', () => {
  const internal = (id: string, x: number, rest: Partial<InternalNode> = {}) =>
    [
      id,
      {
        id,
        measured: { width: 100, height: 100 },
        internals: { positionAbsolute: { x, y: 0 } },
        ...rest,
      } as InternalNode,
    ] as const;

  it('returns the visible nodes in px, without containers and hidden nodes', () => {
    const { nodes } = collectObstacles(
      {
        nodeLookup: new Map([
          internal('container', 0),
          internal('child', 100, { parentId: 'container' }),
          internal('hidden', 200, { hidden: true }),
          internal('off-screen', 100_000),
        ]),
        edges: [],
        transform: [10, 20, 0.5],
        domNode: null,
        ...CANVAS,
      },
      null
    );
    expect(nodes).toEqual([{ x: 60, y: 20, width: 50, height: 50 }]);
  });
});
