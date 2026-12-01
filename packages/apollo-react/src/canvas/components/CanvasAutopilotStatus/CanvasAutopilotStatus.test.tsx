import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CanvasAutopilotStatus } from './CanvasAutopilotStatus';

describe('CanvasAutopilotStatus', () => {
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
