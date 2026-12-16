import { ChevronDown, CircleCheck, Copy, Pencil, WrapText } from 'lucide-react';
import {
  type ComponentProps,
  createContext,
  type MouseEvent,
  memo,
  type ReactNode,
  useCallback,
  useContext,
} from 'react';
import { RequiredIndicator } from '@/components/ui/label';
import { cn } from '@/lib';
import { hostIsCompact } from '@/lib/use-ancestor-density';
import {
  type FlatJsonTreeRow,
  formatLeafValue,
  isArrayItemTemplateRoot,
  isPathCollapsed,
} from './buildJsonTree';
import { DecorationChip } from './DecorationChip';
import { JsonContainerEditor } from './JsonContainerEditor';
import { JsonMultilineLeafEditor } from './JsonMultilineLeafEditor';
import type {
  CanCopyPath,
  CopyEvent,
  DeriveTypeIcon,
  DeriveTypeLabel,
  JsonTreeNode,
  JsonTreeRowWrapper,
  JsonValue,
  NodeAction,
  NodeActionsResolver,
  NodeDecoration,
  PathForCopy,
  RenderCodeEditor,
  RenderValueCell,
} from './JsonTree.types';
import { JsonTypeBadge } from './JsonTypeBadge';
import { NodeKey } from './NodeKey';
import { RowActions } from './RowActions';
import { ScalarValueCell, valueColorClass } from './ScalarValueCell';
import { useJsonTreeViewStrings } from './strings';
import { isParentRow, type TreeGridCell } from './treeGrid';

// min-h keeps the row height constant between view and edit: in-flow row actions
// occupy layout in the view state but are unmounted while editing, which would
// otherwise let the row collapse to the badge height.
// `relative` anchors the row actions overlay.
const ROW_CLASS =
  'group relative flex min-h-7 min-h-row-7 cursor-default items-center gap-2 py-1 py-row-1 pr-1';
/** `min-h-7 min-h-row-7` above (1.75rem) in px at the default root size, or the 24px row of a compact
 *  host: the virtualizer's estimate until each row is measured, so a different root size costs
 *  accuracy but not correctness. */
export const ROW_MIN_HEIGHT_PX = hostIsCompact() ? 24 : 28;

// Wrapper for a value cell. `flex-1` lets it fill the space between the key
// and the row actions, `min-w-8` keeps a sliver of it legible when squeezed.
const VALUE_CELL_CLASS = 'flex min-w-8 flex-1 items-center';

// The field-name cell. Beside a value, `max-w-1/2` is added so a long key
// truncates rather than pushing the value out; otherwise it is content-sized
// and shrinks only when the row is full.
const NAME_CELL_CLASS = 'flex min-w-0 items-center gap-2';

// An outline, not a box-shadow ring: it paints over the element's in-flow children, so a
// child's background can't cover it. The negative offset keeps it inside the tree's clipped
// scroll box.
const FOCUS_RING_CLASS =
  'outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';

// The row's ring sits on a layer above its content instead: positioned children (the actions
// overlay) paint after an outline, so they would cover it.
const ROW_FOCUS_RING_CLASS =
  'relative outline-none focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:z-10 focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring';

// `group/row` reveals the row actions and hover-only sublabels while focus is
// anywhere in the row, the row element itself included. Focus takes the hover
// background too, so a keyboard-focused row reads like a hovered one.
const ROW_ELEMENT_CLASS = `group/row transition-colors hover:bg-surface-overlay focus-within:bg-surface-overlay ${ROW_FOCUS_RING_CLASS}`;

// Rows have no right padding of their own: the trailing icon buttons carry
// enough internal padding to keep their glyphs off the edge.
function rowIndent(depth: number, extra = 0) {
  return { paddingLeft: `${8 + depth * 16 + extra}px` };
}

// The hover actions float over the end of the row instead of reserving its width; the
// background (the row's own hover one) hides the value text under them. Rows with
// always-visible actions keep them in flow. At rest the invisible overlay lets clicks through
// to the value beneath it.
const ACTIONS_OVERLAY_CLASS =
  'pointer-events-none absolute inset-y-0 right-0 px-1 group-hover/row:pointer-events-auto group-focus-within/row:pointer-events-auto has-[[data-state=open]]:pointer-events-auto group-hover/row:bg-surface-overlay group-focus-within/row:bg-surface-overlay has-[[data-state=open]]:bg-surface-overlay';

// Chevron slot (10) + gap (8) + badge (18) + gap (8): aligns nested blocks
// with the key text of their row.
const KEY_ALIGN_OFFSET = 44;

/**
 * A cell of the tree grid. A div rather than `<td>`: the row is a flex line,
 * rendered in a virtualized list, not a table. Focusable so a cell holding only
 * text can still take arrow-key focus.
 */
function GridCell({
  cell,
  editing = false,
  className,
  ...props
}: {
  cell: TreeGridCell;
  /** Holds an open editor, which keeps its own arrow keys. */
  editing?: boolean;
} & ComponentProps<'div'>) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: A table layout can't host the flex rows and virtualization.
    <div
      role="gridcell"
      data-cell={cell}
      tabIndex={-1}
      data-json-tree-editor={editing ? '' : undefined}
      className={cn(FOCUS_RING_CLASS, className)}
      {...props}
    />
  );
}

/** The last copy, for the inline confirmation and the tree's announcement. */
export interface JsonTreeCopyState {
  path: string;
  kind: CopyEvent['kind'];
  /** Re-keys the announcement, so copying twice in a row is heard twice. */
  id: number;
}

/**
 * Shared, node-invariant context every row needs: the tree config and the
 * handlers that change the tree's state. Held once by `JsonTreeView`, and kept
 * stable across renders so a memoized row re-renders only when its own props
 * change. State that differs per row (Tab stop, editors, wrap, copy) is passed
 * to each row as props instead.
 */
export interface JsonTreeRowContextValue {
  collapsed: Record<string, boolean>;
  onToggleCollapsed?: (path: string) => void;
  readOnly: boolean;
  showRequired: boolean;
  decorateNode?: (node: JsonTreeNode) => NodeDecoration | undefined;
  deriveTypeIcon?: DeriveTypeIcon;
  deriveTypeLabel?: DeriveTypeLabel;
  renderValue?: RenderValueCell;
  nodeActions?: NodeActionsResolver;
  maxInlineActions: number;
  renderCodeEditor?: RenderCodeEditor;
  pathForCopy?: PathForCopy;
  canCopyPath?: CanCopyPath;
  /** Editability is row-invariant (props only), so it is resolved once. */
  canEdit: boolean;
  RowWrapper: JsonTreeRowWrapper;
  /** Localized label for the synthesized array-item preview row. */
  templateItemLabel: string;
  /** Records a row's element so the keyboard model finds it by path. */
  registerRow: (path: string, element: HTMLElement | null) => void;
  /** Opening and closing an editor through these also moves focus into and back out of it. */
  setEditingPath: (path: string | null) => void;
  setJsonEditingPath: (path: string | null) => void;
  copyPath: (node: JsonTreeNode) => void;
  copyValue: (node: JsonTreeNode) => void;
  toggleWrapped: (node: JsonTreeNode) => void;
  commitEdit: (node: JsonTreeNode, value: JsonValue | undefined) => void;
}

const JsonTreeRowContext = createContext<JsonTreeRowContextValue | null>(null);

export const JsonTreeRowContextProvider = JsonTreeRowContext.Provider;

function useJsonTreeRowContext(): JsonTreeRowContextValue {
  const ctx = useContext(JsonTreeRowContext);
  if (!ctx) {
    throw new Error('JsonTreeRow must be rendered inside a JsonTreeRowContext provider');
  }
  return ctx;
}

/** A row's own slice of the tree's state, as booleans so unrelated changes don't re-render it. */
export interface JsonTreeRowProps {
  row: FlatJsonTreeRow;
  index: number;
  /** Holds the tree's single Tab stop. */
  isTabStop: boolean;
  /** Its leaf editor (inline or wrapped) is open. */
  editing: boolean;
  /** Its edit-as-JSON editor is open. */
  jsonEditing: boolean;
  /** Wrap was turned on for it; applies only to a wrappable value. */
  wrapped: boolean;
  /** What was just copied from it, for the inline confirmation. */
  copied: CopyEvent['kind'] | undefined;
}

/**
 * A single flattened tree row: the collapse chevron, type badge, field name,
 * decorations, and either the value cell (leaf) or key/item count (container),
 * plus the expanded wrapped-scalar and edit-as-JSON surfaces below it. Shared
 * config and handlers come from `JsonTreeRowContext`. Memoized: moving the Tab
 * stop re-renders only the two rows it moves between.
 */
export const JsonTreeRow = memo(function JsonTreeRow({
  row,
  index,
  isTabStop,
  editing,
  jsonEditing,
  wrapped: wrapOn,
  copied,
}: JsonTreeRowProps) {
  const { node, depth } = row;
  const strings = useJsonTreeViewStrings();
  const {
    collapsed,
    onToggleCollapsed,
    readOnly,
    showRequired,
    decorateNode,
    deriveTypeIcon,
    deriveTypeLabel,
    renderValue,
    nodeActions,
    maxInlineActions,
    renderCodeEditor,
    pathForCopy,
    canCopyPath,
    canEdit,
    RowWrapper,
    templateItemLabel,
    registerRow,
    setEditingPath,
    setJsonEditingPath,
    copyPath,
    copyValue,
    toggleWrapped,
    commitEdit,
  } = useJsonTreeRowContext();
  const rowRef = useCallback(
    (element: HTMLDivElement | null) => registerRow(node.path, element),
    [registerRow, node.path]
  );

  // Assembles the built-in trailing actions for a row (wrap / edit-as-JSON /
  // copy-value), in display order. A consumer's `nodeActions` composes with,
  // reorders, or replaces these. Kept out of the row JSX so the render body
  // reads as layout, not action wiring.
  const buildDefaultActions = (
    node: JsonTreeNode,
    flags: {
      isContainer: boolean;
      wrappable: boolean;
      wrapped: boolean;
      canCopyValue: boolean;
      copiedValue: boolean;
    }
  ): NodeAction[] => {
    const actions: NodeAction[] = [];
    if (flags.wrappable) {
      actions.push({
        id: 'wrap',
        icon: <WrapText />,
        active: flags.wrapped,
        tooltip: flags.wrapped ? strings.unwrapValue : strings.wrapValue,
        label: flags.wrapped ? strings.unwrapValueOf(node.key) : strings.wrapValueOf(node.key),
        onSelect: () => toggleWrapped(node),
      });
    }
    if (flags.isContainer && canEdit && !node.isArrayItemTemplate) {
      actions.push({
        id: 'edit-json',
        icon: <Pencil />,
        tooltip: strings.editAsJson,
        label: strings.editKeyAsJson(node.key),
        onSelect: () => setJsonEditingPath(node.path),
      });
    }
    if (flags.canCopyValue) {
      actions.push({
        id: 'copy-value',
        // The copied confirmation rides on the icon, not an active button
        // state, matching the pre-descriptor behavior.
        icon: flags.copiedValue ? <CircleCheck className="text-brand" /> : <Copy />,
        tooltip: strings.copyValue,
        label: strings.copyValueOf(node.key),
        onSelect: () => copyValue(node),
      });
    }
    return actions;
  };

  const isContainer = node.children !== undefined;
  // Preview nodes (array-item templates) illustrate the item shape;
  // they are never editable, even in an editable tree.
  const isTemplate = !!node.isArrayItemTemplate;
  const isTemplateItem = isArrayItemTemplateRoot(node);
  // The synthesized preview item is not a real element, so it stays
  // out of the array's item count (an empty array still reads "0").
  const childCount = node.children?.filter((c) => !isArrayItemTemplateRoot(c)).length ?? 0;
  // A schema-only array has no items yet; "0 items" would read as an empty value.
  const showsCount = !(node.type === 'array' && node.value === undefined);
  const decoration = decorateNode?.(node);
  const displayPath = pathForCopy?.(node.path, node.segments) ?? node.path;
  const customCell: ReactNode = renderValue?.(node, {
    readOnly,
    commit: (value) => commitEdit(node, value),
    clear: () => commitEdit(node, undefined),
  });
  const canCopyValue = node.value !== undefined;
  const wrappable =
    !isContainer &&
    customCell == null &&
    node.value !== undefined &&
    node.type !== 'boolean' &&
    !node.schema?.enum?.length;
  const wrapped = wrappable && wrapOn;
  const copiedValue = copied === 'value';

  // Built-ins are assembled lazily: a consumer's `nodeActions` may
  // ignore `ctx.defaultActions` entirely (a fully custom list or
  // `[]`), so we only pay for the assembly when it is actually read —
  // or when there is no resolver. Memoized so repeated reads in one
  // resolver don't rebuild.
  let builtDefaults: NodeAction[] | undefined;
  const getDefaultActions = () => {
    builtDefaults ??= buildDefaultActions(node, {
      isContainer,
      wrappable,
      wrapped,
      canCopyValue,
      copiedValue,
    });
    return builtDefaults;
  };
  const actions =
    nodeActions?.(node, {
      readOnly,
      get defaultActions() {
        return getDefaultActions();
      },
      commit: (value) => commitEdit(node, value),
      clear: () => commitEdit(node, undefined),
    }) ?? getDefaultActions();

  // Container rows collapse/expand on a click anywhere in the row, except on an
  // interactive control (the row actions, an inline editor, or a dropdown trigger)
  // or in the detail cell below the row, which holds the JSON editor.
  // On the row element, it also gets a screen reader's activate (TalkBack double-tap).
  const rowClickable = isContainer && !!onToggleCollapsed;
  const handleRowClick = (event: MouseEvent) => {
    // React bubbles events through portals: a click in a row action's menu isn't a row click.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (
      (event.target as HTMLElement).closest(
        'button, a, input, textarea, select, [contenteditable="true"], [data-cell="detail"]'
      )
    ) {
      return;
    }
    onToggleCollapsed?.(node.path);
  };

  const collapsedHere = isContainer && isPathCollapsed(collapsed, node.path);
  const editingInline = editing && !wrapped;
  const showsValue =
    !isContainer &&
    !wrapped &&
    !decoration?.hideValue &&
    (customCell != null || !((readOnly && node.value === undefined) || isTemplate));
  const besideValue = isContainer ? customCell != null : showsValue;
  // Meta and inline persistent or active actions show without hover, so they keep their width in
  // the row. Past `maxInlineActions` every action is in the hover-only overflow menu.
  const reservesActions =
    decoration?.meta != null ||
    (actions.length <= maxInlineActions &&
      actions.some((action) => action.persistent || action.active));
  const showsActions = isContainer || !editing;
  // Only hover-only actions float: an empty overlay would still take the hover background (and
  // clicks) over the value's end.
  const floatsActions = !reservesActions && showsActions && actions.length > 0;
  const editingDetail = (wrapped && editing && canEdit) || (isContainer && jsonEditing);

  return (
    // The row element itself is the grid row (not the consumer's `RowWrapper`),
    // so a wrapper's own role or tabindex can't take the row's place.
    // biome-ignore lint/a11y/useSemanticElements: A table layout can't host the flex rows and virtualization.
    // biome-ignore lint/a11y/useKeyWithClickEvents: The tree grid's onKeyDown handles the keys.
    <div
      ref={rowRef}
      role="row"
      data-path={node.path}
      data-reference={displayPath}
      tabIndex={isTabStop ? 0 : -1}
      aria-level={depth + 1}
      aria-posinset={row.posInSet}
      aria-setsize={row.setSize}
      aria-rowindex={index + 1}
      // Only a row with child rows to show or hide is a parent row; `{}` and `[]` are end rows.
      aria-expanded={isParentRow(row) ? !collapsedHere : undefined}
      className={ROW_ELEMENT_CLASS}
      onClick={rowClickable ? handleRowClick : undefined}
    >
      <RowWrapper
        node={node}
        displayPath={displayPath}
        className={cn(ROW_CLASS, rowClickable && 'cursor-pointer')}
        style={rowIndent(depth)}
      >
        <GridCell cell="name" className={cn(NAME_CELL_CLASS, besideValue && 'max-w-1/2')}>
          {isContainer ? (
            // State only: a click toggles through the row, which carries aria-expanded.
            <span
              aria-hidden
              // A click would focus the name cell; leave focus on the row, which carries aria-expanded.
              onMouseDown={(event) => {
                event.preventDefault();
                event.currentTarget.closest<HTMLElement>('[role="row"]')?.focus();
              }}
              title={collapsedHere ? strings.expandKey(node.key) : strings.collapseKey(node.key)}
              className={cn(
                'grid size-2.5 size-list-icon-2.5 shrink-0 place-items-center text-foreground-muted transition',
                rowClickable && 'hover:text-foreground'
              )}
            >
              <ChevronDown
                size={10}
                className={cn('transition-transform duration-100', collapsedHere && '-rotate-90')}
              />
            </span>
          ) : (
            <div className="size-2.5 shrink-0" />
          )}
          <JsonTypeBadge
            type={node.type}
            icon={decoration?.badge?.icon ?? deriveTypeIcon?.(node)}
            className={decoration?.badge?.className}
            reference={decoration?.badge?.reference}
            typeLabel={deriveTypeLabel?.(node)}
            tooltip={decoration?.badge?.tooltip}
          />
          <NodeKey
            node={node}
            label={isTemplateItem ? templateItemLabel : decoration?.label}
            displayPath={displayPath}
            onCopyPath={canCopyPath?.(node) === false ? undefined : copyPath}
            className={isTemplateItem ? 'font-normal italic text-foreground-muted' : undefined}
          />
          {/* Explicit color: the row establishes none, so an inherited indicator would fall back to black. */}
          {showRequired && node.required && (
            <RequiredIndicator
              className="-ml-1.5 shrink-0 text-[length:min(10px,var(--apollo-host-font-xs-size,10px))] text-foreground"
              srLabel={strings.requiredMarker}
            />
          )}
          {/* Clicking the key copies its path but dismisses the tooltip, so
              confirm the copy with an inline check (like copy-value). Hidden
              from assistive tech, which hears the tree's announcement instead. */}
          {copied === 'path' && (
            <CircleCheck size={11} className="shrink-0 text-brand" aria-hidden />
          )}
          {decoration?.sublabel && (
            <span
              className={cn(
                'min-w-0 truncate font-mono text-[length:min(10px,var(--apollo-host-font-xs-size,10px))] text-foreground-muted leading-[min(calc(var(--spacing)*4),var(--apollo-host-font-s-line-height,calc(var(--spacing)*4)))]',
                decoration.sublabelOnHover &&
                  'hidden group-hover:block group-focus-within/row:block'
              )}
            >
              {decoration.sublabel}
            </span>
          )}
        </GridCell>
        {isContainer ? (
          <GridCell
            cell="value"
            // A custom cell fills the row; without one the count stays beside the key,
            // and the key truncates before the count does. A chip may still truncate.
            className={cn(
              'flex min-w-0 items-center gap-2',
              customCell != null ? 'flex-1' : !decoration?.chip && 'shrink-0'
            )}
          >
            {showsCount && !decoration?.hideCount && (
              <span className="shrink-0 whitespace-nowrap font-mono italic text-[length:min(10px,var(--apollo-host-font-xs-size,10px))] text-foreground-muted">
                {/* Only the number shows; the label stays for assistive tech. */}
                <span className="sr-only">
                  {node.type === 'array'
                    ? strings.itemCount(childCount)
                    : strings.keyCount(childCount)}
                </span>
                <span aria-hidden>{childCount}</span>
              </span>
            )}
            {customCell != null && <span className={VALUE_CELL_CLASS}>{customCell}</span>}
            <DecorationChip decoration={decoration} />
          </GridCell>
        ) : (
          <GridCell
            cell="value"
            editing={editingInline}
            // The built-in value shrinks before the key does; a custom cell keeps its own floor.
            className={cn(
              'flex flex-1 items-center gap-2',
              showsValue ? 'min-w-8' : 'min-w-0',
              showsValue && customCell == null && 'shrink-3'
            )}
          >
            {showsValue &&
              (customCell != null ? (
                customCell
              ) : (
                <>
                  <span className="shrink-0 font-mono text-xs text-foreground-muted">=</span>
                  <ScalarValueCell
                    node={node}
                    readOnly={readOnly}
                    editing={editing}
                    onStartEdit={(n) => setEditingPath(n.path)}
                    onStopEdit={() => setEditingPath(null)}
                    onEdit={canEdit ? commitEdit : undefined}
                  />
                </>
              ))}
            {/* The cell fills the row, so `ml-auto` keeps the chip beside the actions. */}
            {!editing && decoration?.chip && (
              <span className="ml-auto flex min-w-0 items-center">
                <DecorationChip decoration={decoration} />
              </span>
            )}
          </GridCell>
        )}
        <GridCell
          cell="actions"
          className={cn(
            'flex shrink-0 items-center gap-2',
            floatsActions ? ACTIONS_OVERLAY_CLASS : 'ml-auto'
          )}
        >
          {showsActions && (
            <RowActions
              node={node}
              actions={actions}
              maxInline={maxInlineActions}
              meta={decoration?.meta}
            />
          )}
        </GridCell>
      </RowWrapper>

      {/* Wrapped scalar: full value below the field name, wrapping. */}
      {wrapped && (
        <GridCell
          cell="detail"
          editing={editingDetail}
          className="pb-1.5 pr-3.5"
          style={rowIndent(depth, KEY_ALIGN_OFFSET)}
        >
          {editing && canEdit ? (
            <JsonMultilineLeafEditor
              node={node}
              onCommit={(value) => {
                setEditingPath(null);
                commitEdit(node, value);
              }}
              onCancel={() => setEditingPath(null)}
            />
          ) : (
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => setEditingPath(node.path)}
              aria-label={strings.editValueOf(node.key)}
              title={canEdit ? strings.editHint : undefined}
              className={cn(
                'w-full whitespace-pre-wrap break-all rounded text-left font-mono text-xs leading-5',
                canEdit && 'cursor-text',
                valueColorClass(node.type, node.value)
              )}
            >
              {/* Quoted like the collapsed row, but otherwise verbatim: real
                  line breaks, no escape sequences. */}
              {formatLeafValue(node.type, node.value, { preserveStringWhitespace: true })}
            </button>
          )}
        </GridCell>
      )}

      {isContainer && jsonEditing && (
        <GridCell
          cell="detail"
          editing
          className="py-1.5 pr-3.5"
          style={rowIndent(depth, KEY_ALIGN_OFFSET)}
        >
          <JsonContainerEditor
            node={node}
            onCommit={(value) => {
              setJsonEditingPath(null);
              commitEdit(node, value);
            }}
            onCancel={() => setJsonEditingPath(null)}
            renderCodeEditor={renderCodeEditor}
          />
        </GridCell>
      )}
    </div>
  );
});
