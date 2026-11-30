import { describe, expect, it } from 'vitest';
import { alignNodes, distributeNodes } from './arrange-nodes';

const node = (id: string, x: number, y: number, width = 288, height = 64) => ({
  id,
  position: { x, y },
  measured: { width, height },
});
const positions = (nodes: ReturnType<typeof node>[]) =>
  Object.fromEntries(nodes.map((n) => [n.id, n.position]));

// Mixed sizes, off the grid where a drag left them.
const mixed = [
  node('wide', 0, 0, 288, 64),
  node('narrow', 400, 100, 240, 64),
  node('tall', 50, 300, 224, 96),
];

describe('alignNodes', () => {
  it.each([
    ['left', { wide: { x: 0, y: 0 }, narrow: { x: 0, y: 100 }, tall: { x: 0, y: 300 } }],
    ['right', { wide: { x: 352, y: 0 }, narrow: { x: 400, y: 100 }, tall: { x: 416, y: 300 } }],
    ['top', { wide: { x: 0, y: 0 }, narrow: { x: 400, y: 0 }, tall: { x: 50, y: 0 } }],
    // The bottom edge, 396, snaps to 400.
    ['bottom', { wide: { x: 0, y: 336 }, narrow: { x: 400, y: 336 }, tall: { x: 50, y: 304 } }],
  ] as const)('aligns %s to the outermost edge', (alignment, expected) => {
    expect(positions(alignNodes(mixed, alignment))).toEqual(expected);
  });

  it('centres nodes of different widths on one axis, the average of their centres', () => {
    // Centres 144, 520 and 162 average to 275.33, which snaps to 272.
    expect(positions(alignNodes(mixed, 'center'))).toEqual({
      wide: { x: 128, y: 0 },
      narrow: { x: 152, y: 100 },
      tall: { x: 160, y: 300 },
    });
  });

  it('puts nodes of different heights on one middle line', () => {
    // Middles 32, 132 and 348 average to 170.67, which snaps to 176.
    const aligned = positions(alignNodes(mixed, 'middle'));
    expect(aligned.wide).toEqual({ x: 0, y: 144 });
    expect(aligned.tall).toEqual({ x: 50, y: 128 });
  });

  // Widths 96 and 112 at 0: snapping each node's place sent both back to 0, so nothing moved.
  it.each([
    ['center', 'x', 'width'],
    ['middle', 'y', 'height'],
  ] as const)('lines up %s exactly, even when the half sizes differ by less than the grid', (alignment, axis, size) => {
    const nodes = [96, 112].map((s, i) => ({
      id: `n${i}`,
      position: { x: 0, y: 0 },
      measured: { width: 96, height: 96, [size]: s },
    }));
    const centres = alignNodes(nodes, alignment).map(
      (n) => n.position[axis] + (n.measured[size] ?? 0) / 2
    );
    expect(centres[0]).toBe(centres[1]);
  });

  it('falls back to the explicit size, then to the default node size', () => {
    const sized = { id: 'sized', position: { x: 0, y: 0 }, width: 200 };
    const unsized = { id: 'unsized', position: { x: 500, y: 0 } };
    const aligned = alignNodes([sized, unsized], 'right');
    // Right edges 200 and 500 + 96; 596 snaps to 592.
    expect(aligned.map((n) => n.position.x)).toEqual([392, 496]);
  });

  it('keeps every other property of a node', () => {
    const [aligned] = alignNodes(
      [{ ...node('a', 3, 3), data: { label: 'A' } }, node('b', 40, 40)],
      'left'
    );
    expect(aligned).toMatchObject({
      id: 'a',
      data: { label: 'A' },
      measured: { width: 288, height: 64 },
    });
  });

  it('does not change the nodes it is given', () => {
    const given = [node('a', 0, 0), node('b', 400, 100)];
    alignNodes(given, 'top');
    expect(given[1]?.position).toEqual({ x: 400, y: 100 });
  });

  it('returns fewer than two nodes as they are', () => {
    const only = [node('only', 5, 5)];
    expect(alignNodes(only, 'left')).toBe(only);
  });
});

describe('distributeNodes', () => {
  it('leaves equal gaps between nodes of different widths, the outer two staying put', () => {
    // Span 1200 less 600 of boxes leaves two gaps of 300.
    const spaced = distributeNodes(
      [node('a', 0, 0, 100), node('c', 1000, 0, 200), node('b', 150, 0, 300)],
      'horizontal'
    );
    expect(positions(spaced)).toEqual({
      a: { x: 0, y: 0 },
      b: { x: 400, y: 0 },
      c: { x: 1000, y: 0 },
    });
  });

  it('spaces vertically by height', () => {
    // Span 464 less 224 leaves two gaps of 120; 64 + 120 snaps to 192.
    const spaced = distributeNodes(
      [node('a', 0, 0, 288, 64), node('b', 0, 10, 288, 96), node('c', 0, 400, 288, 64)],
      'vertical'
    );
    expect(positions(spaced).b).toEqual({ x: 0, y: 192 });
  });

  it('never moves a node behind the first when the nodes overlap', () => {
    const spaced = distributeNodes(
      [node('a', 0, 0), node('b', 10, 0), node('c', 20, 0)],
      'horizontal'
    );
    expect(positions(spaced).b?.x).toBeGreaterThanOrEqual(0);
  });

  // Five 96px nodes with an 8px gap: moving on from each snapped position used to drift by a grid
  // cell per node, and the fourth landed 16px over the last.
  it('does not add up rounding, so no node lands on the next', () => {
    const spaced = distributeNodes(
      [0, 96, 192, 288, 416].map((x, i) => node(`n${i}`, x, 0, 96, 96)),
      'horizontal'
    );
    const xs = spaced.map((n) => n.position.x);
    for (let i = 1; i < xs.length; i++) expect(xs[i]).toBeGreaterThanOrEqual((xs[i - 1] ?? 0) + 96);
    expect(xs.at(-1)).toBe(416);
  });

  // Three 100px nodes 4px apart: the middle one's place, 104, snapped to 112 and covered the last.
  it.each([
    'horizontal',
    'vertical',
  ] as const)('does not snap a node %s into its neighbour when the gaps are small', (direction) => {
    const axis = direction === 'horizontal' ? 'x' : 'y';
    const at = (v: number) => ({ x: axis === 'x' ? v : 0, y: axis === 'y' ? v : 0 });
    const nodes = [0, 104, 208].map((v, i) => ({
      id: `n${i}`,
      position: at(v),
      measured: { width: 100, height: 100 },
    }));
    const starts = distributeNodes(nodes, direction).map((n) => n.position[axis]);
    expect(starts[1]).toBeGreaterThanOrEqual(100);
    expect((starts[1] ?? 0) + 100).toBeLessThanOrEqual(208);
  });

  it('keeps boxes that start clear of each other clear, whatever their sizes and gaps', () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let run = 0; run < 500; run++) {
      let x = 0;
      const nodes = Array.from({ length: 3 + Math.floor(random() * 5) }, (_, i) => {
        const width = 40 + Math.floor(random() * 120);
        const placed = { id: `n${i}`, position: { x, y: 0 }, measured: { width, height: 64 } };
        x += width + Math.floor(random() * 40);
        return placed;
      });
      const spaced = distributeNodes(nodes, 'horizontal');
      for (let i = 1; i < spaced.length; i++) {
        const before = spaced[i - 1] as (typeof nodes)[number];
        expect(spaced[i]?.position.x).toBeGreaterThanOrEqual(
          before.position.x + before.measured.width
        );
      }
    }
  });

  // A column distributed horizontally: the boxes are wider together than the span, so no equal gap
  // of zero or more exists. Packing them from the first used to move the middle node sideways.
  it.each([
    ['a column, horizontally', 'horizontal', [0, 0, 0], [0, 200, 400]],
    ['a row, vertically', 'vertical', [0, 200, 400], [0, 0, 0]],
  ] as const)('leaves %s as it is', (_, direction, xs, ys) => {
    const nodes = xs.map((x, i) => node(`n${i}`, x, ys[i] ?? 0, 96, 96));
    expect(positions(distributeNodes(nodes, direction))).toEqual(positions(nodes));
  });

  it('leaves boxes too large to fit between the first and the last as they are', () => {
    const nodes = [node('a', 0, 0, 96), node('b', 50, 0, 400), node('c', 450, 0, 96)];
    expect(positions(distributeNodes(nodes, 'horizontal'))).toEqual(positions(nodes));
  });

  it('returns the nodes in the order it was given them', () => {
    const spaced = distributeNodes(
      [node('c', 1000, 0, 200), node('a', 0, 0, 100), node('b', 150, 0, 300)],
      'horizontal'
    );
    expect(spaced.map((n) => n.id)).toEqual(['c', 'a', 'b']);
  });

  it('returns fewer than three nodes as they are', () => {
    const pair = [node('a', 0, 0), node('b', 500, 0)];
    expect(distributeNodes(pair, 'horizontal')).toBe(pair);
  });
});

// Ported from Flow Workbench's `flow-core/src/layout/layout.test.ts`, so the two stay in step.
describe('as in Flow Workbench', () => {
  type FlowNode = {
    id: string;
    position: { x: number; y: number };
    width?: number;
    height?: number;
    measured?: { width?: number; height?: number };
    data?: unknown;
  };
  const makeNode = (overrides: Partial<FlowNode> & { id: string }): FlowNode => ({
    position: { x: 0, y: 0 },
    width: 96,
    height: 96,
    ...overrides,
  });
  const widthOf = (n: FlowNode) => n.measured?.width ?? n.width ?? 96;
  const heightOf = (n: FlowNode) => n.measured?.height ?? n.height ?? 96;
  const at = <T>(items: T[], index: number) => items[index] as T;

  describe('alignNodes', () => {
    it('returns unchanged for fewer than 2 nodes', () => {
      const nodes = [makeNode({ id: 'a', position: { x: 50, y: 50 } })];
      expect(alignNodes(nodes, 'left')).toEqual(nodes);
    });

    it('aligns left', () => {
      const result = alignNodes(
        [
          makeNode({ id: 'a', position: { x: 100, y: 0 } }),
          makeNode({ id: 'b', position: { x: 200, y: 0 } }),
        ],
        'left'
      );
      expect(at(result, 0).position.x).toBe(at(result, 1).position.x);
      expect(at(result, 0).position.x).toBeLessThanOrEqual(100);
    });

    it('aligns top', () => {
      const result = alignNodes(
        [
          makeNode({ id: 'a', position: { x: 0, y: 50 } }),
          makeNode({ id: 'b', position: { x: 0, y: 150 } }),
        ],
        'top'
      );
      expect(at(result, 0).position.y).toBe(at(result, 1).position.y);
    });

    it('preserves extra properties on nodes', () => {
      const result = alignNodes(
        [
          { ...makeNode({ id: 'a', position: { x: 100, y: 0 } }), data: { custom: true } },
          { ...makeNode({ id: 'b', position: { x: 200, y: 0 } }), data: { custom: false } },
        ],
        'left'
      );
      expect(at(result, 0).data).toEqual({ custom: true });
      expect(at(result, 1).data).toEqual({ custom: false });
    });

    it('aligns middle by node centers, not top edges, with mixed heights', () => {
      const result = alignNodes(
        [
          makeNode({ id: 'small', position: { x: 0, y: 0 }, width: 96, height: 80 }),
          makeNode({ id: 'loop', position: { x: 200, y: 0 }, width: 320, height: 400 }),
        ],
        'middle'
      );
      const centerY = (n: FlowNode) => n.position.y + heightOf(n) / 2;
      expect(centerY(at(result, 0))).toBe(centerY(at(result, 1)));
    });

    it('aligns center by node centers, not left edges, with mixed widths', () => {
      const result = alignNodes(
        [
          makeNode({ id: 'small', position: { x: 0, y: 0 }, width: 96, height: 80 }),
          makeNode({ id: 'loop', position: { x: 0, y: 200 }, width: 320, height: 400 }),
        ],
        'center'
      );
      const centerX = (n: FlowNode) => n.position.x + widthOf(n) / 2;
      expect(centerX(at(result, 0))).toBe(centerX(at(result, 1)));
    });

    it('aligns middle by averaging centers with equal heights', () => {
      const result = alignNodes(
        [
          makeNode({ id: 'a', position: { x: 0, y: 0 } }),
          makeNode({ id: 'b', position: { x: 0, y: 100 } }),
        ],
        'middle'
      );
      expect(at(result, 0).position.y).toBe(at(result, 1).position.y);
    });
  });

  describe('distributeNodes', () => {
    it('returns unchanged for fewer than 3 nodes', () => {
      const nodes = [
        makeNode({ id: 'a', position: { x: 0, y: 0 } }),
        makeNode({ id: 'b', position: { x: 100, y: 0 } }),
      ];
      expect(distributeNodes(nodes, 'horizontal')).toEqual(nodes);
    });

    it.each(['horizontal', 'vertical'] as const)('distributes %s', (direction) => {
      const axis = direction === 'horizontal' ? 'x' : 'y';
      const nodes = [0, 10, 200].map((v, i) =>
        makeNode({ id: `n${i}`, position: { x: axis === 'x' ? v : 0, y: axis === 'y' ? v : 0 } })
      );
      const along = distributeNodes(nodes, direction).map((n) => n.position[axis]);
      expect(at(along, 0)).toBeLessThan(at(along, 1));
      expect(at(along, 1)).toBeLessThan(at(along, 2));
    });

    it('distributes horizontally by equal gaps between bounding boxes (mixed widths)', () => {
      const result = distributeNodes(
        [
          makeNode({ id: 'a', position: { x: 0, y: 0 }, width: 96 }),
          makeNode({ id: 'loop', position: { x: 200, y: 0 }, width: 320 }),
          makeNode({ id: 'c', position: { x: 800, y: 0 }, width: 96 }),
        ],
        'horizontal'
      );
      expect(at(result, 0).position.x).toBe(0);
      expect(at(result, 2).position.x).toBe(800);
      const [a, loop, c] = [at(result, 0), at(result, 1), at(result, 2)];
      const before = loop.position.x - (a.position.x + widthOf(a));
      const after = c.position.x - (loop.position.x + widthOf(loop));
      expect(Math.abs(before - after)).toBeLessThanOrEqual(16);
    });

    it('distributes vertically by equal gaps between bounding boxes (mixed heights)', () => {
      const result = distributeNodes(
        [
          makeNode({ id: 'a', position: { x: 0, y: 0 }, height: 96 }),
          makeNode({ id: 'loop', position: { x: 0, y: 200 }, height: 400 }),
          makeNode({ id: 'c', position: { x: 0, y: 1000 }, height: 96 }),
        ],
        'vertical'
      );
      expect(at(result, 0).position.y).toBe(0);
      expect(at(result, 2).position.y).toBe(1000);
      const [a, loop, c] = [at(result, 0), at(result, 1), at(result, 2)];
      const before = loop.position.y - (a.position.y + heightOf(a));
      const after = c.position.y - (loop.position.y + heightOf(loop));
      expect(Math.abs(before - after)).toBeLessThanOrEqual(16);
    });

    it('does not place intermediate nodes before the first when the selection overlaps', () => {
      const result = distributeNodes(
        [
          makeNode({ id: 'a', position: { x: 0, y: 0 }, width: 400 }),
          makeNode({ id: 'b', position: { x: 50, y: 0 }, width: 96 }),
          makeNode({ id: 'c', position: { x: 100, y: 0 }, width: 96 }),
        ],
        'horizontal'
      );
      const xs = result.map((n) => n.position.x).sort((a, b) => a - b);
      expect(at(xs, 1)).toBeGreaterThanOrEqual(at(xs, 0));
      expect(at(xs, 2)).toBeGreaterThanOrEqual(at(xs, 1));
    });
  });
});
