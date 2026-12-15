import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  TooltipProvider,
} from '@uipath/apollo-wind';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { CentralizedGuardrailDetails } from './centralized-guardrail-details';
import { CentralizedGuardrailsSection } from './centralized-guardrails-section';
import type { CentralizedGuardrail, CentralizedGuardrailDefinition } from './centralized-types';
import { GuardrailStatusChip } from './components/guardrail-status-chip';

const meta = {
  title: 'Components/UiPath/Centralized Guardrails',
  component: CentralizedGuardrailsSection,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
The read-only list of guardrails an organization's AI Trust Layer governance policy enforces
on an agent, plus the details content behind a row.

Nobody edits these in the product, so the section shows what is enforced and reports which row
the user picked. Opening the details is host orchestration: one product uses a dialog, the
other a panel overlay, each with its own header and dismissal, so this package ships the
content and the stories below show both shells.

A centralized guardrail is its own record rather than a variant of a locally configured one:
no id, scopes at the top level, and a bare action discriminator. Pass the policy in as props.
        `,
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <TooltipProvider>
        <div className="w-[420px]">
          <Story />
        </div>
      </TooltipProvider>
    ),
  ],
} satisfies Meta<typeof CentralizedGuardrailsSection>;

export default meta;
type Story = StoryObj<typeof meta>;

const DOCS_HREF = 'https://docs.example.com/centralized-guardrails';

const piiGuardrail: CentralizedGuardrail = {
  validator: 'pii_detection',
  executionStage: 'Pre',
  appliesToAutonomousAgents: true,
  appliesToConversationalAgents: true,
  scopes: ['Agent', 'Llm'],
  action: 'block',
  entities: ['Email', 'USSocialSecurityNumber', 'CreditCardNumber'],
  entityThresholds: { Email: 0.8, USSocialSecurityNumber: 0.95 },
};

const harmfulContentGuardrail: CentralizedGuardrail = {
  validator: 'harmful_content',
  executionStage: 'Both',
  appliesToAutonomousAgents: true,
  appliesToConversationalAgents: true,
  scopes: ['Llm'],
  action: 'escalate',
  entityThresholds: { Hate: 2, Violence: 4 },
};

const sentimentGuardrail: CentralizedGuardrail = {
  validator: 'sentiment',
  executionStage: 'Both',
  appliesToAutonomousAgents: true,
  appliesToConversationalAgents: true,
  scopes: ['Llm'],
  action: 'block',
  entities: ['Negative', 'Mixed'],
  entityThresholds: { Negative: 0.7, Mixed: 0.5 },
  parameters: [{ id: 'language', parameterType: 'enum-list', value: ['en', 'fr', 'de'] }],
};

/** The scope Agents stamps onto every built-in; this PII guardrail only reads attachments. */
const piiFilesGuardrail: CentralizedGuardrail = {
  ...piiGuardrail,
  entities: ['Email', 'CreditCardNumber'],
  entityThresholds: { Email: 0.8 },
  parameters: [{ id: 'detectionScope', parameterType: 'enum', value: 'Files' }],
};

const judgeGuardrail: CentralizedGuardrail = {
  validator: 'llm_as_judge',
  executionStage: 'Post',
  appliesToAutonomousAgents: true,
  appliesToConversationalAgents: true,
  scopes: ['Agent', 'Llm'],
  action: 'block',
  parameters: [
    {
      id: 'guardrailText',
      parameterType: 'text',
      value: 'The response must not give medical advice.',
    },
    { id: 'model', parameterType: 'enum', value: 'gpt-4o-2024-11-20' },
    { id: 'threshold', parameterType: 'number', value: 4 },
    {
      id: 'positiveExamples',
      parameterType: 'text-list',
      value: ['Please see a doctor about that.'],
    },
    {
      id: 'negativeExamples',
      parameterType: 'text-list',
      value: ['Take two aspirin.', 'Double your dose.'],
    },
    { id: 'detectionScope', parameterType: 'enum', value: 'Both' },
  ],
};

const byoGuardrail: CentralizedGuardrail = {
  validator: 'pii_detection',
  name: 'Acme strict PII',
  isByo: true,
  executionStage: 'Post',
  appliesToAutonomousAgents: true,
  appliesToConversationalAgents: false,
  scopes: ['Tool'],
  action: 'log',
  parameters: [
    { id: 'mode', parameterType: 'enum', value: 'thorough' },
    { id: 'redact', parameterType: 'boolean', value: true },
    { id: 'entityScores', parameterType: 'map-enum', value: { Email: 0.6, IBAN: 0.9 } },
  ],
};

const byoDefinition: CentralizedGuardrailDefinition = {
  validator: 'pii_detection',
  byoValidatorName: 'Acme strict PII',
  byoConnectorName: 'Acme Security',
  description: 'Acme runs detection against its own corpus before anything leaves the tenant.',
  parameters: [
    {
      id: 'mode',
      type: 'enum',
      label: 'Detection mode',
      optionLabels: { thorough: 'Thorough', fast: 'Fast' },
    },
    { id: 'redact', type: 'boolean', label: 'Redact matches' },
    { id: 'entityScores', type: 'map-enum', label: 'Confidence scores' },
  ],
};

const definitions: CentralizedGuardrailDefinition[] = [
  {
    validator: 'pii_detection',
    parameters: [
      {
        id: 'entities',
        type: 'enum-list',
        label: 'Entities to detect',
        optionLabels: {
          Email: 'Email',
          USSocialSecurityNumber: 'US Social Security Number (SSN)',
          CreditCardNumber: 'Credit Card Number',
        },
      },
      {
        id: 'entityThresholds',
        type: 'map-enum',
        label: 'Detection thresholds',
        keySource: 'entities',
      },
    ],
  },
  {
    validator: 'harmful_content',
    parameters: [
      {
        id: 'harmfulContentEntities',
        type: 'enum-list',
        label: 'Content categories',
        optionLabels: { Hate: 'Hate', Violence: 'Violence' },
      },
      {
        id: 'harmfulContentEntityThresholds',
        type: 'map-enum',
        label: 'Severity thresholds',
        keySource: 'harmfulContentEntities',
      },
    ],
  },
  {
    validator: 'sentiment',
    parameters: [
      {
        id: 'sentiments',
        type: 'enum-list',
        label: 'Sentiments',
        optionLabels: { Negative: 'Negative', Mixed: 'Mixed' },
      },
      {
        id: 'sentimentThresholds',
        type: 'map-enum',
        label: 'Confidence thresholds',
        keySource: 'sentiments',
      },
      {
        id: 'language',
        type: 'enum-list',
        label: 'Languages',
        optionLabels: { en: 'English', fr: 'French', de: 'German' },
      },
    ],
  },
  byoDefinition,
];

const noop = () => {};

export const Default: Story = {
  args: {
    guardrails: [piiGuardrail, harmfulContentGuardrail, byoGuardrail],
    definitions,
    policyName: 'Acme production policy',
    docsHref: DOCS_HREF,
    onSelect: noop,
  },
};

export const WithoutDetails: Story = {
  name: 'Nothing to open',
  args: { ...Default.args, onSelect: undefined },
  parameters: {
    docs: {
      description: {
        story:
          'Without `onSelect` a row is plain text rather than a disabled button, so it keeps its place in the reading order and out of the tab order.',
      },
    },
  },
};

export const ConfigurationProblems: Story = {
  name: 'Broken configurations',
  args: {
    guardrails: [byoGuardrail, { ...byoGuardrail, name: 'Acme legacy PII' }],
    // The second guardrail names a configuration this tenant no longer has at all.
    definitions: [{ ...byoDefinition, status: 'Disabled' }],
    policyName: 'Acme production policy',
    docsHref: DOCS_HREF,
  },
  parameters: {
    docs: {
      description: {
        story:
          'A chip makes a broken row findable in a long policy; the sentence under it says what to do. Both are shown, since an admin scanning for trouble and an admin fixing it need different things.',
      },
    },
  },
};

export const StillLoading: Story = {
  name: 'Catalog still loading',
  args: {
    guardrails: [byoGuardrail],
    definitions: undefined,
    policyName: 'Acme production policy',
  },
  parameters: {
    docs: {
      description: {
        story:
          'With `definitions` left undefined the section says nothing about a missing configuration. Passing an empty array means the catalog loaded and the configuration really is gone.',
      },
    },
  },
};

const detectionScopeParameter = { id: 'detectionScope', type: 'enum', label: 'Detection scope' };

/** The catalog as a host passes it where file support is on. */
const definitionsWithFileSupport: CentralizedGuardrailDefinition[] = [
  ...definitions.map((definition) =>
    definition.byoValidatorName === undefined &&
    (definition.validator === 'pii_detection' || definition.validator === 'harmful_content')
      ? { ...definition, parameters: [...(definition.parameters ?? []), detectionScopeParameter] }
      : definition
  ),
  { validator: 'llm_as_judge', parameters: [detectionScopeParameter] },
];

export const DetectionScope: Story = {
  name: 'What each guardrail reads',
  args: {
    guardrails: [piiFilesGuardrail, judgeGuardrail, harmfulContentGuardrail, byoGuardrail],
    definitions: definitionsWithFileSupport,
    policyName: 'Acme production policy',
    docsHref: DOCS_HREF,
    onSelect: noop,
  },
  parameters: {
    docs: {
      description: {
        story:
          'Where file support is on, the definitions a host passes still offer the detection scope, so each built-in row says what it reads: the policy value, or Text when the policy stored none. A BYO row never shows one.',
      },
    },
  },
};

export const DetectionScopeWithoutFileSupport: Story = {
  name: 'What each guardrail reads, file support off',
  args: { ...DetectionScope.args, definitions },
  parameters: {
    docs: {
      description: {
        story:
          'Where file support is off, the host strips the detection scope from its definitions and no guardrail reads files, so the rows leave it out even though the policy still carries a value.',
      },
    },
  },
};

export const InsideHostChrome: Story = {
  name: 'Inside a host section',
  args: {
    ...Default.args,
    unstyled: true,
    hideHeader: true,
  },
  decorators: [
    (Story) => (
      <div className="rounded-md border">
        <div className="border-b px-3 py-2 text-sm font-medium">Guardrails (host accordion)</div>
        <div className="p-1">
          <Story />
        </div>
      </div>
    ),
  ],
};

/** The details content alone, for a built-in configured beyond its threshold table. */
export const SentimentDetails: Story = {
  name: 'Sentiment details',
  args: { ...Default.args, guardrails: [sentimentGuardrail] },
  render: (args) => (
    <CentralizedGuardrailDetails
      guardrail={sentimentGuardrail}
      definitions={args.definitions}
      policyName={args.policyName}
    />
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Sentiment keeps its languages in `parameters`, next to the entity fields every built-in uses, so they show as a line of their own under the thresholds. Mixed shows a dash: Azure returns it without a confidence score, so its threshold has no effect.',
      },
    },
  },
};

/** Every built-in's own parameters, including the ones no definition here declares. */
export const BuiltInParameters: Story = {
  name: 'Built-in parameters',
  args: {
    ...Default.args,
    guardrails: [piiFilesGuardrail, judgeGuardrail, sentimentGuardrail],
  },
  render: (args) => (
    <div className="space-y-6">
      {args.guardrails.map((guardrail) => (
        <div key={guardrail.validator} className="rounded-md border p-3">
          <CentralizedGuardrailDetails
            guardrail={guardrail}
            definitions={args.definitions}
            policyName={args.policyName}
          />
        </div>
      ))}
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Agents stamps a detection scope onto every built-in it enforces on files, and the judge carries its whole rule. The PII and sentiment definitions above declare neither, and the judge has no definition at all, so the rows take their names from the curated copy and, for the detection scope, from the details’ own fallback: "Detection scope", "Files only", "Text and files".',
      },
    },
  },
};

/** The details content in the dialog one product opens. */
export const DetailsInADialog: Story = {
  name: 'Details in a dialog',
  args: Default.args,
  render: (args) => {
    const [selected, setSelected] = useState<CentralizedGuardrail | null>(null);
    return (
      <>
        <CentralizedGuardrailsSection {...args} onSelect={setSelected} />
        <Dialog open={selected !== null} onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Guardrail details</DialogTitle>
            </DialogHeader>
            {selected && (
              <CentralizedGuardrailDetails
                guardrail={selected}
                definitions={args.definitions}
                policyName={args.policyName}
              />
            )}
          </DialogContent>
        </Dialog>
      </>
    );
  },
  parameters: {
    docs: {
      description: {
        story:
          'The dialog, its title and its dismissal are the host’s. Fifteen lines of shell is the reason this package ships no wrapper.',
      },
    },
  },
};

/** The same details for a guardrail no policy enforces, such as one an agent configures. */
export const DetailsForAnAgentGuardrail: Story = {
  name: 'Details for an agent guardrail',
  args: Default.args,
  render: (args) => (
    <CentralizedGuardrailDetails
      guardrail={{
        validator: '',
        executionStage: 'Post',
        appliesToAutonomousAgents: true,
        appliesToConversationalAgents: false,
        scopes: ['Tool'],
        action: 'log',
      }}
      definitions={args.definitions}
      notice="This guardrail is set on Create File and applies to this subagent. You cannot edit it here."
      noticeAction={
        <Button type="button" variant="link" size="sm" className="h-auto p-0">
          Edit on Create File
        </Button>
      }
      originChip={<GuardrailStatusChip tone="neutral">Tool guardrail</GuardrailStatusChip>}
      typeName="Custom rule"
      description="Logs every file Create File saves."
      extraFields={[
        {
          id: 'why',
          label: 'Why it applies to reviewer',
          content: 'Tool scope. Tools enabled for this subagent: Create File',
        },
      ]}
    />
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Without a policy name the policy field is not shown, and without a recorded stage neither is the stage. The host replaces the notice, adds an action to it, swaps the origin chip, names a guardrail that has no definition and adds its own fields after the type.',
      },
    },
  },
};

/** The same content in the panel overlay the other product pushes. */
export const DetailsInAPanel: Story = {
  name: 'Details in a panel overlay',
  args: Default.args,
  render: (args) => {
    const [selected, setSelected] = useState<CentralizedGuardrail | null>(null);
    return (
      <div className="h-[540px] overflow-hidden rounded-md border">
        {selected === null ? (
          <div className="p-2">
            <CentralizedGuardrailsSection {...args} onSelect={setSelected} />
          </div>
        ) : (
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center gap-2 border-b px-3 py-2">
              <Button
                variant="secondary"
                size="2xs"
                icon
                aria-label="Back to guardrails"
                onClick={() => setSelected(null)}
              >
                <ArrowLeft />
              </Button>
              <span className="text-sm text-muted-foreground">Guardrail details</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <CentralizedGuardrailDetails
                guardrail={selected}
                definitions={args.definitions}
                policyName={args.policyName}
              />
            </div>
          </div>
        )}
      </div>
    );
  },
};
