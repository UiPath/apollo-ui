'use client';

import * as React from 'react';
import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { Folder, ChevronRight, Box, Search, MoreHorizontal, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { X } from 'lucide-react';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';

/**
 * Action shown in the item's dropdown menu (Edit, Delete, etc.).
 * Actions appear as a single "more" icon that opens a dropdown to avoid horizontal overflow.
 */
export interface FileTreeViewItemAction {
  /** Unique action identifier */
  id: string;
  /** Icon to display in the dropdown menu item */
  icon: React.ReactNode;
  /** Accessible label for the action */
  label?: string;
  /** Called when the action is clicked */
  onClick: (item: FileTreeViewItem) => void;
}

/**
 * A single item in the tree. Supports hierarchical structure, selection, and rich metadata.
 */
export interface FileTreeViewItem {
  /** Unique identifier (must be unique across the entire tree) */
  id: string;
  /** Display name */
  name: string;
  /** Type used for icon lookup in iconMap */
  type: string;
  /** Child items for expandable folders */
  children?: FileTreeViewItem[];
  /** Checked state when using access-rights checkboxes (showCheckboxes) */
  checked?: boolean;
  /** When true, item is greyed out and cannot be selected */
  disabled?: boolean;
  /** Badge or tag shown after the name (e.g. status, version) */
  badge?: React.ReactNode;
  /** Secondary metadata shown after the badge (e.g. "Production", "2 workflows") */
  meta?: string | React.ReactNode;
  /** Actions shown in a dropdown menu (Edit, Delete, etc.). Uses a single "more" icon to prevent horizontal scroll. */
  actions?: FileTreeViewItemAction[];
}

export interface FileTreeViewIconMap {
  [key: string]: React.ReactNode | undefined;
}

export interface FileTreeViewMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  action: (items: FileTreeViewItem[]) => void;
}

/**
 * Controls how items can be selected.
 * - `"multiple"`: Shift/ctrl-click for multi-select, drag to select range (default)
 * - `"single"`: Only one item can be selected at a time
 * - `"none"`: No selection; expand/collapse only
 */
export type FileTreeViewSelectionMode = 'single' | 'multiple' | 'none';

export interface FileTreeViewProps {
  className?: string;
  containerClassName?: string;
  data: FileTreeViewItem[];
  title?: string;
  showExpandAll?: boolean;
  showCheckboxes?: boolean;
  /** Show selection checkboxes on leaf items only (folders do not get checkboxes) */
  showSelectionCheckboxes?: boolean;
  /** Selection behavior: "multiple" (default), "single", or "none" */
  selectionMode?: FileTreeViewSelectionMode;
  checkboxPosition?: 'left' | 'right';
  searchPlaceholder?: string;
  selectionText?: string;
  checkboxLabels?: {
    check: string;
    uncheck: string;
  };
  getIcon?: (item: FileTreeViewItem, depth: number) => React.ReactNode;
  onSelectionChange?: (selectedItems: FileTreeViewItem[]) => void;
  onAction?: (action: string, items: FileTreeViewItem[]) => void;
  onCheckChange?: (item: FileTreeViewItem, checked: boolean) => void;
  iconMap?: FileTreeViewIconMap;
  menuItems?: FileTreeViewMenuItem[];
}

interface TreeItemProps {
  item: FileTreeViewItem;
  depth?: number;
  selectedIds: Set<string>;
  lastSelectedId: React.MutableRefObject<string | null>;
  onSelect: (ids: Set<string>) => void;
  expandedIds: Set<string>;
  onToggleExpand: (id: string, isOpen: boolean) => void;
  selectionMode: FileTreeViewSelectionMode;
  getIcon?: (item: FileTreeViewItem, depth: number) => React.ReactNode;
  onAction?: (action: string, items: FileTreeViewItem[]) => void;
  onAccessChange?: (item: FileTreeViewItem, hasAccess: boolean) => void;
  allItems: FileTreeViewItem[];
  showAccessRights?: boolean;
  showSelectionCheckboxes?: boolean;
  itemMap: Map<string, FileTreeViewItem>;
  iconMap?: FileTreeViewIconMap;
  menuItems?: FileTreeViewMenuItem[];
  getSelectedItems: () => FileTreeViewItem[];
}

// Helper function to build a map of all items by ID
const buildItemMap = (items: FileTreeViewItem[]): Map<string, FileTreeViewItem> => {
  const map = new Map<string, FileTreeViewItem>();
  const processItem = (item: FileTreeViewItem) => {
    map.set(item.id, item);
    item.children?.forEach(processItem);
  };
  items.forEach(processItem);
  return map;
};

const toAriaChecked = (state: 'checked' | 'unchecked' | 'indeterminate') =>
  state === 'indeterminate' ? 'mixed' : state === 'checked';

// Update the getCheckState function to work bottom-up
const getCheckState = (
  item: FileTreeViewItem,
  itemMap: Map<string, FileTreeViewItem>
): 'checked' | 'unchecked' | 'indeterminate' => {
  // Get the original item from the map
  const originalItem = itemMap.get(item.id);
  if (!originalItem) return 'unchecked';

  // If it's a leaf node (no children), return its check state
  if (!originalItem.children || originalItem.children.length === 0) {
    return originalItem.checked ? 'checked' : 'unchecked';
  }

  // Count the check states of immediate children
  let checkedCount = 0;
  let indeterminateCount = 0;

  originalItem.children.forEach((child) => {
    const childState = getCheckState(child, itemMap);
    if (childState === 'checked') checkedCount++;
    if (childState === 'indeterminate') indeterminateCount++;
  });

  // Calculate parent state based on children states
  const totalChildren = originalItem.children.length;

  // If all children are checked
  if (checkedCount === totalChildren) {
    return 'checked';
  }
  // If any child is checked or indeterminate
  if (checkedCount > 0 || indeterminateCount > 0) {
    return 'indeterminate';
  }
  // If no children are checked or indeterminate
  return 'unchecked';
};

// Add this default icon map
const defaultIconMap: FileTreeViewIconMap = {
  file: <Box className="size-4 size-list-icon-4 text-error" />,
  folder: <Folder className="size-4 size-list-icon-4 text-primary/80" />,
};

function TreeItem({
  item,
  depth = 0,
  selectedIds,
  lastSelectedId,
  onSelect,
  expandedIds,
  onToggleExpand,
  selectionMode,
  getIcon,
  onAction,
  onAccessChange,
  allItems,
  showAccessRights,
  showSelectionCheckboxes,
  itemMap,
  iconMap = defaultIconMap,
  menuItems,
  getSelectedItems,
}: TreeItemProps): React.ReactElement {
  const isOpen = expandedIds.has(item.id);
  const isSelected = selectedIds.has(item.id);
  const isDisabled = item.disabled === true;
  const itemRef = useRef<HTMLDivElement>(null);
  const [selectionStyle, setSelectionStyle] = useState('');

  // Get all visible items in order
  const getVisibleItems = useCallback(
    (items: FileTreeViewItem[]): FileTreeViewItem[] => {
      let visibleItems: FileTreeViewItem[] = [];

      items.forEach((item) => {
        visibleItems.push(item);
        if (item.children && expandedIds.has(item.id)) {
          visibleItems = [...visibleItems, ...getVisibleItems(item.children)];
        }
      });

      return visibleItems;
    },
    [expandedIds]
  );

  useEffect(() => {
    if (!isSelected) {
      setSelectionStyle('');
      return;
    }

    // Get all visible items from the entire tree
    const visibleItems = getVisibleItems(allItems);
    const currentIndex = visibleItems.findIndex((i) => i.id === item.id);

    const prevItem = visibleItems[currentIndex - 1];
    const nextItem = visibleItems[currentIndex + 1];

    const isPrevSelected = prevItem && selectedIds.has(prevItem.id);
    const isNextSelected = nextItem && selectedIds.has(nextItem.id);

    const roundTop = !isPrevSelected;
    const roundBottom = !isNextSelected;

    setSelectionStyle(`${roundTop ? 'rounded-t-md' : ''} ${roundBottom ? 'rounded-b-md' : ''}`);
  }, [isSelected, selectedIds, expandedIds, item.id, getVisibleItems, allItems]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    if (isDisabled || selectionMode === 'none') return;

    let newSelection = new Set(selectedIds);

    if (!itemRef.current) return;

    if (selectionMode === 'single') {
      newSelection = new Set([item.id]);
      lastSelectedId.current = item.id;
      onSelect(newSelection);
      if (item.children && isSelected) {
        onToggleExpand(item.id, !isOpen);
      }
      return;
    }

    if (e.shiftKey && lastSelectedId.current !== null) {
      const items = Array.from(document.querySelectorAll('[data-tree-item]')) as HTMLElement[];
      const lastIndex = items.findIndex(
        (el) => el.getAttribute('data-id') === lastSelectedId.current
      );
      const currentIndex = items.findIndex((el) => el === itemRef.current);
      const [start, end] = [Math.min(lastIndex, currentIndex), Math.max(lastIndex, currentIndex)];

      items.slice(start, end + 1).forEach((el) => {
        const id = el.getAttribute('data-id');
        const isDisabledEl = el.getAttribute('data-disabled') === 'true';
        const parentFolderClosed = el.closest('[data-folder-closed="true"]');
        const isClosedFolder = el.getAttribute('data-folder-closed') === 'true';

        if (id && !isDisabledEl && (isClosedFolder || !parentFolderClosed)) {
          newSelection.add(id);
        }
      });
    } else if (e.ctrlKey || e.metaKey) {
      if (newSelection.has(item.id)) {
        newSelection.delete(item.id);
      } else {
        newSelection.add(item.id);
      }
    } else {
      newSelection = new Set([item.id]);
      // Open folder on single click if it's a folder
      if (item.children && isSelected) {
        onToggleExpand(item.id, !isOpen);
      }
    }

    lastSelectedId.current = item.id;
    onSelect(newSelection);
  };

  // Helper function to get all descendants of an item (including the item itself)
  const getAllDescendants = (item: FileTreeViewItem): FileTreeViewItem[] => {
    const descendants = [item];
    if (item.children) {
      item.children.forEach((child) => {
        descendants.push(...getAllDescendants(child));
      });
    }
    return descendants;
  };

  const handleAccessClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDisabled) return;
    if (onAccessChange) {
      const currentState = getCheckState(item, itemMap);
      // Toggle between checked and unchecked, treating indeterminate as unchecked
      const newChecked = currentState === 'checked' ? false : true;
      onAccessChange(item, newChecked);
    }
  };

  // Only the text toggles, not the whole row.
  const renderName = () =>
    showAccessRights ? (
      // biome-ignore lint/a11y/noStaticElementInteractions: the checkbox's label.
      // biome-ignore lint/a11y/useKeyWithClickEvents: the row handles the keyboard.
      <span onClick={handleAccessClick}>{item.name}</span>
    ) : (
      item.name
    );

  const renderIcon = () => {
    if (getIcon) {
      return getIcon(item, depth);
    }

    // Use the provided iconMap or fall back to default
    return iconMap[item.type] || iconMap.folder || defaultIconMap.folder;
  };

  const getItemPath = (item: FileTreeViewItem, items: FileTreeViewItem[]): string => {
    const path: string[] = [item.name];

    const findParent = (currentItem: FileTreeViewItem, allItems: FileTreeViewItem[]) => {
      for (const potentialParent of allItems) {
        if (potentialParent.children?.some((child) => child.id === currentItem.id)) {
          path.unshift(potentialParent.name);
          findParent(potentialParent, allItems);
          break;
        }
        if (potentialParent.children) {
          findParent(currentItem, potentialParent.children);
        }
      }
    };

    findParent(item, items);
    return path.join(' → ');
  };

  // Add function to count selected items in a folder
  const getSelectedChildrenCount = (item: FileTreeViewItem): number => {
    let count = 0;

    if (!item.children) return 0;

    item.children.forEach((child) => {
      if (selectedIds.has(child.id)) {
        count++;
      }
      if (child.children) {
        count += getSelectedChildrenCount(child);
      }
    });

    return count;
  };

  // Get selected count only if item has children and is collapsed
  const selectedCount = (item.children && !isOpen && getSelectedChildrenCount(item)) || null;

  return (
    <ContextMenu>
      {/* No empty menu when there are no items. */}
      <ContextMenuTrigger disabled={!menuItems?.length}>
        <div>
          <div
            ref={itemRef}
            role="treeitem"
            aria-expanded={item.children ? isOpen : undefined}
            aria-selected={isSelected && selectionMode !== 'none'}
            aria-disabled={isDisabled}
            aria-checked={
              showAccessRights ? toAriaChecked(getCheckState(item, itemMap)) : undefined
            }
            tabIndex={0}
            data-tree-item
            data-id={item.id}
            data-depth={depth}
            data-folder-closed={item.children && !isOpen}
            data-disabled={isDisabled}
            className={`select-none rounded-md px-1 ${
              isDisabled
                ? 'cursor-not-allowed opacity-50 text-muted-foreground'
                : `cursor-pointer ${
                    isSelected && selectionMode !== 'none'
                      ? `bg-accent ${selectionStyle}`
                      : 'text-foreground hover:bg-muted/50'
                  }`
            }`}
            style={{ paddingLeft: `${depth * 20}px` }}
            onClick={handleClick}
            onKeyDown={(e) => {
              // Only keys on the row itself; nested buttons keep their own Enter and Space.
              if (e.target !== e.currentTarget) return;
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              if (selectionMode === 'none') {
                e.stopPropagation();
                // No selection: Space toggles the checkbox, otherwise expand the folder.
                if (e.key === ' ' && showAccessRights) {
                  handleAccessClick(e as unknown as React.MouseEvent);
                } else if (item.children && !isDisabled) {
                  onToggleExpand(item.id, !isOpen);
                }
                return;
              }
              handleClick(e as unknown as React.MouseEvent);
            }}
          >
            <div className="flex items-center h-8 h-row-8 min-w-0">
              {item.children ? (
                <div className="flex items-center gap-2 flex-1 min-w-0 group">
                  <Collapsible open={isOpen} onOpenChange={(open) => onToggleExpand(item.id, open)}>
                    <CollapsibleTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="3xs"
                        icon
                        aria-label={isOpen ? `Collapse ${item.name}` : `Expand ${item.name}`}
                      >
                        <motion.div
                          initial={false}
                          animate={{ rotate: isOpen ? 90 : 0 }}
                          transition={{ duration: 0.1 }}
                        >
                          <ChevronRight className="size-4 size-list-icon-4" />
                        </motion.div>
                      </Button>
                    </CollapsibleTrigger>
                  </Collapsible>
                  {showAccessRights && (
                    <button
                      type="button"
                      className="relative flex items-center justify-center size-4 size-list-icon-4 cursor-pointer hover:opacity-80 bg-transparent border-0 p-0"
                      onClick={handleAccessClick}
                      aria-label={`Toggle access for ${item.name}`}
                    >
                      {getCheckState(item, itemMap) === 'checked' && (
                        <div className="size-4 size-list-icon-4 border rounded bg-primary border-primary flex items-center justify-center">
                          <svg
                            className="h-3 w-3 text-primary-foreground"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="var(--apollo-icon-stroke-width, 2)"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </div>
                      )}
                      {getCheckState(item, itemMap) === 'unchecked' && (
                        <div className="size-4 size-list-icon-4 border rounded border-input" />
                      )}
                      {getCheckState(item, itemMap) === 'indeterminate' && (
                        <div className="size-4 size-list-icon-4 border rounded bg-primary border-primary flex items-center justify-center">
                          <div className="h-0.5 w-2 bg-primary-foreground" />
                        </div>
                      )}
                    </button>
                  )}
                  {renderIcon()}
                  <span className="flex-1 min-w-0 truncate">{renderName()}</span>
                  {item.badge && <span className="shrink-0 ml-1">{item.badge}</span>}
                  {item.meta && (
                    <span className="text-xs text-muted-foreground shrink-0 ml-1 truncate max-w-[6rem]">
                      {item.meta}
                    </span>
                  )}
                  {selectedCount !== null && selectedCount > 0 && (
                    <Badge
                      variant="secondary"
                      className="shrink-0 mr-1 bg-info-background hover:bg-info-background"
                    >
                      {selectedCount} selected
                    </Badge>
                  )}
                  {(item.actions?.length ?? 0) > 0 ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          icon
                          className="size-6 size-toolbar-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Actions for ${item.name}`}
                        >
                          <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        {item.actions?.map((action) => (
                          <DropdownMenuItem
                            key={action.id}
                            disabled={isDisabled}
                            onClick={(e) => {
                              e.stopPropagation();
                              action.onClick(item);
                            }}
                          >
                            {action.icon}
                            {action.label ?? action.id}
                          </DropdownMenuItem>
                        ))}
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>View details</DropdownMenuSubTrigger>
                          <DropdownMenuSubContent className="w-64 p-3 p-dialog-3">
                            <div className="space-y-2 text-sm">
                              <h4 className="font-semibold">{item.name}</h4>
                              <div className="text-muted-foreground space-y-1">
                                <div>
                                  <span className="font-medium">Type:</span>{' '}
                                  {item.type.charAt(0).toUpperCase() +
                                    item.type.slice(1).replace('_', ' ')}
                                </div>
                                <div>
                                  <span className="font-medium">ID:</span> {item.id}
                                </div>
                                <div>
                                  <span className="font-medium">Location:</span>{' '}
                                  {getItemPath(item, allItems)}
                                </div>
                                <div>
                                  <span className="font-medium">Items:</span>{' '}
                                  {item.children?.length ?? 0} direct items
                                </div>
                              </div>
                            </div>
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : (
                    <HoverCard>
                      <HoverCardTrigger asChild>
                        <Button
                          variant="ghost"
                          icon
                          className="size-6 size-toolbar-6 shrink-0 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Details for ${item.name}`}
                        >
                          <Info className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </HoverCardTrigger>
                      <HoverCardContent className="w-80">
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold">{item.name}</h4>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <div>
                              <span className="font-medium">Type:</span>{' '}
                              {item.type.charAt(0).toUpperCase() +
                                item.type.slice(1).replace('_', ' ')}
                            </div>
                            <div>
                              <span className="font-medium">ID:</span> {item.id}
                            </div>
                            <div>
                              <span className="font-medium">Location:</span>{' '}
                              {getItemPath(item, allItems)}
                            </div>
                            <div>
                              <span className="font-medium">Items:</span>{' '}
                              {item.children?.length ?? 0} direct items
                            </div>
                          </div>
                        </div>
                      </HoverCardContent>
                    </HoverCard>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 flex-1 min-w-0 pl-8 group">
                  {showSelectionCheckboxes && !item.children && !isDisabled && (
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={(checked) => {
                        if (selectionMode === 'none') return;
                        const newSelection =
                          selectionMode === 'single'
                            ? new Set(checked ? [item.id] : [])
                            : new Set(selectedIds);
                        if (selectionMode === 'multiple') {
                          if (checked) newSelection.add(item.id);
                          else newSelection.delete(item.id);
                        }
                        lastSelectedId.current = item.id;
                        onSelect(newSelection);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Select ${item.name}`}
                    />
                  )}
                  {showAccessRights && (
                    <button
                      type="button"
                      className="relative flex items-center justify-center size-4 size-list-icon-4 cursor-pointer hover:opacity-80 bg-transparent border-0 p-0"
                      onClick={handleAccessClick}
                      aria-label={`Toggle access for ${item.name}`}
                    >
                      {item.checked ? (
                        <div className="size-4 size-list-icon-4 border rounded bg-primary border-primary flex items-center justify-center">
                          <svg
                            className="h-3 w-3 text-primary-foreground"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="var(--apollo-icon-stroke-width, 2)"
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        </div>
                      ) : (
                        <div className="size-4 size-list-icon-4 border rounded border-input" />
                      )}
                    </button>
                  )}
                  {renderIcon()}
                  <span className="flex-1 min-w-0 truncate">{renderName()}</span>
                  {item.badge && <span className="shrink-0 ml-1">{item.badge}</span>}
                  {item.meta && (
                    <span className="text-xs text-muted-foreground shrink-0 ml-1 truncate max-w-[6rem]">
                      {item.meta}
                    </span>
                  )}
                  {(item.actions?.length ?? 0) > 0 ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          icon
                          className="size-6 size-toolbar-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Actions for ${item.name}`}
                        >
                          <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        {item.actions?.map((action) => (
                          <DropdownMenuItem
                            key={action.id}
                            disabled={isDisabled}
                            onClick={(e) => {
                              e.stopPropagation();
                              action.onClick(item);
                            }}
                          >
                            {action.icon}
                            {action.label ?? action.id}
                          </DropdownMenuItem>
                        ))}
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger>View details</DropdownMenuSubTrigger>
                          <DropdownMenuSubContent className="w-64 p-3 p-dialog-3">
                            <div className="space-y-2 text-sm">
                              <h4 className="font-semibold">{item.name}</h4>
                              <div className="text-muted-foreground space-y-1">
                                <div>
                                  <span className="font-medium">Type:</span>{' '}
                                  {item.type.charAt(0).toUpperCase() +
                                    item.type.slice(1).replace('_', ' ')}
                                </div>
                                <div>
                                  <span className="font-medium">ID:</span> {item.id}
                                </div>
                                <div>
                                  <span className="font-medium">Location:</span>{' '}
                                  {getItemPath(item, allItems)}
                                </div>
                              </div>
                            </div>
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : (
                    <HoverCard>
                      <HoverCardTrigger asChild>
                        <Button
                          variant="ghost"
                          icon
                          className="size-6 size-toolbar-6 shrink-0 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Details for ${item.name}`}
                        >
                          <Info className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </HoverCardTrigger>
                      <HoverCardContent className="w-80">
                        <div className="space-y-2">
                          <h4 className="text-sm font-semibold">{item.name}</h4>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <div>
                              <span className="font-medium">Type:</span>{' '}
                              {item.type.charAt(0).toUpperCase() +
                                item.type.slice(1).replace('_', ' ')}
                            </div>
                            <div>
                              <span className="font-medium">ID:</span> {item.id}
                            </div>
                            <div>
                              <span className="font-medium">Location:</span>{' '}
                              {getItemPath(item, allItems)}
                            </div>
                          </div>
                        </div>
                      </HoverCardContent>
                    </HoverCard>
                  )}
                </div>
              )}
            </div>
          </div>

          {item.children && (
            <Collapsible open={isOpen} onOpenChange={(open) => onToggleExpand(item.id, open)}>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <CollapsibleContent forceMount asChild>
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.05 }}
                    >
                      {item.children?.map((child) => (
                        <TreeItem
                          key={child.id}
                          item={child}
                          depth={depth + 1}
                          selectedIds={selectedIds}
                          lastSelectedId={lastSelectedId}
                          onSelect={onSelect}
                          expandedIds={expandedIds}
                          onToggleExpand={onToggleExpand}
                          selectionMode={selectionMode}
                          getIcon={getIcon}
                          onAction={onAction}
                          onAccessChange={onAccessChange}
                          allItems={allItems}
                          showAccessRights={showAccessRights}
                          showSelectionCheckboxes={showSelectionCheckboxes}
                          itemMap={itemMap}
                          iconMap={iconMap}
                          menuItems={menuItems}
                          getSelectedItems={getSelectedItems}
                        />
                      ))}
                    </motion.div>
                  </CollapsibleContent>
                )}
              </AnimatePresence>
            </Collapsible>
          )}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-64">
        {menuItems?.map((menuItem) => (
          <ContextMenuItem
            key={menuItem.id}
            onClick={() => {
              const items = selectedIds.has(item.id) ? getSelectedItems() : [item];
              menuItem.action(items);
            }}
          >
            {menuItem.icon && <span className="mr-2 size-4 size-list-icon-4">{menuItem.icon}</span>}
            {menuItem.label}
          </ContextMenuItem>
        ))}
      </ContextMenuContent>
    </ContextMenu>
  );
}

/**
 * FileTreeView displays hierarchical data with expand/collapse, search, selection, and optional actions.
 *
 * **Features:**
 * - **Search**: Filters items by name and auto-expands matching branches
 * - **Selection**: Single, multiple, or none via `selectionMode`
 * - **Selection checkboxes**: Shown only on leaf items (not on folders) when `showSelectionCheckboxes` is true
 * - **Disabled items**: Use `disabled: true` on items to grey them out and prevent selection
 * - **Badges & metadata**: Add `badge` and `meta` to items for status, version, or counts
 * - **Item actions**: Add `actions` for Edit/Delete; shown in a compact dropdown to prevent horizontal scroll
 * - **Right-click context menu**: Use `menuItems` for custom context menu actions
 * - **Access-rights checkboxes**: Use `showCheckboxes` for check/uncheck with `onCheckChange`
 *
 * **Layout**: Title → Search bar → Expand/Collapse + Selected count + Clear → Tree. No horizontal scroll.
 */
const FileTreeView = React.forwardRef<HTMLDivElement, FileTreeViewProps>(function FileTreeView(
  {
    className,
    containerClassName,
    checkboxLabels = {
      check: 'Check',
      uncheck: 'Uncheck',
    },
    data,
    iconMap,
    searchPlaceholder = 'Search...',
    selectionText = 'selected',
    showExpandAll = true,
    showCheckboxes = false,
    showSelectionCheckboxes = false,
    selectionMode = 'multiple',
    title,
    getIcon,
    onSelectionChange,
    onAction,
    onCheckChange,
    menuItems,
  },
  ref
) {
  const [currentMousePos, setCurrentMousePos] = useState<number>(0);
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [dragStartPosition, setDragStartPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  const dragRef = useRef<HTMLDivElement>(null);
  const lastSelectedId = useRef<string | null>(null);
  const treeRef = useRef<HTMLDivElement>(null);

  const DRAG_THRESHOLD = 10; // pixels

  // Create a map of all items by ID
  const itemMap = useMemo(() => buildItemMap(data), [data]);

  // Memoize the search results and expanded IDs
  const { filteredData, searchExpandedIds } = useMemo(() => {
    if (!searchQuery.trim()) {
      return { filteredData: data, searchExpandedIds: new Set<string>() };
    }

    const searchLower = searchQuery.toLowerCase();
    const newExpandedIds = new Set<string>();

    // Helper function to check if an item or its descendants match the search
    const itemMatches = (item: FileTreeViewItem): boolean => {
      const nameMatches = item.name.toLowerCase().includes(searchLower);
      if (nameMatches) return true;

      if (item.children) {
        return item.children.some((child) => itemMatches(child));
      }

      return false;
    };

    // Helper function to filter tree while keeping parent structure
    const filterTree = (items: FileTreeViewItem[]): FileTreeViewItem[] => {
      return items
        .map((item) => {
          if (!item.children) {
            return itemMatches(item) ? item : null;
          }

          const filteredChildren = filterTree(item.children);
          if (filteredChildren.length > 0 || itemMatches(item)) {
            if (item.children) {
              newExpandedIds.add(item.id);
            }
            return {
              ...item,
              children: filteredChildren,
            };
          }
          return null;
        })
        .filter((item): item is FileTreeViewItem => item !== null);
    };

    return {
      filteredData: filterTree(data),
      searchExpandedIds: newExpandedIds,
    };
  }, [data, searchQuery]);

  // Update expanded IDs when search changes
  useEffect(() => {
    if (searchQuery.trim()) {
      setExpandedIds((prev) => new Set([...prev, ...searchExpandedIds]));
    }
  }, [searchExpandedIds, searchQuery]);

  useEffect(() => {
    const handleClickAway = (e: MouseEvent) => {
      const target = e.target as Element;

      const clickedInside =
        (treeRef.current && treeRef.current.contains(target)) ||
        (dragRef.current && dragRef.current.contains(target)) ||
        // Ignore clicks on context menus
        target.closest('[role="menu"]') ||
        target.closest('[data-radix-popper-content-wrapper]');

      if (!clickedInside) {
        setSelectedIds(new Set());
        lastSelectedId.current = null;
      }
    };

    document.addEventListener('mousedown', handleClickAway);
    return () => document.removeEventListener('mousedown', handleClickAway);
  }, []);

  // Function to collect all folder IDs
  const getAllFolderIds = (items: FileTreeViewItem[]): string[] => {
    let ids: string[] = [];
    items.forEach((item) => {
      if (item.children) {
        ids.push(item.id);
        ids = [...ids, ...getAllFolderIds(item.children)];
      }
    });
    return ids;
  };

  const handleExpandAll = () => {
    setExpandedIds(new Set(getAllFolderIds(data)));
  };

  const handleCollapseAll = () => {
    setExpandedIds(new Set());
  };

  const handleToggleExpand = (id: string, isOpen: boolean) => {
    const newExpandedIds = new Set(expandedIds);
    if (isOpen) {
      newExpandedIds.add(id);
    } else {
      newExpandedIds.delete(id);
    }
    setExpandedIds(newExpandedIds);
  };

  // Get selected items
  const getSelectedItems = useCallback((): FileTreeViewItem[] => {
    const items: FileTreeViewItem[] = [];
    const processItem = (item: FileTreeViewItem) => {
      if (selectedIds.has(item.id)) {
        items.push(item);
      }
      item.children?.forEach(processItem);
    };
    data.forEach(processItem);
    return items;
  }, [selectedIds, data]);

  // Get selected items, filtering out parents if their children are selected
  const getEffectiveSelectedItems = useCallback((): FileTreeViewItem[] => {
    const selectedItems = getSelectedItems();

    // Build a set of all selected IDs for quick lookup
    const selectedIdsSet = new Set(selectedItems.map((item) => item.id));

    // Filter out parents whose children are also selected
    return selectedItems.filter((item) => {
      // If this item has no children, always include it
      if (!item.children) return true;

      // Check if any children of this item are selected
      const hasSelectedChildren = item.children.some((child) => selectedIdsSet.has(child.id));

      // Only include this item if none of its children are selected
      return !hasSelectedChildren;
    });
  }, [getSelectedItems]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // Only track on left click and not on buttons
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;

    setDragStartPosition({ x: e.clientX, y: e.clientY });
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (selectionMode === 'none') return;

      // Check if primary button is still held down
      if (!(e.buttons & 1)) {
        setIsDragging(false);
        setDragStart(null);
        setDragStartPosition(null);
        return;
      }

      // If we haven't registered a potential drag start position, ignore
      if (!dragStartPosition) return;

      // Calculate distance moved
      const deltaX = e.clientX - dragStartPosition.x;
      const deltaY = e.clientY - dragStartPosition.y;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      // If we haven't started dragging yet, check if we should start
      if (!isDragging) {
        if (distance > DRAG_THRESHOLD) {
          setIsDragging(true);
          setDragStart(dragStartPosition.y);

          // Clear selection if not holding shift/ctrl
          if (!e.shiftKey && !e.ctrlKey) {
            setSelectedIds(new Set());
            lastSelectedId.current = null;
          }
        }
        return;
      }

      // Rest of the existing drag logic
      if (!dragRef.current) return;

      const items = Array.from(
        dragRef.current.querySelectorAll('[data-tree-item]')
      ) as HTMLElement[];

      const startY = dragStart;
      const currentY = e.clientY;
      const [selectionStart, selectionEnd] = [
        Math.min(startY || 0, currentY),
        Math.max(startY || 0, currentY),
      ];

      const newSelection = new Set(e.shiftKey || e.ctrlKey ? Array.from(selectedIds) : []);

      items.forEach((item) => {
        const rect = item.getBoundingClientRect();
        const itemTop = rect.top;
        const itemBottom = rect.top + rect.height;

        if (itemBottom >= selectionStart && itemTop <= selectionEnd) {
          const id = item.getAttribute('data-id');
          const isDisabledEl = item.getAttribute('data-disabled') === 'true';
          const isClosedFolder = item.getAttribute('data-folder-closed') === 'true';
          const parentFolderClosed = item.closest('[data-folder-closed="true"]');

          if (id && !isDisabledEl && (isClosedFolder || !parentFolderClosed)) {
            newSelection.add(id);
          }
        }
      });

      setSelectedIds(newSelection);
      setCurrentMousePos(e.clientY);
    },
    [isDragging, dragStart, selectedIds, dragStartPosition, selectionMode]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setDragStart(null);
    setDragStartPosition(null);
  }, []);

  // Add cleanup for mouse events
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('mouseleave', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseUp);
    };
  }, [isDragging, handleMouseUp]);

  // Call onSelectionChange when selection changes
  useEffect(() => {
    if (onSelectionChange) {
      onSelectionChange(getSelectedItems());
    }
  }, [selectedIds, onSelectionChange, getSelectedItems]);

  return (
    <div
      ref={ref}
      data-slot="tree-view"
      className={cn('flex gap-4 min-w-0', containerClassName ? 'w-full' : '')}
    >
      <div
        ref={treeRef}
        className={cn(
          'bg-background rounded-xl border space-y-4 relative shadow-lg flex flex-col min-w-0 overflow-hidden',
          containerClassName ?? 'p-6 max-w-2xl w-[600px]'
        )}
      >
        {title && <div className="text-sm font-medium text-foreground shrink-0">{title}</div>}
        <div className="relative w-full shrink-0">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 size-list-icon-4 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-10 h-control-10 w-full pl-9"
          />
        </div>
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex gap-2">
            {showExpandAll && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 h-control-6 px-1.5 text-xs"
                  onClick={handleExpandAll}
                >
                  Expand
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 h-control-6 px-1.5 text-xs"
                  onClick={handleCollapseAll}
                >
                  Collapse
                </Button>
              </>
            )}
          </div>
          {selectionMode !== 'none' && selectedIds.size > 0 ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {selectedIds.size} {selectionText}
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 h-control-6 px-1.5 text-xs"
                onClick={() => {
                  setSelectedIds(new Set());
                  lastSelectedId.current = null;
                }}
              >
                <X className="size-3 size-list-icon-3 mr-1" />
                Clear
              </Button>
              {showCheckboxes && (
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 h-control-8 px-2 text-success hover:text-success-text hover:bg-success-background"
                    onClick={() => {
                      const effectiveItems = getEffectiveSelectedItems();
                      const processItem = (item: FileTreeViewItem) => {
                        onCheckChange?.(item, true);
                        item.children?.forEach(processItem);
                      };
                      effectiveItems.forEach(processItem);
                    }}
                  >
                    {checkboxLabels.check}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 h-control-8 px-2 text-error hover:text-error-text hover:bg-error-background"
                    onClick={() => {
                      const effectiveItems = getEffectiveSelectedItems();
                      const processItem = (item: FileTreeViewItem) => {
                        onCheckChange?.(item, false);
                        item.children?.forEach(processItem);
                      };
                      effectiveItems.forEach(processItem);
                    }}
                  >
                    {checkboxLabels.uncheck}
                  </Button>
                </div>
              )}
            </div>
          ) : null}
        </div>
        <section
          ref={dragRef}
          aria-label="Tree view content"
          className={cn('rounded-lg relative select-none min-w-0 overflow-x-hidden', className)}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
        >
          {isDragging && (
            <div
              className="absolute inset-0 bg-transparent pointer-events-none"
              style={{
                top: Math.min(dragStart || 0, dragStart === null ? 0 : currentMousePos),
                height: Math.abs((dragStart || 0) - (dragStart === null ? 0 : currentMousePos)),
              }}
            />
          )}
          {filteredData.map((item) => (
            <TreeItem
              key={item.id}
              item={item}
              selectedIds={selectedIds}
              lastSelectedId={lastSelectedId}
              onSelect={setSelectedIds}
              expandedIds={expandedIds}
              onToggleExpand={handleToggleExpand}
              selectionMode={selectionMode}
              getIcon={getIcon}
              onAction={onAction}
              onAccessChange={onCheckChange}
              allItems={data}
              showAccessRights={showCheckboxes}
              showSelectionCheckboxes={showSelectionCheckboxes}
              itemMap={itemMap}
              iconMap={iconMap}
              menuItems={menuItems}
              getSelectedItems={getSelectedItems}
            />
          ))}
        </section>
      </div>
    </div>
  );
});

export default FileTreeView;

/** @deprecated Use `FileTreeView`. */
export const TreeView = FileTreeView;
/** @deprecated Use `FileTreeViewItemAction`. */
export type TreeViewItemAction = FileTreeViewItemAction;
/** @deprecated Use `FileTreeViewItem`. */
export type TreeViewItem = FileTreeViewItem;
/** @deprecated Use `FileTreeViewIconMap`. */
export type TreeViewIconMap = FileTreeViewIconMap;
/** @deprecated Use `FileTreeViewMenuItem`. */
export type TreeViewMenuItem = FileTreeViewMenuItem;
/** @deprecated Use `FileTreeViewSelectionMode`. */
export type TreeViewSelectionMode = FileTreeViewSelectionMode;
/** @deprecated Use `FileTreeViewProps`. */
export type TreeViewProps = FileTreeViewProps;
