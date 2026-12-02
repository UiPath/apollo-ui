import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, PanelTabs, PanelTabsStrip, PanelTabsTrigger } from '@uipath/apollo-wind';
import { Bot, Calendar, Globe, Play, Sigma } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import type { JsonObject, JsonSchema } from '../JsonTree';
import { NodeVariablesPanel } from './NodeVariablesPanel';
import type {
  NodeVariablesFilter,
  NodeVariablesPanelHandle,
  NodeVariablesPanelProps,
  NodeVariablesSource,
} from './NodeVariablesPanel.types';

const STRING: JsonSchema = { type: 'string' };
const NUMBER: JsonSchema = { type: 'number' };
const object = (properties: Record<string, JsonSchema>, required?: string[]): JsonSchema => ({
  type: 'object',
  properties,
  ...(required ? { required } : {}),
});
const list = (items: JsonSchema): JsonSchema => ({ type: 'array', items });

const icon = (Icon: typeof Play) => <Icon size={12} />;

const INPUTS: NodeVariablesSource[] = [
  { id: 'manualTrigger1', label: 'Manual trigger', icon: icon(Play) },
  {
    id: 'scheduledTrigger1',
    label: 'Scheduled trigger',
    icon: icon(Calendar),
    schema: object({ output: object({ firedAt: STRING, timezone: STRING }) }),
  },
];

const NODES: NodeVariablesSource[] = [
  {
    id: 'httpRequest1',
    label: 'HTTP request',
    icon: icon(Globe),
    schema: object({
      output: object({ status: NUMBER, body: object({ id: STRING, items: list(STRING) }) }, [
        'status',
      ]),
    }),
  },
  {
    id: 'autonomousAgent1',
    label: 'Autonomous agent',
    icon: icon(Bot),
    schema: object({ output: object({ response: STRING }) }),
  },
  {
    id: 'summarize1',
    label: 'Summarize',
    icon: icon(Sigma),
    schema: object({ output: object({ summary: STRING }) }),
  },
];

const OUTPUTS = { schema: object({ result: STRING, total: NUMBER }) };
const ASSETS = { value: { invoiceApiKey: '********', erpBaseUrl: 'https://erp.example.com' } };
const INITIAL_VARIABLES: JsonObject = {
  invoiceStatus: 'pending',
  approvalConfig: { region: 'us-east', retries: 3 },
  approvers: ['ada@example.com', 'grace@example.com'],
};

// Inputs are upstream of the node being configured, so "Upstream" keeps them and the flow's own data.
const UPSTREAM = new Set(INPUTS.map(({ id }) => id));
const FILTERS: NodeVariablesFilter[] = [
  {
    id: 'upstream',
    label: 'Upstream',
    predicate: ({ nodeId }) => nodeId === undefined || UPSTREAM.has(nodeId),
  },
];

/** A panel-sized frame with the panel's background, as NodePropertyPanel gives it. */
function Frame({ width = 360, children }: { width?: number; children: ReactNode }) {
  return (
    <div
      className="flex h-[560px] flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface future:bg-surface-raised"
      style={{ width }}
    >
      {children}
    </div>
  );
}

/** The panel with flow variables a host keeps in state: added, edited, renamed, and deleted. */
function StatefulPanel({
  width,
  initialFilterId = null,
  ...props
}: Partial<NodeVariablesPanelProps> & { width?: number; initialFilterId?: string | null }) {
  const [variables, setVariables] = useState<JsonObject>(INITIAL_VARIABLES);
  const [filterId, setFilterId] = useState(initialFilterId);
  const removeKey = (key: string) => setVariables(({ [key]: _removed, ...rest }) => rest);
  const add = () =>
    setVariables((current) => {
      let suffix = Object.keys(current).length + 1;
      while (`flowVariable${suffix}` in current) suffix += 1;
      return { ...current, [`flowVariable${suffix}`]: '' };
    });

  return (
    <Frame width={width}>
      <NodeVariablesPanel
        inputs={INPUTS}
        outputs={OUTPUTS}
        variables={{ value: variables }}
        assets={ASSETS}
        nodes={NODES}
        filters={FILTERS}
        activeFilterId={filterId}
        onActiveFilterChange={setFilterId}
        onFocusNode={() => {}}
        onAdd={(section) => {
          if (section === 'variables') add();
        }}
        onEditVariable={({ node }, next) =>
          setVariables(({ [node.key]: _old, ...rest }) => ({
            ...rest,
            [next.id]: next.defaultValue ?? null,
          }))
        }
        onDeleteVariable={({ node }) => removeKey(node.key)}
        {...props}
      />
    </Frame>
  );
}

const meta: Meta<typeof NodeVariablesPanel> = {
  title: 'Components/Panels/Node Variables Panel',
  component: NodeVariablesPanel,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: `
The **NodeVariablesPanel** lists everything a node can reference while it is being configured:
upstream inputs, the flow's outputs and variables, its assets, and every node in the flow.

**Keyboard.** The section headers and every section's rows form one list with a single Tab stop.
Up and Down move through it and cross sections. Right and Left open and close a section, or a
row, and Left on a top-level row returns to its header. Home and End jump among headers, or within
a section's rows. Ctrl+Home and Ctrl+End span the whole list. Tab from a header reaches its +.

**Toolbar.** The filter trigger names the active filter while there is room beside the other
controls. \`showFilterLabel\` forces it on or off.

**States.** An open section with nothing in it says so, and \`loading\` shows placeholder rows.
While a search or filter narrows the panel, each header counts what is left, such as (2/5).
        `,
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof NodeVariablesPanel>;

export const Default: Story = {
  render: () => <StatefulPanel />,
};

/** A host's tabs sharing the toolbar row, as NodePropertyPanel passes them in `leading`. */
function HostTabs() {
  return (
    <PanelTabs defaultValue="variables">
      <PanelTabsStrip>
        <PanelTabsTrigger value="properties">Properties</PanelTabsTrigger>
        <PanelTabsTrigger value="variables">Variables</PanelTabsTrigger>
      </PanelTabsStrip>
    </PanelTabs>
  );
}

const FILTER_LABEL_MODES = { auto: undefined, always: true, never: false } as const;

interface ResponsiveArgs {
  width: number;
  hostTabs: boolean;
  startFiltered: boolean;
  filterLabel: keyof typeof FILTER_LABEL_MODES;
}

export const Responsive: StoryObj<ResponsiveArgs> = {
  args: { width: 360, hostTabs: true, startFiltered: true, filterLabel: 'auto' },
  argTypes: {
    width: { control: { type: 'range', min: 220, max: 640, step: 10 } },
    hostTabs: { name: 'Host tabs in the toolbar row' },
    startFiltered: { name: 'Start with the Upstream filter' },
    filterLabel: {
      name: 'Filter name in the trigger',
      control: 'inline-radio',
      options: Object.keys(FILTER_LABEL_MODES),
    },
  },
  parameters: {
    docs: {
      description: {
        story:
          'Drag the width to see the filter trigger name the active filter while there is room beside the other controls, and drop to its icon when there is not.',
      },
    },
  },
  render: ({ width, hostTabs, startFiltered, filterLabel }) => (
    <StatefulPanel
      // Remounts when the starting filter changes, so the panel starts over with it.
      key={String(startFiltered)}
      width={width}
      leading={hostTabs ? <HostTabs /> : undefined}
      initialFilterId={startFiltered ? 'upstream' : null}
      showFilterLabel={FILTER_LABEL_MODES[filterLabel]}
    />
  ),
};

export const Empty: Story = {
  render: () => (
    <Frame>
      <NodeVariablesPanel
        inputs={[]}
        outputs={{}}
        variables={{}}
        assets={{}}
        nodes={[]}
        expandedSections={['inputs', 'outputs', 'variables', 'assets', 'nodes']}
        onAdd={() => {}}
      />
    </Frame>
  ),
};

export const Loading: Story = {
  render: () => (
    <Frame>
      <NodeVariablesPanel
        inputs={INPUTS}
        variables={{}}
        assets={{}}
        nodes={[]}
        expandedSections={['inputs', 'variables', 'assets', 'nodes']}
        loading={{ variables: true, assets: true, nodes: true }}
      />
    </Frame>
  ),
};

/** Ten nodes, each with a 500-field output: large enough that Nodes windows its rows. */
const LARGE_NODES: NodeVariablesSource[] = Array.from({ length: 10 }, (_, node) => ({
  id: `bulkNode${node + 1}`,
  label: `Bulk node ${node + 1}`,
  icon: icon(Globe),
  value: {
    output: Object.fromEntries(
      Array.from({ length: 500 }, (_, field) => [`field${field}`, `value ${field}`])
    ),
  },
}));

export const LargeFlow: Story = {
  name: 'Large flow (windowed rows)',
  render: () => <StatefulPanel nodes={LARGE_NODES} />,
};

function RevealDemo() {
  const ref = useRef<NodeVariablesPanelHandle>(null);
  const [variables, setVariables] = useState<JsonObject>(INITIAL_VARIABLES);
  return (
    <div className="flex flex-col items-start gap-3">
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          // The row lands a moment later, as after a host's async save; the reveal waits for it.
          ref.current?.revealPath('$vars.addedLater', { focus: true });
          setTimeout(() => setVariables((current) => ({ ...current, addedLater: 'new' })), 400);
        }}
      >
        Add and reveal a variable
      </Button>
      <Frame>
        <NodeVariablesPanel ref={ref} variables={{ value: variables }} nodes={NODES} />
      </Frame>
    </div>
  );
}

export const RevealPath: Story = {
  name: 'Reveal a row that arrives later',
  render: () => <RevealDemo />,
};
