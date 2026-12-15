import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { JsonTreeToolbar } from './JsonTreeToolbar';

function Toolbar() {
  const [query, setQuery] = useState('');
  return <JsonTreeToolbar query={query} onQueryChange={setQuery} />;
}

describe('JsonTreeToolbar', () => {
  it('closes the search on Escape without letting it reach the host', async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn();
    render(
      // A host that listens for Escape, like the canvas's deselect shortcut.
      // biome-ignore lint/a11y/noStaticElementInteractions: listens for keys that escape the toolbar.
      <div onKeyDown={onKeyDown}>
        <Toolbar />
      </div>
    );

    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));
    const search = screen.getByRole('textbox');
    await user.type(search, 'abc');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(onKeyDown).not.toHaveBeenCalledWith(expect.objectContaining({ key: 'Escape' }));
    // Other keys still reach the host.
    expect(onKeyDown).toHaveBeenCalledWith(expect.objectContaining({ key: 'a' }));
  });

  it('collapses the leading slot while search is open, so the field gets the room', async () => {
    const user = userEvent.setup();
    function WithTabs() {
      const [query, setQuery] = useState('');
      return <JsonTreeToolbar query={query} onQueryChange={setQuery} leading={<span>Tabs</span>} />;
    }
    render(<WithTabs />);

    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));
    expect(screen.getByText('Tabs').parentElement).toHaveAttribute('aria-hidden', 'true');

    await user.keyboard('{Escape}');
    expect(screen.getByText('Tabs').parentElement).not.toHaveAttribute('aria-hidden', 'true');
  });

  it.each(['ltr', 'rtl'])('gives search the leading width in %s layout', async (direction) => {
    const user = userEvent.setup();
    render(<JsonTreeToolbar query="" onQueryChange={() => {}} leading={<span>Tabs</span>} />);
    const leading = screen.getByText('Tabs').parentElement!;
    const controls = leading.nextElementSibling as HTMLElement;
    leading.style.direction = direction;
    // A 100px leading slot and a 6px gap before the controls, from either side.
    const leadingLeft = direction === 'rtl' ? 180 : 0;
    const controlsLeft = direction === 'rtl' ? 0 : 106;
    vi.spyOn(leading, 'getBoundingClientRect').mockReturnValue({
      left: leadingLeft,
      right: leadingLeft + 100,
      width: 100,
    } as DOMRect);
    vi.spyOn(controls, 'getBoundingClientRect').mockReturnValue({
      left: controlsLeft,
      right: controlsLeft + 174,
      width: 174,
    } as DOMRect);

    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));
    expect(leading.style.marginInlineEnd).toBe('-106px');
  });

  it('renders a function leading at full width until the row overflows', () => {
    const leading = vi.fn(({ compact }: { compact: boolean }) => (
      <span>{compact ? 'Dropdown' : 'Tabs'}</span>
    ));
    render(<JsonTreeToolbar query="" onQueryChange={() => {}} leading={leading} />);
    expect(screen.getByText('Tabs')).toBeInTheDocument();
    expect(leading).toHaveBeenCalledWith({ compact: false });
  });

  it('stays compact until the row is as wide as the full leading needs', () => {
    const leading = vi.fn(({ compact }: { compact: boolean }) => (
      <span>{compact ? 'Dropdown' : 'Tabs'}</span>
    ));
    // A new element each time, so React re-renders and re-measures.
    const toolbar = () => <JsonTreeToolbar query="" onQueryChange={() => {}} leading={leading} />;
    const { rerender } = render(toolbar());
    // jsdom has no layout: stub the row as needing 260px.
    const row = screen.getByText('Tabs').parentElement!.parentElement!;
    let width = 200;
    Object.defineProperty(row, 'clientWidth', { get: () => width });
    Object.defineProperty(row, 'scrollWidth', { get: () => Math.max(width, 260) });

    rerender(toolbar());
    expect(screen.getByText('Dropdown')).toBeInTheDocument();

    leading.mockClear();
    width = 230;
    rerender(toolbar());
    expect(leading).not.toHaveBeenCalledWith({ compact: false });

    width = 260;
    rerender(toolbar());
    expect(screen.getByText('Tabs')).toBeInTheDocument();
  });

  it('closes the search when the controls hide, bringing the leading slot back', async () => {
    const user = userEvent.setup();
    const onQueryChange = vi.fn();
    const toolbar = (controlsHidden: boolean) => (
      <JsonTreeToolbar
        query="abc"
        onQueryChange={onQueryChange}
        leading={<span>Tabs</span>}
        controlsHidden={controlsHidden}
      />
    );
    const { rerender } = render(toolbar(false));
    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));

    rerender(toolbar(true));
    expect(screen.getByText('Tabs').parentElement).not.toHaveAttribute('aria-hidden');
    expect(onQueryChange).toHaveBeenLastCalledWith('');

    rerender(toolbar(false));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('button', { name: 'Search fields and values' })).toBeInTheDocument();
  });

  it('keeps the trailing slot after the controls, and when they are hidden', () => {
    const { rerender } = render(
      <JsonTreeToolbar
        query=""
        onQueryChange={() => {}}
        onToggleAll={() => {}}
        trailing={<span>Live</span>}
      />
    );
    const trailing = screen.getByText('Live').parentElement!;
    const toolbar = trailing.parentElement!;
    expect(toolbar.lastElementChild).toBe(trailing);
    expect(screen.getByRole('button', { name: 'Collapse all' })).toBeInTheDocument();

    rerender(
      <JsonTreeToolbar
        query=""
        onQueryChange={() => {}}
        controlsHidden
        trailing={<span>Live</span>}
      />
    );
    const hiddenTrailing = screen.getByText('Live').parentElement!;
    expect(hiddenTrailing.parentElement!.lastElementChild).toBe(hiddenTrailing);
    expect(screen.queryByRole('button', { name: 'Search fields and values' })).toBeNull();
  });

  it('keeps the filter tooltip closed while its menu is open and as focus returns', async () => {
    const user = userEvent.setup();
    render(
      <JsonTreeToolbar
        query=""
        onQueryChange={() => {}}
        filters={[{ id: 'strings', label: 'Strings', predicate: () => true }]}
        onFilterChange={() => {}}
      />
    );
    const trigger = screen.getByRole('button', { name: 'Filter' });

    act(() => trigger.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Filter');

    await user.keyboard('{Enter}');
    expect(await screen.findByRole('menu')).toBeInTheDocument();
    expect(screen.queryByRole('tooltip')).toBeNull();

    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(screen.queryByRole('tooltip')).toBeNull();

    // Leaving the trigger lets the tooltip show again.
    act(() => trigger.blur());
    act(() => trigger.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Filter');
  });

  it('puts focus back on the search button when the search closes', async () => {
    const user = userEvent.setup();
    render(<Toolbar />);

    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Search fields and values' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByRole('button', { name: 'Search fields and values' })).toHaveFocus();
  });

  it('hands ArrowDown in the search field to the host', async () => {
    const user = userEvent.setup();
    const onSearchArrowDown = vi.fn();
    render(
      <JsonTreeToolbar query="" onQueryChange={() => {}} onSearchArrowDown={onSearchArrowDown} />
    );

    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));
    await user.keyboard('{ArrowDown}');
    expect(onSearchArrowDown).toHaveBeenCalledTimes(1);
  });

  const LABEL_FILTERS = [{ id: 'strings', label: 'Strings', predicate: () => true }];
  function Filtered(props: { showFilterLabel?: boolean; active?: boolean }) {
    const [query, setQuery] = useState('');
    return (
      <JsonTreeToolbar
        query={query}
        onQueryChange={setQuery}
        filters={LABEL_FILTERS}
        activeFilterId={props.active ? 'strings' : null}
        onFilterChange={() => {}}
        showFilterLabel={props.showFilterLabel}
      />
    );
  }

  it('names only a selected filter in the trigger, truncating it as the controls narrow', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Filtered />);
    // With no filter selected the icon stands alone.
    expect(screen.getByText('Filter')).toHaveClass('hidden');
    rerender(<Filtered active />);
    expect(screen.getByRole('button', { name: 'Filter: Strings' })).toHaveTextContent('Strings');
    expect(screen.getByText('Strings')).toHaveClass('truncate');
    expect(screen.getByText('Strings')).not.toHaveClass('hidden');

    // Beside an open search it gives way.
    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));
    expect(screen.getByText('Strings')).toHaveClass('hidden');
  });

  it('always or never names the filter when showFilterLabel says so', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Filtered active showFilterLabel />);
    await user.click(screen.getByRole('button', { name: 'Search fields and values' }));
    const text = screen.getByText('Strings');
    expect(text).not.toHaveClass('hidden');

    rerender(<Filtered active showFilterLabel={false} />);
    await user.keyboard('{Escape}');
    expect(screen.getByText('Strings')).toHaveClass('hidden');
  });
});
