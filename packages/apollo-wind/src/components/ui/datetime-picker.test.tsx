import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { createRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DateTimePicker } from './datetime-picker';
import { InputGroup } from './input-group';
import { Sheet, SheetContent, SheetTitle } from './sheet';

function getTimeSegments() {
  return {
    hours: screen.getByRole('spinbutton', { name: 'Hours' }),
    minutes: screen.getByRole('spinbutton', { name: 'Minutes' }),
  };
}

describe('DateTimePicker', () => {
  describe('rendering', () => {
    it('renders the default placeholder', () => {
      render(<DateTimePicker />);
      expect(screen.getByText('Pick a date and time')).toBeInTheDocument();
    });

    it('renders a custom placeholder', () => {
      render(<DateTimePicker placeholder="Choose when" />);
      expect(screen.getByText('Choose when')).toBeInTheDocument();
    });

    it('renders a formatted value when one is provided', () => {
      render(<DateTimePicker value={new Date(2024, 5, 15, 14, 30)} />);
      expect(screen.getByText(/June 15th, 2024 at 14:30/)).toBeInTheDocument();
    });

    it('formats the time in 12-hour style when use12Hour is set', () => {
      render(<DateTimePicker value={new Date(2024, 5, 15, 14, 30)} use12Hour />);
      expect(screen.getByText(/June 15th, 2024 at 02:30 PM/)).toBeInTheDocument();
    });

    it('renders disabled state', () => {
      render(<DateTimePicker disabled />);
      expect(screen.getByRole('button')).toBeDisabled();
    });

    it('merges custom className on the trigger', () => {
      render(<DateTimePicker className="custom-picker" />);
      expect(screen.getByRole('button')).toHaveClass('custom-picker');
    });
  });

  describe('ref forwarding', () => {
    it('forwards its ref to the trigger button', () => {
      const ref = createRef<HTMLButtonElement>();
      render(<DateTimePicker ref={ref} />);
      expect(ref.current).toBe(screen.getByRole('button'));
    });
  });

  describe('accessibility', () => {
    it('has no accessibility violations when closed', async () => {
      const { container } = render(<DateTimePicker />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('interactions', () => {
    it('opens the popover with a calendar on click', async () => {
      const user = userEvent.setup();
      render(<DateTimePicker />);

      await user.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('grid')).toBeInTheDocument();
      });
      expect(screen.getByText('Time')).toBeInTheDocument();
    });

    it('scrolls the popover instead of cutting off the time on a short viewport', async () => {
      const user = userEvent.setup();
      render(<DateTimePicker />);

      await user.click(screen.getByRole('button'));

      expect(await screen.findByRole('dialog')).toHaveClass(
        'max-h-[var(--radix-popover-content-available-height)]',
        'overflow-y-auto'
      );
    });

    it('scrolls with the wheel and by touch inside a Sheet, whose scroll lock covers the page', async () => {
      const user = userEvent.setup();
      render(
        <Sheet open>
          <SheetContent aria-describedby={undefined}>
            <SheetTitle>Schedule</SheetTitle>
            <DateTimePicker />
          </SheetContent>
        </Sheet>
      );
      await user.click(screen.getByRole('button', { name: /Pick a date and time/ }));
      const calendar = await screen.findByRole('grid');

      // Both return false once something cancels the event, which stops the browser from scrolling.
      expect(fireEvent.wheel(calendar, { deltaY: 100 })).toBe(true);
      expect(fireEvent.touchMove(calendar, { changedTouches: [{ clientX: 0, clientY: 50 }] })).toBe(
        true
      );
    });

    it('calls onValueChange when a date is selected', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      render(<DateTimePicker onValueChange={handleChange} />);

      await user.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('grid')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /15/ }));

      expect(handleChange).toHaveBeenCalledTimes(1);
      const selected = handleChange.mock.calls[0][0] as Date;
      expect(selected.getDate()).toBe(15);
    });

    it('updates the value when a time is typed after picking a date', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      render(<DateTimePicker onValueChange={handleChange} />);

      await user.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('grid')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: /15/ }));
      await user.type(getTimeSegments().hours, '13');
      await user.type(getTimeSegments().minutes, '45');

      const lastCall = handleChange.mock.calls.at(-1)?.[0] as Date;
      expect(lastCall.getDate()).toBe(15);
      expect(lastCall.getHours()).toBe(13);
      expect(lastCall.getMinutes()).toBe(45);
    });

    describe('when the clock change skips the entered time', () => {
      beforeEach(() => {
        // Stands in for a time zone whose clock goes from 02:00 to 03:00, whatever zone the test runs in.
        const setHours = Date.prototype.setHours;
        vi.spyOn(Date.prototype, 'setHours').mockImplementation(function (
          this: Date,
          ...[hours, ...rest]: Parameters<Date['setHours']>
        ) {
          return setHours.call(this, hours === 2 ? 3 : hours, ...rest);
        });
      });

      afterEach(() => {
        vi.restoreAllMocks();
      });

      function Controlled({ initial }: { initial?: Date }) {
        const [value, setValue] = useState(initial);
        return <DateTimePicker value={value} onValueChange={setValue} />;
      }

      it('shows the saved time once focus leaves the field', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
          <DateTimePicker value={new Date(2024, 2, 10, 5, 0)} onValueChange={onValueChange} />
        );
        await user.click(screen.getByRole('button'));
        await user.click(getTimeSegments().hours);
        await user.keyboard('0230');
        expect(getTimeSegments().hours).toHaveValue('02');

        await user.click(screen.getByText('Time'));

        expect(getTimeSegments().hours).toHaveValue('03');
        expect(getTimeSegments().minutes).toHaveValue('30');
        expect(onValueChange.mock.lastCall?.[0]).toEqual(new Date(2024, 2, 10, 3, 30));
      });

      it('keeps the typed hour until focus leaves when the parent echoes the value', async () => {
        const user = userEvent.setup();
        render(<Controlled initial={new Date(2024, 2, 10, 5, 0)} />);
        await user.click(screen.getByRole('button'));
        await user.click(getTimeSegments().hours);
        await user.keyboard('0230');
        expect(getTimeSegments().hours).toHaveValue('02');

        await user.click(screen.getByText('Time'));

        expect(getTimeSegments().hours).toHaveValue('03');
      });

      it('shows the saved time when the date is picked after the time', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<DateTimePicker onValueChange={onValueChange} />);
        await user.click(screen.getByRole('button'));
        await user.click(getTimeSegments().hours);
        await user.keyboard('0230');

        await user.click(screen.getByRole('button', { name: /15th/ }));

        const saved = onValueChange.mock.lastCall?.[0] as Date;
        expect([saved.getHours(), saved.getMinutes()]).toEqual([3, 30]);
        expect(getTimeSegments().hours).toHaveValue('03');
        expect(getTimeSegments().minutes).toHaveValue('30');
      });

      it('shows the saved time after closing with Escape and reopening', async () => {
        const user = userEvent.setup();
        render(<Controlled initial={new Date(2024, 2, 10, 5, 0)} />);
        await user.click(screen.getByRole('button'));
        await user.click(getTimeSegments().hours);
        await user.keyboard('0230{Escape}');
        await waitFor(() => expect(screen.queryByRole('grid')).not.toBeInTheDocument());

        await user.click(screen.getByRole('button'));

        expect(getTimeSegments().hours).toHaveValue('03');
      });
    });

    it('shows a value the parent sets again after its own change', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<DateTimePicker value={new Date(2024, 5, 15, 9, 0)} />);
      await user.click(screen.getByRole('button'));
      await user.click(getTimeSegments().hours);
      await user.keyboard('10');

      rerender(<DateTimePicker value={new Date(2024, 5, 15, 12, 0)} />);
      expect(getTimeSegments().hours).toHaveValue('12');
      rerender(<DateTimePicker value={new Date(2024, 5, 15, 10, 0)} />);
      expect(getTimeSegments().hours).toHaveValue('10');
    });

    it('closes when disabled while open, and stays closed once enabled', async () => {
      const user = userEvent.setup();
      const onOpenChange = vi.fn();
      const { rerender } = render(<DateTimePicker onOpenChange={onOpenChange} />);
      await user.click(screen.getByRole('button'));
      expect(await screen.findByRole('grid')).toBeInTheDocument();

      rerender(<DateTimePicker onOpenChange={onOpenChange} disabled />);
      await waitFor(() => expect(screen.queryByRole('grid')).not.toBeInTheDocument());
      expect(onOpenChange).toHaveBeenLastCalledWith(false);

      rerender(<DateTimePicker onOpenChange={onOpenChange} />);
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
      expect(onOpenChange).toHaveBeenCalledTimes(2);
    });

    it('resets the value and closes when Clear is clicked', async () => {
      const user = userEvent.setup();
      const handleChange = vi.fn();
      render(<DateTimePicker value={new Date(2024, 5, 15, 9, 0)} onValueChange={handleChange} />);

      await user.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('grid')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: 'Clear' }));

      expect(handleChange).toHaveBeenCalledWith(undefined);
      await waitFor(() => {
        expect(screen.queryByRole('grid')).not.toBeInTheDocument();
      });
      expect(screen.getByText('Pick a date and time')).toBeInTheDocument();
    });

    it('closes the popover when Done is clicked', async () => {
      const user = userEvent.setup();
      render(<DateTimePicker value={new Date(2024, 5, 15, 9, 0)} />);

      await user.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('grid')).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: 'Done' }));

      await waitFor(() => {
        expect(screen.queryByRole('grid')).not.toBeInTheDocument();
      });
    });

    it('disables Done until a date is selected', async () => {
      const user = userEvent.setup();
      render(<DateTimePicker />);

      await user.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('grid')).toBeInTheDocument();
      });

      expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled();
    });
  });

  describe('value vs placeholder color', () => {
    it('mutes the placeholder via its own span', () => {
      render(<DateTimePicker placeholder="Pick a date and time" />);
      const placeholder = screen.getByText('Pick a date and time');
      expect(placeholder.tagName).toBe('SPAN');
      expect(placeholder).toHaveClass('text-foreground-muted');
    });

    it('renders a selected value at full strength', () => {
      const { container } = render(<DateTimePicker value={new Date(2024, 5, 15, 14, 30)} />);
      expect(screen.getByRole('button')).toHaveTextContent(/June 15/);
      expect(container.querySelector('.text-foreground-muted')).toBeNull();
    });

    it('overrides the outline variant so the trigger is not globally muted', () => {
      render(<DateTimePicker />);
      const trigger = screen.getByRole('button');
      expect(trigger).toHaveClass('future:text-foreground');
      expect(trigger).not.toHaveClass('future:text-muted-foreground');
    });
  });

  describe('trigger icon color', () => {
    it('mutes the icon and brightens it on hover', () => {
      render(<DateTimePicker />);
      const trigger = screen.getByRole('button');
      expect(trigger).toHaveClass('[&>svg]:text-foreground-muted');
      expect(trigger).toHaveClass('hover:[&>svg]:text-accent-foreground');
    });

    // The [&>svg] selector only matches a direct child, so wrapping the icon
    // would silently drop both rules.
    it('keeps the icon a direct child of the trigger', () => {
      render(<DateTimePicker />);
      const trigger = screen.getByRole('button');
      expect(trigger.querySelector(':scope > svg')).not.toBeNull();
    });
  });
});

describe('DateTimePicker inline validation', () => {
  it('renders the message and wires aria attributes to it', () => {
    render(<DateTimePicker id="deadline" error="Choose a later deadline." />);
    const trigger = screen.getByRole('button');
    const message = screen.getByText('Choose a later deadline.');

    expect(trigger).toHaveAttribute('id', 'deadline');
    expect(trigger).toHaveAttribute('aria-invalid', 'true');
    expect(trigger).toHaveAttribute('aria-describedby', 'deadline-error');
    expect(trigger).toHaveAttribute('aria-errormessage', 'deadline-error');
    expect(message).toHaveAttribute('id', 'deadline-error');
    expect(message).toHaveClass('text-error');
  });

  it('still forwards a bare aria-invalid without rendering a message', () => {
    render(<DateTimePicker aria-invalid />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button')).not.toHaveAttribute('aria-describedby');
  });
});
describe('DateTimePicker controlled value', () => {
  it('follows a value the parent changes after mount', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<DateTimePicker value={new Date(2024, 5, 15, 9, 0)} />);
    rerender(<DateTimePicker value={new Date(2025, 0, 2, 16, 20)} />);
    expect(screen.getByText(/January 2nd, 2025 at 16:20/)).toBeInTheDocument();

    await user.click(screen.getByRole('button'));
    expect(getTimeSegments().hours).toHaveValue('16');
    expect(getTimeSegments().minutes).toHaveValue('20');
  });

  it('clears when the parent clears the value', () => {
    const { rerender } = render(<DateTimePicker value={new Date(2024, 5, 15, 9, 0)} />);
    rerender(<DateTimePicker value={undefined} />);
    expect(screen.getByText('Pick a date and time')).toBeInTheDocument();
  });

  it('shows a 12-hour clock with the period when use12Hour is set', async () => {
    const user = userEvent.setup();
    render(<DateTimePicker value={new Date(2024, 5, 15, 14, 30)} use12Hour />);
    await user.click(screen.getByRole('button'));
    expect(getTimeSegments().hours).toHaveValue('02');
    expect(getTimeSegments().minutes).toHaveValue('30');
    expect(screen.getByRole('radio', { name: 'PM' })).toBeChecked();
  });

  it('reports opening and closing, including through Done', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<DateTimePicker value={new Date(2024, 5, 15, 9, 0)} onOpenChange={onOpenChange} />);

    await user.click(screen.getByRole('button'));
    expect(onOpenChange).toHaveBeenLastCalledWith(true);

    await user.click(screen.getByRole('button', { name: 'Done' }));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });
});

describe('DateTimePicker remount safety', () => {
  it('keeps the same trigger node and focus when an error appears', () => {
    const { rerender } = render(<DateTimePicker id="deadline" />);
    const before = screen.getByRole('button');
    before.focus();
    expect(before).toHaveFocus();

    rerender(<DateTimePicker id="deadline" error="Choose a later deadline." />);
    const after = screen.getByRole('button');

    expect(after).toBe(before);
    expect(after).toHaveFocus();
  });
});

describe('DateTimePicker in an input group', () => {
  it("is the enclosing group's control, with no box of its own", () => {
    render(
      <InputGroup>
        <DateTimePicker id="when" placeholder="Pick a time" />
      </InputGroup>
    );
    const trigger = screen.getByText('Pick a time').closest('button');
    expect(trigger).toHaveAttribute('data-slot', 'input-group-control');
    expect(trigger).not.toHaveClass('future:bg-surface-overlay');
  });

  it('opens its panel against the group box', async () => {
    const user = userEvent.setup();
    render(
      <InputGroup data-testid="box">
        <DateTimePicker id="when" placeholder="Pick a time" />
      </InputGroup>
    );
    const measure = vi.spyOn(screen.getByTestId('box'), 'getBoundingClientRect');

    await user.click(screen.getByText('Pick a time'));
    await waitFor(() => expect(measure).toHaveBeenCalled());
  });
});

// Untyped callers can still hand over something other than a Date.
describe('DateTimePicker non-Date values', () => {
  it.each([
    ['a string', '2026-09-23T07:00:00.000Z'],
    ['a number', 1758610800123],
    ['an Invalid Date', new Date(Number.NaN)],
  ])('shows the placeholder for %s instead of throwing', (_label, value) => {
    render(<DateTimePicker value={value as unknown as Date} />);
    expect(screen.getByText('Pick a date and time')).toBeInTheDocument();
  });
});

describe('DateTimePicker picking a day', () => {
  it('keeps the milliseconds when a new day is picked', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(
      <DateTimePicker value={new Date(2024, 5, 10, 14, 30, 15, 123)} onValueChange={handleChange} />
    );

    await user.click(screen.getByRole('button'));
    await user.click(screen.getByRole('button', { name: /15th/ }));

    const selected = handleChange.mock.calls[0][0] as Date;
    expect(selected.getDate()).toBe(15);
    expect([
      selected.getHours(),
      selected.getMinutes(),
      selected.getSeconds(),
      selected.getMilliseconds(),
    ]).toEqual([14, 30, 15, 123]);
  });
});
