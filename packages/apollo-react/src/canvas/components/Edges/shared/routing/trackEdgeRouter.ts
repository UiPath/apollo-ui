import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { GRID_SPACING } from '../../../../constants';
import { snapToGrid } from '../../../../utils/NodeUtils';
import {
  OUTLINE_EDGE,
  type OutlineSide,
  outlineInset,
  outlineWave,
} from '../../../../utils/nodeOutline';
import { ARROW_OFFSETS, EDGE_CONSTANTS } from '../constants';
import { calculateAutoWaypoints } from '../geometry';
import type { EdgeEndpoint, Point, Waypoint } from '../types';
import type {
  EdgeRouter,
  RoutedEdge,
  RouteEdgeRequest,
  RouteNodeRequest,
  RouteRequest,
} from './types';

/**
 * Track router for layered graphs, such as a DMN decision requirements diagram: nodes in rows,
 * lines running between the rows. It routes only edges whose two nodes have border attachment
 * (`display.edgeAttachment: 'border'`); every other edge gets no route, so it draws exactly as
 * it does with no router and keeps any routed waypoints a host gave it.
 *
 * For a routed edge:
 * - **Own attachment points.** Each line leaves and enters its node at its own point on the
 *   facing side, spread along it and clear of the corners, in the order of where the lines go, so
 *   they don't cross just outside the node. Points sit on the grid, or on half steps (then
 *   closer) when a side is crowded, and off other lines' verticals. A line that would otherwise
 *   make a short jog moves both ends onto one half step, so it drops straight.
 * - **On the outline.** Ends meet the drawn outline (`RouteNodeRequest.shape`): a pill's lines
 *   stay off its round ends, a document's bottom ends follow its wave, and ends near a rounded
 *   corner or on a circle (an ellipse when it's wider than tall) follow the curve. A square or
 *   rectangle with a footer draws a smaller corner (16px) than its shape says, so footer nodes
 *   aren't supported here yet.
 * - **Own tracks.** Each line crosses a row gap on its own horizontal track, so no two lines
 *   share a segment. Lines whose spans don't overlap may share a track's height.
 * - **Around cards.** A line that skips a row climbs a free grid line clear of every node in the
 *   rows it passes, never behind one. Within a row, a line keeps off the part of a side another
 *   node of the row covers: it attaches beside that node or, when too little of the side is left
 *   for its lines, leaves from the node's left or right and climbs beside it, the lines ordered
 *   by where they head so they don't cross where they leave. As a best effort, it passes behind
 *   the covering node, apart from the lines there, mainly when nodes or other lines leave no room
 *   beside it.
 * - **One corner radius.** Tracks keep two grid steps from the rows and a horizontal run is either
 *   absent or at least two corner radii long, so every corner gets the full radius. A best effort:
 *   a crowded or narrow gap squeezes tracks closer, and a short jog can remain where fixing it
 *   would detour across other lines.
 * - **Fewer crossings.** Within each gap, tracks are ordered to cross fewer lines, by a search
 *   capped per gap: a best effort, not always the fewest.
 *
 * Nodes in the same row joined by a line sit side by side: the line runs straight between their
 * facing sides. Rows chain nodes that overlap, so a node overlapping two rows makes them one, and
 * one node of a line can then sit fully above the other: the line runs from the upper one's bottom
 * to the lower one's top, on its own track in the space between them, when that space holds its
 * lines at the full corner radius. With a node between them, even partly, or when they don't share
 * enough height to face each other (and neither is above the other with such a space clear), it
 * goes over the top through the gap above.
 *
 * Rows are bands of nodes that overlap vertically, from the border-attached nodes only. Other
 * nodes are not obstacles. Positions are never changed: a gap holds its tracks on grid steps two
 * steps clear of both rows (4 in a 112px gap). A gap that needs more, or is too narrow for any,
 * puts them on half steps, then closer still (4px apart while there is room, then evenly spread,
 * however close), with smaller corners, rather than merging lines.
 * (Because the router places the ends, the renderer draws its bends where it puts them.)
 *
 * Deterministic and synchronous. The track-order search is capped per gap and cached by the
 * gap's lines and geometry, so it stays cheap on drag frames.
 */
export const trackEdgeRouter: EdgeRouter = {
  route(req: RouteRequest): RoutedEdge[] {
    return routeTracks(req);
  },
};

const GRID = GRID_SPACING;
/** Tracks keep this far from the rows, so the corners above and below them get the full radius. */
const FACE_CLEARANCE = GRID * 2;
/** A horizontal run shorter than this would tighten its two corners. */
const MIN_RUN = EDGE_CONSTANTS.BORDER_RADIUS * 2;
/**
 * How far outside the node an end is placed. The renderer tucks each end this far back in (and
 * draws the arrow tip there), so the line and the arrow meet the node's edge exactly.
 */
const END_OFFSET = EDGE_CONSTANTS.ARROW_OFFSET;
/** Squeezed tracks and attachment points keep this far apart while there is room for it. */
const MIN_TRACK_SPACING = 4;
/** Runs closer than this count as overlapping, so they never share a track's height. */
const RUN_TOLERANCE = 8;
/** Above this many runs in a gap, keep the left-to-right order instead of searching. */
const MAX_SEARCH_RUNS = 24;
const MAX_SEARCH_PASSES = 40;
/** Orders scored per gap at most, so a crowded gap stays within a drag frame. */
const MAX_EVALUATIONS = 3000;
/** Cost of one track past what fits in a gap, in crossings. */
const EXTRA_TRACK_COST = 2;
/** Cost of an attachment point that would make a short run, in px of distance. */
const SHORT_RUN_COST = 10_000;
/** How far, in px, an attachment point moves from its even share of the side to go straight. */
const STRAIGHT_BONUS = MIN_RUN;
const EPS = 0.5;
/** Two nodes in a row are joined straight across only when they share this much height. */
const MIN_SIDE_OVERLAP = GRID * 2;
/** A vertical stub keeps this far from the other nodes of its row. */
const STUB_CLEARANCE = GRID / 2;
/** Grid steps searched out from a node's side for a line leaving beside it. */
const MAX_EXIT_STEPS = 64;
/** Grid steps a channel may move either way so a line's runs to it get full corners. */
const MAX_CHANNEL_SHIFT = 8;
/** How much longer a line's horizontal runs may get when its channel moves for full corners. */
const MAX_CHANNEL_DETOUR = MIN_RUN * 2;

/**
 * Keeps attachment points on a top or bottom side clear of the corners: a third of the short
 * side (BaseNode's corner radius), at least a grid step, and clear of round ends while that
 * leaves two grid steps of the side between them (a circle, or a pill as narrow as it is tall,
 * takes its lines on the curve near the middle instead). At most a third of the width, so every
 * node keeps the middle third of the side for its lines: a node under 48px wide gets more room
 * than a grid step from each corner would leave, and a large circle or pill spreads its lines a
 * little wider on the curve.
 */
const sideMargin = (n: RouteNodeRequest) =>
  Math.min(
    n.width / 3,
    Math.max(
      GRID,
      Math.min(n.width, n.height) / 3,
      roundEnded(n) ? Math.min(Math.min(n.width, n.height) / 2, (n.width - 2 * GRID) / 2) : 0
    )
  );
const roundEnded = (n: RouteNodeRequest) => n.shape === 'pill' || n.shape === 'circle';
/** How far inside its box the node's drawn outline is at `at` (an x for top and bottom, else a y). */
const inset = (n: RouteNodeRequest, side: OutlineSide, at: number) =>
  outlineInset(
    n.shape,
    n.width,
    n.height,
    side,
    side === 'top' || side === 'bottom' ? at - n.x : at - n.y
  );
/** The foot of a node's straight left and right sides: a document's sides curve into its wave. */
const sideBottom = (n: RouteNodeRequest) =>
  n.y + n.height - (n.shape === 'document' ? OUTLINE_EDGE + outlineWave(n.height) : 0);
const centerX = (n: RouteNodeRequest) => n.x + n.width / 2;
const hasFiniteBox = (n: RouteNodeRequest) =>
  [n.x, n.y, n.width, n.height].every(Number.isFinite) && n.width > 0 && n.height > 0;

/**
 * Where a line that skips rows would ideally climb: halfway between its two nodes, or, when the
 * two nodes overlap side to side, the nearest point both can attach at, so it can climb straight.
 */
function channelIdeal(upper: RouteNodeRequest, lower: RouteNodeRequest): number {
  const mid = (centerX(upper) + centerX(lower)) / 2;
  const from = Math.max(upper.x + sideMargin(upper), lower.x + sideMargin(lower));
  const to = Math.min(
    upper.x + upper.width - sideMargin(upper),
    lower.x + lower.width - sideMargin(lower)
  );
  return from <= to ? Math.min(to, Math.max(from, mid)) : mid;
}

type Face = 'top' | 'bottom';

/** One end of a line on a node's top or bottom side. */
type Attachment = {
  edgeId: string;
  node: RouteNodeRequest;
  face: Face;
  /** The gap this end's vertical stub sits in. */
  gap: number;
  /** Where the line heads from here (the other end, or a channel). */
  toward: () => number;
  /** Where the vertical stub runs: on the face, or beside the node for an exit. */
  x: number;
  /**
   * Set when another node of the row covers the whole face: the line leaves the node's left or
   * right side at `y` and climbs (or drops) at `x`, beside the node.
   */
  exit?: { side: 'left' | 'right'; y: number };
  /**
   * Set for both ends of a line between two nodes of one row, one fully above the other: its
   * stubs run in the clear space between them, so the row's other nodes don't cover its side.
   */
  inner?: boolean;
};

/** A horizontal run in a row gap. `a` comes from below, `b` leaves upward (`u`: both go down). */
type Run = {
  edgeId: string;
  gap: number;
  a: () => number;
  b: () => number;
  u?: boolean;
  lane?: number;
};

type Planned =
  | {
      kind: 'vertical';
      edge: RouteEdgeRequest;
      upper: Attachment;
      lower: Attachment;
      /** The lower end is the source: the line runs upward. */
      upward: boolean;
      channel?: number;
      runs: Run[];
    }
  | { kind: 'over'; edge: RouteEdgeRequest; from: Attachment; to: Attachment; run: Run }
  | { kind: 'side'; edge: RouteEdgeRequest; y: number };

type Vertical = Extract<Planned, { kind: 'vertical' }>;
type Over = Extract<Planned, { kind: 'over' }>;

function routeTracks(req: RouteRequest): RoutedEdge[] {
  evaluationCount = 0;
  const border = new Map(
    req.nodes.filter((n) => n.edgeAttachment === 'border' && hasFiniteBox(n)).map((n) => [n.id, n])
  );
  const routable = req.edges.filter(
    (e) =>
      e.source.nodeId !== e.target.nodeId &&
      border.has(e.source.nodeId) &&
      border.has(e.target.nodeId)
  );
  if (routable.length === 0) return [];

  const rows = buildRows([...border.values()]);
  const rowOf = new Map<string, number>();
  rows.forEach((row, i) => {
    for (const n of row.nodes) rowOf.set(n.id, i);
  });

  const plans: Planned[] = [];
  const attachments: Attachment[] = [];
  const attach = (
    edgeId: string,
    node: RouteNodeRequest,
    face: Face,
    gap: number,
    toward: () => number
  ): Attachment => {
    const a: Attachment = { edgeId, node, face, gap, toward, x: centerX(node) };
    attachments.push(a);
    return a;
  };

  // Where a line between two nodes of one row runs straight across, side by side: between their
  // facing sides, within the height they share. Undefined when they don't face each other or any
  // other node reaches into that stretch, even only partly.
  const straightBetween = (s: RouteNodeRequest, t: RouteNodeRequest, row: number) => {
    const [left, right] = s.x <= t.x ? [s, t] : [t, s];
    const from = left.x + left.width;
    const to = right.x;
    const top = Math.max(s.y, t.y);
    const bottom = Math.min(s.y + s.height, t.y + t.height);
    const between = rows[row]!.nodes.some(
      (n) =>
        n !== s &&
        n !== t &&
        n.x < to - EPS &&
        n.x + n.width > from + EPS &&
        n.y < bottom - EPS &&
        n.y + n.height > top + EPS
    );
    // Rows chain nodes that overlap, so two nodes in one row may not face each other.
    const facing = bottom - top >= MIN_SIDE_OVERLAP && to - from >= GRID;
    return !between && facing ? { from, to, top, bottom } : undefined;
  };
  const straights = routable.flatMap((e) => {
    const s = border.get(e.source.nodeId)!;
    const t = border.get(e.target.nodeId)!;
    const row = rowOf.get(s.id)!;
    const stretch = row === rowOf.get(t.id) ? straightBetween(s, t, row) : undefined;
    return stretch ? [stretch] : [];
  });

  const sorted = [...routable].sort((p, q) => compare(p.edgeId, q.edgeId));

  // Rows chain nodes that overlap, so the two nodes of a line in one row may sit one fully above
  // the other. The line can then run from the upper one's bottom to the lower one's top, through
  // the space between them, when no other node of the row reaches into it and no straight line
  // runs across it.
  type Space = Rect & { edge: RouteEdgeRequest; row: number };
  const spaces: Space[] = [];
  for (const edge of sorted) {
    const s = border.get(edge.source.nodeId)!;
    const t = border.get(edge.target.nodeId)!;
    const row = rowOf.get(s.id)!;
    if (row !== rowOf.get(t.id) || straightBetween(s, t, row)) continue;
    const [high, low] = s.y + s.height <= t.y ? [s, t] : [t, s];
    if (high.y + high.height > low.y - EPS) continue;
    const space = {
      edge,
      row,
      top: high.y + high.height,
      bottom: low.y,
      left: Math.min(s.x, t.x),
      right: Math.max(s.x + s.width, t.x + t.width),
    };
    const clear =
      rows[row]!.nodes.every((n) => n === s || n === t || !overlap(rectOf(n), space)) &&
      straights.every((b) => !overlap({ ...b, left: b.from, right: b.to }, space));
    if (clear) spaces.push(space);
  }
  // Spaces that overlap hold their tracks together, in the height all of them share, so tracks
  // never meet across them. A group of spaces is used only when that height holds a track for each
  // of its lines with the full corner radius above and below; otherwise its lines go over the top.
  // Each group used is a gap of its own, numbered after the gaps between rows.
  const innerGaps: (Rect & { id: number; row: number })[] = [];
  const innerGapOf = new Map<string, number>();
  const unseen = new Set(spaces);
  for (const first of spaces) {
    if (!unseen.delete(first)) continue;
    const group = [first];
    for (let i = 0; i < group.length; i++) {
      for (const other of unseen) {
        if (other.row === group[i]!.row && overlap(other, group[i]!)) {
          unseen.delete(other);
          group.push(other);
        }
      }
    }
    const top = Math.max(...group.map((g) => g.top));
    const bottom = Math.min(...group.map((g) => g.bottom));
    if (bottom - top < 2 * FACE_CLEARANCE + (group.length - 1) * GRID - EPS) continue;
    const id = rows.length + innerGaps.length;
    const left = Math.min(...group.map((g) => g.left));
    const right = Math.max(...group.map((g) => g.right));
    innerGaps.push({ id, row: first.row, top, bottom, left, right });
    for (const g of group) innerGapOf.set(g.edge.edgeId, id);
  }

  // Plan each edge: which sides it uses and which gaps it crosses.
  for (const edge of sorted) {
    const s = border.get(edge.source.nodeId)!;
    const t = border.get(edge.target.nodeId)!;
    const rs = rowOf.get(s.id)!;
    const rt = rowOf.get(t.id)!;
    if (rs === rt) {
      if (straightBetween(s, t, rs)) {
        plans.push({ kind: 'side', edge, y: 0 });
        continue;
      }
      // One above the other, through the space between them (see above).
      const inner = innerGapOf.get(edge.edgeId);
      if (inner !== undefined) {
        const [high, low] = s.y + s.height <= t.y ? [s, t] : [t, s];
        const upper = attach(edge.edgeId, high, 'bottom', inner, () => lower.x);
        const lower = attach(edge.edgeId, low, 'top', inner, () => upper.x);
        upper.inner = true;
        lower.inner = true;
        plans.push({ kind: 'vertical', edge, upward: low === s, upper, lower, runs: [] });
        continue;
      }
      // A node sits between them, or they don't face each other: over the top, through the gap
      // above the row.
      const gap = rs - 1;
      const from = attach(edge.edgeId, s, 'top', gap, () => centerX(t));
      const to = attach(edge.edgeId, t, 'top', gap, () => from.x);
      plans.push({
        kind: 'over',
        edge,
        from,
        to,
        run: { edgeId: edge.edgeId, gap, a: () => from.x, b: () => to.x, u: true },
      });
      continue;
    }
    const upward = rs > rt;
    const [upperNode, lowerNode] = upward ? [t, s] : [s, t];
    const upperRow = Math.min(rs, rt);
    const lowerRow = Math.max(rs, rt);
    // Each end heads for the channel when the line has one (picked below), else the other end.
    const upper = attach(edge.edgeId, upperNode, 'bottom', upperRow, () => plan.channel ?? lower.x);
    const lower = attach(
      edge.edgeId,
      lowerNode,
      'top',
      lowerRow - 1,
      () => plan.channel ?? upper.x
    );
    const plan: Vertical = { kind: 'vertical', edge, upward, upper, lower, runs: [] };
    plans.push(plan);
  }

  // Lines that skip a row climb a channel: a grid line clear of every node in the rows they pass.
  const verticals = plans.filter((p): p is Vertical => p.kind === 'vertical');
  const channelsByGap = new Map<number, Map<number, string>>();
  const takenRows = new Map<number, Set<number>>();
  {
    const skips = verticals
      .filter((p) => p.lower.gap > p.upper.gap)
      .map((p) => ({ p, ideal: channelIdeal(p.upper.node, p.lower.node) }))
      .sort((m, n) => m.ideal - n.ideal || compare(m.p.edge.edgeId, n.p.edge.edgeId));
    for (const { p, ideal } of skips) {
      const upperRow = p.upper.gap;
      const lowerRow = p.lower.gap + 1;
      const rowsBetween = range(upperRow + 1, lowerRow);
      const gapsCrossed = range(upperRow, lowerRow);
      const blocked = rowsBetween.flatMap((r) =>
        rows[r]!.nodes.map((n) => [n.x - GRID, n.x + n.width + GRID] as const)
      );
      const free = (x: number) =>
        blocked.every(([lo, hi]) => x <= lo || x >= hi) &&
        rowsBetween.every((r) => !takenRows.get(r)?.has(x)) &&
        gapsCrossed.every((g) => !channelsByGap.get(g)?.has(x));
      const start = snapToGrid(ideal);
      let x = start;
      for (let step = 1; !free(x) && step < 10_000; step++) {
        x = start + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * GRID;
      }
      if (!free(x)) {
        // Nothing free near the line: go around the right of every node it passes, which is
        // always clear, past any channel already there.
        x = snapToGrid(Math.max(start, ...blocked.map(([, hi]) => hi))) + GRID;
        while (!free(x)) x += GRID;
      }
      p.channel = x;
      for (const r of rowsBetween) setAdd(takenRows, r, x);
      for (const g of gapsCrossed) mapSet(channelsByGap, g, x, p.edge.edgeId);
    }
  }

  // Runs: one per gap a line crosses horizontally.
  for (const p of verticals) {
    const up = p.upper;
    const low = p.lower;
    if (p.channel === undefined) {
      p.runs.push({ edgeId: p.edge.edgeId, gap: up.gap, a: () => low.x, b: () => up.x });
    } else {
      // Read late: the channel can still move once the ends are placed (below).
      p.runs.push({ edgeId: p.edge.edgeId, gap: low.gap, a: () => low.x, b: () => p.channel! });
      p.runs.push({ edgeId: p.edge.edgeId, gap: up.gap, a: () => p.channel!, b: () => up.x });
    }
  }

  // Within a row, other nodes may reach past a node's face (rows chain nodes that overlap), so
  // part of the face, or all of it, can't take a vertical stub.
  const blockedFor = (a: Attachment): Interval[] => {
    // A line between nodes one above the other leaves into the clear space between them.
    if (a.inner) return [];
    const n = a.node;
    const out: Interval[] = [];
    for (const m of rows[rowOf.get(n.id)!]!.nodes) {
      if (m === n) continue;
      const reaches = a.face === 'top' ? m.y < n.y - EPS : m.y + m.height > n.y + n.height + EPS;
      if (reaches) out.push([m.x - STUB_CLEARANCE, m.x + m.width + STUB_CLEARANCE]);
    }
    return out;
  };

  // A face another node covers entirely: the line leaves the node's left or right side and climbs
  // (or drops) beside it, on a grid line clear of the row's other nodes.
  const findExit = (a: Attachment): { side: 'left' | 'right'; x: number } | undefined => {
    const n = a.node;
    const r = rowOf.get(n.id)!;
    const others = rows[r]!.nodes.filter((m) => m !== n);
    const sides =
      a.toward() < centerX(n) ? (['left', 'right'] as const) : (['right', 'left'] as const);
    for (const side of sides) {
      const dir = side === 'left' ? -1 : 1;
      let x =
        side === 'left'
          ? Math.floor((n.x - MIN_RUN) / GRID) * GRID
          : Math.ceil((n.x + n.width + MIN_RUN) / GRID) * GRID;
      for (let step = 0; step < MAX_EXIT_STEPS; step++, x += dir * GRID) {
        // Level from the node's side out to x: a node beside it ends the search on this side.
        const [from, to] = side === 'left' ? [x, n.x] : [n.x + n.width, x];
        const inTheWay = others.some(
          (m) => m.y < n.y + n.height && m.y + m.height > n.y && m.x < to && m.x + m.width > from
        );
        if (inTheWay) break;
        // Then up (or down) out of the row, clear of every node the stub passes.
        const clear = others.every(
          (m) =>
            x <= m.x - STUB_CLEARANCE ||
            x >= m.x + m.width + STUB_CLEARANCE ||
            (a.face === 'top' ? m.y >= n.y + n.height : m.y + m.height <= n.y)
        );
        if (clear && !takenRows.get(r)?.has(x) && !channelsByGap.get(a.gap)?.has(x)) {
          return { side, x };
        }
      }
    }
    return undefined;
  };

  // A face whose uncovered stretches can't hold its lines, even at the closest spacing, sends them
  // out beside the node.
  for (const face of groupFaces(attachments)) {
    const blocked = blockedFor(face[0]!);
    if (blocked.length === 0) continue;
    const node = face[0]!.node;
    const margin = sideMargin(node);
    const room = clearPoints(
      node.x + margin,
      node.x + node.width - margin,
      MIN_TRACK_SPACING,
      blocked
    );
    // Lines into the space inside the row take points on this side too.
    const sharing = attachments.filter(
      (o) => o.inner && o.node === node && o.face === face[0]!.face
    ).length;
    if (room.length >= face.length + sharing) continue;
    for (const a of face) {
      const exit = findExit(a);
      if (!exit) continue;
      a.x = exit.x;
      a.exit = { side: exit.side, y: 0 };
      setAdd(takenRows, rowOf.get(a.node.id)!, exit.x);
    }
    // Then the stubs on each side go out in the order the lines head, the line heading furthest
    // back across the node on the innermost stub, so they don't cross where they leave.
    for (const side of ['left', 'right'] as const) {
      const group = face.filter((a) => a.exit?.side === side);
      const out = side === 'left' ? -1 : 1;
      const xs = group.map((a) => a.x).sort((p, q) => out * (p - q));
      group
        .sort((p, q) => out * (p.toward() - q.toward()) || compare(p.edgeId, q.edgeId))
        .forEach((a, i) => {
          a.x = xs[i]!;
          mapSet(channelsByGap, a.gap, a.x, a.edgeId);
        });
    }
  }

  // Attachment points. Upper ends (bottom sides) first, then lower ends (top sides) around them,
  // twice, so each settles against the other. The last pass places the lower ends, so they are the
  // ones that keep clear of every other vertical in their gap.
  const faces = groupFaces(attachments.filter((a) => !a.exit));
  const bottoms = faces.filter((f) => f[0]!.face === 'bottom');
  const tops = faces.filter((f) => f[0]!.face === 'top');
  // Whether a line leaving its row from `a` passes through the space inside the row `gap` is.
  const passesThrough = (a: Attachment, gap: number) => {
    const space = innerGaps.find((g) => g.id === gap);
    if (!space || a.inner || rowOf.get(a.node.id) !== space.row) return false;
    return a.face === 'top'
      ? a.node.y >= space.bottom - EPS
      : a.node.y + a.node.height <= space.top + EPS;
  };
  const forbiddenFor = (a: Attachment) => {
    const xs: number[] = [];
    for (const other of attachments) {
      if (other.edgeId === a.edgeId) continue;
      // A line leaving beside a node of the row climbs past the space inside it.
      if (other.exit) {
        if (a.inner && rowOf.get(other.node.id) === innerGaps.find((g) => g.id === a.gap)?.row) {
          xs.push(other.x);
        }
        continue;
      }
      // Lines into the space inside a row and lines out of the row share a side, placed apart.
      const sameSide = other.node === a.node && other.face === a.face && !other.inner !== !a.inner;
      // And a line out of the row may pass through that space on its way.
      const through = a.inner
        ? passesThrough(other, a.gap)
        : other.inner && passesThrough(a, other.gap);
      if (sameSide || through || (other.face !== a.face && other.gap === a.gap)) xs.push(other.x);
    }
    for (const [x, edgeId] of channelsByGap.get(a.gap) ?? []) if (edgeId !== a.edgeId) xs.push(x);
    return xs;
  };
  for (let round = 0; round < 2; round++) {
    const final = round === 1;
    for (const face of bottoms) placeFace(face, forbiddenFor, blockedFor(face[0]!), final);
    for (const face of tops) placeFace(face, forbiddenFor, blockedFor(face[0]!), final);
  }

  // A line whose ends ended up a short jog apart drops straight instead, when both faces have a
  // half step in common that is free and keeps each end's place among its neighbours.
  {
    const faceOf = new Map<Attachment, Attachment[]>();
    for (const face of faces) for (const a of face) faceOf.set(a, face);
    const half = GRID / 2;
    const fits = (a: Attachment, x: number) =>
      !forbiddenFor(a).some((f) => Math.abs(f - x) < EPS) &&
      !blockedFor(a).some(([l, h]) => l < x && x < h) &&
      faceOf
        .get(a)!
        .every((o) => o === a || (o.x < a.x ? o.x <= x - half + EPS : o.x >= x + half - EPS));
    for (const p of verticals) {
      const { upper, lower } = p;
      const run = Math.abs(upper.x - lower.x);
      if (p.channel !== undefined || upper.exit || lower.exit || run <= EPS || run >= MIN_RUN) {
        continue;
      }
      const from = Math.max(
        upper.node.x + sideMargin(upper.node),
        lower.node.x + sideMargin(lower.node)
      );
      const to = Math.min(
        upper.node.x + upper.node.width - sideMargin(upper.node),
        lower.node.x + lower.node.width - sideMargin(lower.node)
      );
      const mid = (upper.x + lower.x) / 2;
      const xs: number[] = [];
      for (let x = Math.ceil(from / half) * half; x <= to + EPS; x += half) xs.push(x);
      xs.sort((m, n) => Math.abs(m - mid) - Math.abs(n - mid) || m - n);
      const x = xs.find((c) => fits(upper, c) && fits(lower, c));
      if (x !== undefined) {
        upper.x = x;
        lower.x = x;
      }
    }
  }

  // A line behind a covering node can still sit on one of that node's own lines, leaving the row
  // the same way or the other way, so the two draw as one. It steps aside along its side, off the
  // other lines there: the closest spacing away while that fits, else half that. The nearest such
  // place wins, one that makes no short jog first.
  for (const a of attachments) {
    if (a.exit || !blockedFor(a).some(([l, h]) => l < a.x && a.x < h)) continue;
    const alongside = attachments.filter(
      (o) => o.edgeId !== a.edgeId && o.node !== a.node && o.face === a.face && o.gap === a.gap
    );
    // Lines leaving the row the other way, from a node this line passes: they share the space
    // between the two nodes.
    const facing = attachments.filter((o) => {
      if (o.edgeId === a.edgeId || o.exit || o.face === a.face) return false;
      if (rowOf.get(o.node.id) !== rowOf.get(a.node.id)) return false;
      const [high, low] = a.face === 'top' ? [o.node, a.node] : [a.node, o.node];
      return high.y + high.height <= low.y + EPS;
    });
    const others = [...alongside, ...facing];
    if (!others.some((o) => Math.abs(o.x - a.x) < EPS)) continue;
    const from = a.node.x + sideMargin(a.node);
    const to = a.node.x + a.node.width - sideMargin(a.node);
    const taken = [...forbiddenFor(a), ...others.map((o) => o.x)];
    const neighbours = attachments.filter(
      (o) => o !== a && !o.exit && o.node === a.node && o.face === a.face
    );
    const fits = (x: number, apart: number) =>
      x >= from - EPS &&
      x <= to + EPS &&
      taken.every((f) => Math.abs(f - x) >= apart - EPS) &&
      neighbours.every((o) => (o.x < a.x ? x - o.x : o.x - x) >= apart - EPS);
    // A line over the top runs to where its other end was placed, not to that node's center.
    const over = plans.find((p): p is Over => p.kind === 'over' && p.from === a);
    const heads = over ? over.to.x : a.toward();
    const cost = (x: number) => {
      const run = Math.abs(x - heads);
      const shortRun = run > EPS && run < MIN_RUN;
      return Math.abs(x - a.x) + (shortRun ? SHORT_RUN_COST : 0);
    };
    for (const step of [MIN_TRACK_SPACING, MIN_TRACK_SPACING / 2]) {
      const xs: number[] = [];
      for (let d = step; d <= to - from; d += step) xs.push(a.x + d, a.x - d);
      const [best] = xs.filter((x) => fits(x, step)).sort((p, q) => cost(p) - cost(q));
      if (best === undefined) continue;
      a.x = best;
      break;
    }
  }

  // A line that climbs a channel keeps both its horizontal runs either absent or long enough for
  // full corners where it can: when an end landed a short jog from its channel (the channel was
  // picked before the ends), the channel moves to the nearest free grid line that gives both runs
  // that, as long as the line doesn't then cut across lines leaving the same side before it and
  // its runs get at most `MAX_CHANNEL_DETOUR` longer.
  for (const p of verticals) {
    const { upper, lower, channel } = p;
    if (channel === undefined || upper.exit || lower.exit) continue;
    const runs = (c: number) => Math.abs(upper.x - c) + Math.abs(lower.x - c);
    const fullRuns = (c: number) =>
      [upper.x, lower.x].every((x) => {
        const run = Math.abs(x - c);
        return run <= EPS || run >= MIN_RUN - EPS;
      });
    if (fullRuns(channel)) continue;
    // No other line on the end's side leaves between the end and the channel.
    const keepsOrder = (end: Attachment, c: number) =>
      !attachments.some(
        (o) =>
          o !== end &&
          !o.exit &&
          o.node === end.node &&
          o.face === end.face &&
          o.x > Math.min(end.x, c) + EPS &&
          o.x < Math.max(end.x, c) - EPS
      );
    const rowsBetween = range(upper.gap + 1, lower.gap + 1);
    const gapsCrossed = range(upper.gap, lower.gap + 1);
    const blocked = rowsBetween.flatMap((r) =>
      rows[r]!.nodes.map((n) => [n.x - GRID, n.x + n.width + GRID] as const)
    );
    const others = attachments
      .filter((a) => a.edgeId !== p.edge.edgeId && gapsCrossed.includes(a.gap))
      .map((a) => a.x);
    const free = (x: number) =>
      blocked.every(([lo, hi]) => x <= lo || x >= hi) &&
      rowsBetween.every((r) => !takenRows.get(r)?.has(x)) &&
      gapsCrossed.every((g) => !channelsByGap.get(g)?.has(x)) &&
      others.every((o) => Math.abs(o - x) >= EPS);
    let moved: number | undefined;
    for (let step = 1; moved === undefined && step <= 2 * MAX_CHANNEL_SHIFT; step++) {
      const x = channel + (step % 2 ? -1 : 1) * Math.ceil(step / 2) * GRID;
      if (
        fullRuns(x) &&
        runs(x) <= runs(channel) + MAX_CHANNEL_DETOUR &&
        keepsOrder(upper, x) &&
        keepsOrder(lower, x) &&
        free(x)
      ) {
        moved = x;
      }
    }
    if (moved === undefined) continue;
    for (const r of rowsBetween) {
      takenRows.get(r)?.delete(channel);
      setAdd(takenRows, r, moved);
    }
    for (const g of gapsCrossed) {
      channelsByGap.get(g)?.delete(channel);
      mapSet(channelsByGap, g, moved, p.edge.edgeId);
    }
    p.channel = moved;
  }

  // Side-by-side lines: straight across, from the middle of where the two nodes overlap outward,
  // a grid step apart and clear of the corners. A crowded side squeezes them closer.
  const sideRuns: { y: number; from: number; to: number }[] = [];
  {
    const perSide = new Map<string, number>();
    const placed: { p: Extract<Planned, { kind: 'side' }>; k: number; keys: string[] }[] = [];
    for (const p of plans) {
      if (p.kind !== 'side') continue;
      const s = border.get(p.edge.source.nodeId)!;
      const t = border.get(p.edge.target.nodeId)!;
      const keys = [`${s.id}:${s.x <= t.x ? 'r' : 'l'}`, `${t.id}:${s.x <= t.x ? 'l' : 'r'}`];
      const k = Math.max(...keys.map((key) => perSide.get(key) ?? 0));
      for (const key of keys) perSide.set(key, k + 1);
      placed.push({ p, k, keys });
    }
    for (const { p, k, keys } of placed) {
      const s = border.get(p.edge.source.nodeId)!;
      const t = border.get(p.edge.target.nodeId)!;
      const [left, right] = s.x <= t.x ? [s, t] : [t, s];
      const count = Math.max(...keys.map((key) => perSide.get(key)!));
      p.y = sideSlots(
        {
          top: Math.max(s.y, t.y),
          bottom: Math.min(s.y + s.height, t.y + t.height),
          limit: Math.min(sideBottom(s), sideBottom(t)),
        },
        count
      )[k]!;
      sideRuns.push({ y: p.y, from: left.x + left.width, to: right.x });
    }
  }

  // Lines leaving beside a covered face, per node side, at heights no other horizontal they run
  // along takes. Lines that climb take the upper heights, nearest stub highest, and lines that
  // drop the lower ones, nearest stub lowest, so they don't cross each other.
  {
    const bySide = new Map<string, Attachment[]>();
    for (const a of attachments) {
      if (!a.exit) continue;
      const key = `${a.node.id}:${a.exit.side}`;
      const list = bySide.get(key);
      if (list) list.push(a);
      else bySide.set(key, [a]);
    }
    for (const group of bySide.values()) {
      const n = group[0]!.node;
      const edge = group[0]!.exit!.side === 'left' ? n.x : n.x + n.width;
      const from = Math.min(edge, ...group.map((a) => a.x));
      const to = Math.max(edge, ...group.map((a) => a.x));
      const taken = sideRuns.filter((r) => r.from < to && r.to > from).map((r) => r.y);
      const span = { top: n.y, bottom: n.y + n.height, limit: sideBottom(n) };
      const plain = freeSideSlots(span, group.length, taken);
      // A space inside the row too narrow to move its track around keeps its heights to itself,
      // where they lie on this side and its lines still fit off them: as far apart as without, or
      // at least on half steps.
      // Otherwise the track squeezes off these lines instead (see keepOffSideRuns).
      const reserved: number[] = [];
      for (const g of innerGaps) {
        if (g.row !== rowOf.get(n.id) || g.left >= to - EPS || g.right <= from + EPS) continue;
        const first = g.top + FACE_CLEARANCE;
        const last = g.bottom - FACE_CLEARANCE;
        if (last - first >= GRID) continue;
        for (let y = first; y <= last + EPS; y += MIN_TRACK_SPACING) {
          if (y > span.top + EPS && y < span.bottom - EPS) reserved.push(y);
        }
      }
      const kept =
        reserved.length > 0 ? freeSideSlots(span, group.length, [...taken, ...reserved]) : plain;
      const clear = kept.every((y) => reserved.every((r) => Math.abs(r - y) >= MIN_TRACK_SPACING));
      const ys = (
        clear && spacing(kept) >= Math.min(spacing(plain), GRID / 2) - 1e-6 ? kept : plain
      ).sort((p, q) => p - q);
      const reach = (a: Attachment) => Math.abs(a.x - edge);
      const climbing = group.filter((a) => a.face === 'top').sort((p, q) => reach(p) - reach(q));
      const dropping = group.filter((a) => a.face === 'bottom').sort((p, q) => reach(q) - reach(p));
      [...climbing, ...dropping].forEach((a, i) => {
        a.exit!.y = ys[i]!;
        sideRuns.push({ y: ys[i]!, from: Math.min(edge, a.x), to: Math.max(edge, a.x) });
      });
    }
  }

  // Tracks, gap by gap.
  const runs = [
    ...verticals.flatMap((p) => p.runs),
    ...plans.flatMap((p) => (p.kind === 'over' ? [p.run] : [])),
  ];
  const gapIds = [...new Set(runs.map((r) => r.gap))].sort((m, n) => m - n);
  const trackY = new Map<Run, number>();
  for (const gap of gapIds) {
    const here = runs
      .filter((q) => q.gap === gap && Math.abs(q.a() - q.b()) >= EPS)
      .sort((p, q) => lo(p) - lo(q) || compare(p.edgeId, q.edgeId));
    const space = innerGaps.find((g) => g.id === gap);
    const slots = trackSlots(rows, gap, space);
    const order = orderRuns(here, slots.capacity);
    const lane = pack(order);
    const count = laneCount(lane);
    const ys = Array.from({ length: count }, (_, l) => slots.y(l, count));
    // The space inside a row also holds lines leaving beside a node, at heights of their own.
    if (space) keepOffSideRuns(order, lane, ys, space, sideRuns);
    for (const q of order) trackY.set(q, ys[lane.get(q)!]!);
  }

  // Waypoints and endpoints.
  const routed = new Map<string, RoutedEdge>();
  for (const p of plans) routed.set(p.edge.edgeId, finish(p, trackY, border));
  return req.edges.flatMap((edge) => routed.get(edge.edgeId) ?? []);
}

// ---------------------------------------------------------------------------
// Rows

type Rect = { left: number; right: number; top: number; bottom: number };

const rectOf = (n: RouteNodeRequest): Rect => ({
  left: n.x,
  right: n.x + n.width,
  top: n.y,
  bottom: n.y + n.height,
});

/** Whether two rectangles share more than a sliver of area. */
const overlap = (p: Rect, q: Rect) =>
  p.left < q.right - EPS &&
  q.left < p.right - EPS &&
  p.top < q.bottom - EPS &&
  q.top < p.bottom - EPS;

type Row = { nodes: RouteNodeRequest[]; top: number; bottom: number };

/** Bands of nodes that overlap vertically, top to bottom. */
function buildRows(nodes: RouteNodeRequest[]): Row[] {
  const sorted = [...nodes].sort((p, q) => p.y - q.y || p.x - q.x || compare(p.id, q.id));
  const rows: Row[] = [];
  for (const n of sorted) {
    const row = rows.at(-1);
    if (row && n.y < row.bottom - EPS) {
      row.nodes.push(n);
      row.bottom = Math.max(row.bottom, n.y + n.height);
    } else {
      rows.push({ nodes: [n], top: n.y, bottom: n.y + n.height });
    }
  }
  return rows;
}

/**
 * Where a gap's tracks go. Gap `g` lies between rows `g` and `g + 1`; gap `-1` is above the top
 * row. Tracks sit on grid steps at least two steps from both rows, spread over the gap; lane 0 is
 * the highest.
 */
function trackSlots(rows: Row[], gap: number, inner?: { top: number; bottom: number }) {
  if (inner === undefined && gap < 0) {
    const base = rows[0]!.top - FACE_CLEARANCE;
    return {
      capacity: Number.POSITIVE_INFINITY,
      y: (lane: number, count: number) => base - (count - 1 - lane) * GRID,
    };
  }
  const upper = inner ? inner.top : rows[gap]!.bottom;
  const lower = inner ? inner.bottom : rows[gap + 1]!.top;
  const first = upper + FACE_CLEARANCE;
  const last = lower - FACE_CLEARANCE;
  const capacity = last >= first ? Math.floor((last - first) / GRID) + 1 : 0;
  return {
    capacity,
    y: (lane: number, count: number) => {
      if (count <= capacity) {
        const slot =
          count > 1
            ? Math.round((lane * (capacity - 1)) / (count - 1))
            : Math.round((capacity - 1) / 2);
        return first + slot * GRID;
      }
      // Too many for the grid: half steps, then as close as they must.
      const halfSlots = last >= first ? Math.floor((last - first) / (GRID / 2)) + 1 : 0;
      if (count <= halfSlots) {
        return first + Math.round((lane * (halfSlots - 1)) / (count - 1)) * (GRID / 2);
      }
      if (last > first && (last - first) / (count - 1) >= MIN_TRACK_SPACING) {
        return first + (lane * (last - first)) / (count - 1);
      }
      return upper + ((lane + 1) * (lower - upper)) / (count + 1);
    },
  };
}

/** The closest two heights in `ys` come, or infinity for fewer than two. */
function spacing(ys: number[]): number {
  const sorted = [...ys].sort((p, q) => p - q);
  let min = Number.POSITIVE_INFINITY;
  for (let i = 1; i < sorted.length; i++) min = Math.min(min, sorted[i]! - sorted[i - 1]!);
  return min;
}

/**
 * Moves the tracks in the space inside a row (heights `ys`, per lane) off the horizontal lines
 * already running across them there (`sideRuns`: side-by-side lines and lines leaving beside a
 * node). A track that would sit on one takes the nearest free grid step, then half step, then
 * closest spacing in the space, keeping its order among the lanes where it can; with none free
 * that far from the nodes, it squeezes closer to them, with smaller corners, rather than merge.
 */
function keepOffSideRuns(
  runs: Run[],
  lane: Map<Run, number>,
  ys: number[],
  space: { top: number; bottom: number },
  sideRuns: { y: number; from: number; to: number }[]
) {
  const near = (y: number, taken: number[]) =>
    taken.some((t) => Math.abs(t - y) < MIN_TRACK_SPACING - EPS);
  for (let l = 0; l < ys.length; l++) {
    const taken = sideRuns
      .filter((r) =>
        runs.some((q) => lane.get(q) === l && r.from < hi(q) - EPS && r.to > lo(q) + EPS)
      )
      .map((r) => r.y);
    if (!near(ys[l]!, taken)) continue;
    const others = ys.filter((_, k) => k !== l);
    const above = l > 0 ? ys[l - 1]! : Number.NEGATIVE_INFINITY;
    const below = l < ys.length - 1 ? ys[l + 1]! : Number.POSITIVE_INFINITY;
    const free = (y: number) => !near(y, taken) && !near(y, others);
    const pick = (inOrder: boolean, clearance: number) => {
      const first = space.top + clearance;
      const last = space.bottom - clearance;
      for (const step of [GRID, GRID / 2, MIN_TRACK_SPACING]) {
        let best: number | undefined;
        for (let y = first; y <= last + EPS; y += step) {
          if (inOrder && (y <= above || y >= below)) continue;
          if (free(y) && (best === undefined || Math.abs(y - ys[l]!) < Math.abs(best - ys[l]!))) {
            best = y;
          }
        }
        if (best !== undefined) return best;
      }
      return undefined;
    };
    ys[l] =
      pick(true, FACE_CLEARANCE) ??
      pick(false, FACE_CLEARANCE) ??
      pick(true, MIN_TRACK_SPACING) ??
      pick(false, MIN_TRACK_SPACING) ??
      ys[l]!;
  }
}

/**
 * A stretch of node side lines can attach along: shared from `top` to `bottom`, and straight down
 * to `limit` (a document's sides curve into its wave below that).
 */
type SideSpan = { top: number; bottom: number; limit: number };

/**
 * Heights for `count` straight lines along a side, from the middle outward: grid steps a grid step
 * clear of the corners, then half steps, then an even spread, so every line stays on the side.
 */
function sideSlots(span: SideSpan, count: number): number[] {
  let slots = sideSteps(span, GRID);
  if (slots.length < count) slots = sideSteps(span, GRID / 2);
  if (slots.length < count) slots = sideSpread(span, count);
  return slots;
}

/**
 * `count` heights along a side, as `sideSlots`, each kept off the heights in `taken` (other lines
 * running alongside) by at least half its spacing, and never closer than the closest spacing
 * lines keep while there is room for that.
 */
function freeSideSlots(span: SideSpan, count: number, taken: number[]): number[] {
  const free = (min: number) => (y: number) => taken.every((t) => Math.abs(t - y) >= min - EPS);
  for (const [step, min] of [
    [GRID, GRID / 2],
    [GRID / 2, GRID / 4],
    [MIN_TRACK_SPACING, MIN_TRACK_SPACING],
  ] as const) {
    const slots = sideSteps(span, step).filter(free(min));
    if (slots.length >= count) return slots.slice(0, count);
  }
  // Crowded: of an even spread with room for all, the heights farthest from the others.
  const clearance = (y: number) => Math.min(...taken.map((t) => Math.abs(t - y)));
  return sideSpread(span, count + taken.length)
    .sort((p, q) => clearance(q) - clearance(p))
    .slice(0, count);
}

/** Heights `step` apart from the middle of a side, a grid step clear of its ends, middle first. */
function sideSteps({ top, bottom, limit }: SideSpan, step: number): number[] {
  const mid = (top + bottom) / 2;
  const last = Math.min(bottom - GRID, limit);
  const out: number[] = [];
  for (let j = Math.ceil((top + GRID - mid) / step); mid + j * step <= last + EPS; j++) {
    out.push(mid + j * step);
  }
  return middleFirst(out, mid);
}

/** `count` heights spread evenly a grid step clear of a side's ends, or closer when it's short. */
function sideSpread({ top, bottom, limit }: SideSpan, count: number): number[] {
  const mid = (top + bottom) / 2;
  if (count <= 1) return [Math.min(mid, limit)];
  let lo = top + GRID;
  let hi = Math.min(bottom - GRID, limit);
  if (hi - lo < (count - 1) * MIN_TRACK_SPACING) {
    lo = top + MIN_TRACK_SPACING;
    hi = Math.min(bottom - MIN_TRACK_SPACING, limit);
  }
  return middleFirst(
    Array.from({ length: count }, (_, i) => lo + (i * (hi - lo)) / (count - 1)),
    mid
  );
}

/** Middle first, then alternately below and above it. */
const middleFirst = (ys: number[], mid: number) =>
  ys.sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid) || q - p);

// ---------------------------------------------------------------------------
// Attachment points

function groupFaces(attachments: Attachment[]): Attachment[][] {
  const byFace = new Map<string, Attachment[]>();
  for (const a of attachments) {
    const key = `${a.node.id}:${a.face}${a.inner ? ':inner' : ''}`;
    const list = byFace.get(key);
    if (list) list.push(a);
    else byFace.set(key, [a]);
  }
  return [...byFace.values()];
}

/**
 * Places a side's attachment points in the order of where their lines go: each as near its share
 * of the side as it can be, off the verticals of other lines in the same gap and off the stretches
 * other nodes of the row cover (`blocked`), and either straight above its other end or at least a
 * run's length from it. Points sit on the grid, a grid step apart; a side too crowded for that
 * uses half steps, then the closest spacing lines keep. A side with no room for that in the
 * stretches left uncovered spreads its points over them; only when even that fails do they spread
 * over the whole side, behind the covering node. Before the `final` round the other ends may
 * still move, so a spread over the uncovered stretches is kept even when it meets another line's
 * vertical: the next round can move that line off it.
 */
function placeFace(
  face: Attachment[],
  forbiddenFor: (a: Attachment) => number[],
  blocked: Interval[],
  final: boolean
) {
  const node = face[0]!.node;
  const margin = sideMargin(node);
  const from = node.x + margin;
  const to = node.x + node.width - margin;
  const order = [...face].sort((p, q) => p.toward() - q.toward() || compare(p.edgeId, q.edgeId));
  const n = order.length;
  const ideal = (i: number) => from + ((to - from) * (i + 1)) / (n + 1);
  // Each point's share of the stretches no other node covers: where a covered side aims instead.
  const clear = clearStretches(from, to, blocked);
  const clearRoom = clear.reduce((sum, [l, h]) => sum + h - l, 0);
  const share = (i: number) => pointAlong(clear, (clearRoom * (i + 1)) / (n + 1)) ?? ideal(i);
  let aim = ideal;

  // On the grid when there is room; a crowded side squeezes to half steps, then to the closest
  // spacing lines keep anywhere. Every step keeps off other lines' verticals. A covered side
  // tries again aiming at shares of what is left uncovered.
  const aims = blocked.length > 0 && clearRoom > EPS ? [ideal, share] : [ideal];
  for (const target of aims) {
    aim = target;
    for (const step of [GRID, GRID / 2, MIN_TRACK_SPACING]) {
      const chosen = placeOn(step);
      if (chosen) {
        order.forEach((q, j) => {
          q.x = chosen[j]!;
        });
        return;
      }
    }
  }

  // Narrower than even the closest spacing allows: spread them over the stretches no other node
  // covers, ends included, at least the closest spacing apart. The even spread first; when that
  // puts a point near another line's vertical, tighter spreads slid along the stretches, then the
  // same over what is left clear of the verticals of lines from elsewhere. A point on a vertical
  // is a last resort there, and near one only when nothing better fits.
  const forbidden = order.map((q) => forbiddenFor(q));
  const avoid = [...new Set(forbidden[0])]
    .filter((f) => forbidden.every((xs) => xs.some((x) => Math.abs(x - f) < EPS)))
    .map((f): Interval => [f - MIN_TRACK_SPACING, f + MIN_TRACK_SPACING]);
  const near = (xs: number[], within: number) =>
    xs.some((x, j) => forbidden[j]!.some((f) => Math.abs(f - x) < within));
  let fallback: number[] | undefined;
  let first: number[] | undefined;
  for (const keepOff of [blocked, [...blocked, ...avoid]]) {
    const stretches = clearStretches(from, to, keepOff);
    const room = stretches.reduce((sum, [l, h]) => sum + h - l, 0);
    if (stretches.length === 0 || (n > 1 && room / (n - 1) < MIN_TRACK_SPACING - EPS)) continue;
    const widest = n > 1 ? room / (n - 1) : 0;
    for (const apart of [widest, (widest + MIN_TRACK_SPACING) / 2, MIN_TRACK_SPACING]) {
      // Never wider than the even spread: the last point would run past the stretches.
      if (n > 1 && apart > widest) continue;
      const slack = Math.max(0, room - apart * (n - 1));
      for (const slide of n > 1 ? [0, 0.5, 0.25, 0.75, 1] : [0.5]) {
        const along = order.map((_, j) => pointAlong(stretches, slack * slide + apart * j));
        if (along.some((x) => x === undefined)) continue;
        const xs = along as number[];
        first ??= xs;
        if (!near(xs, MIN_TRACK_SPACING - EPS)) {
          order.forEach((q, j) => {
            q.x = xs[j]!;
          });
          return;
        }
        if (!fallback && !near(xs, EPS)) fallback = xs;
      }
    }
  }
  if (!fallback && !final) fallback = first;
  if (fallback) {
    const xs = fallback;
    order.forEach((q, j) => {
      q.x = xs[j]!;
    });
    return;
  }

  // Or else over the whole side: behind the covering node, if any, rather than drawn as one line.
  // Each point moves off other lines' verticals in closest-spacing steps, staying on the side and
  // that spacing from its neighbours, when it can.
  let prev = Number.NEGATIVE_INFINITY;
  order.forEach((q, j) => {
    const forbidden = forbiddenFor(q);
    const next = j < n - 1 ? ideal(j + 1) : Number.POSITIVE_INFINITY;
    const fits = (x: number) =>
      !forbidden.some((f) => Math.abs(f - x) < MIN_TRACK_SPACING - EPS) &&
      x >= prev + MIN_TRACK_SPACING - EPS &&
      x <= next - MIN_TRACK_SPACING + EPS &&
      x >= from - EPS &&
      x <= to + EPS;
    let x = ideal(j);
    for (let k = 1; !fits(x) && k <= 8; k++) {
      x = ideal(j) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * MIN_TRACK_SPACING;
    }
    q.x = fits(x) ? x : ideal(j);
    prev = q.x;
  });

  function placeOn(step: number): number[] | undefined {
    const candidates = clearPoints(from, to, step, blocked);
    const chosen: number[] = [];
    let next = 0;
    for (let i = 0; i < n; i++) {
      const a = order[i]!;
      const forbidden = forbiddenFor(a);
      const toward = a.toward();
      let best = -1;
      let bestCost = Number.POSITIVE_INFINITY;
      for (let c = next; c < candidates.length; c++) {
        // Leave enough candidates for the ones still to place.
        if (candidates.length - c - 1 < n - i - 1) break;
        const x = candidates[c]!;
        if (forbidden.some((f) => Math.abs(f - x) < EPS)) continue;
        const run = Math.abs(x - toward);
        const shortRun = run > EPS && run < MIN_RUN;
        const cost =
          Math.abs(x - aim(i)) +
          (shortRun ? SHORT_RUN_COST : 0) -
          (run <= EPS ? STRAIGHT_BONUS : 0);
        if (cost < bestCost) {
          bestCost = cost;
          best = c;
        }
      }
      if (best < 0) return undefined;
      chosen.push(candidates[best]!);
      next = best + 1;
    }
    return chosen;
  }
}

// ---------------------------------------------------------------------------
// Track order

const lo = (q: Run) => Math.min(q.a(), q.b());
const hi = (q: Run) => Math.max(q.a(), q.b());
const overlaps = (p: Run, q: Run) =>
  !(hi(p) + RUN_TOLERANCE < lo(q) || hi(q) + RUN_TOLERANCE < lo(p));
const inside = (x: number, q: Run) => x > lo(q) + 1 && x < hi(q) - 1;
/** Where a run's stubs go up from its track, and down: a line over the top has two down stubs. */
const ups = (q: Run) => (q.u ? [] : [q.b()]);
const downs = (q: Run) => (q.u ? [q.a(), q.b()] : [q.a()]);
/**
 * Crossings when `p` is on a higher track than `q`: each of `q`'s upward stubs crosses `p` when it
 * leaves inside `p`, and each of `p`'s downward stubs crosses `q` when it arrives inside `q`.
 */
const above = (p: Run, q: Run) =>
  overlaps(p, q)
    ? ups(q).filter((x) => inside(x, p)).length + downs(p).filter((x) => inside(x, q)).length
    : 0;

/** First fit: each run, in order, takes the highest track it fits on. */
function pack(order: Run[]): Map<Run, number> {
  const lane = new Map<Run, number>();
  const held: Run[][] = [];
  for (const q of order) {
    let t = held.findIndex((runs) => runs.every((p) => !overlaps(p, q)));
    if (t < 0) t = held.push([]) - 1;
    held[t]!.push(q);
    lane.set(q, t);
  }
  return lane;
}

const laneCount = (lane: Map<Run, number>) => (lane.size ? Math.max(...lane.values()) + 1 : 0);

/**
 * Recent orders by each gap's lines and geometry, so gaps a drag didn't change aren't searched
 * again. The key holds everything the search reads, ids included (they break ties), so a cached
 * order is exactly what a fresh search would return.
 */
const orderCache = new Map<string, number[]>();
const ORDER_CACHE_SIZE = 64;
/** Orders scored since the last `routeTracks` call began, for tests. */
let evaluationCount = 0;

/**
 * Local search over the order runs take tracks in: from a few starting orders, move one run to
 * any other place while that lowers crossings plus tracks past what fits, and keep the best.
 * Runs are reduced to indices and pairwise tables first, and the number of orders scored is
 * capped, so a crowded gap costs a bounded amount per frame. Results are cached by geometry.
 */
function orderRuns(runs: Run[], capacity: number): Run[] {
  const n = runs.length;
  if (n < 2 || n > MAX_SEARCH_RUNS) return runs;

  const key = JSON.stringify([capacity, runs.map((q) => [q.edgeId, q.a(), q.b(), !!q.u])]);
  const cached = orderCache.get(key);
  if (cached) return cached.map((i) => runs[i]!);

  // overlap[i * n + j]: runs i and j can't share a track. cross[i * n + j]: crossings with i above j.
  const overlap = new Uint8Array(n * n);
  const cross = new Uint8Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      overlap[i * n + j] = Number(overlaps(runs[i]!, runs[j]!));
      cross[i * n + j] = above(runs[i]!, runs[j]!);
    }
  }

  const lane = new Int32Array(n);
  const held: number[][] = [];
  let evaluations = 0;
  const score = (order: number[]) => {
    evaluations++;
    evaluationCount++;
    held.length = 0;
    for (const q of order) {
      let t = 0;
      for (; t < held.length; t++) {
        if (held[t]!.every((p) => !overlap[p * n + q])) break;
      }
      if (t === held.length) held.push([]);
      held[t]!.push(q);
      lane[q] = t;
    }
    let c = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        c += lane[i]! < lane[j]! ? cross[i * n + j]! : cross[j * n + i]!;
      }
    }
    return c + EXTRA_TRACK_COST * Math.max(0, held.length - capacity) + 0.01 * held.length;
  };

  const index = runs.map((_, i) => i);
  const tie = (p: number, q: number) => compare(runs[p]!.edgeId, runs[q]!.edgeId);
  const by = (f: (q: Run) => number) =>
    [...index].sort((p, q) => f(runs[p]!) - f(runs[q]!) || tie(p, q));
  const starts = [index, by(hi), by((q) => q.b()), by((q) => q.a())];

  let bestOrder = index;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const start of starts) {
    let order = start;
    let best = score(order);
    for (let pass = 0, improved = true; improved && pass < MAX_SEARCH_PASSES; pass++) {
      improved = false;
      for (let from = 0; from < n && evaluations < MAX_EVALUATIONS; from++) {
        for (let to = 0; to < n && evaluations < MAX_EVALUATIONS; to++) {
          if (to === from) continue;
          const next = [...order];
          next.splice(to, 0, next.splice(from, 1)[0]!);
          const s = score(next);
          if (s < best - 1e-9) {
            order = next;
            best = s;
            improved = true;
          }
        }
      }
    }
    if (best < bestScore - 1e-9) {
      bestOrder = order;
      bestScore = best;
    }
  }

  if (orderCache.size >= ORDER_CACHE_SIZE) orderCache.delete(orderCache.keys().next().value!);
  orderCache.set(key, bestOrder);
  return bestOrder.map((i) => runs[i]!);
}

// ---------------------------------------------------------------------------
// Output

function finish(
  p: Planned,
  trackY: Map<Run, number>,
  border: Map<string, RouteNodeRequest>
): RoutedEdge {
  const edgeId = p.edge.edgeId;
  if (p.kind === 'side') {
    const s = border.get(p.edge.source.nodeId)!;
    const t = border.get(p.edge.target.nodeId)!;
    const ltr = s.x <= t.x;
    const [left, right] = ltr ? [s, t] : [t, s];
    const leftEnd: EdgeEndpoint = {
      x: left.x + left.width - inset(left, 'right', p.y) + END_OFFSET,
      y: p.y,
      position: Position.Right,
    };
    const rightEnd: EdgeEndpoint = {
      x: right.x + inset(right, 'left', p.y) - END_OFFSET,
      y: p.y,
      position: Position.Left,
    };
    const [source, target] = ltr ? [leftEnd, rightEnd] : [rightEnd, leftEnd];
    return { edgeId, waypoints: [], source, target };
  }

  if (p.kind === 'over') {
    const y = trackY.get(p.run);
    const source = topPoint(p.from);
    const target = topPoint(p.to);
    const corners = [
      ...exitCorner(p.from),
      ...(y === undefined ? [] : [pt(p.from.x, y), pt(p.to.x, y)]),
      ...exitCorner(p.to),
    ];
    return { edgeId, waypoints: toWaypoints(edgeId, source, corners, target), source, target };
  }

  // Corners from the lower end up to the upper end.
  const lower = topPoint(p.lower);
  const upper = bottomPoint(p.upper);
  const corners: Point[] = [...exitCorner(p.lower)];
  for (const run of p.runs) {
    const y = trackY.get(run);
    if (y === undefined) continue;
    corners.push(pt(run.a(), y), pt(run.b(), y));
  }
  corners.push(...exitCorner(p.upper));
  const [source, target] = p.upward ? [lower, upper] : [upper, lower];
  const ordered = p.upward ? corners : corners.reverse();
  return { edgeId, waypoints: toWaypoints(edgeId, source, ordered, target), source, target };
}

/** Where a line leaves or enters a node on its outline, the end placed `END_OFFSET` outside. */
const topPoint = (a: Attachment): EdgeEndpoint =>
  a.exit
    ? sidePoint(a)
    : { x: a.x, y: a.node.y + inset(a.node, 'top', a.x) - END_OFFSET, position: Position.Top };

const bottomPoint = (a: Attachment): EdgeEndpoint =>
  a.exit
    ? sidePoint(a)
    : {
        x: a.x,
        y: a.node.y + a.node.height - inset(a.node, 'bottom', a.x) + END_OFFSET,
        position: Position.Bottom,
      };

function sidePoint(a: Attachment): EdgeEndpoint {
  const { node: n, exit } = a;
  const y = exit!.y;
  return exit!.side === 'left'
    ? { x: n.x + inset(n, 'left', y) - END_OFFSET, y, position: Position.Left }
    : { x: n.x + n.width - inset(n, 'right', y) + END_OFFSET, y, position: Position.Right };
}

/** The bend where a line leaving beside its node turns up or down. */
const exitCorner = (a: Attachment): Point[] => (a.exit ? [pt(a.x, a.exit.y)] : []);

const pt = (x: number, y: number): Point => ({ x, y });

/** Where the renderer starts or ends the line for an end: moved in by the arrow offset. */
const drawnEnd = (e: EdgeEndpoint): Point =>
  pt(e.x + ARROW_OFFSETS[e.position].x, e.y + ARROW_OFFSETS[e.position].y);

/**
 * Drops repeated and collinear corners, so only real bends remain, with stable ids. Compared with
 * the ends as drawn (moved in by the arrow offset): a track `END_OFFSET` from both ends would
 * otherwise look collinear with them, lose its bends, and be redrawn along a node's side. A line
 * left with no bends that the renderer would still bend on its own (a straight run between the
 * top and bottom of rows that touch) keeps its corners.
 */
function toWaypoints(
  edgeId: string,
  source: EdgeEndpoint,
  corners: Point[],
  target: EdgeEndpoint
): Waypoint[] {
  const kept = distinct([drawnEnd(source), ...corners, drawnEnd(target)]);
  for (let i = kept.length - 2; i >= 1; i--) {
    const [m, q, n] = [kept[i - 1]!, kept[i]!, kept[i + 1]!];
    const sameX = Math.abs(m.x - q.x) < EPS && Math.abs(q.x - n.x) < EPS;
    const sameY = Math.abs(m.y - q.y) < EPS && Math.abs(q.y - n.y) < EPS;
    if (sameX || sameY) kept.splice(i, 1);
  }
  let bends = kept.slice(1, -1);
  if (bends.length === 0) {
    const { x: sx, y: sy, position: sp } = source;
    const { x: tx, y: ty, position: tp } = target;
    if (calculateAutoWaypoints(sx, sy, sp, tx, ty, tp).length > 0) bends = distinct(corners);
  }
  return bends.map((q, i) => ({ id: `${edgeId}-r${i}`, x: q.x, y: q.y }));
}

/** The points without repeats in a row. */
function distinct(points: Point[]): Point[] {
  const out: Point[] = [];
  for (const q of points) {
    const prev = out.at(-1);
    if (prev && Math.abs(prev.x - q.x) < EPS && Math.abs(prev.y - q.y) < EPS) continue;
    out.push(q);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Helpers

const compare = (p: string, q: string) => (p < q ? -1 : p > q ? 1 : 0);

/** An open stretch `(lo, hi)` a vertical can't take. */
type Interval = readonly [number, number];

/** Multiples of `step` in `[from, to]` outside every interval. */
function clearPoints(from: number, to: number, step: number, intervals: Interval[]): number[] {
  const out: number[] = [];
  for (let x = Math.ceil(from / step) * step; x <= to + EPS; x += step) {
    if (!intervals.some(([l, h]) => l < x && x < h)) out.push(x);
  }
  return out;
}

/** The point `along` the stretches laid end to end, or none past their end. */
function pointAlong(stretches: Interval[], along: number): number | undefined {
  let left = along;
  for (const [l, h] of stretches) {
    if (left <= h - l + EPS) return l + Math.min(Math.max(left, 0), h - l);
    left -= h - l;
  }
  return undefined;
}

/** The stretches of `[from, to]` outside every interval, left to right. */
function clearStretches(from: number, to: number, intervals: Interval[]): Interval[] {
  const out: Interval[] = [];
  let x = from;
  for (const [l, h] of [...intervals].sort((p, q) => p[0] - q[0])) {
    if (l > x) out.push([x, Math.min(l, to)]);
    x = Math.max(x, h);
    if (x >= to) break;
  }
  if (x < to) out.push([x, to]);
  return out.filter(([l, h]) => h >= l);
}
const range = (from: number, to: number) => {
  const out: number[] = [];
  for (let i = from; i < to; i++) out.push(i);
  return out;
};
function setAdd<K, V>(map: Map<K, Set<V>>, key: K, value: V) {
  const set = map.get(key);
  if (set) set.add(value);
  else map.set(key, new Set([value]));
}
function mapSet<K, K2, V>(map: Map<K, Map<K2, V>>, key: K, key2: K2, value: V) {
  const inner = map.get(key);
  if (inner) inner.set(key2, value);
  else map.set(key, new Map([[key2, value]]));
}

/** @internal Test hooks, not exported from the package. */
export const trackEdgeRouterTesting = {
  /** Orders the track search scored during the last route call. */
  evaluations: () => evaluationCount,
  clearCache: () => orderCache.clear(),
  MAX_EVALUATIONS,
};
