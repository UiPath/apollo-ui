import type { Meta, StoryObj } from '@storybook/react-vite';
import { RefreshCw } from 'lucide-react';
import { TooltipProvider } from './tooltip';
import { TooltipButton } from './tooltip-button';

const meta = {
  title: 'Components/Core/TooltipButton',
  component: TooltipButton,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'A Button with a tooltip. The tooltip renders in a portal, so a parent with overflow hidden does not clip it. The tooltip describes the button but is not its name, so an icon button still needs an aria-label. An ancestor TooltipProvider is required.',
      },
    },
  },
  decorators: [
    (Story) => (
      <TooltipProvider>
        <Story />
      </TooltipProvider>
    ),
  ],
  tags: ['autodocs'],
} satisfies Meta<typeof TooltipButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IconButton: Story = {
  args: {
    tooltip: 'Regenerate',
    'aria-label': 'Regenerate',
    variant: 'ghost',
    icon: true,
    children: <RefreshCw aria-hidden />,
  },
};

export const TextButton: Story = {
  args: { tooltip: 'Saves a draft you can come back to', children: 'Save draft' },
};
