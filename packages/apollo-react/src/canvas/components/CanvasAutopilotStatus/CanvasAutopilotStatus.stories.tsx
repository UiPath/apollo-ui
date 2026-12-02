import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { CanvasModeToolbar } from '../CanvasModeToolbar';
import { CanvasAutopilotStatus } from './CanvasAutopilotStatus';

const meta: Meta<typeof CanvasAutopilotStatus> = {
  title: 'Components/Controls/CanvasAutopilotStatus',
  component: CanvasAutopilotStatus,
  parameters: {
    layout: 'centered',
  },
  decorators: [
    (Story) => (
      <CanvasModeToolbar>
        <Story />
      </CanvasModeToolbar>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof CanvasAutopilotStatus>;

export const Default: Story = {};

export const WithDescription: Story = {
  args: {
    description: 'Editing is paused until it finishes. To cancel, use Stop in the Autopilot panel.',
  },
};

export const CustomLabel: Story = {
  args: { label: 'Editing Process.bpmn' },
};

export const Paused: Story = {
  args: { state: 'paused' },
};

export const PausedWithDescription: Story = {
  args: {
    state: 'paused',
    description: 'Autopilot has a question for you. Answer it in the Autopilot panel to continue.',
  },
};

export const PausedClickable: Story = {
  args: {
    state: 'paused',
    description: 'Open the Autopilot panel to answer.',
    onClick: fn(),
  },
};

export const WorkingClickable: Story = {
  args: { onClick: fn() },
};
