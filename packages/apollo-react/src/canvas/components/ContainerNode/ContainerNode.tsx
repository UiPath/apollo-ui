import { useReactFlow, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { cn } from '@uipath/apollo-wind';
import { memo, useCallback, useMemo, useState } from 'react';
import { useSafeLingui } from '../../../i18n';
import { useOptionalNodeTypeRegistry } from '../../core';
import {
  useElementValidationStatus,
  useNodeExecutionState,
  useToolbarActionStoreContext,
} from '../../hooks';
import type { SuggestionType } from '../../types';
import { resolveAdornments } from '../../utils/adornment-resolver';
import {
  DEFAULT_CONTAINER_HEIGHT,
  DEFAULT_CONTAINER_MIN_HEIGHT,
  DEFAULT_CONTAINER_MIN_WIDTH,
  DEFAULT_CONTAINER_WIDTH,
} from '../../utils/container';
import { resolveDisplay, resolveHandles } from '../../utils/manifest-resolver';
import {
  resolveNodeHandleAffordances,
  selectIsConnecting,
  snapToGrid,
} from '../../utils/NodeUtils';
import { areNodePropsEqualIgnoringPosition } from '../../utils/nodePropsEqual';
import { resolveToolbar } from '../../utils/toolbar-resolver';
import { useBaseCanvasMode } from '../BaseCanvas/BaseCanvasModeProvider';
import { useConnectedHandles } from '../BaseCanvas/ConnectedHandlesContext';
import { useIsNodeReadOnly } from '../BaseCanvas/ReadOnlyNodesContext';
import { useSelectionState } from '../BaseCanvas/SelectionStateContext';
import type { NodeAdornments, NodeStatusContext } from '../BaseNode/BaseNode.types';
import { BaseBadgeSlot } from '../BaseNode/BaseNodeBadgeSlot';
import { getStatusBorder } from '../BaseNode/BaseNodeContainer';
import { MissingManifestNode } from '../BaseNode/BaseNodeMissingManifest';
import type { InlineLabelValues } from '../BaseNode/useInlineLabelEditing';
import type { HandleActionEvent } from '../ButtonHandle';
import { drawsAddButton, getWrappedLabelClearance } from '../ButtonHandle/ButtonHandleLayoutUtils';
import { NodeToolbar } from '../Toolbar';
import { TOOLBAR_OFFSET } from '../Toolbar/NodeToolbar/NodeToolbar';
import { lockToolbarConfig } from '../Toolbar/NodeToolbar/NodeToolbar.utils';
import {
  COLLAPSED_CONTAINER_LAYOUT,
  COLLAPSED_HEADER_CENTER_Y,
  type CollapsedDecorations,
} from './ContainerNode.collapse';
import { resolveContainerNodeConfig } from './ContainerNode.config';
import {
  ACCENT_BORDER_CLASSES,
  ACCENT_ICON_CLASSES,
  ADORNMENT_SLOT_POSITIONS,
  ADORNMENT_SLOT_SHAPES,
  DEFAULT_CONTAINER_ICON,
  EMPTY_DATA,
  LOOP_KIND,
  RADIUS_CLASSES,
} from './ContainerNode.constants';
import { resolveContainerHandleGroups, stackCollapsedHandleGroups } from './ContainerNode.helpers';
import {
  resolveContainerHandleConfigurations,
  resolveInteractionState,
  useContainerNodeInternalsRefresh,
  useContainerResizeMinimums,
  useHasChildNodes,
  useStoredNodeHeight,
} from './ContainerNode.hooks';
import type { ContainerNodeProps } from './ContainerNode.types';
import { Header, type HeaderLabelEditingStrings } from './ContainerNodeHeader';
import {
  AddChildButton,
  BodyFrame,
  CollapsedDecorationsLayer,
  CollapseToggle,
  EmptyState,
  EmptyStateRender,
  HandleGroups,
  ResizeControls,
  ResizeCornerIndicators,
} from './ContainerNodeParts';

function ContainerNodeComponent(props: ContainerNodeProps) {
  const {
    id,
    type,
    data,
    selected = false,
    dragging = false,
    width = 0,
    height = 0,
    onAddFirstChild,
    onResize,
    onResizeStart,
    onResizeEnd,
    toolbarConfig: toolbarConfigProp,
    adornments: adornmentsProp,
    executionStatusOverride,
    suggestionType: suggestionTypeProp,
    renderHeader,
    renderEmptyState,
    collapsed: collapsedProp,
    onToggleCollapsed,
    onAddChild,
    addChildLabel,
    className,
    defaults,
  } = props;
  const { updateNodeData } = useReactFlow();
  const nodeTypeRegistry = useOptionalNodeTypeRegistry();
  const { _ } = useSafeLingui();
  const [isHovered, setIsHovered] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const resolvedData = data ?? EMPTY_DATA;
  const isCollapsed = collapsedProp ?? (resolvedData as { collapsed?: unknown }).collapsed === true;
  const isLoading = !!resolvedData.loading;
  const suggestionType =
    suggestionTypeProp ?? (resolvedData as { suggestionType?: SuggestionType }).suggestionType;
  const manifest = useMemo(() => nodeTypeRegistry?.getManifest(type), [nodeTypeRegistry, type]);
  const { mode } = useBaseCanvasMode();
  const isDesignMode = mode === 'design';
  const isNodeReadOnly = useIsNodeReadOnly(id);
  const canEditNode = isDesignMode && !isNodeReadOnly;
  const connectedHandleIds = useConnectedHandles(id);
  const { multipleNodesSelected } = useSelectionState();
  const isConnecting = useStore(selectIsConnecting);
  const hasEmptyState = !!onAddFirstChild || !!renderEmptyState;
  const hasChildNodes = useHasChildNodes(id, isDesignMode && hasEmptyState);

  const executionState = useNodeExecutionState(id);
  const validationState = useElementValidationStatus(id);

  const statusContext: NodeStatusContext = useMemo(
    () => ({
      nodeId: id,
      executionState: executionStatusOverride ?? executionState,
      validationState,
      isConnecting,
      isSelected: selected,
      isDragging: dragging,
      mode,
    }),
    [
      dragging,
      executionStatusOverride,
      executionState,
      id,
      isConnecting,
      mode,
      selected,
      validationState,
    ]
  );

  const executionStatus =
    executionStatusOverride ??
    (typeof executionState === 'string' ? executionState : executionState?.status);

  const display = useMemo(
    () => resolveDisplay(manifest?.display, { ...resolvedData, nodeId: id }),
    [manifest?.display, id, resolvedData]
  );

  const instanceDisplay = (resolvedData as { display?: { subLabel?: unknown } }).display;
  const instanceSubLabel =
    typeof instanceDisplay?.subLabel === 'string' ? instanceDisplay.subLabel : undefined;
  const config = resolveContainerNodeConfig(props, manifest?.display?.container, instanceSubLabel);
  const isLoop = config.kind === LOOP_KIND;
  const displayTitle =
    display.label ?? defaults?.title ?? _({ id: 'container-node.title', message: 'Container' });
  // `resolveDisplay` returns '' for a missing icon, so fall back on falsy, not nullish.
  const displayIcon = display.icon || defaults?.icon || DEFAULT_CONTAINER_ICON;
  const emptyStateLabel =
    config.emptyStateLabel ??
    _({ id: 'container-node.add-node', message: 'Add node to container' });
  const collapseToggleLabel = isCollapsed
    ? _({ id: 'container-node.expand', message: 'Expand' })
    : _({ id: 'container-node.collapse', message: 'Collapse' });
  const labelEditing = useMemo<HeaderLabelEditingStrings>(
    () => ({
      titlePlaceholder: _({ id: 'container-node.edit.title-placeholder', message: 'Name' }),
      subtitlePlaceholder: _({
        id: 'container-node.edit.subtitle-placeholder',
        message: 'Description',
      }),
      titleAriaLabel: _({ id: 'container-node.edit.title', message: 'Edit container name' }),
      subtitleAriaLabel: _({
        id: 'container-node.edit.subtitle',
        message: 'Edit container description',
      }),
    }),
    [_]
  );
  const handleLabelChange = useCallback(
    (values: Partial<InlineLabelValues>) => {
      // Same write path as BaseNode: empty values are removed so the manifest
      // label (or subtitle) shows again.
      const nextDisplay: Record<string, unknown> = { ...(resolvedData.display ?? {}) };
      for (const key of Object.keys(values) as (keyof InlineLabelValues)[]) {
        if (values[key]) {
          nextDisplay[key] = values[key];
        } else {
          delete nextDisplay[key];
        }
      }
      updateNodeData(id, { display: nextDisplay });
    },
    [id, resolvedData.display, updateNodeData]
  );
  const radiusClasses = RADIUS_CLASSES[config.radius];
  const hasAccent = config.accent !== 'default';
  const isDropTarget = resolvedData.isDropTarget === true;
  const containerWidth = width || DEFAULT_CONTAINER_WIDTH;
  const containerHeight = height || DEFAULT_CONTAINER_HEIGHT;
  // Collapsed, the node is as tall as the host makes it, or else as tall as its header.
  const collapsedHeight = useStoredNodeHeight(id, isCollapsed);
  const collapsedDecorations = isCollapsed
    ? (resolvedData as { collapsedDecorations?: CollapsedDecorations }).collapsedDecorations
    : undefined;
  const resizeControlsMounted = isDesignMode && !dragging && !isCollapsed;
  const resizeControlsVisible = resizeControlsMounted && (selected || isResizing);
  const resizeMinimumsEnabled = resizeControlsMounted && (selected || isHovered || isResizing);
  const resizeMinimums = useContainerResizeMinimums(
    id,
    containerWidth,
    containerHeight,
    resizeMinimumsEnabled
  );
  // Collapsed, the card has a fixed width whatever the expanded width is.
  const nodeBoxWidth = isCollapsed ? COLLAPSED_CONTAINER_LAYOUT.width : containerWidth;
  const nodeSizeStyle = {
    width: nodeBoxWidth,
    height: isCollapsed ? collapsedHeight : containerHeight,
    minWidth: isCollapsed ? undefined : DEFAULT_CONTAINER_MIN_WIDTH,
    minHeight: isCollapsed ? undefined : DEFAULT_CONTAINER_MIN_HEIGHT,
  };

  // This node's own canvas store, so side-by-side canvases keep separate toolbars.
  const toolbarActionStore = useToolbarActionStoreContext();

  const toolbarConfig = useMemo(() => {
    if (toolbarConfigProp !== undefined) {
      return toolbarConfigProp === null ? undefined : toolbarConfigProp;
    }

    return manifest ? resolveToolbar(manifest, statusContext, data, toolbarActionStore) : undefined;
  }, [data, manifest, statusContext, toolbarConfigProp, toolbarActionStore]);

  // Matches BaseNode: a locked container keeps its toolbar with every action
  // disabled rather than hiding it. See `lockToolbarConfig` for why.
  const effectiveToolbarConfig = useMemo(
    () => (toolbarConfig && isNodeReadOnly ? lockToolbarConfig(toolbarConfig) : toolbarConfig),
    [toolbarConfig, isNodeReadOnly]
  );

  const adornments: NodeAdornments = useMemo(
    () => ({
      ...resolveAdornments(statusContext, { hideExecutionStatusAdornment: true }),
      ...(adornmentsProp ?? {}),
    }),
    [adornmentsProp, statusContext]
  );
  const hasTopLeftAdornment = !!adornments.topLeft;
  const hasTopRightAdornment = !!adornments.topRight;

  const resolvedHandleGroups = useMemo(() => {
    const handleConfigurations = resolveContainerHandleConfigurations(
      manifest?.handleConfiguration,
      resolvedData
    );
    return resolveHandles(handleConfigurations, { ...resolvedData, nodeId: id });
  }, [manifest?.handleConfiguration, id, resolvedData]);
  const containerHandleGroups = useMemo(() => {
    const groups = resolveContainerHandleGroups(resolvedHandleGroups);
    // Collapsed, each side's outer handles stack into one on the header; the rest, and the inner
    // handles, stay mounted but hidden so their edges keep an anchor.
    return isCollapsed ? stackCollapsedHandleGroups(groups, COLLAPSED_HEADER_CENTER_Y) : groups;
  }, [resolvedHandleGroups, isCollapsed]);
  // Not `height`: it falls back to the measured one, which can still be the expanded size. 0 makes
  // the handles fall back to percentage positions along the collapsed side.
  const handleGroupsHeight = isCollapsed ? (collapsedHeight ?? 0) : containerHeight;

  useContainerNodeInternalsRefresh(id, containerHandleGroups, nodeBoxWidth, handleGroupsHeight);

  // Clears a wrapped outer label on the toolbar's side; inner labels sit inside the container. A
  // wrapped label grows away from the node, so it only pushes a toolbar above or below it.
  const toolbarPosition = effectiveToolbarConfig?.position ?? 'top';
  const { wrappedLabelClearance, sideHasAddButton } = useMemo(() => {
    const side = containerHandleGroups.filter(
      (group) =>
        group.boundary === 'outer' && group.position === toolbarPosition && group.visible !== false
    );
    return {
      wrappedLabelClearance:
        toolbarPosition === 'top' || toolbarPosition === 'bottom'
          ? Math.max(0, ...side.map((group) => getWrappedLabelClearance(group.handles)))
          : 0,
      // Every outer source gets the container's add action, so it shows a "+" unless it opts out,
      // as does a target that opts in with `incomingAddButton`.
      sideHasAddButton: side.some((group) => group.handles.some(drawsAddButton)),
    };
  }, [containerHandleGroups, toolbarPosition]);

  const handleResize = useCallback(
    (_event: unknown, params: { width: number; height: number }) => {
      onResize?.({
        width: snapToGrid(params.width),
        height: snapToGrid(params.height),
      });
    },
    [onResize]
  );
  const handleResizeStart = useCallback(() => {
    setIsResizing(true);
    onResizeStart?.();
  }, [onResizeStart]);
  const handleResizeEnd = useCallback(() => {
    setIsResizing(false);
    if (onResizeEnd) {
      queueMicrotask(onResizeEnd);
    }
  }, [onResizeEnd]);

  const handleEmptyClick = useCallback(() => {
    onAddFirstChild?.();
  }, [onAddFirstChild]);

  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);
  const handleHandleAction = useCallback((_event: HandleActionEvent) => {
    setIsHovered(false);
  }, []);

  // Resize stays enabled when locked: size, like position, is layout rather
  // than content. Only the structural controls are gated.
  const { shouldShowHandles, showAddButton: showHandleAddButtons } = resolveNodeHandleAffordances({
    isConnecting,
    selected,
    hovered: isHovered,
    dragging,
    canEdit: canEditNode,
    multipleNodesSelected,
  });
  const showEmptyState = canEditNode && !hasChildNodes && hasEmptyState && !isCollapsed;

  // Only once a wrapped label needs clearing, so the toolbar is otherwise as it was. A "+" shows on
  // the same condition its ButtonHandles use, and then the toolbar clears whichever reaches further.
  const clearsShownAddButton =
    wrappedLabelClearance > 0 &&
    sideHasAddButton &&
    showHandleAddButtons &&
    (selected || isHovered);
  const wrappedLabelToolbarOffset =
    wrappedLabelClearance === 0
      ? undefined
      : clearsShownAddButton
        ? Math.max(wrappedLabelClearance, TOOLBAR_OFFSET.button)
        : wrappedLabelClearance;

  const interactionState = resolveInteractionState(dragging, selected, isHovered);
  const activeStatus = suggestionType ?? validationState?.validationStatus ?? executionStatus;
  const statusBorder = getStatusBorder(activeStatus);
  const hasStatusBorder = statusBorder.length > 0;

  if (!manifest) {
    return (
      <div
        className="relative"
        style={nodeSizeStyle}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <MissingManifestNode
          type={type}
          isSelected={selected}
          isHovered={isHovered}
          interactionState={interactionState}
        />
      </div>
    );
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a canvas node is not a form group; <fieldset> would add form semantics and default styles
    <div
      role="group"
      aria-label={displayTitle}
      data-container
      data-container-kind={config.kind}
      data-loop-container={isLoop ? '' : undefined}
      data-selected={selected ? 'true' : 'false'}
      data-execution-status={executionStatus}
      data-interaction-state={interactionState}
      data-suggestion-type={suggestionType}
      data-validation-status={validationState?.validationStatus}
      aria-busy={resolvedData.loading || undefined}
      className={cn(
        'group/loop-shell relative box-border flex w-full flex-col overflow-visible',
        // Collapsed, the node is a list card like StageNode's, and its height comes from the
        // stored node height or the header, not the wrapper.
        isCollapsed
          ? 'rounded-2xl border-2 border-(--canvas-border-de-emp) bg-(--canvas-background)'
          : cn('h-full border bg-transparent', radiusClasses.root),
        'transition-[border-color,box-shadow,opacity] shadow-(--canvas-node-shadow-rest)',
        config.borderStyle === 'dashed' && 'border-dashed',
        !isCollapsed && ACCENT_BORDER_CLASSES[config.accent],
        statusBorder,
        isHovered && 'shadow-(--canvas-node-shadow-hover)',
        isHovered && !hasStatusBorder && !hasAccent && 'border-border-hover',
        selected && 'outline-2 outline-foreground-accent-muted',
        selected && isCollapsed && !hasStatusBorder && 'border-(--canvas-primary)',
        isDropTarget && 'bg-surface-hover outline-2 outline-brand',
        interactionState === 'drag' && 'cursor-grabbing shadow-(--canvas-node-shadow-lifted)',
        className
      )}
      style={{
        ...nodeSizeStyle,
        ...(display.background ? { background: display.background } : {}),
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Clip the surface-overlay matte to the card's inner edge so it never overshoots or
          falls short at the corners. The clip radius is the container radius minus the 1px border. */}
      <div
        className={cn(
          'isolate flex flex-col overflow-hidden',
          // Collapsed, the header gives the node its height when the host sets none.
          isCollapsed
            ? 'relative flex-1 rounded-[14px]'
            : cn('absolute inset-0', radiusClasses.clip)
        )}
      >
        <Header
          testId={isLoop ? 'loop-node-header' : 'container-node-header'}
          title={displayTitle}
          icon={displayIcon}
          iconClassName={ACCENT_ICON_CLASSES[config.accent]}
          subtitle={config.subtitle}
          badges={config.headerBadges}
          end={config.headerEnd}
          collapseToggle={
            onToggleCollapsed ? (
              <CollapseToggle
                collapsed={isCollapsed}
                label={collapseToggleLabel}
                onToggle={onToggleCollapsed}
              />
            ) : undefined
          }
          addChild={
            onAddChild && canEditNode && !isLoading ? (
              <AddChildButton
                label={addChildLabel ?? _({ id: 'container-node.add-child', message: 'Add node' })}
                onAdd={onAddChild}
              />
            ) : undefined
          }
          collapsed={isCollapsed}
          renderHeader={renderHeader}
          loading={isLoading}
          editable={config.labelEditable && canEditNode && !isLoading}
          subtitleEditable={props.subtitle === undefined}
          editSubLabel={typeof config.subtitle === 'string' ? config.subtitle : ''}
          editingStrings={labelEditing}
          selected={selected}
          dragging={dragging}
          discardDraftOnReadonly={isNodeReadOnly}
          onLabelChange={handleLabelChange}
          radiusClassName={isCollapsed ? 'rounded-t-[14px]' : radiusClasses.header}
          hasTopLeftAdornment={hasTopLeftAdornment}
          hasTopRightAdornment={hasTopRightAdornment}
        />
        {isCollapsed ? (
          collapsedDecorations ? (
            <CollapsedDecorationsLayer decorations={collapsedDecorations} />
          ) : null
        ) : (
          <BodyFrame
            testId={isLoop ? 'loop-body-frame' : 'container-body-frame'}
            frame={config.bodyFrame}
            radiusClassName={radiusClasses.body}
            isEmpty={showEmptyState}
            isLoading={isLoading}
          />
        )}
      </div>
      {ADORNMENT_SLOT_POSITIONS.map((slot) =>
        adornments?.[slot] ? (
          <BaseBadgeSlot key={slot} position={ADORNMENT_SLOT_SHAPES[slot]} shape="rectangle">
            {adornments[slot]}
          </BaseBadgeSlot>
        ) : null
      )}
      {isCollapsed ? null : (
        <ResizeCornerIndicators
          testIdPrefix={isLoop ? 'loop' : 'container'}
          visible={resizeControlsVisible}
        />
      )}
      {resizeControlsMounted ? (
        <ResizeControls
          minimums={resizeMinimums}
          onResize={handleResize}
          onResizeStart={handleResizeStart}
          onResizeEnd={handleResizeEnd}
        />
      ) : null}
      {showEmptyState ? (
        <div
          className={cn(
            'pointer-events-none absolute left-1/2 top-1/2',
            '-translate-x-1/2 -translate-y-1/2'
          )}
        >
          {renderEmptyState ? (
            <div className="pointer-events-auto">
              <EmptyStateRender
                render={renderEmptyState}
                onAddFirstChild={onAddFirstChild ? handleEmptyClick : undefined}
                isLoading={isLoading}
              />
            </div>
          ) : (
            <EmptyState label={emptyStateLabel} onAddFirstChild={handleEmptyClick} />
          )}
        </div>
      ) : null}
      {effectiveToolbarConfig && (
        <NodeToolbar
          nodeId={id}
          config={effectiveToolbarConfig}
          expanded={selected || isHovered}
          hidden={dragging || multipleNodesSelected}
          offsetToolbar={wrappedLabelToolbarOffset}
          clearsAddButton={clearsShownAddButton}
          portalToNodeOverlay
        />
      )}
      <HandleGroups
        nodeId={id}
        groups={containerHandleGroups}
        selected={selected}
        hovered={isHovered}
        shouldShowHandles={shouldShowHandles}
        showAddButton={showHandleAddButtons}
        isLocked={!canEditNode}
        showNotches={shouldShowHandles}
        nodeWidth={nodeBoxWidth}
        nodeHeight={handleGroupsHeight}
        connectedHandleIds={connectedHandleIds}
        onHandleAction={handleHandleAction}
      />
    </div>
  );
}

/**
 * A node whose children sit inside it. Header, badges, body frame, empty state
 * and outer frame can each be customized through props or `display.container`
 * in the manifest. `LoopNode` is a preset of this component.
 */
export const ContainerNode = memo(ContainerNodeComponent, areNodePropsEqualIgnoringPosition);
