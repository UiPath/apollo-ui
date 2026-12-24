import { memo, useCallback, useState } from 'react';
import { useSafeLingui } from '../../../i18n';
import { CanvasIcon } from '../../utils/icon-registry';
import type { NodeMenuAction, NodeMenuItem } from '../NodeContextMenu';
import { CanvasDropdownMenu } from '../shared/CanvasDropdownMenu';
import type { NodeToolbarConfig, ToolbarAction } from '../Toolbar';

/** The toolbar's actions, then its overflow actions, as menu items. */
export function toolbarToMenuItems(nodeId: string, config: NodeToolbarConfig): NodeMenuItem[] {
  const toItem = (action: ToolbarAction): NodeMenuItem => {
    if (action.id === 'separator') return { type: 'divider' };
    const item = action as Exclude<ToolbarAction, { id: 'separator' }>;
    return {
      id: item.id,
      label: item.label ?? item.id,
      icon: typeof item.icon === 'string' ? <CanvasIcon icon={item.icon} size={16} /> : item.icon,
      disabled: item.disabled,
      onClick: () => item.onAction(nodeId),
    };
  };
  const main = config.actions.map(toItem);
  const overflow = (config.overflowActions ?? []).map(toItem);
  const items =
    main.length > 0 && overflow.length > 0
      ? [...main, { type: 'divider' } as const, ...overflow]
      : [...main, ...overflow];
  // No divider at either end or twice in a row.
  return items.filter(
    (item, index) =>
      !('type' in item) ||
      (index > 0 && index < items.length - 1 && !('type' in (items[index - 1] as object)))
  );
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
  const [items, setItems] = useState<NodeMenuItem[]>([]);
  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (next) setItems(toolbarToMenuItems(nodeId, config));
      setOpen(next);
    },
    [nodeId, config]
  );
  const handleItemClick = useCallback((item: NodeMenuAction) => {
    item.onClick();
    setOpen(false);
  }, []);
  if (config.actions.length === 0 && (config.overflowActions ?? []).length === 0) return null;
  return (
    <span className="nodrag nopan flex shrink-0">
      <CanvasDropdownMenu
        open={open}
        onOpenChange={handleOpenChange}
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
