import type {
  ListItem,
  ToolboxDetailsRenderer,
  ToolboxEmptyStateRenderer,
  ToolboxHeaderVariant,
  ToolboxItemTooltipRenderer,
  ToolboxSearchEmptySuggestions,
} from '../Toolbox';

export interface NodeItemData {
  type: string;
  version?: string;
  category?: string;
}

export interface AddNodePanelProps {
  onNodeSelect: (item: ListItem) => void;
  onClose: () => void;
  onNodeHover?: (item: ListItem) => void;
  /**
   * Custom search. `currentItems` is the list being searched and `category`
   * the id of the category drilled into, or `undefined` at the top level.
   * When omitted, the panel searches the NodeTypeRegistry.
   */
  onSearch?: (
    query: string,
    isTopLevelSearch: boolean,
    currentItems: ListItem[],
    category?: string
  ) => Promise<ListItem[]>;
  title?: string;
  /**
   * `none` drops the title row so search comes first; inside a category the
   * search field then carries the back button and the category's name.
   * Defaults to `title`.
   */
  headerVariant?: ToolboxHeaderVariant;
  /**
   * The options to show in the panel.
   * When left undefined, the panel will generate options from the NodeTypeRegistry.
   *
   * Passed straight through to the Toolbox, so it carries the same requirement:
   * memoize it and keep the same reference while the content is unchanged. A fresh
   * array every render resets the list and re-runs any active search.
   */
  items?: ListItem[];
  loading?: boolean;
  /**
   * Custom render for the empty-state body. Invoked only when the user has
   * navigated into a category (or is at the root) and the list is empty —
   * not during search. Receives the currently-selected category as context.
   * When provided, replaces the built-in icon + message empty state.
   */
  renderEmptyState?: ToolboxEmptyStateRenderer<NodeItemData>;
  /**
   * Draws the details view of an item with `opensDetails`, such as an install
   * card, in place of the search box and list. See the Toolbox's `renderDetails`.
   */
  renderDetails?: ToolboxDetailsRenderer<NodeItemData>;
  /**
   * Custom content for a row's tooltip. Return `undefined` to keep the
   * built-in content or `null` for no tooltip.
   */
  renderItemTooltip?: ToolboxItemTooltipRenderer<NodeItemData>;
  /**
   * Fallback rows for a search with no results, shown under the "no matches"
   * message. They behave like any other row, so selecting one calls
   * `onNodeSelect`. Return `null` or no items to show the message alone.
   */
  getSearchEmptySuggestions?: ToolboxSearchEmptySuggestions<NodeItemData>;
  /**
   * Placeholder for the search input at the top level. Should describe what
   * will be searched, such as "Search all agents". Defaults to "Search all
   * nodes". Inside a category the placeholder is "Search".
   */
  searchPlaceholder?: string;
}
