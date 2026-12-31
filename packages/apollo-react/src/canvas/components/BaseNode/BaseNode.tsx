import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { Position, useReactFlow, useStore } from '@uipath/apollo-react/canvas/xyflow/react';
import { cn, Skeleton } from '@uipath/apollo-wind';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_NODE_SIZE,
  DEFAULT_RECTANGLE_NODE_WIDTH,
  GRID_SPACING,
  NODE_BADGE_SIZE,
  NODE_BORDER_SIZE,
  NODE_COMPACT_ICON_RATIO,
  NODE_COMPACT_INNER_SHAPE_RATIO,
  NODE_CONTAINER_RADIUS_RATIO,
  NODE_HEIGHT_DEFAULT,
  NODE_HEIGHT_FOOTER_BUTTON,
  NODE_HEIGHT_FOOTER_DOUBLE,
  NODE_HEIGHT_FOOTER_SINGLE,
  NODE_INNER_ICON_RATIO,
  NODE_INNER_RADIUS_RATIO,
  NODE_INNER_SHAPE_RATIO,
  NODE_ROW_DEFAULT_WIDTH,
  NODE_ROW_HEIGHT,
} from '../../constants';
import { useNodeTypeRegistry } from '../../core';
import {
  useElementValidationStatus,
  useNodeExecutionState,
  useToolbarActionStoreContext,
} from '../../hooks';
import { useBatchedUpdateNodeInternals } from '../../hooks/useBatchedUpdateNodeInternals';
import { isRoundEndedShape, isWideNodeShape, type NodeShape } from '../../schema';
import type { HandleGroupManifest } from '../../schema/node-definition';
import { resolveAdornments } from '../../utils/adornment-resolver';
import { CanvasIcon, getIcon } from '../../utils/icon-registry';
import { resolveDisplay, resolveHandles } from '../../utils/manifest-resolver';
import { resolveNodeHandleAffordances, selectIsConnecting } from '../../utils/NodeUtils';
import { getSideHandleFloor } from '../../utils/node-size';
import { areNodePropsEqualIgnoringPosition } from '../../utils/nodePropsEqual';
import { resolveToolbar } from '../../utils/toolbar-resolver';
import { useBaseCanvasMode } from '../BaseCanvas/BaseCanvasModeProvider';
import { useCanvasTheme } from '../BaseCanvas/CanvasThemeContext';
import { useConnectedHandles } from '../BaseCanvas/ConnectedHandlesContext';
import { useIsNodeReadOnly } from '../BaseCanvas/ReadOnlyNodesContext';
import { useSelectionState } from '../BaseCanvas/SelectionStateContext';
import type { HandleActionEvent } from '../ButtonHandle/ButtonHandle';
import { drawsAddButton, getWrappedLabelClearance } from '../ButtonHandle/ButtonHandleLayoutUtils';
import { SmartHandle, SmartHandleProvider } from '../ButtonHandle/SmartHandle';
import { useButtonHandles } from '../ButtonHandle/useButtonHandles';
import { getExecutionStatusColor } from '../ExecutionStatusIcon/ExecutionStatusIcon';
import { InitialsBadge } from '../shared/InitialsBadge';
import type { NodeToolbarConfig } from '../Toolbar';
import { NodeToolbar } from '../Toolbar';
import { TOOLBAR_OFFSET } from '../Toolbar/NodeToolbar/NodeToolbar';
import { hideToolbarActions, lockToolbarConfig } from '../Toolbar/NodeToolbar/NodeToolbar.utils';
import type {
  BaseNodeData,
  FooterVariant,
  NodeAdornments,
  NodeStatusContext,
} from './BaseNode.types';
import { BaseBadgeSlot } from './BaseNodeBadgeSlot';
import { getNodeBadgeInset } from './BaseNodeBadgeSlot.utils';
import { useBaseNodeOverrideConfig } from './BaseNodeConfigContext';
import { BaseContainer, getStatusBorder } from './BaseNodeContainer';
import { BaseInnerShape } from './BaseNodeInnerShape';
import { MissingManifestNode } from './BaseNodeMissingManifest';
import { NodeLabel } from './NodeLabel';
import { RowLabel } from './RowLabel';
import { RowMenu } from './RowMenu';

/** Stable predicate used to hard-disable add buttons on read-only nodes. */
const NEVER_SHOW_ADD_BUTTON = () => false;

const getContainerWidth = (shape: NodeShape | undefined, width: number | undefined) => {
  const defaultWidth = isWideNodeShape(shape) ? DEFAULT_RECTANGLE_NODE_WIDTH : DEFAULT_NODE_SIZE;
  if (width && width !== DEFAULT_NODE_SIZE && width !== DEFAULT_RECTANGLE_NODE_WIDTH) {
    return width;
  }
  return defaultWidth;
};

// Intrinsic height: the fixed footer height when a footer is present, else the display's own
// height (`display.height`) or the default.
const getIntrinsicHeight = (
  hasFooter: boolean,
  footerVariant: FooterVariant | undefined,
  displayHeight: number | undefined
): number => {
  if (hasFooter) {
    switch (footerVariant) {
      case 'button':
        return NODE_HEIGHT_FOOTER_BUTTON;
      case 'single':
        return NODE_HEIGHT_FOOTER_SINGLE;
      case 'double':
        return NODE_HEIGHT_FOOTER_DOUBLE;
    }
  }
  return displayHeight ?? NODE_HEIGHT_DEFAULT;
};

const BaseNodeComponent = (props: NodeProps<Node<BaseNodeData>>) => {
  const { type, data, selected, id, dragging, width, parentId } = props;

  // Read runtime configuration from context (provided by parent node components)
  const {
    onHandleAction: onHandleActionProp,
    onHandleMouseEnter: onHandleMouseEnterProp,
    onHandleMouseLeave: onHandleMouseLeaveProp,
    onActionNeeded,
    shouldShowAddButtonFn: shouldShowAddButtonFnProp,
    shouldShowButtonHandleNotchesFn: shouldShowButtonHandleNotchesFnProp,
    toolbarConfig: toolbarConfigProp,
    hiddenToolbarActionIds,
    handleConfigurations: handleConfigurationsProp,
    adornments: adornmentsProp,
    suggestionType: suggestionTypeOverride,
    disabled,
    executionStatusOverride,
    labelTooltip,
    labelBackgroundColor,
    labelPlaceholder,
    subLabelPlaceholder,
    footerVariant,
    footerComponent,
    subLabelComponent,
    iconComponent,
  } = useBaseNodeOverrideConfig();
  // A `null` override suppresses styling; otherwise the override wins over `data.suggestionType`.
  const suggestionType =
    suggestionTypeOverride === null ? undefined : (suggestionTypeOverride ?? data.suggestionType);

  const updateNodeInternals = useBatchedUpdateNodeInternals();
  const { updateNodeData, updateNode, getNode } = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Height is driven by computedHeight (below), a pure function of handle count, footer and
  // `display.height`.
  // It never reads the measured height, so writing it back can't loop.

  // Get execution status from external source
  const executionState = useNodeExecutionState(id);
  const validationState = useElementValidationStatus(id);
  const nodeTypeRegistry = useNodeTypeRegistry();
  const { mode } = useBaseCanvasMode();
  const isNodeReadOnly = useIsNodeReadOnly(id);
  // Per-node read-only composes with canvas mode: a node is editable only in
  // design mode AND when not individually locked via readOnlyNodeIds.
  const canEdit = mode === 'design' && !isNodeReadOnly;

  // Use context for connected handles - O(1) lookup instead of O(edges) per node
  const connectedHandleIds = useConnectedHandles(id);

  const isConnecting = useStore(selectIsConnecting);
  const { multipleNodesSelected } = useSelectionState();

  const { isDarkMode } = useCanvasTheme();

  // Get manifest and resolve with instance data
  const manifest = useMemo(() => nodeTypeRegistry.getManifest(type), [type, nodeTypeRegistry]);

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
      id,
      executionStatusOverride,
      executionState,
      validationState,
      isConnecting,
      selected,
      dragging,
      mode,
    ]
  );

  // Callbacks: Use props only (no longer in data)
  const onHandleActionCallback = onHandleActionProp;
  // A locked node drops the custom predicate: predicates commonly OR in their
  // own conditions (`showAddButton || selected`), which would hand the button
  // back on selection. Canvas-mode readonly still honors it, as before.
  const shouldShowAddButtonFn = isNodeReadOnly ? NEVER_SHOW_ADD_BUTTON : shouldShowAddButtonFnProp;
  const shouldShowButtonHandleNotchesFn = shouldShowButtonHandleNotchesFnProp;

  // Use executionStatusOverride if provided, otherwise use hook value
  const executionStatus =
    executionStatusOverride ??
    (typeof executionState === 'string' ? executionState : executionState?.status);

  const display = useMemo(
    () => resolveDisplay(manifest?.display, { ...data, nodeId: id }),
    [manifest, data, id]
  );

  // Drillable (manifest) or collapsed (instance data) nodes render a decorative
  // stacked layer to signal they stand in for more than themselves.
  const isStacked = Boolean(manifest?.drillable || data?.isCollapsed);

  // Icon resolution: component prop > icon string > initials badge fallback.
  const Icon = useMemo(() => {
    if (iconComponent !== undefined) {
      return iconComponent;
    }
    if (display.icon) {
      const IconComponent = getIcon(display.icon);
      return IconComponent ? <IconComponent /> : null;
    }
    return <InitialsBadge name={display.label} size="var(--icon-size)" />;
  }, [iconComponent, display.icon, display.label]);

  // Resolve handles: context override > data override > manifest default
  const handleConfigurations = useMemo((): HandleGroupManifest[] => {
    // Priority 1: Context override (runtime configuration from parent wrapper components)
    if (handleConfigurationsProp && Array.isArray(handleConfigurationsProp)) {
      return handleConfigurationsProp;
    }

    // Priority 2: Per-instance override via node data
    const dataHandleConfigs = (data as Record<string, unknown>)?.handleConfigurations as
      | HandleGroupManifest[]
      | undefined;
    if (dataHandleConfigs && Array.isArray(dataHandleConfigs)) {
      return dataHandleConfigs;
    }

    // Priority 3: Manifest default
    if (!manifest) return [];
    // Pass nodeId and collapsed for collapse state lookup
    const resolved = resolveHandles(manifest.handleConfiguration, { ...data, nodeId: id });

    // Convert resolved handles to HandleGroupManifest format for ButtonHandle
    return resolved.map((group) => ({
      position: group.position,
      handles: group.handles.map((h) => ({
        id: h.id,
        type: h.type,
        handleType: h.handleType,
        label: h.label,
        visible: h.visible,
        showButton: h.showButton,
        incomingAddButton: h.incomingAddButton,
        labelVisibility: h.labelVisibility,
        labelWrap: h.labelWrap,
        notch: h.notch,
        handleVisibility: h.handleVisibility,
        constraints: h.constraints,
      })),
      visible: group.visible,
    }));
  }, [handleConfigurationsProp, manifest, data, id]);

  // This node's own canvas store, so side-by-side canvases keep separate toolbars.
  const toolbarActionStore = useToolbarActionStoreContext();

  // Toolbar config resolution with priority: props > manifest
  const resolvedToolbarConfig = useMemo(() => {
    // Priority 1: Prop override (runtime callbacks)
    // - undefined: use manifest default
    // - null: explicitly no toolbar
    // - object: use provided config
    if (toolbarConfigProp !== undefined) {
      return toolbarConfigProp === null ? undefined : toolbarConfigProp;
    }

    // Priority 2: Manifest default
    return manifest
      ? resolveToolbar(manifest, statusContext, undefined, toolbarActionStore)
      : undefined;
  }, [toolbarConfigProp, manifest, statusContext, toolbarActionStore]);

  const toolbarConfig = useMemo(
    () => hideToolbarActions(resolvedToolbarConfig, hiddenToolbarActionIds),
    [resolvedToolbarConfig, hiddenToolbarActionIds]
  );

  // A locked node keeps its toolbar and disables it rather than hiding it. See
  // `lockToolbarConfig` for why.
  const effectiveToolbarConfig = useMemo(
    (): NodeToolbarConfig | undefined =>
      toolbarConfig && isNodeReadOnly ? lockToolbarConfig(toolbarConfig) : toolbarConfig,
    [toolbarConfig, isNodeReadOnly]
  );

  // Adornments resolution: use default resolver, then override with props if provided
  const adornments: NodeAdornments = useMemo(() => {
    const adornmentsFromProps = adornmentsProp ?? {};
    const adornmentsFromResolver = resolveAdornments(statusContext);

    return {
      ...adornmentsFromResolver,
      ...adornmentsFromProps,
    };
  }, [adornmentsProp, statusContext]);

  // Computed node height: max of the side-handle floor and the intrinsic height (a footer's,
  // else a wide shape's `display.height`, else the default). Pure (never reads the measured
  // `height`); written to node.height below as the authoritative size, so node content is
  // expected to fit within it.
  const isRow = data.layout === 'row';
  const computedHeight = useMemo(
    () =>
      isRow
        ? NODE_ROW_HEIGHT
        : Math.max(
            getIntrinsicHeight(
              !!footerComponent,
              footerVariant,
              isWideNodeShape(display.shape) ? display.height : undefined
            ),
            getSideHandleFloor(handleConfigurations)
          ),
    [isRow, handleConfigurations, footerComponent, footerVariant, display.shape, display.height]
  );

  // Write computedHeight to node.height and recalculate handle positions. Compare
  // against node.height (not the measured `height` prop) so a lagging measurement
  // can't retrigger the write.
  // biome-ignore lint/correctness/useExhaustiveDependencies: handleConfigurations triggers handle recalculation.
  useEffect(() => {
    if (getNode(id)?.height !== computedHeight) {
      updateNode(id, { height: computedHeight });
    }
    updateNodeInternals(id);
  }, [handleConfigurations, computedHeight, id, getNode, updateNode, updateNodeInternals]);

  const displayLabel = display.label;
  const displayShape = display.shape ?? 'square';
  const displayBackground = display.background;
  const displayColor = display.color;
  const displayShadow = display.shadow ?? true;
  const displayCompactIcon = display.iconSize === 'compact';
  const displayIconBackground = isDarkMode
    ? (display.iconBackgroundDark ?? display.iconBackground)
    : display.iconBackground;

  // Display customization from props (not data)
  const displayLabelTooltip = labelTooltip;
  const displayLabelBackgroundColor = labelBackgroundColor;

  // SubLabel: Component prop takes precedence, then plain string from display.
  const displaySubLabel = useMemo(() => {
    if (subLabelComponent !== undefined) {
      return subLabelComponent;
    }
    return display.subLabel;
  }, [subLabelComponent, display.subLabel]);

  // Footer: Component prop (no other sources)
  const displayFooter = footerComponent;

  // ---------------------------------------------------------------------------
  // Geometry: CSS custom properties for the entire node tree.
  // Setting them once on the outermost wrapper means every child component
  // (BaseContainer, BaseInnerShape, BaseBadgeSlot) uses *static* Tailwind
  // classes that never change between renders — React skips DOM updates when
  // the className string is === equal, which is the critical perf win over
  // having per-component inline style objects.
  // ---------------------------------------------------------------------------
  const hasFooter = !!displayFooter;
  const containerWidth = isRow
    ? (width ?? NODE_ROW_DEFAULT_WIDTH)
    : getContainerWidth(displayShape, width);
  const containerHeight = computedHeight;

  const nodeVars = useMemo((): React.CSSProperties => {
    const numH = containerHeight;

    const getRadius = (basis: number, ratio: number) => {
      return displayShape === 'circle'
        ? '50%'
        : hasFooter
          ? `${GRID_SPACING}px`
          : `${basis * ratio}px`;
    };

    // Container border-radius
    const radiusBasis = Math.min(containerWidth, numH);
    const nodeRadius = getRadius(radiusBasis, NODE_CONTAINER_RADIUS_RATIO);

    // Inner-shape sizing (icon wrapper)
    const effectiveH = hasFooter ? DEFAULT_NODE_SIZE : numH;
    const effectiveW = hasFooter ? DEFAULT_NODE_SIZE : containerWidth;

    const innerBasis = Math.min(effectiveH, effectiveW);
    // The icon tile: 80/96 of the node, or about two-thirds of it for a compact icon.
    const tile = displayCompactIcon
      ? Math.round((innerBasis * NODE_COMPACT_INNER_SHAPE_RATIO) / 4) * 4
      : innerBasis * NODE_INNER_SHAPE_RATIO;
    // A pill's ends are fully round, so a rounded-square icon tile reads as a mistake inside it.
    // Otherwise the tile's corner is 24/80 of the tile, at either tile size.
    const innerRadius = isRoundEndedShape(displayShape)
      ? '9999px'
      : getRadius(tile, NODE_INNER_RADIUS_RATIO / NODE_INNER_SHAPE_RATIO);
    const iconSize = displayCompactIcon
      ? Math.round((tile * NODE_COMPACT_ICON_RATIO) / 2) * 2
      : innerBasis * NODE_INNER_ICON_RATIO;

    // Uniform gap: derive a fixed gap from the reference (smallest) dimension
    // so spacing is consistent on all sides regardless of aspect ratio.
    // Circles and wide cards keep the inner shape square (based on innerBasis).
    // Square nodes let the inner shape grow with the container.
    const gap = innerBasis - tile;
    const keepSquare = displayShape === 'circle' || isWideNodeShape(displayShape);
    const innerW = keepSquare ? innerBasis - gap : effectiveW - gap;
    const innerH = keepSquare ? innerBasis - gap : effectiveH - gap;

    return {
      '--node-w': `${containerWidth}px`,
      '--node-h': `${containerHeight}px`,
      '--node-radius': nodeRadius,
      '--node-gap': `${(gap - NODE_BORDER_SIZE * 2) / 2}px`,
      '--inner-w': `${innerW}px`,
      '--inner-h': `${innerH}px`,
      '--inner-radius': innerRadius,
      '--icon-size': `${iconSize}px`,
    } as React.CSSProperties;
  }, [containerWidth, containerHeight, displayShape, hasFooter, displayCompactIcon]);

  const interactionState = useMemo(() => {
    if (disabled) return 'disabled';
    if (dragging) return 'drag';
    if (selected) return 'selected';
    if (isFocused) return 'focus';
    if (isHovered) return 'hover';
    return 'default';
  }, [disabled, dragging, selected, isHovered, isFocused]);

  const { shouldShowHandles, showAddButton } = resolveNodeHandleAffordances({
    isConnecting,
    selected,
    hovered: isHovered,
    dragging,
    canEdit,
    multipleNodesSelected,
  });

  // A selected node lifts its label for an incoming "+" its ButtonHandles draw. Not on hover: the
  // lift would move the label out from under the pointer, as with a source "+".
  const incomingAddButtonShown =
    !!selected &&
    !data?.useSmartHandles &&
    (shouldShowAddButtonFn
      ? shouldShowAddButtonFn({ showAddButton, selected: true })
      : showAddButton);

  const hasVisibleBottomHandles = useMemo(() => {
    if (
      !handleConfigurations ||
      !Array.isArray(handleConfigurations) ||
      displayShape === 'circle'
    ) {
      return false;
    }
    const bottomGroups = handleConfigurations.filter(
      (config) => config.position === Position.Bottom && config.handles.length > 0
    );
    // A selected node clears its bottom sources and buttons, as it always has. A target with an
    // incoming "+" is left to the check below, which knows when that "+" is really drawn.
    if (
      selected &&
      bottomGroups.some((config) =>
        config.handles.some(
          (h) =>
            // Smart handles draw a connected handle even in a hidden group, so it needs
            // clearance too. Button handles never draw a `visible: false` handle.
            ((config.visible !== false && h.visible !== false) ||
              (!!data?.useSmartHandles && connectedHandleIds.has(h.id))) &&
            (h.type === 'source' || (h.showButton && !(h.type === 'target' && h.incomingAddButton)))
        )
      )
    ) {
      return true;
    }
    // ButtonHandles draws the "+" only on a handle that is showing, as useButtonHandles decides it:
    // a connected one, or one in a visible group that is shown now or always. So a custom
    // `shouldShowAddButtonFn` alone does not lift the label.
    return (
      incomingAddButtonShown &&
      bottomGroups.some((config) =>
        config.handles.some(
          (h) =>
            h.type === 'target' &&
            drawsAddButton(h) &&
            (connectedHandleIds.has(h.id) ||
              (config.visible !== false && (shouldShowHandles || h.handleVisibility === 'always')))
        )
      )
    );
  }, [
    handleConfigurations,
    selected,
    data?.useSmartHandles,
    displayShape,
    incomingAddButtonShown,
    shouldShowHandles,
    connectedHandleIds,
  ]);

  const handleMouseEnter = useCallback(() => setIsHovered(true), []);
  const handleMouseLeave = useCallback(() => setIsHovered(false), []);
  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => setIsFocused(false), []);

  const handleLabelChange = useCallback(
    ({ label, subLabel }: { label: string; subLabel: string }) => {
      // A cleared label is stored as '' so the node stays unnamed; an unset
      // label would fall back to the manifest label. An empty subLabel is
      // dropped so a label-only edit doesn't add `subLabel: ''` to the node.
      const newDisplay = { ...data.display, label };
      if (subLabel) {
        newDisplay.subLabel = subLabel;
      } else {
        delete newDisplay.subLabel;
      }
      updateNodeData(id, {
        display: newDisplay,
      });
    },
    [id, data.display, updateNodeData]
  );

  // A row edits only its name: the stored description is kept exactly as it is.
  const handleRowLabelChange = useCallback(
    ({ label }: { label: string }) => {
      updateNodeData(id, { display: { ...data.display, label } });
    },
    [id, data.display, updateNodeData]
  );

  // Calculate if notches should be shown (when node is hovered or selected)
  // Use custom function if provided, otherwise use default logic
  const showNotches = shouldShowButtonHandleNotchesFn
    ? shouldShowButtonHandleNotchesFn({ isConnecting, isSelected: selected, isHovered })
    : isConnecting || isHovered || selected;

  // Handle action callback
  const handleAction = useCallback(
    (event: HandleActionEvent) => {
      // Reset hover state when handle is clicked
      setIsHovered(false);
      setIsFocused(false);

      // Call user-provided callback if present
      if (onHandleActionCallback) {
        onHandleActionCallback(event);
      }
    },
    [onHandleActionCallback]
  );

  // Check if smart handles are enabled via node data
  const useSmartHandles = data?.useSmartHandles ?? false;
  const toolbarPosition = toolbarConfig?.position ?? (toolbarConfig ? Position.Top : undefined);

  // Handle affordances *configured* at the toolbar's side that it would overlap.
  // `button` = an add button (a source's, or a target's with `incomingAddButton`); `label` = a
  // handle label (any handle type).
  // Whether each is actually rendered is gated by `offsetToolbar` below, since
  // buttons and labels appear under different conditions.
  const toolbarSideHandleAffordances = useMemo(() => {
    let hasButton = false;
    let hasLabel = false;
    let wrappedLabelClearance = 0;
    if (!toolbarPosition || !handleConfigurations?.length) {
      return { hasButton, hasLabel, wrappedLabelClearance };
    }
    for (const config of handleConfigurations) {
      if (config.position !== toolbarPosition || config.visible === false) continue;
      for (const handle of config.handles) {
        if (handle.visible === false) continue;
        const showButton = useSmartHandles ? handle.showButton : handle.showButton !== false;
        if (handle.type === 'source' && showButton) hasButton = true;
        // A target handle's "+" is drawn by ButtonHandles only, never by smart handles.
        if (handle.type === 'target' && !useSmartHandles && drawsAddButton(handle)) {
          hasButton = true;
        }
        if (handle.label) hasLabel = true;
      }
    }
    // A wrapped label grows away from the node, so it only pushes a toolbar above or below it.
    // Its words are counted as the renderer shows them: ButtonHandles fill in label templates,
    // smart handles render the groups as given.
    if (toolbarPosition === Position.Top || toolbarPosition === Position.Bottom) {
      const shown = useSmartHandles
        ? handleConfigurations
        : resolveHandles(handleConfigurations, { ...data, nodeId: id });
      for (const config of shown) {
        if (config.position !== toolbarPosition || config.visible === false) continue;
        wrappedLabelClearance = Math.max(
          wrappedLabelClearance,
          getWrappedLabelClearance(config.handles, { smartHandles: useSmartHandles })
        );
      }
    }
    return { hasButton, hasLabel, wrappedLabelClearance };
  }, [toolbarPosition, handleConfigurations, useSmartHandles, data, id]);

  // Offset the toolbar to clear whichever handle affordance is actually rendered
  // at its side — not merely configured. A shown add button stacks button + label
  // and needs the larger offset; a label alone needs only a small one.
  const { offsetToolbar, clearsAddButton } = useMemo<{
    offsetToolbar: 'button' | 'label' | number | false;
    clearsAddButton: boolean;
  }>(() => {
    const clears = (offset: 'button' | 'label' | number | false, addButton = false) => ({
      offsetToolbar: offset,
      clearsAddButton: addButton,
    });
    if (multipleNodesSelected) return clears(false);
    const { hasButton, hasLabel, wrappedLabelClearance } = toolbarSideHandleAffordances;

    // Mirror the gating that actually renders an add button (see `useButtonHandles`
    // / `smartHandleElements`), so the larger 'button' offset only applies when one
    // is really on screen — not while connecting/dragging or under a custom predicate.
    const isAddButtonShown = () => {
      // SmartHandle add buttons require selection (and ignore connect/drag state).
      if (useSmartHandles) {
        return canEdit && !!selected;
      }
      const showAddButton = canEdit && !isConnecting && !dragging;
      if (shouldShowAddButtonFn) {
        return shouldShowAddButtonFn({ showAddButton, selected: !!selected });
      }
      return showAddButton && (!!selected || isHovered);
    };

    // A wrapped label can stand taller than the add button, so the toolbar clears whichever reaches further.
    if (hasButton && isAddButtonShown()) {
      return clears(
        wrappedLabelClearance > TOOLBAR_OFFSET.button ? wrappedLabelClearance : 'button',
        true
      );
    }
    // Labels render whenever their handle is visible — on hover or selection, in
    // any mode (including readonly) — which is exactly when the toolbar is shown,
    // so a configured label always coincides with it.
    if (wrappedLabelClearance > 0) return clears(wrappedLabelClearance);
    if (hasLabel) return clears('label');
    return clears(false);
  }, [
    toolbarSideHandleAffordances,
    canEdit,
    multipleNodesSelected,
    useSmartHandles,
    selected,
    isHovered,
    isConnecting,
    dragging,
    shouldShowAddButtonFn,
  ]);

  // Generate ButtonHandle elements (default behavior)
  // Hide add buttons when multiple nodes are selected to avoid visual clutter
  const buttonHandleElements = useButtonHandles({
    handleConfigurations,
    shouldShowHandles,
    handleAction,
    handleMouseEnter: onHandleMouseEnterProp,
    handleMouseLeave: onHandleMouseLeaveProp,
    nodeId: id,
    selected: selected ?? false,
    hovered: isHovered,
    showAddButton: showAddButton && !isRow,
    isLocked: !canEdit,
    showNotches,
    // Deterministic geometry (not the measured props) so handles are grid-aligned from first render.
    nodeWidth: containerWidth,
    nodeHeight: computedHeight,
    // A row never shows add buttons, even under a predicate that ORs in `selected`.
    shouldShowAddButtonFn: isRow ? NEVER_SHOW_ADD_BUTTON : shouldShowAddButtonFn,
    portalActions: !!parentId,
  });

  // Generate SmartHandle elements from handle configurations (opt-in)
  // IMPORTANT: Always render all handles so they register with SmartHandleProvider for consistent positioning.
  // Use the `visible` prop to hide visual elements instead of conditionally rendering.
  const smartHandleElements = useMemo(() => {
    if (!useSmartHandles) return null;
    if (!handleConfigurations || !Array.isArray(handleConfigurations)) return null;

    let handleIndex = 0;
    const handles = handleConfigurations.flatMap((config) =>
      config.handles.map((handle) => {
        const defaultPosition = config.position;
        const configVisible = config.visible ?? true;
        const currentIndex = handleIndex++;

        // Determine handle type for SmartHandle
        const handleVisualType =
          handle.handleType ?? (handle.type === 'source' ? 'output' : 'input');

        // Check if this handle has a connection - O(1) lookup from context
        const hasConnection = connectedHandleIds.has(handle.id);

        // `handleVisibility: 'always'` also shows this handle at rest, unless it is `visible: false`.
        const alwaysShown = handle.handleVisibility === 'always' && handle.visible !== false;
        const shouldShowHandle = alwaysShown || shouldShowHandles;

        // Determine if the handle visuals should be visible
        // Always render the handle for registration, but control visibility of visual elements
        const isVisible =
          hasConnection || (handle.visible !== false && shouldShowHandle && configVisible);

        // Determine if add button should be shown (hide when multiple nodes selected)
        const shouldShowButton =
          canEdit && selected && handle.showButton && !multipleNodesSelected && !isRow;

        return (
          <SmartHandle
            key={`${handle.id}-${handle.type}`}
            type={handle.type}
            id={handle.id}
            defaultPosition={defaultPosition as Position}
            handleType={handleVisualType}
            nodeWidth={containerWidth}
            nodeHeight={computedHeight}
            label={handle.label}
            // Only an always-shown handle can be visible at rest; its hover-only label still waits
            // for node hover or selection, not for an unrelated connection drag.
            labelVisible={
              isVisible &&
              (!alwaysShown || handle.labelVisibility !== 'hover' || selected || isHovered)
            }
            labelWrap={handle.labelWrap}
            notch={handle.notch}
            showButton={shouldShowButton}
            selected={selected}
            showNotches={showNotches || alwaysShown}
            onAction={handleAction}
            visible={isVisible}
            configOrder={currentIndex}
          />
        );
      })
    );

    return handles.length > 0 ? handles : null;
  }, [
    useSmartHandles,
    handleConfigurations,
    shouldShowHandles,
    containerWidth,
    computedHeight,
    canEdit,
    selected,
    isHovered,
    showNotches,
    handleAction,
    multipleNodesSelected,
    connectedHandleIds,
    isRow,
  ]);

  // Use SmartHandle elements if enabled, otherwise use ButtonHandle elements
  const handleElements = useSmartHandles ? smartHandleElements : buttonHandleElements;

  if (!manifest) {
    return (
      // biome-ignore lint/a11y/noStaticElementInteractions: canvas node interaction
      <div
        ref={containerRef}
        className={cn('relative', isRow && mode !== 'design' && 'nodrag')}
        style={nodeVars}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
      >
        <MissingManifestNode
          type={data.nodeType as string}
          isSelected={selected}
          isHovered={isHovered}
          interactionState={interactionState}
        />
      </div>
    );
  }

  // A row shows a validation problem, else a run's status, in its border: the full node's order.
  const rowValidationStatus = validationState?.validationStatus;
  // A pending suggestion wins over validation and run status, as on the full node.
  const rowSuggestionBorder = isRow && suggestionType ? getStatusBorder(suggestionType) : '';
  const rowStatusColor =
    !isRow || rowSuggestionBorder
      ? undefined
      : rowValidationStatus === 'ERROR' || rowValidationStatus === 'CRITICAL'
        ? 'var(--color-error-icon)'
        : rowValidationStatus === 'WARNING'
          ? 'var(--color-warning-icon)'
          : executionStatus && executionStatus !== 'None'
            ? getExecutionStatusColor(executionStatus)
            : undefined;

  const nodeContent = isRow ? (
    // biome-ignore lint/a11y/noStaticElementInteractions: canvas node interaction
    <div
      ref={containerRef}
      data-node-layout="row"
      data-suggestion-type={suggestionType}
      aria-busy={data.loading || undefined}
      className={cn(
        'relative box-border flex items-center gap-2 rounded-lg border px-1.5 py-1',
        'border-(--canvas-border-de-emp) bg-(--canvas-background) text-(--canvas-foreground)',
        'transition-[border-color,outline-color]',
        // A row's own `draggable` beats the canvas setting, so a non-design canvas stops the drag
        // here. A locked node (readOnlyNodeIds) stays draggable, like any other locked node.
        mode !== 'design' && 'nodrag',
        data.borderStyle === 'dashed' && 'border-dashed',
        rowSuggestionBorder,
        (selected || isHovered) &&
          !rowStatusColor &&
          !rowSuggestionBorder &&
          'border-(--canvas-primary)',
        selected && 'outline-4 outline-(--canvas-secondary-pressed)'
      )}
      style={{
        ...nodeVars,
        width: containerWidth,
        height: NODE_ROW_HEIGHT,
        ...(rowStatusColor && { borderColor: rowStatusColor }),
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {adornments?.topLeft && (
        <span
          data-testid="row-breakpoint"
          className="absolute -left-2 top-1/2 flex -translate-y-1/2 [&>*]:size-3"
        >
          {adornments.topLeft}
        </span>
      )}
      {adornments?.bottomRight && (
        <span data-testid="row-corner" className="absolute -right-1.5 -top-1.5 z-10 flex">
          {adornments.bottomRight}
        </span>
      )}
      {adornments?.bottomLeft && (
        <span data-testid="row-marker" className="flex shrink-0 items-center">
          {adornments.bottomLeft}
        </span>
      )}
      <span
        className="flex size-6 shrink-0 items-center justify-center [&_svg]:size-4"
        style={displayColor ? { color: displayColor } : undefined}
        aria-hidden
      >
        {data.loading ? (
          <Skeleton data-testid="skeleton-icon" className="size-4 rounded-sm" />
        ) : (
          Icon
        )}
      </span>
      <RowLabel
        label={displayLabel ?? ''}
        // A string for the editor, never a rendered `subLabelComponent`. The row saves only the name.
        subLabel={display.subLabel ?? ''}
        placeholder={labelPlaceholder}
        selected={selected}
        dragging={dragging}
        readonly={!canEdit}
        discardDraftOnReadonly={isNodeReadOnly}
        onChange={handleRowLabelChange}
      />
      {executionStatus === 'ActionNeeded' ? (
        // As on a full node, the action control replaces the passive status icon.
        <button
          type="button"
          aria-label="Action needed"
          className="nodrag flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-amber-400 text-stone-900 shadow-sm transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          onClick={(e) => {
            e.stopPropagation();
            onActionNeeded?.(id);
          }}
        >
          <CanvasIcon icon="flag" size={12} />
        </button>
      ) : (
        adornments?.topRight && (
          <span data-testid="row-status" className="flex shrink-0 items-center [&_svg]:size-4">
            {adornments.topRight}
          </span>
        )
      )}
      {handleElements}
      {effectiveToolbarConfig && !multipleNodesSelected && !data.loading && (
        <RowMenu nodeId={id} config={effectiveToolbarConfig} />
      )}
    </div>
  ) : (
    // biome-ignore lint/a11y/noStaticElementInteractions: canvas node interaction
    <div
      ref={containerRef}
      className="relative"
      style={nodeVars}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      <BaseContainer
        shape={displayShape}
        isSelected={selected}
        isHovered={isHovered}
        isStacked={isStacked}
        interactionState={interactionState}
        executionStatus={executionStatus}
        validationStatus={validationState?.validationStatus}
        suggestionType={suggestionType}
        hasFooter={hasFooter}
        background={displayBackground}
        loading={data.loading}
        borderStyle={data.borderStyle}
        shadow={displayShadow}
        shadowType={display.shadowType}
      >
        {(Icon || data.loading) && (
          <BaseInnerShape
            color={displayColor}
            background={displayIconBackground}
            loading={data.loading}
          >
            {data.loading ? null : Icon}
          </BaseInnerShape>
        )}

        {adornments?.topLeft && (
          <BaseBadgeSlot position="top-left" shape={displayShape}>
            {adornments.topLeft}
          </BaseBadgeSlot>
        )}
        {adornments?.topRight && executionStatus !== 'ActionNeeded' && (
          <BaseBadgeSlot position="top-right" shape={displayShape}>
            {adornments.topRight}
          </BaseBadgeSlot>
        )}
        {adornments?.bottomRight && (
          <BaseBadgeSlot position="bottom-right" shape={displayShape}>
            {adornments.bottomRight}
          </BaseBadgeSlot>
        )}
        {adornments?.bottomLeft && (
          <BaseBadgeSlot position="bottom-left" shape={displayShape}>
            {adornments.bottomLeft}
          </BaseBadgeSlot>
        )}
        <NodeLabel
          label={displayLabel}
          subLabel={displaySubLabel}
          labelTooltip={displayLabelTooltip}
          labelBackgroundColor={displayLabelBackgroundColor}
          labelPlaceholder={labelPlaceholder}
          subLabelPlaceholder={subLabelPlaceholder}
          shape={displayShape}
          labelLines={display.labelLines}
          singleLineSubLabel={display.singleLineSubLabel}
          hasBottomHandles={hasVisibleBottomHandles}
          selected={selected}
          dragging={dragging}
          readonly={!canEdit}
          discardDraftOnReadonly={isNodeReadOnly}
          onChange={handleLabelChange}
        />
        {displayFooter && (
          <div className="basis-full pt-0.5 min-w-0 overflow-hidden">{displayFooter}</div>
        )}
      </BaseContainer>
      {effectiveToolbarConfig && (
        <NodeToolbar
          nodeId={id}
          config={effectiveToolbarConfig}
          expanded={selected || isHovered}
          hidden={dragging || multipleNodesSelected}
          offsetToolbar={offsetToolbar}
          clearsAddButton={clearsAddButton}
        />
      )}
      {handleElements}
      {executionStatus === 'ActionNeeded' &&
        (() => {
          const badgeInset = getNodeBadgeInset(displayShape);
          return (
            <button
              type="button"
              className="nodrag absolute z-10 flex cursor-pointer items-center gap-1 rounded-full bg-amber-400 text-[11px] font-semibold text-stone-900 shadow-sm transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              style={{
                top: badgeInset,
                left: `calc(var(--node-w) - ${badgeInset + NODE_BADGE_SIZE}px)`,
                height: NODE_BADGE_SIZE,
                minWidth: NODE_BADGE_SIZE,
                paddingInline: '4px 10px',
              }}
              onClick={(e) => {
                e.stopPropagation();
                onActionNeeded?.(id);
              }}
            >
              <CanvasIcon icon="flag" size={12} />
              <span className="whitespace-nowrap">Action needed</span>
            </button>
          );
        })()}
    </div>
  );

  // Wrap with SmartHandleProvider only when smart handles are enabled
  if (useSmartHandles) {
    return (
      <SmartHandleProvider nodeWidth={containerWidth} nodeHeight={computedHeight}>
        {nodeContent}
      </SmartHandleProvider>
    );
  }

  return nodeContent;
};

export const BaseNode = memo(BaseNodeComponent, areNodePropsEqualIgnoringPosition);
