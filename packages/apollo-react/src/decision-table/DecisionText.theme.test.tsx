import { composeStories } from '@storybook/react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { BandList, type BandListProps } from './BandList';
import * as stories from './DecisionText.stories';
import { DecisionTheme } from './DecisionTheme';

const { Default } = composeStories(stories);
afterEach(cleanup);

describe('DecisionText theme', () => {
  it('paints the view and its portalled menu in the given theme', async () => {
    render(<Default theme="cartographer light" />);
    expect(screen.getByTestId('decision-text')).toHaveClass('cartographer');
    await userEvent.click(screen.getByTestId('decision-text-policy'));
    const menu = await screen.findByTestId('decision-text-policy-menu');
    expect(menu.closest('[data-slot="decision-theme-overlays"]')).toHaveClass('cartographer');
  });

  it('keeps its overlay node out of the host layout flow', () => {
    render(<Default theme="future-dark" />);
    expect(document.querySelector('[data-slot="decision-theme-overlays"]')).toHaveClass('absolute');
  });

  it('takes its output hue and surface from the nearest theme class, never a host dark: or future: variant', () => {
    render(
      <div className="dark">
        <Default theme="future-light" />
      </div>
    );
    const { className } = screen.getByTestId('decision-text');
    expect(className).not.toMatch(/(^|\s)(dark|future):/);
    expect(className).not.toContain('--sentence-output-hue:');
    expect(className).toContain('bg-[var(--sentence-surface');
  });

  it("leaves the view and its menu to the host's theme when none is given", async () => {
    render(<Default theme="host" />);
    const { classList } = screen.getByTestId('decision-text');
    expect(
      ['future-light', 'future-dark', 'cartographer'].filter((theme) => classList.contains(theme))
    ).toEqual([]);
    await userEvent.click(screen.getByTestId('decision-text-policy'));
    await screen.findByTestId('decision-text-policy-menu');
    expect(document.querySelector('[data-slot="decision-theme-overlays"]')).toHaveClass(
      'absolute',
      { exact: true }
    );
  });

  it('keeps an edited draft open while the theme is set and cleared', () => {
    const { rerender } = render(<Default theme="host" />);
    const age = document.querySelector<HTMLElement>('[data-kind="value"][data-column-id="age"]');
    if (!age) throw new Error('no age value');
    fireEvent.click(age);
    const draft = within(screen.getByTestId('decision-text-value-editor')).getByRole('textbox');
    fireEvent.change(draft, { target: { value: '30' } });
    rerender(<Default theme="cartographer light" />);
    rerender(<Default theme="host" />);
    expect(draft.isConnected).toBe(true);
    expect(draft).toHaveValue('30');
  });

  it('paints the band\'s "+N more" list in the given theme', async () => {
    const labels = new Proxy({}, { get: () => () => 'label' }) as BandListProps['labels'];
    render(
      <DecisionTheme theme="cartographer">
        <BandList
          band={{
            id: 'inputs',
            label: 'Inputs',
            columns: Array.from({ length: 6 }, (_, index) => ({
              id: `c${index}`,
              name: `Column ${index}`,
              icon: null,
            })),
          }}
          marks={new Map()}
          badgeIdPrefix="band"
          labels={labels}
          mode={{ kind: 'read' }}
          onAddColumn={null}
        />
      </DecisionTheme>
    );
    await userEvent.click(document.querySelector<HTMLElement>('[data-band-more]') ?? document.body);
    const list = await screen.findByRole('dialog');
    expect(list.closest('[data-slot="decision-theme-overlays"]')).toHaveClass('cartographer');
  });
});
