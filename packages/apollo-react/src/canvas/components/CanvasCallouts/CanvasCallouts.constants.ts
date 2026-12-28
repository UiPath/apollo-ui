/** Smallest scale of the content, so text stays readable on a very small diagram. */
export const CALLOUT_MIN_SCALE = 0.8;
/** How much larger than the canvas a callout shows its source, before the limits below. */
export const CALLOUT_TARGET_POWER = 2.5;
/** Largest scale a card opens at. */
export const CALLOUT_MAX_SCALE = 1.4;
/** Largest scale the user can zoom the content of a card to. */
export const CALLOUT_MAX_CONTENT_SCALE = 4;
/** A callout hides when it shows its source less than this much larger than the canvas does. */
export const CALLOUT_MIN_POWER = 1.15;
/** A card made smaller to fit into free space must still show its source this much larger. */
export const CALLOUT_MIN_SHRUNK_POWER = 1.6;

/** Largest content box of a card, in px. */
export const CALLOUT_MAX_CONTENT_SIZE = { width: 608, height: 324 };
/** Largest share of the canvas that the content box may take. */
export const CALLOUT_MAX_CANVAS_SHARE = { width: 0.6, height: 0.5 };
export const CALLOUT_HEADER_HEIGHT = 32;
/** Room for the number, the zoom and the close button in the header, in px. */
export const CALLOUT_MIN_WIDTH = 112;
/**
 * Space around the source in the card, in px. The edges to other nodes are visible in it. Most of
 * them go left and right.
 */
export const CALLOUT_CONTENT_PADDING = { width: 40, height: 28 };

/** Smallest distance between a card and the border of the canvas, in px. */
export const CALLOUT_CANVAS_INSET = 4;
/** Wait after the last pan, zoom or resize before the cards look for a better place, in ms. */
export const CALLOUT_SETTLE_DELAY = 160;
