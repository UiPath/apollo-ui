import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { useSafeLingui } from '../../../i18n';
import { CanvasIcon } from '../../utils/icon-registry';
import type { NodeMenuAction, NodeMenuItem } from '../NodeContextMenu';
import { CanvasDropdownMenu } from '../shared/CanvasDropdownMenu';
import type { NodeToolbarConfig, ToolbarAction } from '../Toolbar';

/**
 * The toolbar's actions, then its overflow actions, as menu items. `getTrigger` gives the
 * element an action anchors to and returns focus to, as the toolbar button does.
 */
export function toolbarToMenuItems(
  nodeId: string,
  config: NodeToolbarConfig,
  getTrigger?: () => HTMLElement | undefined
): NodeMenuItem[] {
  const toItem = (action: ToolbarAction): NodeMenuItem => {
    if (action.id === 'separator') return { type: 'divider' };
    const item = action as Exclude<ToolbarAction, { id: 'separator' }>;
    return {
      id: item.id,
      label: item.label ?? item.id,
      icon:
        typeof item.icon === 'string' ? (
          <CanvasIcon icon={item.icon} size={16} color={item.color} />
        ) : item.icon && item.color ? (
          // A custom icon drawn in currentColor takes the action's color from here.
          <span className="inline-flex" style={{ color: item.color }}>
            {item.icon}
          </span>
        ) : (
          item.icon
        ),
      disabled: item.disabled,
      isExpanded: item.isExpanded,
      isToggled: item.isToggled,
      testId: item.testId,
      // As the toolbar does: a failing action is logged and the menu still closes.
      onClick: () => {
        try {
          item.onAction(nodeId, getTrigger?.());
        } catch (error) {
          console.error(`Error executing action ${item.id}:`, error);
        }
      },
      ...(item.onHoverChange && {
        onHover: (hovered: boolean) => item.onHoverChange?.(nodeId, hovered),
      }),
    };
  };
  const main = config.actions.map(toItem);
  const overflow = (config.overflowActions ?? []).map(toItem);
  const items =
    main.length > 0 && overflow.length > 0
      ? [...main, { type: 'divider' } as const, ...overflow]
      : [...main, ...overflow];
  // No divider at either end or twice in a row.
  const result: NodeMenuItem[] = [];
  for (const item of items) {
    const isDivider = 'type' in item;
    const last = result[result.length - 1];
    if (isDivider && (last === undefined || 'type' in last)) continue;
    result.push(item);
  }
  const tail = result[result.length - 1];
  if (tail !== undefined && 'type' in tail) result.pop();
  return result;
}

/**
 * The "⋮" menu in BaseNode's row look, in place of the floating toolbar, which would cover the
 * rows around it. It lists the same actions, as a stage task row's menu does.
 */
export const RowMenu = memo(function RowMenu({
  nodeId,
  config,
}: {
  nodeId: string;
  config: NodeToolbarConfig;
}) {
  const { _ } = useSafeLingui();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  // Built from the current config while open, so a node locked with its menu open shows its
  // actions disabled at once. Closed, a row builds nothing.
  const items = useMemo(
    () =>
      open
        ? toolbarToMenuItems(
            nodeId,
            config,
            () =>
              wrapperRef.current?.querySelector<HTMLElement>('[data-testid="row-menu"]') ??
              undefined
          )
        : [],
    [open, nodeId, config]
  );
  const handleItemClick = useCallback((item: NodeMenuAction) => {
    item.onClick();
    setOpen(false);
  }, []);
  // Separators alone would open an empty menu.
  if (![...config.actions, ...(config.overflowActions ?? [])].some((a) => a.id !== 'separator'))
    return null;
  return (
    <span ref={wrapperRef} className="nodrag nopan flex shrink-0">
      <CanvasDropdownMenu
        open={open}
        onOpenChange={setOpen}
        menuItems={items}
        onItemClick={handleItemClick}
        triggerTestId="row-menu"
        triggerAriaLabel={
          config.overflowLabel ?? _({ id: 'canvas.toolbar.more_options', message: 'More options' })
        }
        triggerClassName="h-4 w-4 rounded-sm"
        contentClassName="nokey"
      />
    </span>
  );
});
