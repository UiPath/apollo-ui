import userEvent from '@testing-library/user-event';
import { ReactFlowProvider } from '@uipath/apollo-react/canvas/xyflow/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DAY, HOUR, MINUTE, SECOND, WEEK } from '../../../../test/durations';
import { act, fireEvent, render, screen } from '../../../utils/testing';
import { type StageHeaderChip, StageHeaderChipType } from '../StageNode.types';
import { StageNodeHeader } from './StageNodeHeader';

// Uses the real Radix tooltip (the shared setup stubs it out) to cover that the exact duration
// opens only when the header dropped units. Radix does not portal in happy-dom, so assertions
// use the trigger's `data-state`.
vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

const renderHeader = ({
  durationMs,
  headerChips,
}: {
  durationMs?: number;
  headerChips?: StageHeaderChip[];
}) => {
  return render(
    <ReactFlowProvider>
      <StageNodeHeader
        id="stage-1"
        stageLabel="Stage 1"
        headerChips={headerChips}
        stageStatus={durationMs == null ? undefined : { durationMs }}
        isReadOnly={true}
        onStatusClick={undefined}
        onTaskAdd={undefined}
        onAddTaskFromToolbox={undefined}
        onStageTitleChange={undefined}
        handleTaskAddClick={vi.fn()}
      />
    </ReactFlowProvider>
  );
};

function hover(element: HTMLElement) {
  fireEvent.mouseEnter(element);
  fireEvent.pointerMove(element, { pointerType: 'mouse' });
  act(() => {
    vi.advanceTimersByTime(500);
  });
}

describe('StageNodeHeader duration tooltip (real CanvasTooltip)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('opens the exact duration when the header dropped units', () => {
    vi.useFakeTimers();
    renderHeader({ durationMs: 3 * WEEK + 1 * DAY + 20 * HOUR + 14 * MINUTE + 3 * SECOND });

    const duration = screen.getByTestId('stage-duration-stage-1');
    expect(duration).toHaveTextContent('3w, 1d, 20h');

    hover(duration);
    expect(duration).toHaveAttribute('data-state', 'delayed-open');
  });

  it('stays closed when the header already shows every unit', () => {
    vi.useFakeTimers();
    renderHeader({ durationMs: 2 * HOUR + 4 * MINUTE });

    const duration = screen.getByTestId('stage-duration-stage-1');
    expect(duration).toHaveTextContent('2h, 4m');

    hover(duration);
    expect(duration).toHaveAttribute('data-state', 'closed');
  });
});

describe('StageNodeHeader status pill tooltip (real CanvasTooltip)', () => {
  it('opens on keyboard focus and closes on blur and Escape', async () => {
    const user = userEvent.setup();
    renderHeader({
      headerChips: [
        { type: StageHeaderChipType.Optional, tooltip: 'Not required for case completion' },
      ],
    });
    const pill = screen.getByTestId('stage-optional-badge-stage-1');

    await user.tab();
    expect(pill).toHaveFocus();
    expect(pill).toHaveAttribute('data-state', 'instant-open');

    await user.tab();
    expect(pill).toHaveAttribute('data-state', 'closed');

    await user.tab({ shift: true });
    expect(pill).toHaveAttribute('data-state', 'instant-open');
    await user.keyboard('{Escape}');
    expect(pill).toHaveAttribute('data-state', 'closed');
  });

  it('leaves a rich tooltip unmounted while closed and described by the open tooltip', async () => {
    const user = userEvent.setup();
    renderHeader({
      headerChips: [
        {
          type: StageHeaderChipType.Optional,
          tooltip: (
            <>
              Not required. <a href="#rules">See rules</a>
            </>
          ),
        },
      ],
    });
    const pill = screen.getByTestId('stage-optional-badge-stage-1');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();

    await user.tab();
    expect(pill).toHaveFocus();
    expect(pill).toHaveAccessibleDescription('Not required. See rules');
  });
});
