import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CanvasAutopilotStatus,
  DEFAULT_CANVAS_AUTOPILOT_PAUSED_LABEL,
} from './CanvasAutopilotStatus';

// A `prefers-reduced-motion` media query the test can flip while the component is mounted.
function stubReducedMotion(initial: boolean) {
  const listeners = new Set<() => void>();
  const media = {
    matches: initial,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal('matchMedia', () => media);
  return (matches: boolean) => {
    media.matches = matches;
    for (const listener of listeners) listener();
  };
}

const strokeOffset = () =>
  screen
    .getByTestId('canvas-autopilot-status')
    .querySelector('[data-slot="thinking-indicator-icon"] path')
    ?.getAttribute('stroke-dashoffset');

describe('CanvasAutopilotStatus', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stops drawing the mark when reduced motion is turned on while it is showing', async () => {
    const setReducedMotion = stubReducedMotion(false);
    render(<CanvasAutopilotStatus />);
    expect(strokeOffset()).not.toBe('0');

    act(() => setReducedMotion(true));

    await vi.waitFor(() => expect(strokeOffset()).toBe('0'));
  });

  it('announces that Autopilot is working, with the Autopilot logo', () => {
    render(<CanvasAutopilotStatus />);

    expect(screen.getByRole('status')).toHaveTextContent('Autopilot is working');
    const status = screen.getByRole('group', { name: 'Autopilot is working' });
    expect(status.querySelector('[data-slot="thinking-indicator-icon"] svg')).toBeInTheDocument();
  });

  it("shows the host's label", () => {
    render(<CanvasAutopilotStatus label="Editing Process.bpmn" />);

    expect(screen.getByRole('status')).toHaveTextContent('Editing Process.bpmn');
    expect(screen.getByRole('group', { name: 'Editing Process.bpmn' })).toBeInTheDocument();
  });

  it("shows the host's icon in place of the Autopilot logo", () => {
    render(<CanvasAutopilotStatus icon={<svg data-testid="host-mark" />} />);

    expect(screen.getByTestId('host-mark')).toBeInTheDocument();
  });

  it('is focusable only when a description gives it a tooltip to open', () => {
    const { rerender } = render(<CanvasAutopilotStatus />);
    expect(screen.getByTestId('canvas-autopilot-status')).not.toHaveAttribute('tabindex');

    rerender(<CanvasAutopilotStatus description="To cancel, use Stop in the Autopilot panel." />);
    const status = screen.getByTestId('canvas-autopilot-status');
    expect(status).toHaveAttribute('role', 'group');
    expect(status).toHaveAttribute('tabindex', '0');
  });

  it('mutes the working label in dark themes only while it shimmers', () => {
    const setReducedMotion = stubReducedMotion(false);
    const { rerender } = render(<CanvasAutopilotStatus />);
    const status = () => screen.getByTestId('canvas-autopilot-status');
    expect(status().className).toContain('dark:text-muted-foreground');

    act(() => setReducedMotion(true));
    expect(status().className).not.toContain('dark:text-muted-foreground');

    act(() => setReducedMotion(false));
    rerender(<CanvasAutopilotStatus state="paused" />);
    expect(status().className).not.toContain('dark:text-muted-foreground');
  });

  describe('paused', () => {
    it('says that Autopilot needs the user, with a dot on a mark that holds still', () => {
      stubReducedMotion(false);
      render(<CanvasAutopilotStatus state="paused" />);

      expect(screen.getByRole('status')).toHaveTextContent(DEFAULT_CANVAS_AUTOPILOT_PAUSED_LABEL);
      const status = screen.getByRole('group', { name: DEFAULT_CANVAS_AUTOPILOT_PAUSED_LABEL });
      expect(status).toHaveAttribute('data-state', 'paused');
      expect(
        status.querySelector('[data-slot="canvas-autopilot-status-attention"]')
      ).toBeInTheDocument();
      expect(
        status.querySelector('[data-slot="canvas-autopilot-status-ping"]')
      ).toBeInTheDocument();
      expect(strokeOffset()).toBe('0');
    });

    it('has no dot while working', () => {
      render(<CanvasAutopilotStatus />);

      expect(
        screen
          .getByTestId('canvas-autopilot-status')
          .querySelector('[data-slot="canvas-autopilot-status-attention"]')
      ).not.toBeInTheDocument();
    });

    it('keeps the dot but not its pulse under reduced motion', () => {
      stubReducedMotion(true);
      render(<CanvasAutopilotStatus state="paused" />);

      const status = screen.getByTestId('canvas-autopilot-status');
      expect(
        status.querySelector('[data-slot="canvas-autopilot-status-attention"]')
      ).toBeInTheDocument();
      expect(
        status.querySelector('[data-slot="canvas-autopilot-status-ping"]')
      ).not.toBeInTheDocument();
    });

    it("puts the dot on the host's icon and keeps the host's label", () => {
      render(
        <CanvasAutopilotStatus
          state="paused"
          label="Waiting for approval"
          icon={<svg data-testid="host-mark" />}
        />
      );

      const status = screen.getByRole('group', { name: 'Waiting for approval' });
      expect(screen.getByTestId('host-mark')).toBeInTheDocument();
      expect(
        status.querySelector('[data-slot="canvas-autopilot-status-attention"]')
      ).toBeInTheDocument();
    });
  });

  describe('onClick', () => {
    it('is not a button without a handler', () => {
      render(<CanvasAutopilotStatus state="paused" />);

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('is a button that calls the handler, and still announces the status', () => {
      const onClick = vi.fn();
      render(<CanvasAutopilotStatus state="paused" onClick={onClick} />);

      const button = screen.getByRole('button', { name: DEFAULT_CANVAS_AUTOPILOT_PAUSED_LABEL });
      expect(button).toBe(screen.getByTestId('canvas-autopilot-status'));
      expect(button).toHaveAttribute('data-state', 'paused');
      expect(screen.getByRole('status')).toHaveTextContent(DEFAULT_CANVAS_AUTOPILOT_PAUSED_LABEL);

      fireEvent.click(button);

      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('announces the pause in the same live region when the host makes it clickable', () => {
      const { rerender } = render(<CanvasAutopilotStatus />);
      const live = screen.getByRole('status');
      expect(live).toHaveTextContent('Autopilot is working');

      rerender(<CanvasAutopilotStatus state="paused" onClick={() => {}} />);

      // The same element, so a screen reader hears the text change rather than a new region.
      expect(screen.getByRole('status')).toBe(live);
      expect(live).toHaveTextContent(DEFAULT_CANVAS_AUTOPILOT_PAUSED_LABEL);
    });

    it('works while Autopilot is working too', () => {
      const onClick = vi.fn();
      render(<CanvasAutopilotStatus onClick={onClick} />);

      fireEvent.click(screen.getByRole('button', { name: 'Autopilot is working' }));

      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });
});
