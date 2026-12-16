import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@uipath/apollo-wind';
import type { GuardrailDetailsGuardrail } from './centralized-types';
import { GuardrailStatusChip } from './components/guardrail-status-chip';
import { GuardrailDetails } from './guardrail-details';
import { SubagentGuardrailDetails } from './subagent-guardrail-details';

const meta = {
  title: 'Components/UiPath/Guardrail Details',
  component: GuardrailDetails,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
Read-only details of one guardrail, whoever enforces it: content only, the host owns the shell.

\`GuardrailDetails\` adds no notice, chip or policy of its own. Two wrappers fill those in:
\`CentralizedGuardrailDetails\` for a guardrail an AI Trust Layer policy enforces (see
Centralized Guardrails), and \`SubagentGuardrailDetails\` for a guardrail set on an agent or one
of its tools, as it applies to a subagent.
        `,
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-[420px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GuardrailDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

const piiGuardrail: GuardrailDetailsGuardrail = {
  validator: 'pii_detection',
  scopes: ['Llm'],
  action: 'log',
  entities: ['Email', 'PhoneNumber'],
  entityThresholds: { Email: 0.5, PhoneNumber: 0.7 },
};

const customRule: GuardrailDetailsGuardrail = {
  validator: '',
  executionStage: 'Post',
  scopes: ['Tool'],
  action: 'log',
};

/** The base alone, with a caller's own notice, chip and field. */
export const Default: Story = {
  args: {
    guardrail: piiGuardrail,
    notice: 'This guardrail is configured on the agent.',
    noticeAction: (
      <Button type="button" variant="link" className="h-auto p-0">
        Edit
      </Button>
    ),
    originChip: <GuardrailStatusChip tone="neutral">Agent guardrail</GuardrailStatusChip>,
    fields: [{ id: 'owner', label: 'Configured by', content: 'Agent author' }],
  },
};

/** A guardrail set on the main agent that applies to a subagent through its LLM scope. */
export const SubagentMainAgentGuardrail: Story = {
  name: 'Subagent: main agent guardrail',
  args: { guardrail: piiGuardrail },
  render: (args) => (
    <SubagentGuardrailDetails
      guardrail={args.guardrail}
      subagentName="reviewer"
      source={{ kind: 'agent' }}
      applies
      editTarget={{ kind: 'agent' }}
      onEdit={() => {}}
    />
  ),
};

/** A custom rule set on a tool the subagent can call. */
export const SubagentToolGuardrail: Story = {
  name: 'Subagent: tool guardrail',
  args: { guardrail: customRule },
  render: (args) => (
    <SubagentGuardrailDetails
      guardrail={args.guardrail}
      subagentName="reviewer"
      source={{ kind: 'tool', toolName: 'Create File' }}
      applies
      toolNames={['Create File']}
      typeName="Custom rule"
      description="Logs every file Create File returns."
      editTarget={{ kind: 'tool', toolName: 'Create File' }}
      onEdit={() => {}}
    />
  ),
};

/** A tool guardrail that does not run in the subagent, which cannot call its tool. */
export const SubagentGuardrailNotApplied: Story = {
  name: 'Subagent: guardrail that does not apply',
  args: { guardrail: { ...piiGuardrail, scopes: ['Tool'], action: 'block' } },
  render: (args) => (
    <SubagentGuardrailDetails
      guardrail={args.guardrail}
      subagentName="reviewer"
      source={{ kind: 'tool', toolName: 'Create File' }}
      applies={false}
      toolNames={['Create File']}
      editTarget={{ kind: 'tool', toolName: 'Create File' }}
      onEdit={() => {}}
    />
  ),
};
