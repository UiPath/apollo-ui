import { NodeToolbar, Position } from '@uipath/apollo-react/canvas/xyflow/react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@uipath/apollo-wind';
import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { useSafeLingui } from '../../../../i18n';
import { CanvasIcon } from '../../../utils/icon-registry';
import { CanvasTooltip } from '../../CanvasTooltip';
import { type ExtendedToolbarAction, ToolbarButton, ToolbarIconButton } from '../shared';
import {
  TOOLBAR_COMPACT_CLASS,
  TOOLBAR_CONTAINER_CLASS,
  TOOLBAR_MENU_CLASS,
  TOOLBAR_MENU_ITEM_CLASS,
  TOOLBAR_MENU_ITEM_COMPACT_CLASS,
  TOOLBAR_SEPARATOR_CLASS,
  TOOLBAR_SEPARATOR_VERTICAL_CLASS,
} from '../shared/toolbarStyles';
import type { SelectionToolbarProps } from './SelectionToolbar.types';

// Plain joins, not `cn`: these run at import, and importing the canvas should not need apollo-wind's
// runtime. None of their parts conflict, so there is nothing to merge.

// `nodrag nopan` on the whole bar: it is portalled into React Flow's renderer, so a press on its
// padding or separator would otherwise pan the canvas.
// `flex-row` without the 40px minimum of `TOOLBAR_CONTAINER_DIRECTION_CLASS.top`: the compact class
// gives the minimum height, and a plain join cannot remove a class.
const CONTAINER_CLASS = `${TOOLBAR_CONTAINER_CLASS} flex-row ${TOOLBAR_COMPACT_CLASS} nodrag nopan`;
const SEPARATOR_CLASS = `${TOOLBAR_SEPARATOR_CLASS} ${TOOLBAR_SEPARATOR_VERTICAL_CLASS}`;

// apollo-wind's menu restyled to the toolbar menu. Radix places it, and marks the highlighted item by
// focus. The menu merges these over its own classes at render. The `future:` and `focus:`
// restatements are needed: tailwind-merge dedupes only within one variant, so the menu's own would
// stand.
const MENU_CONTENT_CLASS = `${TOOLBAR_MENU_CLASS} future:rounded-md`;
const MENU_ITEM_CLASS =
  `${TOOLBAR_MENU_ITEM_CLASS} ${TOOLBAR_MENU_ITEM_COMPACT_CLASS} focus:text-(--canvas-foreground) [&_svg]:size-4 [&_svg]:size-list-icon-4 ` +
  'focus:bg-(--canvas-background-hover) future:focus:bg-(--canvas-background-overlay) ' +
  'data-[disabled]:opacity-40';

/** The toolbar itself, apart from its placement, so it renders without a React Flow instance. */
export const SelectionToolbarContent = memo(function SelectionToolbarContent({
  nodeIds,
  actions,
  overflowActions = [],
  ariaLabel: ariaLabelProp,
  overflowLabel: overflowLabelProp,
}: SelectionToolbarProps) {
  const { _ } = useSafeLingui();
  const ariaLabel =
    ariaLabelProp ??
    _({ id: 'canvas.toolbar.selection_actions', message: 'Actions for the selected nodes' });
  const overflowLabel =
    overflowLabelProp ?? _({ id: 'canvas.toolbar.more_options', message: 'More options' });
  // Read at click time, so a new `nodeIds` array on every drag frame does not rebuild the buttons.
  const nodeIdsRef = useRef(nodeIds);
  useLayoutEffect(() => {
    nodeIdsRef.current = nodeIds;
  }, [nodeIds]);

  // The same objects across renders, because `ToolbarButton` is memoized.
  const buttons = useMemo<ExtendedToolbarAction[]>(
    () =>
      actions.map((action) => {
        const run = () => action.onAction(nodeIdsRef.current);
        // `ToolbarButton` calls only `onClick`; `onAction` is there because the shared type needs it.
        return {
          id: action.id,
          icon: action.icon,
          label: action.label,
          disabled: action.disabled,
          isExpanded: action.isExpanded,
          testId: action.testId,
          onClick: run,
          onAction: run,
        };
      }),
    [actions]
  );

  return (
    <div
      data-testid="selection-toolbar"
      role="toolbar"
      aria-label={ariaLabel}
      className={CONTAINER_CLASS}
    >
      {buttons.map((action) => (
        <ToolbarButton key={action.id} action={action} />
      ))}
      {overflowActions.length > 0 && (
        <>
          {buttons.length > 0 && <div aria-hidden="true" className={SEPARATOR_CLASS} />}
          {/* Not modal, as `CanvasDropdownMenu`: a modal menu blocks canvas clicks and wheel zoom. */}
          <DropdownMenu modal={false}>
            <CanvasTooltip content={overflowLabel} placement="top" disableSkipDelay>
              <DropdownMenuTrigger asChild>
                <ToolbarIconButton
                  data-testid="selection-toolbar-overflow"
                  type="button"
                  className="nodrag nopan"
                  aria-label={overflowLabel}
                  aria-haspopup="menu"
                >
                  <CanvasIcon icon="ellipsis-vertical" size={16} />
                </ToolbarIconButton>
              </DropdownMenuTrigger>
            </CanvasTooltip>
            {/* Right of the "⋮", top-aligned, where the node toolbar opens its overflow. */}
            <DropdownMenuContent
              side="right"
              align="start"
              alignOffset={-2}
              className={MENU_CONTENT_CLASS}
            >
              {overflowActions.map((action) => (
                <DropdownMenuItem
                  key={action.id}
                  data-testid={action.testId ?? `selection-toolbar-${action.id}`}
                  disabled={action.disabled}
                  aria-expanded={action.isExpanded}
                  className={MENU_ITEM_CLASS}
                  onSelect={() => action.onAction(nodeIds)}
                >
                  {typeof action.icon === 'string' ? (
                    <CanvasIcon icon={action.icon} size={16} />
                  ) : (
                    action.icon
                  )}
                  {action.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}
    </div>
  );
});

/**
 * One toolbar above the box around a multi-selection.
 *
 * Positioned by React Flow's `NodeToolbar` over every selected node, because apollo's `NodeToolbar`
 * belongs to a single node. It sits outside the zoom transform, so unlike the node toolbars it
 * keeps one size at any zoom. Hidden below two nodes.
 */
export const SelectionToolbar = memo(function SelectionToolbar(props: SelectionToolbarProps) {
  if (props.nodeIds.length < 2) return null;
  // `isVisible`, because React Flow's NodeToolbar hides itself once more than one node is selected.
  return (
    <NodeToolbar nodeId={props.nodeIds} isVisible position={Position.Top} offset={16}>
      <SelectionToolbarContent {...props} />
    </NodeToolbar>
  );
});
