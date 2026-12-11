import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@uipath/apollo-wind';
import {
  BpmnBoundaryEventDefault,
  BpmnEndEventDefault,
  BpmnGatewayExclusive,
  FigureRectangle54,
} from '../../../icons';
import { ConnectorHandleIcon } from '../../icons';
import { withCanvasProviders } from '../../storybook-utils';
import { cx } from '../../utils';
import { ListItemBadge } from './ListItemBadge';
import type { ListItem } from './ListView';
import type { ToolboxQuickAction } from './QuickActionsRow';
import {
  Toolbox,
  type ToolboxItemTooltipRenderer,
  type ToolboxSearchEmptySuggestions,
} from './Toolbox';
import {
  ListItemDivider,
  ListItemTooltip,
  TOOLBOX_FOCUS_RING_CLASS,
  TOOLBOX_ROW_CLASS,
  TOOLBOX_SECTION_LABEL_CLASS,
} from './ToolboxParts';

const meta: Meta<typeof Toolbox> = {
  title: 'Components/Controls/Toolbox',
  component: Toolbox,
  parameters: {
    layout: 'centered',
  },
  decorators: [withCanvasProviders()],
};

export default meta;
type Story = StoryObj<typeof Toolbox>;

const SAMPLE_ITEMS: ListItem[] = [
  { id: 'task', name: 'Task', icon: { name: 'square' }, data: {} },
  { id: 'call-activity', name: 'Call Activity', icon: { name: 'box' }, data: {} },
  { id: 'gateway', name: 'Gateway', icon: { name: 'diamond' }, data: {} },
  { id: 'event', name: 'Event', icon: { name: 'circle' }, data: {} },
  { id: 'subprocess', name: 'Subprocess', icon: { name: 'layers' }, data: {} },
];

export const Default: Story = {
  args: {
    title: 'Add element',
    initialItems: SAMPLE_ITEMS,
    onClose: () => {},
    onItemSelect: () => {},
  },
};

/**
 * Pairs a row of icon shortcuts with the picker so high-frequency shapes are
 * one click away. Trailing actions appear after a separator — used in the
 * BPMN canvas-element-picker to surface the "Connect" tool alongside the
 * shape buttons. Other canvas teams adding fast-access tools above a Toolbox
 * picker can pass them via `quickActions` instead of stacking another row
 * outside the popover.
 */
export const WithQuickActions: Story = {
  args: {
    title: 'Add element',
    initialItems: SAMPLE_ITEMS,
    onClose: () => {},
    onItemSelect: () => {},
    quickActions: [
      {
        id: 'task',
        title: 'Task',
        icon: <FigureRectangle54 size={20} />,
        onClick: () => {},
      },
      {
        id: 'gateway',
        title: 'Exclusive gateway',
        icon: <BpmnGatewayExclusive size={20} />,
        onClick: () => {},
      },
      {
        id: 'intermediate-event',
        title: 'Intermediate event',
        icon: <BpmnBoundaryEventDefault size={20} />,
        onClick: () => {},
      },
      {
        id: 'end-event',
        title: 'End event',
        icon: <BpmnEndEventDefault size={20} />,
        onClick: () => {},
      },
      {
        id: 'connect',
        title: 'Connect',
        icon: <ConnectorHandleIcon w={20} h={20} />,
        onClick: () => {},
        trailing: true,
      },
    ] satisfies ToolboxQuickAction[],
  },
};

/** Items without `icon.url`/`icon.name`/`icon.Component` render an initials badge derived from `name`. */
export const WithInitialsFallback: Story = {
  args: {
    title: 'Add element',
    initialItems: [
      { id: 'foundry', name: 'Microsoft Azure AI Foundry', data: {} },
      { id: 'vertex', name: 'Google Vertex', data: {} },
      { id: 'agentforce', name: 'Salesforce Agentforce', data: {} },
      { id: 'snowflake', name: 'Snowflake Cortex', data: {} },
      { id: 'mixed', name: 'Has Icon', icon: { name: 'star' }, data: {} },
    ] satisfies ListItem[],
    onClose: () => {},
    onItemSelect: () => {},
  },
};

const SLOW_SEARCH_ITEMS: ListItem[] = [
  { id: 'task', name: 'Task', icon: { name: 'square' }, data: {} },
  { id: 'manual-task', name: 'Manual Task', icon: { name: 'hand' }, data: {} },
  { id: 'mail', name: 'Send Mail', icon: { name: 'mail' }, data: {} },
  { id: 'gateway', name: 'Gateway', icon: { name: 'diamond' }, data: {} },
  { id: 'event', name: 'Event', icon: { name: 'circle' }, data: {} },
  { id: 'subprocess', name: 'Subprocess', icon: { name: 'layers' }, data: {} },
];

/**
 * An `onSearch` that takes half a second, like a debounced network search.
 * While the answer is pending the previous list stays clickable at full
 * opacity (no dim and brighten on each pause in typing). The busy signal is a
 * spinner in the search field plus `aria-busy` on the listbox. Rows are only
 * disabled for the panel-level `loading` prop and while a lazy category
 * resolves its children.
 */
export const WithSlowSearch: Story = {
  args: {
    title: 'Add element',
    initialItems: SLOW_SEARCH_ITEMS,
    onClose: () => {},
    onItemSelect: () => {},
    onSearch: (query: string) =>
      new Promise<ListItem[]>((resolve) => {
        const needle = query.toLowerCase();
        setTimeout(
          () =>
            resolve(SLOW_SEARCH_ITEMS.filter((item) => item.name.toLowerCase().includes(needle))),
          500
        );
      }),
  },
};

const CONNECTOR_ITEMS: ListItem[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    icon: { name: 'mail' },
    data: {},
    children: [
      { id: 'gmail-send', name: 'Send Email', icon: { name: 'send' }, data: {} },
      { id: 'gmail-received', name: 'Email Received', icon: { name: 'inbox' }, data: {} },
    ],
  },
  {
    id: 'jira',
    name: 'Jira',
    icon: { name: 'ticket' },
    data: {},
    children: [
      { id: 'jira-create', name: 'Create Issue', icon: { name: 'plus' }, data: {} },
      { id: 'jira-updated', name: 'Issue Updated', icon: { name: 'refresh-cw' }, data: {} },
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    icon: { name: 'message-square' },
    data: {},
    children: [
      { id: 'slack-send', name: 'Send Message to Channel', icon: { name: 'send' }, data: {} },
      {
        id: 'slack-received',
        name: 'Message Received in Slack',
        icon: { name: 'message-circle' },
        data: {},
      },
    ],
  },
];

/**
 * Opens already drilled into the category named by `initialCategoryId`, such as
 * the connector of an activity that is already configured. The root stays on the
 * navigation stack, so Back returns to the full list. It is applied once, as soon
 * as the category appears in `initialItems`, so catalogs that load later still work.
 */
export const WithInitialCategory: Story = {
  args: {
    title: 'Select activity',
    initialItems: CONNECTOR_ITEMS,
    initialCategoryId: 'slack',
    onClose: () => {},
    onItemSelect: () => {},
  },
};

const GENERIC_HTTP_REQUEST: ListItem = {
  id: 'http-request',
  name: 'HTTP Request',
  description: 'Call any API endpoint',
  icon: { name: 'globe' },
  data: {},
};

// Each connector carries its own HTTP Request activity, authenticated against it.
const CONNECTOR_ITEMS_WITH_HTTP: ListItem[] = CONNECTOR_ITEMS.map((connector) => ({
  ...connector,
  children: [
    ...(connector.children as ListItem[]),
    {
      ...GENERIC_HTTP_REQUEST,
      id: `${connector.id}-http-request`,
      description: `Call any ${connector.name} API endpoint`,
    },
  ],
}));

const getConnectorSearchSuggestions: ToolboxSearchEmptySuggestions = ({ currentItems }) => ({
  items: [
    // Inside a connector, offer its own HTTP Request row rather than the generic one.
    currentItems.find((item) => item.name === 'HTTP Request') ?? GENERIC_HTTP_REQUEST,
    {
      id: 'mcp-servers',
      name: 'MCP servers',
      icon: { name: 'server' },
      data: {},
      children: [
        { id: 'mcp-github', name: 'GitHub MCP', icon: { name: 'server' }, data: {} },
        { id: 'mcp-atlassian', name: 'Atlassian MCP', icon: { name: 'server' }, data: {} },
      ],
    },
    {
      id: 'custom-connector',
      name: 'Build a custom connector',
      icon: { name: 'plus' },
      trailingIcon: { name: 'arrow-up-right' },
      data: {},
    },
  ],
});

/**
 * Offers fallback rows when a search finds nothing, so it never ends empty.
 * Search for "find opportunity" at the root or inside a connector: the
 * suggestions appear under the "no matches" message as ordinary rows, reachable
 * with the arrow keys, and "MCP servers" drills in like any category.
 * `getSearchEmptySuggestions` receives the query, the current category, the
 * path of categories drilled into and the items being searched, so the rows can
 * differ per level: inside a connector
 * this story offers that connector's own HTTP Request row. Returning `null`
 * keeps the message on its own.
 */
export const WithSearchEmptySuggestions: Story = {
  args: {
    title: 'Select activity',
    initialItems: CONNECTOR_ITEMS_WITH_HTTP,
    getSearchEmptySuggestions: getConnectorSearchSuggestions,
    onClose: () => {},
    onItemSelect: () => {},
  },
};

const NESTED_ITEMS: ListItem[] = [
  {
    id: 'uipath-artifacts',
    name: 'UiPath Artifacts',
    icon: { name: 'package' },
    data: {},
    children: [
      {
        id: 'agents',
        name: 'Agents',
        icon: { name: 'bot' },
        data: {},
        children: [
          { id: 'invoice-agent', name: 'Invoice Agent', icon: { name: 'bot' }, data: {} },
          { id: 'support-agent', name: 'Support Agent', icon: { name: 'bot' }, data: {} },
        ],
      },
      {
        id: 'processes',
        name: 'Processes',
        icon: { name: 'workflow' },
        data: {},
        children: [
          { id: 'onboarding', name: 'Employee Onboarding', icon: { name: 'workflow' }, data: {} },
        ],
      },
    ],
  },
  {
    id: 'connectors',
    name: 'Connectors',
    icon: { name: 'plug' },
    data: {},
    children: [
      {
        id: 'salesforce',
        name: 'Salesforce',
        icon: { name: 'cloud' },
        data: {},
        children: [
          {
            id: 'salesforce-records',
            name: 'Records',
            icon: { name: 'database' },
            data: {},
            children: [
              { id: 'sf-create', name: 'Create Record', icon: { name: 'plus' }, data: {} },
              { id: 'sf-update', name: 'Update Record', icon: { name: 'pencil' }, data: {} },
            ],
          },
          {
            id: 'salesforce-events',
            name: 'Events',
            icon: { name: 'zap' },
            data: {},
            children: [
              { id: 'sf-created', name: 'Record Created', icon: { name: 'zap' }, data: {} },
            ],
          },
        ],
      },
      ...CONNECTOR_ITEMS,
    ],
  },
];

/**
 * Drops the title row so search is the first thing in the panel. Inside a
 * category the search field carries a back button and a chip with the
 * category's name; hover the chip for the full path. Back names the level it
 * returns to, and Backspace in an empty field goes back too. Drill into
 * Connectors, Salesforce, then Records to see three levels. The placeholder
 * follows the level: `searchPlaceholder` at the top, "Search" inside a category.
 */
export const WithoutTitleRow: Story = {
  args: {
    title: 'Select activity',
    headerVariant: 'none',
    searchPlaceholder: 'Search all activities',
    initialItems: NESTED_ITEMS,
    onClose: () => {},
    onItemSelect: () => {},
  },
};

const SECTIONED_ITEMS: ListItem[] = [
  { id: 'placeholder', name: 'Agentic process placeholder', icon: { name: 'plus' }, data: {} },
  { id: 'create', name: 'Create new Agentic process', icon: { name: 'plus' }, data: {} },
  {
    id: 'local-1',
    name: 'Agentic Process',
    section: 'In this solution',
    icon: { name: 'workflow' },
    data: {},
  },
  {
    id: 'local-2',
    name: 'Simple.Process.Demo',
    description: 'Shared',
    section: 'In this solution',
    icon: { name: 'workflow' },
    data: {},
  },
  {
    id: 'published-1',
    name: 'Agentic Process',
    description: 'Shared/Golden Scenario',
    section: 'Published',
    icon: { name: 'workflow' },
    data: {},
  },
  {
    id: 'published-2',
    name: 'Agentic Process',
    description: 'Shared/SLACK Automation 1',
    section: 'Published',
    icon: { name: 'workflow' },
    data: {},
  },
];

/**
 * Groups items under section headers, such as resources from the current
 * solution and published ones. Items without a `section` stay at the top.
 */
export const WithSections: Story = {
  args: {
    title: 'Agentic process',
    initialItems: SECTIONED_ITEMS,
    onClose: () => {},
    onItemSelect: () => {},
  },
};

const TRAILING_ITEMS: ListItem[] = [
  {
    id: 'record-created',
    name: 'Record created',
    icon: { name: 'zap' },
    badge: 'Trigger',
    trailing: <ListItemBadge>Preview</ListItemBadge>,
    data: {},
  },
  {
    id: 'search-soql',
    name: 'Search using SOQL',
    icon: { name: 'search' },
    trailing: (
      <>
        <ListItemBadge>Beta</ListItemBadge>
        <ListItemBadge>BYO</ListItemBadge>
      </>
    ),
    data: {},
  },
  {
    id: 'send-message',
    name: 'Send message',
    icon: { name: 'send' },
    trailing: (
      <svg
        role="img"
        aria-label="Verified"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--canvas-primary)"
        strokeWidth="2"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    ),
    data: {},
  },
];

/**
 * `trailing` renders after the badge and before the chevron: several badges
 * through `ListItemBadge`, an extra icon or other inline decoration. It sits
 * inside the row's button, so keep it to inline, non-interactive content.
 */
export const WithTrailingContent: Story = {
  args: {
    title: 'Salesforce',
    initialItems: TRAILING_ITEMS,
    onClose: () => {},
    onItemSelect: () => {},
  },
};

const renderActivityTooltip: ToolboxItemTooltipRenderer = (item) => {
  // Rows without a richer tooltip keep the built-in one.
  if (item.id !== 'search-soql') return undefined;
  return (
    <div className="flex max-w-56 flex-col gap-1">
      <span className="text-sm font-semibold">{item.name}</span>
      <span className="text-xs">
        Runs a SOQL query against Salesforce and returns the matching records.
      </span>
      <code className="rounded bg-(--canvas-background-hover) px-1 text-xs">
        SELECT Id FROM Opportunity
      </code>
    </div>
  );
};

/**
 * `renderItemTooltip` replaces a row's tooltip content. Hover "Search using
 * SOQL", or reach it with the arrow keys, for custom content; the other rows
 * return `undefined` and keep the built-in tooltip. Return `null` for none.
 */
export const WithCustomTooltips: Story = {
  args: {
    title: 'Salesforce',
    initialItems: TRAILING_ITEMS,
    renderItemTooltip: renderActivityTooltip,
    onClose: () => {},
    onItemSelect: () => {},
  },
};

const CONNECTOR_WITH_STATUS: ListItem[] = [
  {
    id: 'weather',
    name: 'Weather',
    icon: { name: 'cloud-sun' },
    badge: 'Community',
    data: {},
    children: [
      {
        id: 'weather::installed',
        name: 'Installed · v1.2.0',
        description: 'by acme',
        detail: 'Installed from the community catalog.',
        icon: { name: 'badge-check' },
        badge: 'Community',
        selectable: false,
        data: {},
      },
      { id: 'weather.forecast', name: 'Get forecast', icon: { name: 'cloud-sun' }, data: {} },
      { id: 'weather.alerts', name: 'List alerts', icon: { name: 'cloud-sun' }, data: {} },
    ],
  },
];

/**
 * A view-only row (`selectable: false`) above a category's activities: it keeps its
 * tooltip, but the arrow keys, Home and End pass over it and a click does nothing.
 * Open Weather and press the arrow keys to see the highlight skip the Installed row.
 */
export const WithViewOnlyRow: Story = {
  args: {
    title: 'Add node',
    initialItems: CONNECTOR_WITH_STATUS,
    onClose: () => {},
    onItemSelect: () => {},
  },
};

interface CatalogEntry {
  description: string;
  activities: { name: string; description: string }[];
}

const CATALOG: Record<string, CatalogEntry> = {
  airtable: {
    description: 'List bases and tables, and read, create, update and delete records.',
    activities: [
      { name: 'Create records', description: 'Create one record, or up to ten in one call.' },
      { name: 'List records', description: 'List the records of a table.' },
    ],
  },
  tavily: {
    description: 'Search the web and extract page content for agents.',
    activities: [{ name: 'Search', description: 'Search the web for a query.' }],
  },
};

/** An install card drawn from the Toolbox's row parts, so it reads as part of the list. */
const InstallCard = ({ item }: { item: ListItem }) => {
  const entry = CATALOG[item.id];
  if (!entry) return null;
  return (
    <div className="flex flex-col text-sm">
      <div className={cx(TOOLBOX_ROW_CLASS, 'py-1')}>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate">{item.name}</span>
          <div className="flex items-center gap-1 text-xs text-foreground-muted">
            <ListItemBadge>{item.badge}</ListItemBadge>v1.0.0
          </div>
        </div>
        <Button size="sm">Install</Button>
      </div>
      <p className="m-0 px-1.5 pb-2 text-foreground-muted">{entry.description}</p>
      <ListItemDivider className="py-1.5" />
      <span className={cx(TOOLBOX_SECTION_LABEL_CLASS, 'px-2 pt-2 pb-1')}>
        Activities ({entry.activities.length})
      </span>
      <ul className="m-0 list-none p-0">
        {entry.activities.map((activity) => (
          <ListItemTooltip
            key={activity.name}
            name={activity.name}
            description={activity.description}
          >
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: focusable only so a keyboard user can open its tooltip */}
            <li tabIndex={0} className={cx(TOOLBOX_ROW_CLASS, TOOLBOX_FOCUS_RING_CLASS, 'h-8')}>
              {activity.name}
            </li>
          </ListItemTooltip>
        ))}
      </ul>
    </div>
  );
};

const CATALOG_ITEMS: ListItem[] = [
  { id: 'http', name: 'HTTP Request', icon: { name: 'globe' }, data: {} },
  {
    id: 'airtable',
    name: 'Airtable',
    icon: { name: 'table' },
    badge: 'Community',
    renderDetails: (item) => <InstallCard item={item} />,
    data: {},
  },
  {
    id: 'tavily',
    name: 'Tavily',
    icon: { name: 'search' },
    badge: 'Community',
    renderDetails: (item) => <InstallCard item={item} />,
    data: {},
  },
];

/**
 * A row with `renderDetails` opens a details view instead of a list: what it draws
 * takes the list's place, under the search field, which stays but takes no input.
 * Opening it moves focus to the view, named after the row. ArrowDown and ArrowUp
 * move through its controls, ArrowUp from the first one back to the view, and
 * ArrowLeft, Back or Escape return to the list with focus in the field. The card is built from the exported row parts (`TOOLBOX_ROW_CLASS`,
 * `ListItemBadge`, `ListItemDivider`, `ListItemTooltip` and the focus ring).
 */
export const WithDetails: Story = {
  args: {
    title: 'Add node',
    initialItems: CATALOG_ITEMS,
    onClose: () => {},
    onItemSelect: () => {},
  },
};

/**
 * The details view with `headerVariant: 'none'`: the field keeps Back and a chip,
 * which names the open item, as it names a category over a list.
 */
export const WithDetailsWithoutTitleRow: Story = {
  args: {
    ...WithDetails.args,
    headerVariant: 'none',
  },
};

/**
 * Details views three levels in (Connectors › Community › Airtable), beside a
 * category drilled in as far: the panel keeps the same shape at every level, going
 * in and coming back out. Switch `headerVariant` to compare the two headers.
 */
export const WithDetailsSeveralLevelsDeep: Story = {
  args: {
    ...WithDetails.args,
    headerVariant: 'none',
    initialItems: [
      { id: 'http', name: 'HTTP Request', icon: { name: 'globe' }, data: {} },
      {
        id: 'connectors',
        name: 'Connectors',
        icon: { name: 'plug' },
        data: {},
        children: [
          {
            id: 'gmail',
            name: 'Gmail',
            icon: { name: 'mail' },
            data: {},
            children: [
              { id: 'send-email', name: 'Send email', icon: { name: 'send' }, data: {} },
              { id: 'email-received', name: 'Email received', icon: { name: 'zap' }, data: {} },
            ],
          },
          {
            id: 'community',
            name: 'Community',
            icon: { name: 'layers' },
            data: {},
            children: CATALOG_ITEMS.filter((item) => item.renderDetails),
          },
        ],
      },
    ],
  },
};
