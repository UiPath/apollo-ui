import { cn } from '@uipath/apollo-wind';
import { AnimatePresence, motion } from 'motion/react';
import { memo, useMemo } from 'react';
import { useSafeLingui } from '../../../../i18n';
import { CanvasIcon } from '../../../utils/icon-registry';
import { CanvasTooltip } from '../../CanvasTooltip';
import { NodeViewportOverlay } from '../../NodeViewportOverlay';
import { type ExtendedToolbarAction, ToolbarButton, ToolbarIconButton } from '../shared';
import {
  TOOLBAR_COMPACT_DIRECTION_CLASS,
  TOOLBAR_COMPACT_SIZE_CLASS,
  TOOLBAR_CONTAINER_CLASS,
  TOOLBAR_CONTAINER_DIRECTION_CLASS,
  TOOLBAR_MENU_CLASS,
  TOOLBAR_MENU_ITEM_CLASS,
  TOOLBAR_MENU_ITEM_DENSITY_CLASS,
  TOOLBAR_SEPARATOR_CLASS,
  TOOLBAR_SEPARATOR_HORIZONTAL_CLASS,
  TOOLBAR_SEPARATOR_VERTICAL_CLASS,
} from '../shared/toolbarStyles';
import { useActionHover } from '../shared/useActionHover';
import type { NodeToolbarProps } from './NodeToolbar.types';
import { isSeparator } from './NodeToolbar.utils';
import { useToolbarState } from './useToolbarState';

const POSITIONER_BASE_CLASS = 'absolute flex pointer-events-none z-10';

// Container has a 40px cross-axis minimum (see TOOLBAR_CONTAINER_DIRECTION_CLASS), so
// this offset produces a consistent ~12px gap on every side: 40 + 12 = 52.
// Main-axis is content-driven, letting a single-action toolbar shrink to fit.
// `--toolbar-offset` (default 0) adds extra displacement to clear handle buttons.
// In a host profile the bar is smaller (see TOOLBAR_COMPACT_DIRECTION_CLASS). The `host:` class
// uses the same bar size, so the gap stays 12px. Without a host profile it is the same -52px.
const POSITIONER_POSITION_CLASS: Record<'top' | 'bottom' | 'left' | 'right', string> = {
  top: 'top-[calc(-52px-var(--toolbar-offset,0px))] host:top-[calc(-12px_-_var(--toolbar-offset,0px)_-_min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*7.5))_+_10px)))] left-0 right-0 flex-row',
  bottom:
    'bottom-[calc(-52px-var(--toolbar-offset,0px))] host:bottom-[calc(-12px_-_var(--toolbar-offset,0px)_-_min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*7.5))_+_10px)))] left-0 right-0 flex-row',
  left: 'left-[calc(-52px-var(--toolbar-offset,0px))] host:left-[calc(-12px_-_var(--toolbar-offset,0px)_-_min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*7.5))_+_10px)))] top-0 bottom-0 flex-col',
  right:
    'right-[calc(-52px-var(--toolbar-offset,0px))] host:right-[calc(-12px_-_var(--toolbar-offset,0px)_-_min(calc(var(--spacing)*10),calc(var(--apollo-toolbar-button-size,calc(var(--spacing)*7.5))_+_10px)))] top-0 bottom-0 flex-col',
};

/** Extra displacement (px) applied to clear a colliding handle affordance. */
export const TOOLBAR_OFFSET: Record<'button' | 'button-only' | 'label', number> = {
  button: 48, // Clears the add button + its label + gaps
  'button-only': 36, // Clears an add button that has no label
  label: 24, // 1.5rem — clears a label-only handle
};

const POSITIONER_ALIGN_CLASS: Record<'start' | 'center' | 'end', string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
};

// Invisible hover bridge that fills the gap between the node and the toolbar.
// Without it, moving the pointer across that empty gap fires the node's
// `mouseleave` and dismisses the toolbar. Each side anchors to the node-facing
// edge of the positioner and spans the base 12px gap plus the current offset,
// so it still reaches the node when the toolbar is pushed out for a label.
// Beside a source add button (the `'button'` offsets, or `clearsAddButton`), the toolbar bridges
// only what lies beyond the first 60px out from the node (the 12px rest plus the `'button'`
// offset), never over the "+". On the ButtonHandle path the button's own `HandleHoverBridge`
// spans those 60px; SmartHandle has none.
const POSITIONER_BRIDGE_CLASS: Record<'top' | 'bottom' | 'left' | 'right', string> = {
  top: 'top-full left-0 right-0 h-[calc(12px+var(--toolbar-offset,0px))]',
  bottom: 'bottom-full left-0 right-0 h-[calc(12px+var(--toolbar-offset,0px))]',
  left: 'left-full top-0 bottom-0 w-[calc(12px+var(--toolbar-offset,0px))]',
  right: 'right-full top-0 bottom-0 w-[calc(12px+var(--toolbar-offset,0px))]',
};

// Plain joins, not `cn`: these run at import, and importing the canvas should not need apollo-wind's
// runtime. None of their parts conflict, so there is nothing to merge.
const DROPDOWN_MENU_CLASS = `${TOOLBAR_MENU_CLASS} absolute top-[-2px] left-[calc(100%+4px)] pointer-events-auto`;

// The node toolbar and its menu are drawn in the canvas zoom and scale with the nodes. In a host
// profile they are compact chrome at zoom 100%, as the selection toolbar is.
const DROPDOWN_ITEM_BASE_CLASS =
  `${TOOLBAR_MENU_ITEM_CLASS} ${TOOLBAR_MENU_ITEM_DENSITY_CLASS} bg-transparent border-none [transition:background_0.15s_ease] ` +
  'enabled:hover:bg-(--canvas-background-hover) future:enabled:hover:bg-(--canvas-background-overlay)';

const DROPDOWN_ITEM_DISABLED_CLASS = 'cursor-not-allowed opacity-40 pointer-events-none';
const DROPDOWN_ITEM_ENABLED_CLASS = 'cursor-pointer opacity-100';

// The middle of the toolbar's node-facing edge, so a scaled toolbar only grows away from the node.
const SCALE_ORIGIN = {
  top: 'center bottom',
  bottom: 'center top',
  left: 'right center',
  right: 'left center',
} as const;

/** Its own component so each item can report hover, including when the menu closes on it. */
const OverflowMenuItem = ({
  item,
  onDone,
}: {
  item: ExtendedToolbarAction;
  onDone: () => void;
}) => {
  const hoverProps = useActionHover(item.onHover, item.disabled);
  const button = (
    <button
      type="button"
      className={cn(
        DROPDOWN_ITEM_BASE_CLASS,
        item.disabled ? DROPDOWN_ITEM_DISABLED_CLASS : DROPDOWN_ITEM_ENABLED_CLASS,
        'nodrag nopan'
      )}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!item.disabled) {
          item.onClick(e.currentTarget);
          onDone();
        }
      }}
      aria-label={item.label}
      aria-expanded={item.isExpanded}
      data-testid={item.testId}
      aria-disabled={item.disabled}
      disabled={item.disabled}
      role="menuitem"
      {...(item.disabled ? undefined : hoverProps)}
    >
      {item.icon && typeof item.icon === 'string' && (
        <span style={{ flex: 'unset', display: 'inline-flex' }}>
          <CanvasIcon icon={item.icon} size={16} />
        </span>
      )}
      {item.icon && typeof item.icon !== 'string' && item.icon}
      <span className="flex-1 text-(--canvas-foreground)">{item.label}</span>
    </button>
  );
  // A disabled item takes no pointer events, so its hover is read from a wrapper, as
  // `ToolbarButton` does.
  return item.disabled ? (
    <div className="flex" data-testid="toolbar-menu-item-hover-target" {...hoverProps}>
      {button}
    </div>
  ) : (
    button
  );
};

const NodeToolbarComponent = ({
  nodeId,
  config,
  expanded,
  hidden,
  offsetToolbar,
  clearsAddButton = false,
  scale,
  portalToNodeOverlay,
}: NodeToolbarProps) => {
  const {
    isDropdownOpen,
    setIsDropdownOpen,
    dropdownRef,
    buttonRef,
    actionsToDisplay,
    displayState,
    shouldShowOverflow,
    overflowActionsToDisplay,
    separatorOrientation,
    toggleDropdown,
  } = useToolbarState({ config, expanded, nodeId, hidden });

  const { _ } = useSafeLingui();
  const overflowLabel =
    config.overflowLabel ?? _({ id: 'canvas.toolbar.more_options', message: 'More options' });
  const position = config.position || 'top';
  const align = config.align || 'center';

  // Normalize the offset prop: `true` is a back-compat alias for 'button'.
  const offsetMode: 'button' | 'button-only' | 'label' | number | undefined =
    offsetToolbar === true ? 'button' : offsetToolbar || undefined;

  const positionerClassName = useMemo(
    () =>
      cn(POSITIONER_BASE_CLASS, POSITIONER_POSITION_CLASS[position], POSITIONER_ALIGN_CLASS[align]),
    [position, align]
  );

  const containerClassName = useMemo(
    () =>
      cn(
        TOOLBAR_CONTAINER_CLASS,
        TOOLBAR_COMPACT_SIZE_CLASS,
        TOOLBAR_CONTAINER_DIRECTION_CLASS[position],
        TOOLBAR_COMPACT_DIRECTION_CLASS[position]
      ),
    [position]
  );

  const separatorClassName = useMemo(
    () =>
      cn(
        TOOLBAR_SEPARATOR_CLASS,
        separatorOrientation === 'horizontal'
          ? TOOLBAR_SEPARATOR_HORIZONTAL_CLASS
          : TOOLBAR_SEPARATOR_VERTICAL_CLASS
      ),
    [separatorOrientation]
  );

  // How far the bridge reaches back from the toolbar when an add button's bridge covers the rest;
  // undefined when the toolbar bridges the whole gap.
  const bridgeReach = useMemo(() => {
    if (!clearsAddButton && offsetMode !== 'button' && offsetMode !== 'button-only')
      return undefined;
    const offset =
      typeof offsetMode === 'number' ? offsetMode : offsetMode ? TOOLBAR_OFFSET[offsetMode] : 0;
    return offset - TOOLBAR_OFFSET.button;
  }, [clearsAddButton, offsetMode]);

  const offsetStyle = useMemo(() => {
    const style: React.CSSProperties = {};
    if (offsetMode) {
      const offset = typeof offsetMode === 'number' ? offsetMode : TOOLBAR_OFFSET[offsetMode];
      (style as Record<string, string>)['--toolbar-offset'] = `${offset}px`;
    }
    return style;
  }, [offsetMode]);

  // On a wrapper of the toolbar alone: the positioner spans the node, so scaling it would
  // slide an end-aligned toolbar sideways. The wrapper is there whenever `scale` is given, so
  // crossing 1 does not remount the toolbar. A string, since React 18 appends `px` to a number.
  const scaleStyle = useMemo<React.CSSProperties | undefined>(
    () =>
      scale === undefined
        ? undefined
        : { scale: String(scale), transformOrigin: SCALE_ORIGIN[position] },
    [scale, position]
  );

  const toolbarAnimationVariants = useMemo(() => {
    const offsetAxis = position === 'top' || position === 'bottom' ? 'y' : 'x';
    const offsetAmount = position === 'top' || position === 'left' ? -10 : 10;

    const offset = displayState !== 'pinned' ? { [offsetAxis]: offsetAmount } : {};
    const offsetAtRest = displayState !== 'pinned' ? { [offsetAxis]: 0 } : {};

    return {
      initial: { opacity: 0, ...offset },
      animate: { opacity: 1, ...offsetAtRest },
      exit: { opacity: 0, ...offset },
    };
  }, [position, displayState]);

  if (
    config.actions.length === 0 &&
    (!config.overflowActions || config.overflowActions.length === 0)
  ) {
    return null;
  }

  if (portalToNodeOverlay && displayState === 'hidden') {
    return null;
  }

  const toolbar = (
    <motion.div
      // A layout animation would read each zoom step's rescale as a move and ease it in,
      // which shows as the toolbar drifting.
      layout={scale === undefined ? 'position' : false}
      className={containerClassName}
      initial={toolbarAnimationVariants.initial}
      animate={toolbarAnimationVariants.animate}
      exit={toolbarAnimationVariants.exit}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      role="toolbar"
      data-testid={config.testId}
    >
      {actionsToDisplay.map((item, i) =>
        isSeparator(item) ? (
          <div key={`separator-${i}`} className={separatorClassName} />
        ) : (
          <ToolbarButton
            key={item.id}
            action={item}
            layoutId={item.isPinned ? `toolbar-btn-${nodeId}-${item.id}` : undefined}
          />
        )
      )}
      {shouldShowOverflow && (
        <>
          {actionsToDisplay.length > 0 && <div className={separatorClassName} />}
          <div className="relative">
            <CanvasTooltip content={overflowLabel} placement="top" disableSkipDelay>
              <ToolbarIconButton
                ref={buttonRef}
                type="button"
                className="nodrag nopan"
                onClick={toggleDropdown}
                aria-label={overflowLabel}
                aria-expanded={isDropdownOpen}
                aria-haspopup="menu"
              >
                <CanvasIcon icon="ellipsis-vertical" size={16} />
              </ToolbarIconButton>
            </CanvasTooltip>
            <AnimatePresence>
              {isDropdownOpen && (
                <motion.div
                  ref={dropdownRef}
                  className={DROPDOWN_MENU_CLASS}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.15 }}
                  role="menu"
                  aria-label={overflowLabel}
                >
                  {overflowActionsToDisplay.map((item, i) => {
                    if (isSeparator(item)) {
                      return (
                        <div
                          key={`separator-${i}`}
                          className={cn(
                            TOOLBAR_SEPARATOR_CLASS,
                            TOOLBAR_SEPARATOR_HORIZONTAL_CLASS
                          )}
                        />
                      );
                    }
                    return (
                      <OverflowMenuItem
                        key={item.id}
                        item={item}
                        onDone={() => setIsDropdownOpen(false)}
                      />
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </motion.div>
  );

  const toolbarContent = (
    <AnimatePresence>
      {displayState !== 'hidden' && (
        <div className={positionerClassName} style={offsetStyle}>
          {(bridgeReach === undefined || bridgeReach > 0) && (
            <div
              aria-hidden
              data-testid="node-toolbar-hover-bridge"
              className={cn(
                'absolute pointer-events-auto cursor-default',
                POSITIONER_BRIDGE_CLASS[position]
              )}
              style={
                bridgeReach === undefined
                  ? undefined
                  : {
                      [position === 'top' || position === 'bottom' ? 'height' : 'width']:
                        bridgeReach,
                    }
              }
            />
          )}
          {scale === undefined ? (
            toolbar
          ) : (
            <div className="flex shrink-0" style={scaleStyle}>
              {toolbar}
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );

  if (portalToNodeOverlay) {
    return (
      <NodeViewportOverlay nodeId={nodeId} layer="nodeToolbar">
        {toolbarContent}
      </NodeViewportOverlay>
    );
  }

  return toolbarContent;
};

export const NodeToolbar = memo(NodeToolbarComponent);
