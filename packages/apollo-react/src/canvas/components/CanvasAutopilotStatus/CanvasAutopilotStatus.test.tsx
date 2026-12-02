import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CanvasAutopilotStatus } from './CanvasAutopilotStatus';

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

    const status = screen.getByRole('status', { name: 'Autopilot is working' });
    expect(status).toHaveTextContent('Autopilot is working');
    expect(status.querySelector('[data-slot="thinking-indicator-icon"] svg')).toBeInTheDocument();
  });

  it("shows the host's label", () => {
    render(<CanvasAutopilotStatus label="Editing Process.bpmn" />);

    expect(screen.getByRole('status', { name: 'Editing Process.bpmn' })).toBeInTheDocument();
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
    expect(status).toHaveAttribute('role', 'status');
    expect(status).toHaveAttribute('tabindex', '0');
  });
});
