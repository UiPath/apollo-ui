import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { BAND_VISIBLE_COLUMNS, BandList, type BandListProps } from './BandList';
import type { Mark } from './marks';
import type { BandColumnView } from './sentenceTypes';

vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

const labels: BandListProps['labels'] = {
  markStatus: (tone, message) => (message ? `${tone}: ${message}` : tone),
  changeStatus: (change) => change,
  moreValues: (count) => `+${count} more`,
  searchInputs: (count) => `Search ${count} inputs`,
  searchOutputs: (count) => `Search ${count} outputs`,
  clearBandSearch: 'Clear search',
  moreWithErrors: (count) => `+${count} more, with errors`,
  noMatchingInputs: 'No matching inputs',
  noMatchingOutputs: 'No matching outputs',
  bandAddInput: 'Add input',
  bandAddOutput: 'Add output',
  searchSuggestedInputs: 'Search inputs',
  newInput: 'New input…',
};

const columnsOf = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `c${index}`,
    name: `Column ${index}`,
    icon: null,
  }));

const renderBand = (
  count: number,
  marks: ReadonlyMap<string, Mark> = new Map(),
  id = 'inputs',
  onAddColumn: BandListProps['onAddColumn'] = null,
  inputSuggestions?: BandListProps['inputSuggestions']
) =>
  render(
    <BandList
      band={{ id, label: 'Inputs', columns: columnsOf(count) }}
      marks={marks}
      badgeIdPrefix="band"
      labels={labels}
      mode={{ kind: 'read' }}
      onAddColumn={onAddColumn}
      inputSuggestions={inputSuggestions}
    />
  );

describe('BandList', () => {
  it('describes a hidden column with a spaced id by its mark in the +N more list', async () => {
    const user = userEvent.setup();
    const columns = [...columnsOf(3), { id: 'Customer Age', name: 'Customer Age', icon: null }];
    render(
      <BandList
        band={{ id: 'inputs', label: 'Inputs', columns }}
        marks={new Map([['Customer Age', { tone: 'error', glyph: true, title: 'No type' }]])}
        badgeIdPrefix="band"
        labels={labels}
        mode={{ kind: 'read' }}
        onAddColumn={null}
      />
    );
    await user.click(screen.getByRole('button', { name: /\+1 more/ }));
    const pill = within(screen.getByRole('dialog', { name: 'Inputs' })).getByText('Customer Age');
    const described = pill.closest('[aria-describedby]');
    expect(described?.getAttribute('aria-describedby')).not.toMatch(/Customer Age/);
    expect(described).toHaveAccessibleDescription(/No type/);
  });

  it("shows a hidden column's mark message on hover in the +N more list", async () => {
    const user = userEvent.setup();
    renderBand(4, new Map([['c3', { tone: 'error', glyph: true, title: 'No type' }]]));
    await user.click(screen.getByRole('button', { name: /\+1 more/ }));
    const dialog = within(screen.getByRole('dialog', { name: 'Inputs' }));
    const pill = dialog.getByText('Column 3').closest<HTMLElement>('[data-mark-title]');
    if (!pill) throw new Error('no marked pill');
    fireEvent.pointerOver(pill);
    expect(screen.getByTestId('band-more-mark-tooltip')).toHaveTextContent('No type');
  });

  it("anchors a hidden column's mark tooltip on its pill, outside the transformed list", async () => {
    const user = userEvent.setup();
    renderBand(4, new Map([['c3', { tone: 'error', glyph: true, title: 'No type' }]]));
    await user.click(screen.getByRole('button', { name: /\+1 more/ }));
    const dialog = screen.getByRole('dialog', { name: 'Inputs' });
    const pill = within(dialog).getByText('Column 3').closest<HTMLElement>('[data-mark-title]');
    if (!pill) throw new Error('no marked pill');
    vi.spyOn(pill, 'getBoundingClientRect').mockReturnValue(new DOMRect(120, 300, 80, 24));
    fireEvent.pointerOver(pill);
    const anchor = document.querySelector<HTMLElement>(
      '[data-state] > span[aria-hidden].fixed, span[aria-hidden].fixed'
    );
    expect(anchor).not.toBeNull();
    expect(dialog.contains(anchor)).toBe(false);
    expect(anchor?.style.top).toBe('300px');
    expect(anchor?.style.left).toBe('120px');
  });

  it('fits the +N more list to the height the viewport leaves, scrolling its columns', async () => {
    const user = userEvent.setup();
    renderBand(30);
    await user.click(screen.getByRole('button', { name: /\+27 more/ }));
    const dialog = screen.getByRole('dialog', { name: 'Inputs' });
    expect(dialog).toHaveClass(
      'flex',
      'flex-col',
      'max-h-[var(--radix-popover-content-available-height)]'
    );
    expect(within(dialog).getByRole('list', { name: 'Inputs' })).toHaveClass(
      'min-h-0',
      'overflow-y-auto'
    );
  });

  it('shows every column and no overflow link when they fit', () => {
    renderBand(BAND_VISIBLE_COLUMNS);

    expect(screen.getAllByRole('listitem')).toHaveLength(BAND_VISIBLE_COLUMNS);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('folds the rest into "+N more", dotted only when a hidden column has an error', () => {
    const { unmount } = renderBand(16, new Map([['c0', { tone: 'error' }]]));
    const more = screen.getByRole('button', { name: '+13 more' });
    expect(more).toHaveAttribute('data-error', 'false');
    unmount();

    renderBand(16, new Map([['c15', { tone: 'error' }]]));
    expect(screen.getByRole('button', { name: '+13 more, with errors' })).toHaveAttribute(
      'data-error',
      'true'
    );
  });

  it.each([
    ['inputs', 'Search 16 inputs'],
    ['outputs', 'Search 16 outputs'],
  ])('opens a searchable list of every %s column', async (id, placeholder) => {
    const user = userEvent.setup();
    renderBand(16, new Map(), id);

    await user.click(screen.getByRole('button', { name: '+13 more' }));
    expect(screen.getByRole('dialog', { name: 'Inputs' })).toBeInTheDocument();
    const search = screen.getByRole('searchbox', { name: placeholder });
    const list = screen.getAllByRole('list', { name: 'Inputs' })[1];
    if (!list) throw new Error('search list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(16);

    await user.type(search, 'column 1');
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual([
      'Column 1',
      'Column 10',
      'Column 11',
      'Column 12',
      'Column 13',
      'Column 14',
      'Column 15',
    ]);
  });

  it.each([
    ['inputs', 'No matching inputs'],
    ['outputs', 'No matching outputs'],
  ])('says when no %s column matches the search', async (id, message) => {
    const user = userEvent.setup();
    renderBand(16, new Map(), id);

    await user.click(screen.getByRole('button', { name: '+13 more' }));
    await user.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByRole('status')).toHaveTextContent(message);
    expect(screen.getAllByRole('list', { name: 'Inputs' })).toHaveLength(1);
  });

  it.each([
    ['inputs', 'Add input', 'input'],
    ['outputs', 'Add output', 'output'],
  ] as const)('ends the %s band with a + that adds a column of its kind', async (id, name, kind) => {
    const onAddColumn = vi.fn();
    renderBand(2, new Map(), id, onAddColumn);

    const items = screen.getAllByRole('listitem');
    await userEvent.click(
      within(items[items.length - 1] as HTMLElement).getByRole('button', { name })
    );
    expect(onAddColumn).toHaveBeenCalledWith(kind);
  });

  describe('input suggestions', () => {
    const items = [
      {
        id: 'member',
        label: 'Member',
        children: [{ id: 'member.age', label: 'Member.age', value: 'Member.age' }],
      },
      { id: 'income', label: 'Income', value: 'Income' },
    ];
    const addInput = () => screen.getByRole('button', { name: 'Add input' });

    it('opens a searchable list from the Inputs +, and a pick calls onPick with the item', async () => {
      const user = userEvent.setup();
      const onAddColumn = vi.fn();
      const onPick = vi.fn();
      renderBand(2, new Map(), 'inputs', onAddColumn, { items, onPick });

      await user.click(addInput());
      expect(onAddColumn).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Add input: Income' })).toBeInTheDocument();
      await user.type(screen.getByPlaceholderText('Search inputs'), 'inc');
      await user.click(screen.getByText('Income'));
      expect(onPick.mock.calls).toEqual([[items[1]]]);
      expect(screen.queryByPlaceholderText('Search inputs')).toBeNull();
    });

    it('says when nothing matches the search', async () => {
      const user = userEvent.setup();
      renderBand(2, new Map(), 'inputs', vi.fn(), { items, onPick: vi.fn() });

      await user.click(addInput());
      await user.type(screen.getByPlaceholderText('Search inputs'), 'zzz');
      expect(screen.getByText('No matching inputs')).toBeInTheDocument();
    });

    it('adds an empty input from New input…, and closes the list', async () => {
      const user = userEvent.setup();
      const onAddColumn = vi.fn();
      const onPick = vi.fn();
      renderBand(2, new Map(), 'inputs', onAddColumn, { items, onPick });

      await user.click(addInput());
      await user.click(screen.getByRole('option', { name: 'New input…' }));
      expect(onAddColumn.mock.calls).toEqual([['input']]);
      expect(onPick).not.toHaveBeenCalled();
      expect(screen.queryByPlaceholderText('Search inputs')).toBeNull();
    });

    it('reaches New input… with the arrow keys after the suggestions', async () => {
      const user = userEvent.setup();
      const onAddColumn = vi.fn();
      renderBand(2, new Map(), 'inputs', onAddColumn, { items, onPick: vi.fn() });

      await user.click(addInput());
      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');
      expect(onAddColumn.mock.calls).toEqual([['input']]);
    });

    it('adds an empty input from the + when the host suggests nothing', async () => {
      const user = userEvent.setup();
      const onAddColumn = vi.fn();
      renderBand(2, new Map(), 'inputs', onAddColumn, { items: [], onPick: vi.fn() });

      await user.click(addInput());
      expect(onAddColumn.mock.calls).toEqual([['input']]);
      expect(screen.queryByPlaceholderText('Search inputs')).toBeNull();
      expect(screen.queryByText('No matching inputs')).toBeNull();
    });

    it('stays closed when the + comes back after the list was open', async () => {
      const user = userEvent.setup();
      const suggestions = { items, onPick: vi.fn() };
      const band = (onAddColumn: BandListProps['onAddColumn']) => (
        <BandList
          band={{ id: 'inputs', label: 'Inputs', columns: columnsOf(2) }}
          marks={new Map()}
          badgeIdPrefix="band"
          labels={labels}
          mode={{ kind: 'read' }}
          onAddColumn={onAddColumn}
          inputSuggestions={suggestions}
        />
      );
      const { rerender } = render(band(vi.fn()));

      await user.click(addInput());
      expect(screen.getByPlaceholderText('Search inputs')).toBeInTheDocument();
      rerender(band(null));
      rerender(band(vi.fn()));
      expect(screen.queryByPlaceholderText('Search inputs')).toBeNull();
    });

    it('closes on Escape and returns focus to the +', async () => {
      const user = userEvent.setup();
      renderBand(2, new Map(), 'inputs', vi.fn(), { items, onPick: vi.fn() });

      await user.click(addInput());
      await user.keyboard('{Escape}');
      expect(screen.queryByPlaceholderText('Search inputs')).toBeNull();
      expect(document.activeElement).toBe(addInput());
    });

    it('leaves the Outputs + as it is', async () => {
      const onAddColumn = vi.fn();
      renderBand(2, new Map(), 'outputs', onAddColumn, { items, onPick: vi.fn() });

      await userEvent.click(screen.getByRole('button', { name: 'Add output' }));
      expect(onAddColumn).toHaveBeenCalledWith('output');
      expect(screen.queryByPlaceholderText('Search inputs')).toBeNull();
    });
  });
});

describe('BandList fitting', () => {
  const observers: { callback: ResizeObserverCallback; disconnect: () => void }[] = [];
  let row = 400;
  const glyph = 20;

  beforeEach(() => {
    observers.length = 0;
    row = 400;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        callback: ResizeObserverCallback;
        disconnect = vi.fn();
        constructor(callback: ResizeObserverCallback) {
          this.callback = callback;
          observers.push(this);
        }
        observe() {}
      }
    );
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      return this.matches('ul[aria-label]') ? row : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      const label = this.querySelector('[data-measure-label]')?.getAttribute('data-measure-label');
      const text = label?.length ?? 0;
      if (this.matches('[data-band-measure-chip]')) {
        return text * 10 + (this.querySelector('[data-measure-icon]') ? glyph : 0);
      }
      return this.matches('[data-more-for]') ? text * 8 : 0;
    });
    const computed = window.getComputedStyle;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) =>
      element.matches('ul[aria-label]')
        ? new Proxy(computed(element), {
            get: (style, property) => {
              if (property === 'columnGap') return '6px';
              const value = Reflect.get(style, property, style);
              return typeof value === 'function' ? value.bind(style) : value;
            },
          })
        : computed(element)
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const resize = () =>
    act(() => {
      for (const { callback } of observers) callback([], {} as ResizeObserver);
    });

  const bandOf = (columns: BandColumnView[]) => (
    <BandList
      band={{ id: 'inputs', label: 'Inputs', columns }}
      marks={new Map()}
      badgeIdPrefix="band"
      labels={labels}
      mode={{ kind: 'read' }}
      onAddColumn={null}
    />
  );

  const named = (...names: string[]): BandColumnView[] =>
    names.map((name, index) => ({ id: `c${index}`, name, icon: null }));

  const shownChips = () =>
    screen
      .getAllByRole('list', { name: 'Inputs' })[0]
      ?.querySelectorAll(':scope > li[data-column-id]') ?? [];

  const moreLink = () =>
    within(screen.getByRole('list', { name: 'Inputs' })).queryByRole('button', { name: /more/ });

  it('fits four 80px chips and the "+6 more" link it measures for them in 400px', () => {
    render(bandOf(named(...Array.from({ length: 10 }, () => 'x'.repeat(8)))));
    expect(shownChips()).toHaveLength(4);
    expect(moreLink()).toHaveTextContent('+6 more');
  });

  it('shows every chip with no link when they fit exactly', () => {
    row = 5 * 80 + 4 * 6;
    render(bandOf(named(...Array.from({ length: 5 }, () => 'x'.repeat(8)))));
    expect(shownChips()).toHaveLength(5);
    expect(moreLink()).toBeNull();
  });

  it('refits when the columns gain a glyph', () => {
    row = 140;
    const plain = named('aaaa', 'bbbb', 'cccc');
    const { rerender } = render(bandOf(plain));
    expect(shownChips()).toHaveLength(3);
    rerender(bandOf(plain.map((column) => ({ ...column, icon: <svg /> }))));
    resize();
    expect(shownChips()).toHaveLength(1);
  });

  it('refits when a column is renamed longer or shorter under the same id', () => {
    row = 140;
    const { rerender } = render(bandOf(named('aaaa', 'bbbb', 'cccc')));
    expect(shownChips()).toHaveLength(3);
    rerender(bandOf(named('a'.repeat(10), 'bbbb', 'cccc')));
    resize();
    expect(shownChips()).toHaveLength(1);
    rerender(bandOf(named('aaaa', 'bbbb', 'cccc')));
    resize();
    expect(shownChips()).toHaveLength(3);
  });

  it('fits once a diff band returns to reading', () => {
    const columns = named(...Array.from({ length: 10 }, () => 'x'.repeat(8)));
    const band = (mode: BandListProps['mode']) => (
      <BandList
        band={{ id: 'inputs', label: 'Inputs', columns }}
        marks={new Map()}
        badgeIdPrefix="band"
        labels={labels}
        mode={mode}
        onAddColumn={null}
      />
    );
    const { rerender } = render(band({ kind: 'diff', changes: new Map() }));
    rerender(band({ kind: 'read' }));
    resize();
    expect(shownChips()).toHaveLength(4);
  });

  it('adds no text of its own for the chips and links it measures', () => {
    render(bandOf(named('Age', 'Income')));
    expect(screen.getAllByText('Age')).toHaveLength(1);
    expect(screen.queryAllByText(/more/)).toEqual([]);
  });

  it('refits after a reorder with no resize', () => {
    row = 300;
    const wide = { id: 'w', name: 'w'.repeat(20), icon: null };
    const [a, b] = named('x'.repeat(8), 'y'.repeat(8));
    if (!a || !b) throw new Error('columns');
    const { rerender } = render(bandOf([wide, a, b]));
    expect(shownChips()).toHaveLength(1);
    rerender(bandOf([a, b, wide]));
    expect(shownChips()).toHaveLength(2);
  });

  it('renders no copy of a host icon in its measure row', () => {
    render(bandOf([{ id: 'c0', name: 'Age', icon: <svg data-testid="ico" /> }]));
    expect(screen.getAllByTestId('ico')).toHaveLength(1);
  });

  it.each([
    54, 30,
  ])('keeps one row at %ipx, the chip and "+N more" truncating and "+" in the row', (width) => {
    row = width;
    render(
      <BandList
        band={{ id: 'inputs', label: 'Inputs', columns: named('x'.repeat(8), 'y'.repeat(8)) }}
        marks={new Map()}
        badgeIdPrefix="band"
        labels={labels}
        mode={{ kind: 'read' }}
        onAddColumn={vi.fn()}
      />
    );
    const list = screen.getByRole('list', { name: 'Inputs' });
    expect(list).toHaveClass('flex-nowrap');
    expect(list).not.toHaveClass('flex-wrap');
    const [chip] = shownChips();
    expect(chip).toHaveClass('min-w-0');
    expect(list.className).toContain('[&>li[data-column-id]]:shrink');
    expect(chip?.querySelector('[title]')).toHaveClass('min-w-0', 'truncate');
    const more = within(list).getByRole('button', { name: '+1 more' });
    expect(more.closest('li')).toHaveClass('min-w-0', 'shrink');
    expect(more.querySelector('span')).toHaveClass('min-w-0', 'truncate');
    expect(
      within(list).getByRole('button', { name: 'Add input' }).closest('li')?.parentElement
    ).toBe(list);
  });

  it('keeps a focused chip in the row when the row narrows past it', () => {
    const band = (
      <BandList
        band={{
          id: 'inputs',
          label: 'Inputs',
          columns: named(...Array.from({ length: 6 }, () => 'x'.repeat(8))),
        }}
        marks={new Map()}
        badgeIdPrefix="band"
        labels={labels}
        mode={{ kind: 'edit', onToggle: vi.fn(), openColumnId: null, editorId: 'editor' }}
        onAddColumn={null}
      />
    );
    const { rerender } = render(band);
    expect(shownChips()).toHaveLength(4);
    const fourth = shownChips()[3]?.querySelector('button');
    if (!fourth) throw new Error('no fourth chip');
    act(() => fourth.focus());
    row = 200;
    resize();
    rerender(band);
    expect(fourth.isConnected).toBe(true);
    expect(document.activeElement).toBe(fourth);
    expect([...shownChips()].map((chip) => chip.getAttribute('data-column-id'))).toEqual([
      'c0',
      'c3',
    ]);
  });

  it('holds the fitted count while +N more is open, then refits with focus on the add button', async () => {
    const user = userEvent.setup();
    render(
      <BandList
        band={{
          id: 'inputs',
          label: 'Inputs',
          columns: named(...Array.from({ length: 10 }, () => 'x'.repeat(8))),
        }}
        marks={new Map()}
        badgeIdPrefix="band"
        labels={labels}
        mode={{ kind: 'read' }}
        onAddColumn={vi.fn()}
      />
    );
    await user.click(screen.getByRole('button', { name: '+6 more' }));
    const search = screen.getByLabelText('Search 10 inputs');
    await user.type(search, 'x');
    row = 2000;
    resize();
    expect(shownChips()).toHaveLength(4);
    expect(screen.getByLabelText('Search 10 inputs')).toHaveValue('x');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(shownChips()).toHaveLength(10);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add input' }));
  });

  it('moves focus to the last chip when +N more closes in a read-only band that now fits', async () => {
    const user = userEvent.setup();
    render(bandOf(named(...Array.from({ length: 10 }, () => 'x'.repeat(8)))));
    await user.click(screen.getByRole('button', { name: '+6 more' }));
    row = 2000;
    resize();
    await user.keyboard('{Escape}');
    const chips = shownChips();
    expect(chips).toHaveLength(10);
    expect(document.activeElement).toBe(chips[9]);
  });

  it('sizes a non-SVG icon in the same fixed slot as its measured copy', () => {
    render(bandOf([{ id: 'c0', name: 'Age', icon: <span>#</span> }]));
    const shown = shownChips()[0]?.querySelector('[data-icon-slot]');
    const measured = document.querySelector('[data-measure-icon]');
    expect(shown?.className).toBe(measured?.className);
    expect(shown).toHaveClass('size-[18px]');
  });

  it('drops the hold when a diff closes +N more, refitting once it reads again', async () => {
    const columns = named(...Array.from({ length: 10 }, () => 'x'.repeat(8)));
    const band = (mode: BandListProps['mode']) => (
      <BandList
        band={{ id: 'inputs', label: 'Inputs', columns }}
        marks={new Map()}
        badgeIdPrefix="band"
        labels={labels}
        mode={mode}
        onAddColumn={null}
      />
    );
    const { rerender } = render(band({ kind: 'read' }));
    await userEvent.setup().click(screen.getByRole('button', { name: '+6 more' }));
    rerender(band({ kind: 'diff', changes: new Map() }));
    rerender(band({ kind: 'read' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    row = 2000;
    resize();
    expect(shownChips()).toHaveLength(10);
  });

  it('clears the +N more search when a diff closes the list, so it opens unfiltered again', async () => {
    const user = userEvent.setup();
    const columns = named(...Array.from({ length: 10 }, () => 'x'.repeat(8)));
    const band = (mode: BandListProps['mode']) => (
      <BandList
        band={{ id: 'inputs', label: 'Inputs', columns }}
        marks={new Map()}
        badgeIdPrefix="band"
        labels={labels}
        mode={mode}
        onAddColumn={null}
      />
    );
    const { rerender } = render(band({ kind: 'read' }));
    await user.click(screen.getByRole('button', { name: '+6 more' }));
    await user.type(screen.getByRole('searchbox'), 'zzz');
    rerender(band({ kind: 'diff', changes: new Map() }));
    rerender(band({ kind: 'read' }));
    await user.click(screen.getByRole('button', { name: '+6 more' }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('leaves focus on the control Tab moves to when +N more closes with every chip fitting', async () => {
    const user = userEvent.setup();
    render(
      <>
        {bandOf(named(...Array.from({ length: 10 }, () => 'x'.repeat(8))))}
        <button type="button">Outside</button>
      </>
    );
    await user.click(screen.getByRole('button', { name: '+6 more' }));
    row = 2000;
    resize();
    const outside = screen.getByRole('button', { name: 'Outside' });
    act(() => outside.focus());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(outside);
  });

  it('leaves focus on the control a click outside +N more lands on with every chip fitting', async () => {
    const user = userEvent.setup();
    render(
      <>
        {bandOf(named(...Array.from({ length: 10 }, () => 'x'.repeat(8))))}
        <button type="button">After</button>
      </>
    );
    await user.click(screen.getByRole('button', { name: '+6 more' }));
    row = 2000;
    resize();
    const after = screen.getByRole('button', { name: 'After' });
    await user.click(after);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(after);
  });

  it('keeps a focused, closed +N more mounted while the row widens, then refits on blur', () => {
    render(bandOf(named(...Array.from({ length: 10 }, () => 'x'.repeat(8)))));
    const trigger = screen.getByRole('button', { name: '+6 more' });
    act(() => trigger.focus());
    row = 2000;
    resize();
    expect(trigger.isConnected).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect(shownChips()).toHaveLength(4);
    act(() => trigger.blur());
    expect(shownChips()).toHaveLength(10);
  });

  it('stops observing once the band unmounts', () => {
    const { unmount } = render(bandOf(named('aaaa', 'bbbb')));
    unmount();
    expect(observers.map(({ disconnect }) => vi.mocked(disconnect).mock.calls.length)).toEqual([1]);
  });

  it('falls back to the first columns while the row has no width', () => {
    row = 0;
    render(bandOf(named(...Array.from({ length: 10 }, () => 'x'.repeat(8)))));
    expect(shownChips()).toHaveLength(BAND_VISIBLE_COLUMNS);
    expect(moreLink()).toHaveTextContent('+7 more');
  });

  it('truncates a long column name in its chip instead of overflowing the row', () => {
    render(
      <BandList
        band={{
          id: 'inputs',
          label: 'Inputs',
          columns: [{ id: 'long', name: 'A'.repeat(200), icon: null }],
        }}
        marks={new Map()}
        badgeIdPrefix="band"
        labels={labels}
        mode={{ kind: 'read' }}
        onAddColumn={null}
      />
    );
    const chip = screen.getByRole('listitem');
    expect(chip).toHaveClass('min-w-0');
    expect(chip.parentElement?.className).toContain('[&>li[data-column-id]]:shrink');
    const name = within(chip).getByTitle('A'.repeat(200));
    expect(name).toHaveClass('min-w-0', 'truncate');
  });
});

describe('BandList in a diff', () => {
  it('wraps every column of a diff band instead of overflowing the row', () => {
    render(
      <BandList
        band={{ id: 'inputs', label: 'Inputs', columns: columnsOf(20) }}
        marks={new Map()}
        badgeIdPrefix="band"
        labels={labels}
        mode={{ kind: 'diff', changes: new Map() }}
        onAddColumn={null}
      />
    );
    const list = screen.getByRole('list', { name: 'Inputs' });
    expect(list.querySelectorAll(':scope > li[data-column-id]')).toHaveLength(20);
    expect(list).toHaveAttribute('data-diff', 'true');
    expect(list.className).toContain('data-[diff=true]:flex-wrap');
  });
});

describe('BandList +N more list', () => {
  it('keeps the chips of the +N more list at their full size', async () => {
    renderBand(5);
    await userEvent.setup().click(screen.getByRole('button', { name: '+2 more' }));
    const list = within(screen.getByRole('dialog', { name: 'Inputs' })).getByRole('list');
    const [chip] = within(list).getAllByRole('listitem');
    expect(chip).toHaveClass('shrink-0', 'h-6');
    expect(list.className).not.toContain(':shrink');
  });
});
