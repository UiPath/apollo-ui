import { cn } from '@uipath/apollo-wind';
import { memo, useEffect, useRef, useState } from 'react';
import { DEFAULT_NODE_SIZE, DEFAULT_RECTANGLE_NODE_WIDTH } from '../../constants';
import type { NodeShadowType, OutlineDrawnNodeShape } from '../../schema';
import type { SuggestionType } from '../../types';
import type { ElementStatusValues } from '../../types/execution';
import type { ValidationErrorSeverity } from '../../types/validation';

// Close to a CSS dashed border at 1px.
const OUTLINE_DASH = '4 3';
/** Inset so the stroke sits inside the box rather than half-outside it. */
const EDGE = 0.5;
/**
 * How deep a corner cut or a bottom wave reaches, as a share of node height.
 *
 * Proportioned after the shapes DMN editors draw: a corner cut about a third of the height, and
 * a wave about a sixth of it troughing a fifth of the way across.
 */
const CUT_RATIO = 0.32;
const WAVE_RATIO = 0.16;

/**
 * Paths in the node's own pixel space.
 *
 * Deliberately measured rather than drawn in a fixed viewBox and stretched: a 45° corner cut in a
 * 100x40 box becomes a shallow diagonal once scaled to a 288x96 node, and a wave's control points
 * distort with it. Generating from the real box keeps both true at any size.
 */
export const pathFor = (shape: OutlineDrawnNodeShape, width: number, height: number): string => {
  const right = width - EDGE;
  const bottom = height - EDGE;

  if (shape === 'clipped') {
    // DMN cuts diagonally opposite corners — top-left and bottom-right — leaving the other two
    // square. Cutting both leading corners instead reads as a tag or an arrow.
    const cut = Math.min(height * CUT_RATIO, 18);
    return `M${cut} ${EDGE} H${right} V${bottom - cut} L${right - cut} ${bottom} H${EDGE} V${cut} Z`;
  }

  // Two segments: a long fall from the right into a trough about a fifth of the way across, then
  // a short rise to the left edge, which finishes lower than the right. Every control point stays
  // at or above `bottom` — reaching past it put the curve outside the SVG, where it was clipped
  // and its drop-shadow showed as a lobe beneath the node.
  const wave = Math.min(height * WAVE_RATIO, 14);
  const crest = bottom - wave;
  return [
    `M${EDGE} ${EDGE}`,
    `H${right}`,
    `V${crest}`,
    `C${width * 0.66} ${crest} ${width * 0.45} ${bottom} ${width * 0.2} ${bottom}`,
    `C${width * 0.1} ${bottom} ${width * 0.04} ${bottom - wave * 0.5} ${EDGE} ${bottom - wave * 0.8}`,
    'Z',
  ].join(' ');
};

type OutlineStatus = ElementStatusValues | ValidationErrorSeverity | SuggestionType;

/** The stroke counterpart of `getStatusBorder`'s color, which paints nothing without a border. */
export const getStatusStroke = (status?: OutlineStatus): string => {
  switch (status) {
    case 'InProgress':
      return 'stroke-info';
    case 'Completed':
    case 'add':
      return 'stroke-success';
    case 'ActionNeeded':
    case 'Paused':
    case 'Warning':
    case 'WARNING':
    case 'update':
      return 'stroke-warning';
    case 'Cancelled':
    case 'UserCancelled':
      return 'stroke-icon-default';
    case 'Failed':
    case 'Terminated':
    case 'ERROR':
    case 'CRITICAL':
    case 'delete':
      return 'stroke-error';
    default:
      return '';
  }
};

/**
 * The counterpart of `getStatusBorder`'s `animate-glow-ring`, for the statuses that pulse. That ring
 * is a box-shadow, which an SVG path never paints, so this one rings the drawn path instead.
 */
export const getStatusGlow = (status?: OutlineStatus): string => {
  switch (status) {
    case 'InProgress':
      return 'animate-glow-stroke [--glow-color:var(--info)]';
    case 'ActionNeeded':
    case 'Paused':
    case 'Warning':
    case 'WARNING':
    case 'update':
      return 'animate-glow-stroke [--glow-color:var(--warning)]';
    case 'Cancelled':
    case 'UserCancelled':
      return 'animate-glow-stroke [--glow-color:var(--color-icon-default)]';
    case 'Failed':
    case 'Terminated':
    case 'ERROR':
    case 'CRITICAL':
    case 'delete':
      return 'animate-glow-stroke [--glow-color:var(--error)]';
    default:
      return '';
  }
};

/**
 * The container's `box-shadow` is cast by its rectangular box, not by this outline, so the shadow
 * is drawn here as a filter that follows the drawn path instead.
 *
 * The canvas elevation tokens, not tailwind's generic drop-shadows: those are a few percent black
 * and vanish on a dark canvas, while every other node is lifted by `--canvas-node-shadow-*`.
 */
const outlineShadow = (isDragging?: boolean, isHovered?: boolean, dense?: boolean) => {
  if (isDragging) return '[filter:var(--canvas-node-filter-lifted)]';
  if (dense) {
    return isHovered
      ? '[filter:var(--canvas-node-filter-dense-hover)]'
      : '[filter:var(--canvas-node-filter-dense-rest)]';
  }
  return isHovered
    ? '[filter:var(--canvas-node-filter-hover)]'
    : '[filter:var(--canvas-node-filter-rest)]';
};

/** Builds an outline in the node's own pixel space, as `pathFor` does for the built-in shapes. */
export type NodeOutlinePath = (width: number, height: number) => string;

interface BaseNodeOutlineProps {
  shape?: OutlineDrawnNodeShape;
  /** A host-drawn outline. Takes precedence over `shape`. */
  path?: NodeOutlinePath;
  isSelected?: boolean;
  isHovered?: boolean;
  isDragging?: boolean;
  shadow?: boolean;
  shadowType?: NodeShadowType;
  status?: OutlineStatus;
  /** A custom fill, in place of the default surface color. */
  fill?: string;
  /** A stroke color that wins over the rest, hover, selection and status colors. */
  stroke?: string;
  /** `dashed` dashes the stroke, as `BaseContainer` does a border. */
  borderStyle?: 'solid' | 'dashed';
  /** `strong` draws a full-strength stroke at rest. Defaults to `default`. */
  borderTone?: 'default' | 'strong';
  /** Stroke width in px, in place of 1 at rest and 2 while selected. */
  strokeWidth?: number;
}

/**
 * Outlines that a border-radius cannot express, drawn as an SVG behind the node's content.
 *
 * `clipped` and `document` are DMN's business-knowledge-model and knowledge-source shapes. A
 * `clip-path` would cut the container's own border away with it, so the container goes borderless
 * for these and this carries fill, stroke and shadow — which means hover, selection and status
 * have to be drawn here too.
 */
export const BaseNodeOutline = memo(
  ({
    shape,
    path,
    isSelected,
    isHovered,
    isDragging,
    shadow,
    shadowType,
    status,
    fill,
    stroke,
    borderStyle,
    borderTone = 'default',
    strokeWidth,
  }: BaseNodeOutlineProps) => {
    const strong = borderTone === 'strong';
    const ref = useRef<SVGSVGElement>(null);
    // Seeded with the wide-card default so the shape is drawn even before it is measured, and in
    // any environment without a ResizeObserver. Measurement refines it.
    const [box, setBox] = useState({
      width: DEFAULT_RECTANGLE_NODE_WIDTH,
      height: DEFAULT_NODE_SIZE,
    });

    useEffect(() => {
      const element = ref.current;
      if (!element) return;

      const measure = () => {
        const { clientWidth, clientHeight } = element;
        if (clientWidth > 0 && clientHeight > 0)
          setBox({ width: clientWidth, height: clientHeight });
      };
      measure();

      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      return () => observer.disconnect();
    }, []);

    const statusStroke = getStatusStroke(status);
    const statusGlow = getStatusGlow(status);
    const d = path
      ? path(box.width, box.height)
      : shape
        ? pathFor(shape, box.width, box.height)
        : '';

    return (
      <svg
        ref={ref}
        aria-hidden
        data-testid="base-node-outline"
        className={cn(
          // `-z-10` matters: an absolutely positioned element paints above in-flow content
          // whatever the DOM order, so without it this opaque fill covers the node's icon and
          // label — and a label nobody can see is a label nobody can double-click to edit.
          // `overflow-visible` lets a host's outline reach past the box, as BPMN's data store does.
          'pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-visible transition-[filter] duration-150',
          shadow && outlineShadow(isDragging, isHovered, shadowType === 'dense')
        )}
        viewBox={`0 0 ${box.width} ${box.height}`}
      >
        {/* Before the outline, whose fill then covers the inner half of the ring. */}
        {statusGlow && <path d={d} data-testid="base-node-outline-glow" className={statusGlow} />}
        <path
          d={d}
          className={cn(
            'fill-surface-overlay transition-[stroke,stroke-width] duration-150',
            statusStroke ||
              (isSelected
                ? 'stroke-foreground-accent-muted'
                : isHovered
                  ? strong
                    ? 'stroke-foreground'
                    : 'stroke-border-hover'
                  : strong
                    ? 'stroke-foreground-muted'
                    : 'stroke-border')
          )}
          strokeWidth={strokeWidth ?? (isSelected ? 2 : 1)}
          strokeDasharray={borderStyle === 'dashed' ? OUTLINE_DASH : undefined}
          style={fill || stroke ? { fill, stroke } : undefined}
        />
      </svg>
    );
  }
);

BaseNodeOutline.displayName = 'BaseNodeOutline';
