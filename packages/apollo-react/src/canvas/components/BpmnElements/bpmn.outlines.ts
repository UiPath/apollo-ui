import type { NodeOutlinePath } from '../BaseNode/BaseNodeOutline';

// As BPMN draws a gateway today: a square 75% of the node's side, turned 45deg, its corners
// rounded by 8px. Its points reach just past the node's box.
const DIAMOND_SIDE = 0.75;
const DIAMOND_RADIUS = 8;
/** The gateway diamond. */
export const diamond: NodeOutlinePath = (w, h) => {
  const reach = (Math.min(w, h) * DIAMOND_SIDE) / Math.SQRT2;
  // Each corner's arc starts and ends this far along the edges, both ways from the point.
  const t = DIAMOND_RADIUS / Math.SQRT2;
  const cx = w / 2;
  const cy = h / 2;
  const arc = (x: number, y: number) => `A${DIAMOND_RADIUS} ${DIAMOND_RADIUS} 0 0 1 ${x} ${y}`;
  return (
    `M${cx + t} ${cy - reach + t} L${cx + reach - t} ${cy - t} ${arc(cx + reach - t, cy + t)} ` +
    `L${cx + t} ${cy + reach - t} ${arc(cx - t, cy + reach - t)} ` +
    `L${cx - reach + t} ${cy + t} ${arc(cx - reach + t, cy - t)} ` +
    `L${cx - t} ${cy - reach + t} ${arc(cx + t, cy - reach + t)} Z`
  );
};
/** The selection halo's box for `diamond`: the same square, turned and rounded alike. */
export const DIAMOND_HALO =
  'top-1/2 left-1/2 size-[calc(min(var(--node-w),var(--node-h))*0.75)] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[8px]';

const FOLD = 10;
const DATA_CORNER = 3;
// One path is stroked in one color, so the fold is filled by hatching it with strokes: it then
// follows the outline through hover, selection and status.
const foldFill = (w: number) =>
  Array.from({ length: FOLD - 2 }, (_, i) => `M${w - FOLD} ${i + 2} L${w - i - 2} ${FOLD}`).join(
    ' '
  );
export const dataObject: NodeOutlinePath = (w, h) => {
  const right = w - 1;
  const bottom = h - 1;
  return (
    `M${1 + DATA_CORNER} 1 H${w - FOLD} L${right} ${FOLD} V${bottom - DATA_CORNER} ` +
    `Q${right} ${bottom} ${right - DATA_CORNER} ${bottom} H${1 + DATA_CORNER} ` +
    `Q1 ${bottom} 1 ${bottom - DATA_CORNER} V${1 + DATA_CORNER} Q1 1 ${1 + DATA_CORNER} 1 Z ` +
    `M${right} ${FOLD} H${w - FOLD} V1 ${foldFill(w)}`
  );
};
// The cylinder's lines as fractions of its height, from BPMN's data store glyph today.
const STORE = { shoulder: 0.18, lid: 0.31, band: 0.54, bandDip: 0.645, foot: 0.81 };
// BPMN's glyph is a 96px square: it never grows past that, however wide the store.
const STORE_MAX_SIDE = 96;
// A cubic whose two control points share one y peaks 3/4 of the way to them, so this is the
// control y that makes an arc from `from` reach `to`.
const arcControl = (from: number, to: number) => from + ((to - from) * 4) / 3;
// Drawn right to left: an open subpath is closed for filling, and wound the other way that
// closure would cut the area above the band out of the fill.
const storeBand = (left: number, right: number, y: number, dip: number) => {
  const c = arcControl(y, dip);
  return `M${right} ${y} C${right} ${c} ${left} ${c} ${left} ${y}`;
};
/**
 * As BPMN draws a store today: a square as wide as the node, centered on it, so a store wider
 * than it is tall reaches past its box above and below, with the bands spaced by the square.
 */
export const dataStore: NodeOutlinePath = (w, h) => {
  const side = Math.min(w, STORE_MAX_SIDE);
  const x = (w - side) / 2;
  const y = (h - side) / 2;
  const at = (fraction: number) => y + side * fraction;
  const left = x + 1;
  const right = x + side - 1;
  const shoulder = at(STORE.shoulder);
  const foot = at(STORE.foot);
  const top = arcControl(shoulder, y + 1);
  const bottom = arcControl(foot, y + side - 1);
  return (
    `M${left} ${shoulder} C${left} ${top} ${right} ${top} ${right} ${shoulder} V${foot} ` +
    `C${right} ${bottom} ${left} ${bottom} ${left} ${foot} Z ` +
    `${storeBand(left, right, shoulder, at(STORE.lid))} ` +
    storeBand(left, right, at(STORE.band), at(STORE.bandDip))
  );
};
