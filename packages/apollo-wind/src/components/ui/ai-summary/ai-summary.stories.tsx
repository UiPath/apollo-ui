import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { AiSummary, type AiSummaryFact, type AiSummaryItem } from './index';

const FACTS: AiSummaryFact[] = [
  { id: 'stage', label: 'Stage', value: 'Approval', meta: 'Stage 3 of 4 · 5h 20m' },
  { id: 'waiting', label: 'Waiting on', value: 'Credit risk approvers', meta: '2h 30m' },
  { id: 'due', label: 'Due', value: 'In 11d 16h', meta: 'Case SLA · 42% used' },
  { id: 'next', label: 'Next', value: 'Closing, or Rejected if denied' },
];

const ITEMS: AiSummaryItem[] = [
  {
    id: 'exception',
    severity: 'warning',
    title: 'Exception request open for 2h 30m',
    body: "Credit risk approvers haven't picked up James Park's request, and Approval can't complete until they decide.",
    action: { label: 'Send reminder', onClick: () => alert('Send reminder') },
  },
  {
    id: 'conditional',
    severity: 'warning',
    title: 'Approval is conditional on 3 appraisal flags',
    body: 'The $448K appraisal supports the $425K loan, but at 94.9% LTV with a 17-year-old HVAC the committee approved with conditions.',
    steps: [
      'Open the appraisal report.',
      'Review each of the three flagged conditions.',
      'Record the condition outcomes on the case.',
    ],
  },
  {
    id: 'no-rule',
    severity: 'info',
    title: 'No rule handles a completed appraisal',
    body: 'The appraisal arrived out of order and no rule matched it, so the case manager agent picked it up.',
    steps: ['Open the case rules.', 'Add a rule for the appraisal completed event.'],
  },
  {
    id: 'intake-sla',
    severity: 'error',
    title: 'Intake breached its SLA',
    body: 'Intake ran 5.6 days against a 5-day SLA and escalated twice: a stale bank statement sent it to Pending with Customer, and Employment Verification timed out once.',
    steps: [
      'Ask the customer for a current bank statement.',
      'Retry the Employment Verification task.',
    ],
  },
];

const meta: Meta<typeof AiSummary> = {
  title: 'Components/UiPath/AI Summary',
  component: AiSummary,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A structured, AI-generated summary of a record: one headline, the facts on where it stands, and the items that need attention. It renders the states a host maps its request onto: loading while the source data arrives, generating while the model writes, then ready, empty or error. It collapses to a badge, hands focus on when the focused control unmounts, and keeps dismissals itself unless the host passes dismissedIds. It fetches nothing: the host owns the request and its caching. Every string is English by default; pass labels to localize.',
      },
    },
  },
  args: {
    status: 'ready',
    headline:
      "Waiting on credit risk approvers to approve an exception for the appraisal's 3 conditions.",
    facts: FACTS,
    attentionItems: ITEMS,
    updatedLabel: 'Updated just now',
    disclaimer: 'May contain mistakes. Check the execution trail.',
    labels: { reveal: 'Show in trail' },
    onReveal: (item) => alert(`Reveal: ${item.title}`),
    onClose: () => alert('Close'),
  },
  decorators: [
    (Story) => (
      <div className="w-[400px]">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {
  args: {
    dismissible: true,
    onDismiss: (item) => alert(`Dismiss: ${item.title}`),
    onRegenerate: () => alert('Regenerate'),
  },
};

export const Generating: Story = { args: { status: 'generating' } };

export const Loading: Story = { args: { status: 'loading' } };

export const CheckingAgain: Story = {
  args: { isRefreshingItems: true, dismissible: true, onCheckAgain: () => alert('Check again') },
};

export const Collapsed: Story = { args: { defaultOpen: false } };

export const Empty: Story = { args: { status: 'empty' } };

export const ErrorState: Story = {
  name: 'Error',
  args: { status: 'error', onRegenerate: () => alert('Regenerate') },
};

export const RegenerateRefused: Story = {
  args: {
    onRegenerate: () => alert('Regenerate'),
    footnote: 'Regenerating was refused: the rate limit was reached. Try again in a minute.',
  },
};

export const Regenerating: Story = {
  render: (args) => {
    const [isRegenerating, setIsRegenerating] = useState(false);
    return (
      <AiSummary
        {...args}
        isRegenerating={isRegenerating}
        onRegenerate={() => {
          setIsRegenerating(true);
          setTimeout(() => setIsRegenerating(false), 1500);
        }}
      />
    );
  },
};

export const FixWithUndo: Story = {
  render: (args) => {
    const [done, setDone] = useState(false);
    const items = (args.attentionItems ?? ITEMS).map((item, index) =>
      index === 0 && item.action != null
        ? {
            ...item,
            action: { ...item.action, onClick: () => setDone(true) },
            done: done
              ? {
                  message: 'Reminder sent to credit risk approvers',
                  onUndo: () => setDone(false),
                }
              : undefined,
          }
        : item
    );
    return <AiSummary {...args} attentionItems={items} />;
  },
};

export const Resizable: Story = {
  args: { resizable: true, defaultHeight: 420 },
};

export const Localized: Story = {
  args: {
    status: 'generating',
    labels: {
      title: 'Résumé IA',
      aiGenerated: 'Généré par IA',
      generating: 'Génération du résumé…',
    },
  },
};
