import {
  NodeResizeControl,
  type OnResize,
  type OnResizeEnd,
  type OnResizeStart,
  type Position,
  type ShouldResize,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { cn } from '@uipath/apollo-wind';
import { memo, type ReactNode, useMemo } from 'react';
import type { ContainerResizeMinimums } from '../../utils/container';
import { CanvasIcon } from '../../utils/icon-registry';
import type { HandleActionEvent } from '../ButtonHandle';
import { ButtonHandles } from '../ButtonHandle';
import { CanvasTooltip } from '../CanvasTooltip';
import { COLLAPSED_CONTAINER_LAYOUT, type CollapsedDecorations } from './ContainerNode.collapse';
import {
  BODY_FRAME_CLASSES,
  DEFAULT_RESIZE_MINIMUMS,
  RESIZE_CONTROL_STYLE,
  RESIZE_CONTROLS,
} from './ContainerNode.constants';
import type { ContainerHandleGroup } from './ContainerNode.helpers';
import type { ContainerBodyFrame, ContainerEmptyStateContext } from './ContainerNode.types';

export interface CollapseToggleProps {
  collapsed: boolean;
  label: string;
  onToggle: () => void;
  /** Shows the expand or collapse icon in place of `icon`: the node is hovered or selected. */
  revealed: boolean;
  /** The header's own icon, shown until the toggle is revealed. */
  icon?: ReactNode;
}

/**
 * The expand or collapse button, in the header icon's place. It shows the header icon at rest and
 * the expand or collapse icon when the node is hovered or selected, when the button has keyboard
 * focus, and always on a device without hover.
 */
export function CollapseToggle({
  collapsed,
  label,
  onToggle,
  revealed,
  icon,
}: CollapseToggleProps) {
  return (
    <CanvasTooltip content={label} placement="top" stopEscapePropagation>
      <button
        type="button"
        aria-label={label}
        aria-expanded={!collapsed}
        data-testid="container-node-collapse-toggle"
        data-revealed={revealed || undefined}
        onClick={(event) => {
          // The click toggles the node; it should not also reach the canvas as a node click.
          event.stopPropagation();
          onToggle();
        }}
        className={cn(
          'group/toggle nodrag nopan',
          '-m-1 flex size-6 shrink-0 items-center justify-center rounded-md text-foreground-muted',
          'transition-colors hover:bg-surface-hover hover:text-foreground',
          'focus-visible:outline-2 focus-visible:outline-brand'
        )}
      >
        {icon != null && (
          <span
            data-testid="container-node-collapse-toggle-icon"
            className={cn(
              'items-center group-focus-visible/toggle:hidden [@media(hover:none)]:hidden',
              revealed ? 'hidden' : 'flex'
            )}
          >
            {icon}
          </span>
        )}
        <span
          className={cn(
            'items-center group-focus-visible/toggle:flex [@media(hover:none)]:flex',
            revealed || icon == null ? 'flex' : 'hidden'
          )}
        >
          <CanvasIcon icon={collapsed ? 'maximize' : 'minimize'} size={16} />
        </span>
      </button>
    </CanvasTooltip>
  );
}

/**
 * Section titles and group brackets of a collapsed container, as StageNode draws them. Positions
 * come in node coordinates; this layer sits inside the border, so it shifts them by the border.
 */
export const CollapsedDecorationsLayer = memo(function CollapsedDecorationsLayer({
  decorations,
}: {
  decorations: CollapsedDecorations;
}) {
  const l = COLLAPSED_CONTAINER_LAYOUT;
  const left = l.paddingX;
  const bracketLeft = left + l.bracketOffset;
  return (
    <div className="pointer-events-none absolute inset-0" data-testid="collapsed-decorations">
      {decorations.sections.map((section) => (
        <div
          key={section.id}
          data-testid={`collapsed-section-${section.id}`}
          className="absolute flex items-center text-xs font-bold text-foreground-muted"
          style={{ top: section.top - l.border, left, height: l.sectionHeaderHeight }}
        >
          {section.label}
        </div>
      ))}
      {decorations.groups.map((group) => (
        <div
          key={group.top}
          data-testid="collapsed-group"
          className="absolute"
          style={{
            top: group.top - l.border,
            left: bracketLeft,
            width: l.bracketWidth,
            height: group.height,
          }}
        >
          <div className="absolute inset-0 border-[1.5px] border-r-0 border-(--canvas-border-de-emp)" />
          {group.label ? (
            <span
              // Rotated, its width runs along the bracket: keep it within the group's height.
              style={{ maxWidth: group.height }}
              className={cn(
                'absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90',
                'truncate bg-(--canvas-background) px-1.5 text-xs capitalize',
                'tracking-[0.3px] text-(--canvas-foreground-de-emp)'
              )}
            >
              {group.label}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
});

export function EmptyStateRender({
  render,
  ...ctx
}: ContainerEmptyStateContext & { render: (ctx: ContainerEmptyStateContext) => ReactNode }) {
  return <>{render(ctx)}</>;
}

export function EmptyState({
  label,
  onAddFirstChild,
}: {
  label: string;
  onAddFirstChild: () => void;
}) {
  return (
    <CanvasTooltip content={label} placement="top" stopEscapePropagation>
      <button
        type="button"
        onClick={onAddFirstChild}
        aria-label={label}
        className={cn(
          'nodrag nopan',
          'pointer-events-auto flex h-8 w-8 items-center justify-center rounded-xl',
          'border border-border bg-surface-overlay text-foreground',
          'shadow-(--canvas-node-shadow-lifted)',
          'transition-colors',
          'hover:bg-surface-hover hover:border-brand'
        )}
      >
        <CanvasIcon icon="plus" size={14} />
      </button>
    </CanvasTooltip>
  );
}

export const BodyFrame = memo(function BodyFrame({
  testId,
  frame,
  radiusClassName,
  isEmpty,
  isLoading,
}: {
  testId: string;
  frame: ContainerBodyFrame;
  radiusClassName: string;
  isEmpty?: boolean;
  isLoading?: boolean;
}) {
  return (
    <div
      data-testid={testId}
      data-empty={isEmpty ? 'true' : 'false'}
      data-body-frame={frame}
      className={cn(
        'relative m-2.5 flex flex-1 bg-transparent',
        radiusClassName,
        BODY_FRAME_CLASSES[frame],
        // Oversized spread on purpose: the parent rounded-[19px] clip layer (not this value)
        // defines the matte's outer edge. Shrinking it back reintroduces the corner gaps.
        'shadow-[0_0_0_200px_var(--surface-overlay)]',
        'pointer-events-none'
      )}
    >
      {isLoading ? (
        <div className="m-6 h-14 w-full animate-pulse rounded-[18px] bg-(--canvas-background-overlay)" />
      ) : null}
    </div>
  );
});

export interface ResizeControlsProps {
  /** Smallest width (`left`/`right`) and height (`top`/`bottom`) each corner control allows. */
  minimums?: ContainerResizeMinimums;
  onResize: OnResize;
  onResizeStart: OnResizeStart;
  onResizeEnd: OnResizeEnd;
  /** Return `false` to skip a step of the drag, say one that would collide. */
  shouldResize?: ShouldResize;
}

export const ResizeControls = memo(function ResizeControls({
  minimums = DEFAULT_RESIZE_MINIMUMS,
  onResize,
  onResizeStart,
  onResizeEnd,
  shouldResize,
}: ResizeControlsProps) {
  return (
    <>
      {RESIZE_CONTROLS.map(({ position, widthSide, heightSide, cursor }) => (
        <NodeResizeControl
          key={position}
          style={RESIZE_CONTROL_STYLE}
          position={position}
          minWidth={minimums[widthSide]}
          minHeight={minimums[heightSide]}
          onResizeStart={onResizeStart}
          onResize={onResize}
          onResizeEnd={onResizeEnd}
          shouldResize={shouldResize}
        >
          <div
            className="absolute bottom-0 right-0 h-5 w-5 pointer-events-auto"
            style={{ cursor }}
          />
        </NodeResizeControl>
      ))}
    </>
  );
});

export const ResizeCornerIndicators = memo(function ResizeCornerIndicators({
  testIdPrefix,
  visible,
}: {
  testIdPrefix: string;
  visible: boolean;
}) {
  return (
    <>
      {RESIZE_CONTROLS.map(({ position, indicatorClassName }) => (
        <div
          key={position}
          aria-hidden
          data-testid={`${testIdPrefix}-resize-corner-indicator-${position}`}
          className={cn(
            'pointer-events-none absolute h-2 w-2 rounded-full bg-brand transition-opacity',
            indicatorClassName,
            visible ? 'opacity-100' : 'opacity-0'
          )}
        />
      ))}
    </>
  );
});

type SharedHandleGroupProps = {
  nodeId: string;
  selected: boolean;
  hovered: boolean;
  shouldShowHandles: boolean;
  showAddButton: boolean;
  isLocked: boolean;
  showNotches: boolean;
  nodeWidth: number;
  nodeHeight: number;
  connectedHandleIds: ReadonlySet<string>;
  onHandleAction: (event: HandleActionEvent) => void;
};

type HandleGroupsProps = SharedHandleGroupProps & {
  groups: ContainerHandleGroup[];
};

export function HandleGroups({ groups, ...handleGroupProps }: HandleGroupsProps) {
  if (groups.length === 0) return null;

  return (
    <>
      {groups.map((group, groupIndex) => (
        <HandleGroup
          key={`${group.boundary}:${group.position}:${groupIndex}`}
          {...handleGroupProps}
          group={group}
        />
      ))}
    </>
  );
}

type HandleGroupProps = SharedHandleGroupProps & {
  group: ContainerHandleGroup;
};

function HandleGroup({
  nodeId,
  group,
  selected,
  hovered,
  shouldShowHandles,
  showAddButton,
  isLocked,
  showNotches,
  nodeWidth,
  nodeHeight,
  connectedHandleIds,
  onHandleAction,
}: HandleGroupProps) {
  const groupVisible = shouldShowHandles && (group.visible ?? true);
  const position = group.position as Position;
  const enhancedHandles = useMemo(
    () =>
      group.handles.map((handle) => {
        const stacked = group.stackedHandleIds;
        if (stacked && stacked.length === 0) {
          // Hidden under a collapsed side's one handle: anchors its edges, never shows.
          return { ...handle, showHandle: false, handleVisibility: undefined, showButton: false };
        }
        const showHandle =
          (stacked ?? [handle.id]).some((stackedId) => connectedHandleIds.has(stackedId)) ||
          groupVisible;
        // A hidden group keeps its handles hidden, whatever their `handleVisibility`.
        const handleVisibility = (group.visible ?? true) ? handle.handleVisibility : undefined;

        if (group.boundary === 'inner') {
          return {
            ...handle,
            showHandle,
            handleVisibility,
            showButton: false,
            onAction: undefined,
          };
        }

        return {
          ...handle,
          showHandle,
          handleVisibility,
          showButton: handle.showButton,
          onAction: handle.onAction ?? onHandleAction,
        };
      }),
    [
      group.boundary,
      group.handles,
      group.visible,
      group.stackedHandleIds,
      connectedHandleIds,
      groupVisible,
      onHandleAction,
    ]
  );

  return (
    <ButtonHandles
      nodeId={nodeId}
      handles={enhancedHandles}
      position={position}
      connectionPosition={group.connectionPosition}
      selected={selected}
      hovered={hovered}
      showAddButton={showAddButton}
      isLocked={isLocked}
      showNotches={showNotches}
      customPositionAndOffsets={group.customPositionAndOffsets}
      nodeWidth={nodeWidth}
      nodeHeight={nodeHeight}
      portalActions={group.boundary === 'outer'}
    />
  );
}
