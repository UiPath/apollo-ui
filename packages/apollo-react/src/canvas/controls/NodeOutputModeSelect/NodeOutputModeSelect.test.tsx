import { FileBracesCorner } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, userEvent } from '../../utils/testing';
import { NodeOutputModeSelect } from './NodeOutputModeSelect';

// The real Radix tooltip: the canvas setup mocks it out, and the tooltip tests need its behaviour.
vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

describe('NodeOutputModeSelect', () => {
  it('announces options as radio items with the selected mode checked', async () => {
    render(<NodeOutputModeSelect value="static" onChange={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Node output mode' }));
    const selected = screen.getByRole('menuitemradio', { name: /Static mock/ });
    expect(selected).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: /Live/ })).toHaveAttribute(
      'aria-checked',
      'false'
    );
  });

  it('reports the chosen mode through onChange', async () => {
    const onChange = vi.fn();
    render(<NodeOutputModeSelect value="live" onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Node output mode' }));
    await userEvent.click(screen.getByRole('menuitemradio', { name: /Generated/ }));
    expect(onChange).toHaveBeenCalledWith('simulated');
  });

  it('renders custom options and falls back to the first when the value is unknown', async () => {
    const options = [
      { value: 'Live', label: 'Live!' },
      { value: 'Static', label: 'Static!' },
    ];
    render(<NodeOutputModeSelect value="nope" onChange={vi.fn()} options={options} />);
    expect(screen.getByRole('button', { name: 'Node output mode' })).toHaveTextContent('Live!');
    // The dropdown checks the same fallback option the trigger shows, so an
    // unknown value never leaves the radio group with nothing checked.
    await userEvent.click(screen.getByRole('button', { name: 'Node output mode' }));
    expect(screen.getByRole('menuitemradio', { name: 'Live!' })).toHaveAttribute(
      'aria-checked',
      'true'
    );
  });

  describe('icon shapes', () => {
    // A registry name and a Lucide component must both work: Apollo's own icons
    // (e.g. file-sparkles-corner) are not LucideIcons, so a name is the only way
    // a consumer can select one here.
    it('renders a registry icon name through CanvasIcon, in the trigger and the item', async () => {
      const options = [{ value: 'simulated', label: 'Generated', icon: 'file-sparkles-corner' }];
      const { container } = render(
        <NodeOutputModeSelect value="simulated" onChange={vi.fn()} options={options} />
      );

      // A registry miss would degrade to Lucide's Box, so assert the real glyph.
      expect(container.querySelector('svg.file-sparkles-corner-icon')).toBeTruthy();

      await userEvent.click(screen.getByRole('button', { name: 'Node output mode' }));
      const item = screen.getByRole('menuitemradio', { name: /Generated/ });
      expect(item.querySelector('svg.file-sparkles-corner-icon')).toBeTruthy();
    });

    // The default Generated mode uses the registry glyph, matching the canvas
    // node adornment for the same state.
    it('gives the default Generated mode the file-sparkles-corner glyph', async () => {
      const { container } = render(<NodeOutputModeSelect value="simulated" onChange={vi.fn()} />);
      expect(container.querySelector('svg.file-sparkles-corner-icon')).toBeTruthy();

      await userEvent.click(screen.getByRole('button', { name: 'Node output mode' }));
      const item = screen.getByRole('menuitemradio', { name: /Generated/ });
      expect(item.querySelector('svg.file-sparkles-corner-icon')).toBeTruthy();
    });

    it('still renders a Lucide component icon', () => {
      const options = [{ value: 'static', label: 'Static mock', icon: FileBracesCorner }];
      const { container } = render(
        <NodeOutputModeSelect value="static" onChange={vi.fn()} options={options} />
      );
      expect(container.querySelector('svg.lucide-file-braces-corner')).toBeTruthy();
    });

    it('carries the colour class for a name, which the registry icon inherits', () => {
      const options = [{ value: 'simulated', label: 'Generated', icon: 'file-sparkles-corner' }];
      const { container } = render(
        <NodeOutputModeSelect value="simulated" onChange={vi.fn()} options={options} />
      );
      // Registry icons ignore className and default to currentColor, so the
      // class has to sit on a wrapper for the colour to reach the glyph.
      const glyph = container.querySelector('svg.file-sparkles-corner-icon');
      expect(glyph?.closest('.text-foreground-subtle')).toBeTruthy();
    });
  });

  it('disables the trigger', () => {
    render(<NodeOutputModeSelect value="live" onChange={vi.fn()} disabled />);
    expect(screen.getByRole('button', { name: 'Node output mode' })).toBeDisabled();
  });

  describe('tooltip', () => {
    // Past CanvasTooltip's open delay.
    const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 300)));

    it('shows on hover', async () => {
      render(<NodeOutputModeSelect value="live" onChange={vi.fn()} tooltip="Real result" />);
      await userEvent.hover(screen.getByRole('button', { name: 'Node output mode' }));
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Real result');
    });

    it('stays closed while the pointer moves over the open menu', async () => {
      render(<NodeOutputModeSelect value="live" onChange={vi.fn()} tooltip="Real result" />);
      const trigger = screen.getByRole('button', { name: 'Node output mode' });
      await userEvent.click(trigger);
      // Leave the trigger, then move over a menu item: a tooltip whose trigger held the menu
      // would hear that move through React's portal bubbling and open over it.
      fireEvent.pointerLeave(trigger, { clientX: 0, clientY: 0 });
      fireEvent.pointerOut(trigger);
      fireEvent.pointerMove(screen.getByRole('menuitemradio', { name: /Static mock/ }));
      await settle();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('shows on hover while disabled, and the trigger opens nothing', async () => {
      const onChange = vi.fn();
      render(
        <NodeOutputModeSelect value="live" onChange={onChange} disabled tooltip="Not available" />
      );
      const trigger = screen.getByRole('button', { name: 'Node output mode' });
      expect(trigger).toHaveAttribute('aria-disabled', 'true');
      await userEvent.hover(trigger);
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Not available');
      await userEvent.click(trigger);
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('shows on keyboard focus and closes when the keyboard opens the menu', async () => {
      render(<NodeOutputModeSelect value="live" onChange={vi.fn()} tooltip="Real result" />);
      const trigger = screen.getByRole('button', { name: 'Node output mode' });
      await userEvent.tab();
      expect(trigger).toHaveFocus();
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Real result');
      await userEvent.keyboard('{ArrowDown}');
      expect(await screen.findByRole('menu')).toBeInTheDocument();
      await settle();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('shows on keyboard focus while disabled, without opening the menu', async () => {
      const onChange = vi.fn();
      render(
        <NodeOutputModeSelect value="live" onChange={onChange} disabled tooltip="Not available" />
      );
      const trigger = screen.getByRole('button', { name: 'Node output mode' });
      await userEvent.tab();
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveAttribute('aria-disabled', 'true');
      expect(await screen.findByRole('tooltip')).toHaveTextContent('Not available');
      await userEvent.keyboard('{Enter}');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('stays natively disabled when the tooltip is empty', () => {
      render(<NodeOutputModeSelect value="live" onChange={vi.fn()} disabled tooltip="" />);
      const trigger = screen.getByRole('button', { name: 'Node output mode' });
      expect(trigger).toBeDisabled();
      expect(trigger).not.toHaveAttribute('aria-disabled');
    });

    it('closes an open menu when the control becomes disabled', async () => {
      const { rerender } = render(
        <NodeOutputModeSelect value="live" onChange={vi.fn()} tooltip="Real result" />
      );
      await userEvent.click(screen.getByRole('button', { name: 'Node output mode' }));
      expect(screen.getByRole('menu')).toBeInTheDocument();
      rerender(
        <NodeOutputModeSelect value="live" onChange={vi.fn()} disabled tooltip="Not available" />
      );
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('keeps Escape on a focused tooltip from reaching outer handlers', async () => {
      const onOuterKeyDown = vi.fn();
      render(
        <div onKeyDown={onOuterKeyDown}>
          <NodeOutputModeSelect value="live" onChange={vi.fn()} tooltip="Real result" />
        </div>
      );
      await userEvent.tab();
      expect(await screen.findByRole('tooltip')).toBeInTheDocument();
      await userEvent.keyboard('{Escape}');
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(onOuterKeyDown).not.toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
    });

    it('keeps the focused trigger when the tooltip empties and refills', async () => {
      const { rerender } = render(
        <NodeOutputModeSelect value="live" onChange={vi.fn()} tooltip="Real result" />
      );
      await userEvent.tab();
      const trigger = screen.getByRole('button', { name: 'Node output mode' });
      expect(trigger).toHaveFocus();
      rerender(<NodeOutputModeSelect value="live" onChange={vi.fn()} tooltip="" />);
      expect(screen.getByRole('button', { name: 'Node output mode' })).toBe(trigger);
      expect(trigger).toHaveFocus();
      rerender(<NodeOutputModeSelect value="live" onChange={vi.fn()} tooltip="Real result" />);
      expect(screen.getByRole('button', { name: 'Node output mode' })).toBe(trigger);
      expect(trigger).toHaveFocus();
    });

    it('is absent without the prop', async () => {
      render(<NodeOutputModeSelect value="live" onChange={vi.fn()} />);
      await userEvent.hover(screen.getByRole('button', { name: 'Node output mode' }));
      await settle();
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });
});
