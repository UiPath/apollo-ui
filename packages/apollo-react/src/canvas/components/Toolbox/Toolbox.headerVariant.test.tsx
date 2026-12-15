import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, userEvent } from '../../utils/testing';
import type { ListItem } from './ListView';
import { Toolbox } from './Toolbox';

// The chip's path tooltip needs the real Radix tooltip; the shared setup stubs it out.
vi.unmock('@uipath/apollo-wind/components/ui/tooltip');

const items: ListItem[] = [
  { id: 'task', name: 'Task', data: {} },
  {
    id: 'connectors',
    name: 'Connectors',
    data: {},
    children: [
      {
        id: 'salesforce',
        name: 'Salesforce',
        data: {},
        children: [{ id: 'record-created', name: 'Record created', data: {} }],
      },
    ],
  },
];

const renderToolbox = (props: Partial<React.ComponentProps<typeof Toolbox>> = {}) =>
  render(
    <Toolbox
      title="Add node"
      headerVariant="none"
      initialItems={items}
      onClose={vi.fn()}
      onItemSelect={vi.fn()}
      {...props}
    />
  );

const hover = (element: HTMLElement) => fireEvent.pointerMove(element, { pointerType: 'mouse' });

describe('Toolbox headerVariant="none"', () => {
  it('drops the title row, names the panel and focuses the search field', () => {
    renderToolbox();

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Add node' })).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toHaveFocus();
    expect(screen.queryByTestId('toolbox-search-back')).not.toBeInTheDocument();
    expect(screen.queryByTestId('toolbox-search-scope')).not.toBeInTheDocument();
  });

  it('shows the back button and category chip in the search field once drilled in', async () => {
    const user = userEvent.setup();
    renderToolbox();

    await user.click(screen.getByText('Connectors'));

    expect(screen.getByRole('button', { name: 'Back to Add node' })).toBeInTheDocument();
    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');
    expect(screen.getByRole('combobox')).toHaveAccessibleName('Search Connectors');

    await user.click(screen.getByText('Salesforce'));

    expect(screen.getByRole('button', { name: 'Back to Connectors' })).toBeInTheDocument();
    hover(screen.getByTestId('toolbox-search-scope'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Connectors › Salesforce');
  });

  it('goes back one level from the back button and keeps focus in the field', async () => {
    const user = userEvent.setup();
    renderToolbox();

    await user.click(screen.getByText('Connectors'));
    await user.click(screen.getByText('Salesforce'));
    await user.click(screen.getByRole('button', { name: 'Back to Connectors' }));

    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');
    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('lets Escape close an open back-button tooltip without going back', async () => {
    const user = userEvent.setup();
    renderToolbox();

    await user.click(screen.getByText('Connectors'));
    act(() => screen.getByRole('button', { name: 'Back to Add node' }).focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Back to Add node');

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');

    await user.keyboard('{Escape}');

    expect(screen.queryByTestId('toolbox-search-scope')).not.toBeInTheDocument();
  });

  it('goes back on Backspace in an empty field, but not while there is a query', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderToolbox();

    await user.click(screen.getByText('Connectors'));
    // Keys are ignored while the drill-in slide (150ms) plays.
    await act(() => vi.advanceTimersByTimeAsync(200));
    await user.type(screen.getByRole('combobox'), 'x');
    await user.keyboard('{Backspace}');

    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');

    await user.keyboard('{Backspace}');

    expect(screen.queryByTestId('toolbox-search-scope')).not.toBeInTheDocument();
    expect(screen.getByText('Task')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('shows the scope when opened already drilled in', () => {
    renderToolbox({ initialCategoryId: 'connectors' });

    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');
    expect(screen.getByRole('button', { name: 'Back to Add node' })).toBeInTheDocument();
  });

  it('keeps Backspace as plain editing with the title row', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderToolbox({ headerVariant: 'title' });

    await user.click(screen.getByText('Connectors'));
    await act(() => vi.advanceTimersByTimeAsync(200));
    await user.keyboard('{Backspace}');

    expect(screen.getByRole('heading', { name: 'Connectors' })).toBeInTheDocument();
    expect(screen.queryByTestId('toolbox-search-scope')).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe('Toolbox headerVariant="none" with a details view', () => {
  const withDetails: ListItem[] = [
    {
      id: 'connectors',
      name: 'Connectors',
      data: {},
      children: [
        {
          id: 'tavily',
          name: 'Tavily',
          data: {},
          renderDetails: (item) => <button type="button">Install {item.name}</button>,
        },
      ],
    },
  ];

  it('keeps the field, inactive, with Back and the item as its chip, and the list again on Back', async () => {
    const user = userEvent.setup();
    renderToolbox({ initialItems: withDetails });

    await user.click(screen.getByText('Connectors'));
    await user.click(screen.getByText('Tavily'));

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Tavily');
    expect(screen.getByRole('combobox')).toHaveAttribute('readonly');
    expect(screen.getByRole('group', { name: 'Tavily' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Install Tavily' })).toBeInTheDocument();

    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Back to Connectors' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Back to Connectors' }));

    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');
    expect(screen.getByRole('combobox')).not.toHaveAttribute('readonly');
    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('goes back from the details, or a control in them, on Escape or Backspace, as from a list', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderToolbox({ initialItems: withDetails });

    await user.click(screen.getByText('Connectors'));
    await user.click(screen.getByText('Tavily'));
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');

    await user.click(screen.getByText('Tavily'));
    await act(() => vi.advanceTimersByTimeAsync(200));
    await user.keyboard('{Backspace}');
    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');
    expect(screen.getByRole('combobox')).toHaveFocus();

    await act(() => vi.advanceTimersByTimeAsync(200));
    await user.click(screen.getByText('Tavily'));
    await act(() => vi.advanceTimersByTimeAsync(200));
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('button', { name: 'Install Tavily' })).toHaveFocus();
    await user.keyboard('{Backspace}');
    expect(screen.getByTestId('toolbox-search-scope')).toHaveTextContent('Connectors');
    vi.useRealTimers();
  });
});
