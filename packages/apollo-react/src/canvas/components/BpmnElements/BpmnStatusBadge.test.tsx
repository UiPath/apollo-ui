import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ValidationErrorSeverity } from '../../types/validation';
import { act, fireEvent, render, screen } from '../../utils/testing';
import { StatusBadge } from './BpmnStatusBadge';
import type { BpmnNodeData } from './bpmn.model';

// The message tooltip needs the real Radix tooltip; the shared setup stubs it out.
vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

const hover = (name: string) => {
  fireEvent.pointerMove(screen.getByRole('img', { name }), { pointerType: 'mouse' });
  act(() => {
    vi.advanceTimersByTime(1000);
  });
};

const renderBadge = (data: BpmnNodeData) => render(<StatusBadge data={data} />);

describe('StatusBadge', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['add', 'Added', '[--bpmn-element-border:var(--canvas-success-icon)]'],
    ['update', 'Updated', '[--bpmn-element-border:var(--canvas-warning-icon)]'],
    ['delete', 'Deleted', '[--bpmn-element-border:var(--canvas-error-icon)]'],
  ] as const)('marks a %s modification with a dot in its border color', (modification, name, color) => {
    renderBadge({ modification });

    const badge = screen.getByRole('img', { name });
    expect(badge.querySelector('svg')).toBeNull();
    expect(badge.firstElementChild).toHaveClass(
      'size-2',
      'rounded-full',
      'bg-(--bpmn-element-border)',
      color
    );
  });

  it.each([
    [ValidationErrorSeverity.WARNING, 'warning'],
    [ValidationErrorSeverity.ERROR, 'Failed'],
    [ValidationErrorSeverity.CRITICAL, 'Failed'],
  ] as const)('shows the message list of a %s one per line', (validationStatus, name) => {
    renderBadge({
      validationStatus,
      statusMessage: ['Missing input', ' ', 'No outgoing flow'],
    });
    hover(name);

    const lines = [...(screen.getByRole('tooltip').querySelector('.flex-col')?.children ?? [])];
    expect(lines.map((line) => line.textContent)).toEqual(['Missing input', 'No outgoing flow']);
  });

  it.each([
    ['no message', undefined],
    ['blank lines', [' ']],
    ['a blank string', ' '],
  ])('shows no tooltip, and takes no focus, for %s', (_, statusMessage) => {
    renderBadge({ validationStatus: ValidationErrorSeverity.ERROR, statusMessage });
    hover('Failed');

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Failed' })).not.toHaveAttribute('tabindex');
  });

  it('shows a message on an execution status too, and on focus', () => {
    renderBadge({ executionStatus: 'Completed', statusMessage: <b>Done in 2s</b> });
    act(() => {
      screen.getByRole('img', { name: 'Completed' }).focus();
    });

    expect(screen.getByRole('tooltip')).toHaveTextContent('Done in 2s');
  });

  it('names the statuses as develop does', () => {
    const { rerender } = renderBadge({ executionStatus: 'InProgress' });
    expect(screen.getByRole('img', { name: 'In progress' })).toBeInTheDocument();

    rerender(<StatusBadge data={{ executionStatus: 'Paused' }} />);
    expect(screen.getByRole('img', { name: 'Paused' })).toBeInTheDocument();
  });
});
