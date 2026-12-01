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

  it('keeps the status when a description adds a tooltip', () => {
    render(<CanvasAutopilotStatus description="To cancel, use Stop in the Autopilot panel." />);

    expect(screen.getByTestId('canvas-autopilot-status')).toHaveAttribute('role', 'status');
  });
});
