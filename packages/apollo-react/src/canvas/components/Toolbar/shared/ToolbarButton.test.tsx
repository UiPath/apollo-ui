import { TooltipProvider } from '@uipath/apollo-wind/components/ui/tooltip';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '../../../utils/testing';
import { CanvasTooltipProviderMarker } from '../../CanvasTooltip';
import { type ExtendedToolbarAction, ToolbarButton } from './ToolbarButton';

// The real Radix tooltip: the canvas setup mocks it out, and this guards how its providers behave.
vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

const action = (id: string, label: string): ExtendedToolbarAction => ({
  id,
  icon: 'edit',
  label,
  onAction: vi.fn(),
  onClick: vi.fn(),
});

// The canvas's shared provider, as CanvasProviders sets it up.
const renderInCanvas = (actions: ExtendedToolbarAction[]) =>
  render(
    <TooltipProvider delayDuration={200} skipDelayDuration={100}>
      <CanvasTooltipProviderMarker>
        {actions.map((item) => (
          <ToolbarButton key={item.id} action={item} />
        ))}
      </CanvasTooltipProviderMarker>
    </TooltipProvider>
  );

const leave = (target: Element) => {
  fireEvent.pointerLeave(target, { clientX: 0, clientY: 0 });
  fireEvent.pointerOut(target);
};

describe('ToolbarButton tooltip', () => {
  it('moves the tooltip to the next button as the pointer moves onto it', async () => {
    renderInCanvas([
      action('add-input', 'Add input data'),
      action('add-source', 'Add knowledge source'),
    ]);
    const first = screen.getByLabelText('Add input data');
    fireEvent.pointerMove(first);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Add input data');

    leave(first);
    fireEvent.pointerMove(screen.getByLabelText('Add knowledge source'));

    await waitFor(() =>
      expect(screen.getByRole('tooltip')).toHaveTextContent('Add knowledge source')
    );
  });

  it('keeps a tooltip open while the pointer moves onto it', async () => {
    renderInCanvas([action('add-input', 'Add input data')]);
    const trigger = screen.getByLabelText('Add input data');
    fireEvent.pointerMove(trigger);
    const tooltip = await screen.findByRole('tooltip');

    leave(trigger);
    fireEvent.pointerMove(tooltip);

    expect(screen.getByRole('tooltip')).toHaveTextContent('Add input data');
  });
});
