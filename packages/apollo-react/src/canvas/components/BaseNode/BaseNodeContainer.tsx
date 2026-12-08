import { cn } from '@uipath/apollo-wind';
import { useMemo } from 'react';
import {
  isOutlineDrawnShape,
  isRoundEndedShape,
  isWideNodeShape,
  type NodeShadowType,
  type NodeShape,
} from '../../schema';
import type { SuggestionType } from '../../types';
import type { ElementStatusValues } from '../../types/execution';
import type { ValidationErrorSeverity } from '../../types/validation';
import { BaseNodeOutline, type NodeOutlinePath } from './BaseNodeOutline';

const isCssImage = (value: string) => /\b(?:[a-z-]*gradient|url|image-set)\(/i.test(value);

export const getStatusBorder = (
  status?: ElementStatusValues | ValidationErrorSeverity | SuggestionType
): string => {
  switch (status) {
    case 'InProgress':
      return 'border-info animate-glow-ring [--glow-color:var(--info)]';
    case 'Completed':
    case 'add':
      return 'border-success';
    case 'ActionNeeded':
    case 'Paused':
    case 'Warning':
    case 'WARNING':
    case 'update':
      return 'border-warning animate-glow-ring [--glow-color:var(--warning)]';
    case 'Cancelled':
    case 'UserCancelled':
      return 'border-icon-default animate-glow-ring [--glow-color:var(--color-icon-default)]';
    case 'Failed':
    case 'Terminated':
    case 'ERROR':
    case 'CRITICAL':
    case 'delete':
      return 'border-error animate-glow-ring [--glow-color:var(--error)]';
    default:
      return '';
  }
};

/**
 * Decorative stacked layer for drillable / collapsed nodes: a `::before` pseudo inherits the
 * container's radius/size, sits behind at -z-10, and is offset down so a thin arc peeks out.
 */
export const STACKED_LAYER_CLASS =
  'before:content-[""] before:absolute before:inset-x-0 before:top-0 before:h-full before:rounded-[inherit] before:bg-surface-overlay before:border before:border-brand before:translate-y-[6px] before:-z-10 before:pointer-events-none';

export type NodeInteractionState = 'disabled' | 'drag' | 'selected' | 'focus' | 'hover' | 'default';

/** Single interaction state from the node's flags, in fixed precedence. */
export function resolveInteractionState(flags: {
  disabled?: boolean;
  dragging?: boolean;
  selected?: boolean;
  focused?: boolean;
  hovered?: boolean;
}): NodeInteractionState {
  if (flags.disabled) return 'disabled';
  if (flags.dragging) return 'drag';
  if (flags.selected) return 'selected';
  if (flags.focused) return 'focus';
  if (flags.hovered) return 'hover';
  return 'default';
}

/**
 * Status, hover, selection, disabled and drag classes shared by the card container and the
 * sequential bar. `paints` is false for outline-drawn shapes, which draw their own chrome.
 */
export function getInteractionClasses({
  statusBorder,
  isHovered,
  isSelected,
  interactionState,
  shadow,
  shadowType,
  strongBorder = false,
  paints = true,
}: {
  statusBorder: string;
  isHovered?: boolean;
  isSelected?: boolean;
  interactionState?: string;
  shadow: boolean;
  /** `'dense'` swaps the hover elevation for `--canvas-node-shadow-dense-hover`. */
  shadowType?: NodeShadowType;
  /** Hover border uses the foreground color, for `borderTone: 'strong'`. */
  strongBorder?: boolean;
  paints?: boolean;
}): string {
  const hasStatusBorder = statusBorder.length > 0;
  const dragging = interactionState === 'drag';
  // A plain join: every caller feeds this into its own `cn()`, which merges conflicts once.
  return [
    paints && statusBorder,
    shadow &&
      paints &&
      isHovered &&
      (shadowType === 'dense'
        ? 'shadow-(--canvas-node-shadow-dense-hover)'
        : 'shadow-(--canvas-node-shadow-hover)'),
    isHovered &&
      !hasStatusBorder &&
      paints &&
      (strongBorder ? 'border-foreground' : 'border-border-hover'),
    isSelected && paints && 'outline outline-2 outline-foreground-accent-muted',
    interactionState === 'disabled' && 'opacity-50 cursor-not-allowed',
    dragging && 'cursor-grabbing',
    dragging && shadow && paints && 'shadow-(--canvas-node-shadow-lifted)',
  ]
    .filter(Boolean)
    .join(' ');
}

export interface BaseContainerProps {
  isSelected?: boolean;
  isHovered?: boolean;
  isStacked?: boolean;
  shape?: NodeShape;
  interactionState?: string;
  executionStatus?: ElementStatusValues;
  validationStatus?: ValidationErrorSeverity;
  suggestionType?: SuggestionType;
  hasFooter?: boolean;
  background?: string;
  loading?: boolean;
  shadow?: boolean;
  /** `'dense'` uses the `--canvas-node-shadow-dense-*` elevation at rest and on hover. */
  shadowType?: NodeShadowType;
  /**
   * Draws the node's fill and outline from a host-supplied path instead of the container's own
   * border, for shapes a border-radius cannot express (a diamond, a folded-corner document).
   */
  outlinePath?: NodeOutlinePath;
  /** `dashed` is BPMN's non-interrupting event and event sub-process border. */
  borderStyle?: 'solid' | 'dashed';
  /**
   * `strong` draws a full-strength border at rest (and the foreground color on hover), for
   * hosts where the border itself carries meaning (BPMN). Defaults to `default`.
   */
  borderTone?: 'default' | 'strong';
  /** Border (or outline stroke) width in px, for a host whose border width carries meaning. */
  borderWidth?: number;
  /**
   * A border color that wins over the rest, hover, selection and status colors, for a state
   * the host drives (a connection target, an invalid drop).
   */
  borderColor?: string;
  /**
   * Host content laid over the whole node, above its children: a "view" button on a collapsed
   * node, a badge, a scrim. The layer ignores the pointer; give interactive content
   * `pointer-events-auto`.
   */
  overlay?: React.ReactNode;
  children: React.ReactNode;
}

export const BaseContainer = ({
  isSelected,
  isHovered,
  isStacked,
  shape,
  interactionState,
  executionStatus,
  validationStatus,
  suggestionType,
  hasFooter,
  background,
  loading,
  shadow = true,
  shadowType,
  outlinePath,
  borderStyle,
  borderTone = 'default',
  borderWidth,
  borderColor,
  overlay,
  children,
}: BaseContainerProps) => {
  const activeStatus = suggestionType ?? validationStatus ?? executionStatus;

  // cn() is needed here because border-color classes from getStatusBorder,
  // hover, and selection states intentionally override the base `border-border`.
  const className = useMemo(() => {
    // An outline shape draws its own fill and outline, so the container drops both rather than
    // showing a rectangle behind the SVG.
    const drawnByOutline = !!outlinePath || isOutlineDrawnShape(shape);
    const strong = borderTone === 'strong';

    return cn(
      'relative flex items-center cursor-pointer',
      drawnByOutline
        ? 'bg-transparent border-0'
        : cn(
            'bg-surface-overlay border',
            strong ? 'border-foreground-muted' : 'border-border',
            borderStyle === 'dashed' && 'border-dashed',
            isRoundEndedShape(shape) ? 'rounded-full' : 'rounded-(--node-radius)'
          ),
      'w-(--node-w) h-(--node-h)',
      'outline-offset-0 transition-[box-shadow,border-color] duration-150',
      shadow &&
        !drawnByOutline &&
        (shadowType === 'dense'
          ? 'shadow-(--canvas-node-shadow-dense-rest)'
          : 'shadow-(--canvas-node-shadow-rest)'),
      isWideNodeShape(shape)
        ? 'flex-row justify-start gap-3 p-(--node-gap)'
        : 'flex-col justify-center',
      hasFooter && 'flex-wrap',
      getInteractionClasses({
        statusBorder: getStatusBorder(activeStatus),
        isHovered,
        isSelected,
        interactionState,
        shadow,
        shadowType,
        strongBorder: strong,
        paints: !drawnByOutline,
      }),
      isStacked && STACKED_LAYER_CLASS
    );
  }, [
    shape,
    hasFooter,
    activeStatus,
    isSelected,
    isHovered,
    isStacked,
    interactionState,
    shadow,
    shadowType,
    outlinePath,
    borderStyle,
    borderTone,
  ]);

  const hasOutline = !!outlinePath || isOutlineDrawnShape(shape);
  // An SVG fill takes a color, not a CSS image such as a gradient.
  const outlineFill = hasOutline && background && !isCssImage(background) ? background : undefined;
  const style = useMemo(() => {
    // An outline-drawn node takes a color as its path fill: on the container it would paint the
    // whole rectangle behind the shape. A gradient still paints the container, as it did before.
    const fill = outlineFill ? undefined : background;
    // The outline-drawn shape strokes its own width instead.
    const width = hasOutline ? undefined : borderWidth;
    // The selection ring is the container's outline, so the override colors it too.
    return fill || borderColor || width !== undefined
      ? { background: fill, borderColor, outlineColor: borderColor, borderWidth: width }
      : undefined;
  }, [outlineFill, background, borderColor, borderWidth, hasOutline]);

  return (
    <div
      data-testid="base-container"
      data-execution-status={executionStatus}
      data-interaction-state={interactionState}
      data-validation-status={validationStatus}
      data-suggestion-type={suggestionType}
      data-stacked={isStacked || undefined}
      className={className}
      style={style}
      aria-busy={loading || undefined}
    >
      {hasOutline && (
        <BaseNodeOutline
          shape={isOutlineDrawnShape(shape) ? shape : undefined}
          path={outlinePath}
          isSelected={isSelected}
          isHovered={isHovered}
          isDragging={interactionState === 'drag'}
          shadow={shadow}
          shadowType={shadowType}
          status={activeStatus}
          fill={outlineFill}
          stroke={borderColor}
          borderStyle={borderStyle}
          borderTone={borderTone}
          strokeWidth={borderWidth}
        />
      )}
      {children}
      {overlay != null && (
        <div
          data-testid="base-container-overlay"
          className="pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
        >
          {overlay}
        </div>
      )}
    </div>
  );
};
