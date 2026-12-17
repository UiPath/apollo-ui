import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from './tooltip';
import { TooltipButton } from './tooltip-button';

function setup(props: Partial<React.ComponentProps<typeof TooltipButton>> = {}) {
  return render(
    <TooltipProvider delayDuration={0}>
      <TooltipButton tooltip="Hide summary" aria-label="Collapse" {...props} />
    </TooltipProvider>
  );
}

describe('TooltipButton', () => {
  it('renders a button named by its aria-label and passes Button props through', async () => {
    const onClick = vi.fn();
    setup({ onClick, variant: 'ghost' });
    await userEvent.click(screen.getByRole('button', { name: 'Collapse' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('shows the tooltip on focus', async () => {
    setup();
    await userEvent.tab();
    expect((await screen.findAllByText('Hide summary')).length).toBeGreaterThan(0);
  });

  it('forwards its ref to the button', () => {
    const ref = { current: null as HTMLButtonElement | null };
    setup({ ref });
    expect(ref.current?.tagName).toBe('BUTTON');
  });

  it('has no accessibility violations', async () => {
    const { container } = setup();
    expect(await axe(container)).toHaveNoViolations();
  });
});
