import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, type UserEvent, userEvent } from '../../utils/testing';
import type { ListItem } from './ListView';
import { Toolbox } from './Toolbox';
import { TOOLBOX_NAV_ITEM_PROPS } from './ToolboxParts';

vi.mock('@uipath/apollo-wind/components/ui/tooltip', () => ({
  Tooltip: ({ children, open }: PropsWithChildren<{ open?: boolean }>) => (
    <div data-testid="tooltip" data-open={String(!!open)}>
      {children}
    </div>
  ),
  TooltipContent: () => null,
  TooltipPortal: ({ children }: PropsWithChildren) => <>{children}</>,
  TooltipProvider: ({ children }: PropsWithChildren) => <>{children}</>,
  TooltipTrigger: ({ children }: PropsWithChildren) => <>{children}</>,
}));

describe('Toolbox', () => {
  const mockItems: ListItem[] = [
    {
      id: 'item-1',
      name: 'Item 1',
      data: { value: 'data-1' },
      icon: { name: 'star' },
    },
    {
      id: 'item-2',
      name: 'Item 2',
      data: { value: 'data-2' },
      icon: { name: 'favorite' },
      children: [
        {
          id: 'child-1',
          name: 'Child 1',
          data: { value: 'child-data-1' },
          icon: { name: 'child_care' },
        },
      ],
    },
  ];

  const defaultProps = {
    title: 'Test Toolbox',
    initialItems: mockItems,
    onClose: vi.fn(),
    onItemSelect: vi.fn(),
  };

  describe('Rendering', () => {
    it('should render title correctly', () => {
      render(<Toolbox {...defaultProps} />);

      expect(screen.getByText('Test Toolbox')).toBeInTheDocument();
    });

    it('exposes the title and the drilled-in category as a heading', async () => {
      const user = userEvent.setup();
      const { unmount } = render(<Toolbox {...defaultProps} />);

      expect(screen.getByRole('heading', { level: 2, name: 'Test Toolbox' })).toBeInTheDocument();
      await user.click(screen.getByText('Item 2'));
      expect(screen.getByRole('heading', { level: 2, name: 'Item 2' })).toBeInTheDocument();
      unmount();

      render(<Toolbox {...defaultProps} titleHeadingLevel={3} />);
      expect(screen.getByRole('heading', { level: 3, name: 'Test Toolbox' })).toBeInTheDocument();
    });

    it('should render search box', () => {
      render(<Toolbox {...defaultProps} />);

      expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
    });

    it('should render a custom search placeholder when provided', () => {
      render(<Toolbox {...defaultProps} searchPlaceholder="Search nodes" />);

      expect(screen.getByPlaceholderText('Search nodes')).toBeInTheDocument();
      expect(screen.queryByPlaceholderText('Search')).not.toBeInTheDocument();
    });

    it('scopes the search field to the drilled-in category', async () => {
      const user = userEvent.setup();
      render(<Toolbox {...defaultProps} searchPlaceholder="Search all nodes" />);
      const searchInput = screen.getByRole('combobox');

      expect(searchInput).toHaveAttribute('placeholder', 'Search all nodes');
      expect(searchInput).not.toHaveAttribute('aria-label');

      await user.click(screen.getByText('Item 2'));

      expect(searchInput).toHaveAttribute('placeholder', 'Search');
      expect(searchInput).toHaveAccessibleName('Search Item 2');

      await user.keyboard('{Escape}');

      expect(searchInput).toHaveAttribute('placeholder', 'Search all nodes');
    });

    it('should render all items in ListView', () => {
      render(<Toolbox {...defaultProps} />);

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
    });

    it('should pass loading state to ListView', () => {
      render(<Toolbox {...defaultProps} loading={true} />);

      // ListView items should be disabled when loading
      const items = screen.getAllByRole('option');

      for (const item of items) {
        expect(item).toBeDisabled();
      }
    });
  });

  describe('maxHeight', () => {
    it('caps the toolbox to the given height', () => {
      render(<Toolbox {...defaultProps} maxHeight={200} />);

      const column = screen.getByTestId('toolbox-container').firstElementChild as HTMLElement;
      expect(column.style.maxHeight).toContain('min(200px');
    });

    it('never grows past the default height', () => {
      render(<Toolbox {...defaultProps} maxHeight={5000} />);

      const column = screen.getByTestId('toolbox-container').firstElementChild as HTMLElement;
      expect(column.style.maxHeight).not.toContain('5000px');
    });
  });

  describe('Navigation', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should not show back button initially', () => {
      render(<Toolbox {...defaultProps} />);

      expect(screen.queryByRole('button', { name: /back/i })).not.toBeInTheDocument();
    });

    it('should navigate to children when item with children is clicked', async () => {
      render(<Toolbox {...defaultProps} />);

      await user.click(screen.getByText('Item 2'));

      // Should show child item
      expect(screen.getByText('Child 1')).toBeInTheDocument();
      // Should update title
      expect(screen.getByText('Item 2')).toBeInTheDocument();
      // Parent items should not be visible
      expect(screen.queryByText('Item 1')).not.toBeInTheDocument();
    });

    it('should show back button after navigating to children', async () => {
      render(<Toolbox {...defaultProps} />);

      await user.click(screen.getByText('Item 2'));

      expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument();
    });

    it('should navigate back to parent when back button is clicked', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to children
      await user.click(screen.getByText('Item 2'));

      // Click back button
      await user.click(screen.getByRole('button', { name: /back/i }));

      // Should show parent items again
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
      // Should update title back to original
      expect(screen.getByText('Test Toolbox')).toBeInTheDocument();
    });

    it('should call onItemSelect when item without children is clicked', async () => {
      const onItemSelect = vi.fn();
      render(<Toolbox {...defaultProps} onItemSelect={onItemSelect} />);

      await user.click(screen.getByText('Item 1'));

      expect(onItemSelect).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'item-1',
          name: 'Item 1',
        })
      );
    });

    it('should not call onItemSelect when item with children is clicked', async () => {
      const onItemSelect = vi.fn();
      render(<Toolbox {...defaultProps} onItemSelect={onItemSelect} />);

      await user.click(screen.getByText('Item 2'));

      expect(onItemSelect).not.toHaveBeenCalled();
    });
  });

  describe('initialCategoryId', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('opens drilled into the category, with back returning to the root', async () => {
      render(<Toolbox {...defaultProps} initialCategoryId="item-2" />);

      expect(screen.getByText('Child 1')).toBeInTheDocument();
      expect(screen.queryByText('Item 1')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /back/i }));

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Test Toolbox')).toBeInTheDocument();
    });

    it('applies once the category arrives in initialItems that load later', () => {
      const { rerender } = render(
        <Toolbox {...defaultProps} initialItems={[]} loading initialCategoryId="item-2" />
      );

      rerender(<Toolbox {...defaultProps} initialCategoryId="item-2" />);

      expect(screen.getByText('Child 1')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument();
    });

    it('does not drill back in after the user returns to the root', async () => {
      const { rerender } = render(<Toolbox {...defaultProps} initialCategoryId="item-2" />);

      await user.click(screen.getByRole('button', { name: /back/i }));
      rerender(
        <Toolbox {...defaultProps} initialItems={[...mockItems]} initialCategoryId="item-2" />
      );

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.queryByText('Child 1')).not.toBeInTheDocument();
    });

    it('cancels the drill-in when the user navigates before the category arrives', async () => {
      const lateCategory: ListItem = {
        id: 'late',
        name: 'Late',
        data: {},
        children: [{ id: 'late-child', name: 'Late Child', data: {} }],
      };
      const { rerender } = render(<Toolbox {...defaultProps} initialCategoryId="late" />);

      await user.click(screen.getByText('Item 2'));
      rerender(
        <Toolbox
          {...defaultProps}
          initialItems={[...mockItems, lateCategory]}
          initialCategoryId="late"
        />
      );
      await user.click(screen.getByRole('button', { name: /back/i }));

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Late')).toBeInTheDocument();
      expect(screen.queryByText('Late Child')).not.toBeInTheDocument();
    });

    it('cancels the drill-in when the category arrives while async children are resolving', async () => {
      let resolveChildren: (items: ListItem[]) => void = () => {};
      const asyncCategory: ListItem = {
        id: 'async',
        name: 'Async',
        data: {},
        children: () => new Promise<ListItem[]>((resolve) => (resolveChildren = resolve)),
      };
      const lateCategory: ListItem = {
        id: 'late',
        name: 'Late',
        data: {},
        children: [{ id: 'late-child', name: 'Late Child', data: {} }],
      };
      const { rerender } = render(
        <Toolbox {...defaultProps} initialItems={[asyncCategory]} initialCategoryId="late" />
      );

      await user.click(screen.getByText('Async'));
      rerender(
        <Toolbox
          {...defaultProps}
          initialItems={[asyncCategory, lateCategory]}
          initialCategoryId="late"
        />
      );
      await act(async () =>
        resolveChildren([{ id: 'async-child', name: 'Async Child', data: {} }])
      );

      expect(screen.getByText('Async Child')).toBeInTheDocument();
      expect(screen.queryByText('Late Child')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /back/i }));

      expect(screen.getByText('Test Toolbox')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /back/i })).not.toBeInTheDocument();
    });

    it('stays at the root when the category is not found', () => {
      render(<Toolbox {...defaultProps} initialCategoryId="missing" />);

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /back/i })).not.toBeInTheDocument();
    });
  });

  describe('Search', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should show empty state when no items match search', async () => {
      render(<Toolbox {...defaultProps} />);

      const searchInput = screen.getByPlaceholderText('Search');

      await user.type(searchInput, 'NonExistent');

      expect(screen.getByText('No matching nodes found')).toBeInTheDocument();
    });

    it('does not announce "no matches" while the items are still loading', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<Toolbox {...defaultProps} initialItems={[]} loading />);

      await timedUser.type(screen.getByPlaceholderText('Search'), 'Item');
      await act(() => vi.advanceTimersByTimeAsync(500));

      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      vi.useRealTimers();
    });

    it('announces the settled result count and drops aria-controls when nothing matches', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<Toolbox {...defaultProps} />);
      const searchInput = screen.getByPlaceholderText('Search');
      const status = screen.getByRole('status');

      await timedUser.type(searchInput, 'Item');
      expect(status).toBeEmptyDOMElement();
      await act(() => vi.advanceTimersByTimeAsync(500));
      expect(status).toHaveTextContent('Results: 1');
      expect(searchInput).toHaveAttribute('aria-controls', 'toolbox-listbox');
      expect(searchInput).toHaveAttribute('aria-expanded', 'true');

      await timedUser.type(searchInput, 'xyz');
      expect(status).toBeEmptyDOMElement();
      await act(() => vi.advanceTimersByTimeAsync(500));
      expect(status).toHaveTextContent('No matching nodes found');
      expect(searchInput).not.toHaveAttribute('aria-controls');
      expect(searchInput).toHaveAttribute('aria-expanded', 'false');

      vi.useRealTimers();
    });

    it('should clear search when input is cleared', async () => {
      render(<Toolbox {...defaultProps} />);

      const searchInput = screen.getByPlaceholderText('Search');

      // Type search query
      await user.type(searchInput, '1');

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // Clear search
      await user.clear(searchInput);

      // Should show all items again
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
    });

    it('should search nested children', async () => {
      render(<Toolbox {...defaultProps} />);

      const searchInput = screen.getByPlaceholderText('Search');

      await user.type(searchInput, 'Child');

      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // Should not show parent that doesn't match
      expect(screen.queryByText('Item 1')).not.toBeInTheDocument();
    });

    it('should disable sections during search', async () => {
      const itemsWithSections: ListItem[] = [
        {
          id: 'item-1',
          name: 'Item 1',
          data: {},
          section: 'Section A',
        },
        {
          id: 'item-2',
          name: 'Item 2',
          data: {},
          section: 'Section B',
        },
      ];

      render(<Toolbox {...defaultProps} initialItems={itemsWithSections} />);

      const searchInput = screen.getByPlaceholderText('Search');

      await user.type(searchInput, 'Item');

      // Wait for search to complete
      expect(screen.getByText('Item 1')).toBeInTheDocument();

      // Sections should not be visible during search
      expect(screen.queryByText('Section A')).not.toBeInTheDocument();
      expect(screen.queryByText('Section B')).not.toBeInTheDocument();
    });

    it('should use custom onSearch function if provided', async () => {
      const onSearch = vi.fn().mockResolvedValue([
        {
          id: 'custom-result',
          name: 'Custom Result',
          data: {},
        },
      ]);

      render(<Toolbox {...defaultProps} onSearch={onSearch} />);

      const searchInput = screen.getByPlaceholderText('Search');

      await user.type(searchInput, 'custom');

      expect(screen.getByText('Custom Result')).toBeInTheDocument();
    });

    describe('pending async onSearch', () => {
      type Deferred = { promise: Promise<ListItem[]>; resolve: (items: ListItem[]) => void };
      const deferred = (): Deferred => {
        let resolve!: (items: ListItem[]) => void;
        const promise = new Promise<ListItem[]>((r) => {
          resolve = r;
        });
        return { promise, resolve };
      };

      const expectRowsInteractive = () => {
        const options = screen.getAllByRole('option');
        expect(options.length).toBeGreaterThan(0);
        for (const option of options) {
          expect(option).not.toBeDisabled();
          expect(option).not.toHaveClass('loading');
        }
      };

      it('keeps rows enabled and marks the listbox busy while a search is pending', async () => {
        const pending = deferred();
        const onSearch = vi.fn(() => pending.promise);

        render(<Toolbox {...defaultProps} onSearch={onSearch} />);

        await user.type(screen.getByPlaceholderText('Search'), 'a');

        expect(onSearch).toHaveBeenCalledTimes(1);
        // The browse tree stays on screen, fully interactive.
        expect(screen.getByText('Item 1')).toBeInTheDocument();
        expectRowsInteractive();
        expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByRole('status', { name: 'Searching' })).toBeInTheDocument();

        await act(async () => {
          pending.resolve([{ id: 'result', name: 'Result', data: {} }]);
          await pending.promise;
        });

        expect(screen.getByText('Result')).toBeInTheDocument();
        expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-busy');
        expect(screen.queryByRole('status', { name: 'Searching' })).not.toBeInTheDocument();
        expectRowsInteractive();
      });

      it('never toggles disabled on rows across keystrokes', async () => {
        const onSearch = vi.fn(
          (query: string) =>
            new Promise<ListItem[]>((resolve) =>
              setTimeout(() => resolve([{ id: query, name: `Result ${query}`, data: {} }]), 50)
            )
        );

        render(<Toolbox {...defaultProps} onSearch={onSearch} />);
        const input = screen.getByPlaceholderText('Search');

        await user.type(input, 'a');
        expectRowsInteractive();
        await screen.findByText('Result a');
        expectRowsInteractive();

        await user.type(input, 'b');
        // Previous results remain clickable while the new answer is pending.
        expect(screen.getByText('Result a')).toBeInTheDocument();
        expectRowsInteractive();
        await screen.findByText('Result ab');
        expectRowsInteractive();
      });

      it('selects the clicked item while a search is pending', async () => {
        const onItemSelect = vi.fn();
        const onSearch = vi.fn(() => deferred().promise);

        render(<Toolbox {...defaultProps} onItemSelect={onItemSelect} onSearch={onSearch} />);

        await user.type(screen.getByPlaceholderText('Search'), 'a');
        await user.click(screen.getByText('Item 1'));

        expect(onItemSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'item-1' }));
      });

      it('ignores a stale answer that resolves after a newer request', async () => {
        const requests = new Map<string, Deferred>();
        const onSearch = vi.fn((query: string) => {
          const d = deferred();
          requests.set(query, d);
          return d.promise;
        });

        render(<Toolbox {...defaultProps} onSearch={onSearch} />);

        await user.type(screen.getByPlaceholderText('Search'), 'ab');

        expect(onSearch).toHaveBeenCalledTimes(2);
        const first = requests.get('a')!;
        const second = requests.get('ab')!;

        await act(async () => {
          first.resolve([{ id: 'stale', name: 'Stale result', data: {} }]);
          await first.promise;
        });

        // The stale answer is dropped: browse tree still shown, still busy, still enabled.
        expect(screen.queryByText('Stale result')).not.toBeInTheDocument();
        expect(screen.getByText('Item 1')).toBeInTheDocument();
        expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
        expectRowsInteractive();

        await act(async () => {
          second.resolve([{ id: 'fresh', name: 'Fresh result', data: {} }]);
          await second.promise;
        });

        expect(screen.getByText('Fresh result')).toBeInTheDocument();
        expect(screen.queryByText('Stale result')).not.toBeInTheDocument();
        expect(screen.getByRole('listbox')).not.toHaveAttribute('aria-busy');
      });

      it('shows skeleton rows instead of a stale empty state when the previous search had no results', async () => {
        const requests = new Map<string, Deferred>();
        const onSearch = vi.fn((query: string) => {
          const d = deferred();
          requests.set(query, d);
          return d.promise;
        });

        render(<Toolbox {...defaultProps} onSearch={onSearch} />);
        const input = screen.getByPlaceholderText('Search');

        await user.type(input, 'x');
        await act(async () => {
          requests.get('x')!.resolve([]);
          await requests.get('x')!.promise;
        });
        expect(screen.getByText('No matching nodes found')).toBeInTheDocument();

        await user.type(input, 'y');
        expect(screen.queryByText('No matching nodes found')).not.toBeInTheDocument();
        expect(screen.getAllByTestId('list-item-skeleton')).toHaveLength(3);
        expect(screen.getByRole('listbox')).toHaveAttribute('aria-busy', 'true');
      });

      it('still disables rows while a lazy category resolves its children', async () => {
        let resolveChildren!: (items: ListItem[]) => void;
        const items: ListItem[] = [
          { id: 'leaf', name: 'Leaf', data: {} },
          {
            id: 'lazy',
            name: 'Lazy category',
            data: {},
            children: () =>
              new Promise<ListItem[]>((r) => {
                resolveChildren = r;
              }),
          },
        ];

        render(<Toolbox {...defaultProps} initialItems={items} />);

        await user.click(screen.getByText('Lazy category'));

        for (const option of screen.getAllByRole('option')) {
          expect(option).toBeDisabled();
        }

        await act(async () => {
          resolveChildren([{ id: 'lazy-child', name: 'Lazy child', data: {} }]);
        });

        expect(screen.getByText('Lazy child')).toBeInTheDocument();
        for (const option of screen.getAllByRole('option')) {
          expect(option).not.toBeDisabled();
        }
      });
    });

    it('should clear search when Escape is pressed during search', async () => {
      render(<Toolbox {...defaultProps} />);

      const searchInput = screen.getByPlaceholderText('Search');

      // Type search query
      await user.type(searchInput, 'Item 1');

      expect(screen.getByText('Item 1')).toBeInTheDocument();

      // Press Escape
      await user.keyboard('{Escape}');

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
    });
  });

  describe('renderEmptyState', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('invokes renderEmptyState with currentCategory=undefined at the root level when there are no items', () => {
      const renderEmptyState = vi.fn(() => <div data-testid="custom-empty">empty</div>);
      render(<Toolbox {...defaultProps} initialItems={[]} renderEmptyState={renderEmptyState} />);

      expect(screen.getByTestId('custom-empty')).toBeInTheDocument();
      expect(renderEmptyState).toHaveBeenLastCalledWith({ currentCategory: undefined });
    });

    it('invokes renderEmptyState with the drilled-in category when its children list is empty', async () => {
      const itemsWithEmptyCategory: ListItem[] = [
        { id: 'cat-1', name: 'Empty category', data: {}, icon: { name: 'folder' }, children: [] },
      ];
      const renderEmptyState = vi.fn(({ currentCategory }: { currentCategory?: ListItem }) => (
        <div data-testid="custom-empty">in: {currentCategory?.id ?? 'root'}</div>
      ));
      render(
        <Toolbox
          {...defaultProps}
          initialItems={itemsWithEmptyCategory}
          renderEmptyState={renderEmptyState}
        />
      );

      // Drill into the empty category
      await user.click(screen.getByText('Empty category'));

      expect(screen.getByTestId('custom-empty')).toHaveTextContent('in: cat-1');
      expect(renderEmptyState).toHaveBeenLastCalledWith({
        currentCategory: expect.objectContaining({ id: 'cat-1' }),
      });
    });

    it('falls back to the built-in empty message during search even when renderEmptyState is provided', async () => {
      const renderEmptyState = vi.fn(() => <div data-testid="custom-empty">should not show</div>);
      render(<Toolbox {...defaultProps} renderEmptyState={renderEmptyState} />);

      await user.type(screen.getByPlaceholderText('Search'), 'NonExistent');

      expect(screen.getByText('No matching nodes found')).toBeInTheDocument();
      expect(screen.queryByTestId('custom-empty')).not.toBeInTheDocument();
    });

    it('falls back to the built-in empty message when renderEmptyState is not provided', () => {
      render(<Toolbox {...defaultProps} initialItems={[]} />);

      expect(screen.getByText('No nodes found')).toBeInTheDocument();
    });
  });

  describe('renderDetails', () => {
    const renderCard = (item: ListItem) => <button type="button">Install {item.name}</button>;
    const details: ListItem[] = [
      { id: 'card', name: 'Card', data: {}, renderDetails: renderCard },
      { id: 'other-card', name: 'Other card', data: {}, renderDetails: renderCard },
      {
        id: 'cat',
        name: 'Category',
        data: {},
        children: [{ id: 'child', name: 'Child', data: {} }],
      },
    ];
    // Keys wait out the 150ms slide into or out of a view.
    const afterSlide = () => act(() => new Promise((resolve) => setTimeout(resolve, 200)));

    it('shows the details in place of the list, focused, under the search field kept inactive', async () => {
      const user = userEvent.setup();
      render(<Toolbox {...defaultProps} initialItems={details} />);

      await user.click(screen.getByText('Card'));
      expect(screen.getByRole('button', { name: 'Install Card' })).toBeInTheDocument();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Card' })).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'Card' })).toHaveFocus();
      const field = screen.getByPlaceholderText('Search');
      expect(field).toHaveAttribute('readonly');
      expect(field).toHaveAttribute('aria-disabled', 'true');
      expect(field).toHaveAttribute('tabindex', '-1');

      // jsdom has no stylesheet to hit-test against, so the field's own opt-out is read off its class.
      expect(field).toHaveClass('pointer-events-none');
      const icon = screen
        .getByTestId('toolbox-search')
        .querySelector('[data-slot=input-group-addon]');
      await user.click(icon!);
      expect(field).not.toHaveFocus();
      // With a title row, Backspace has no chip to delete, so it stays, as it does in the field.
      await user.keyboard('{Backspace}');
      expect(screen.getByRole('button', { name: 'Install Card' })).toBeInTheDocument();

      await user.keyboard('abc{Escape}');
      expect(screen.getByPlaceholderText('Search')).toHaveFocus();
      expect(screen.getByPlaceholderText('Search')).toHaveValue('');
      expect(screen.getByPlaceholderText('Search')).not.toHaveAttribute('readonly');
      expect(screen.getByText('Other card')).toBeInTheDocument();
    });

    it('moves through the details with the arrow keys, as through a list', async () => {
      const user = userEvent.setup();
      const card = (item: ListItem) => (
        <>
          <button type="button">Install {item.name}</button>
          <a href="https://example.com">View source</a>
        </>
      );
      render(
        <Toolbox {...defaultProps} initialItems={[{ ...details[0]!, renderDetails: card }]} />
      );

      await user.keyboard('{ArrowDown}{ArrowRight}');
      await afterSlide();
      const group = screen.getByRole('group', { name: 'Card' });
      expect(group).toHaveFocus();

      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('button', { name: 'Install Card' })).toHaveFocus();
      await user.keyboard('{ArrowDown}{ArrowDown}');
      expect(screen.getByRole('link', { name: 'View source' })).toHaveFocus();
      await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
      expect(group).toHaveFocus();
    });

    it('skips hidden, inert and disabled controls with the arrow keys', async () => {
      const user = userEvent.setup();
      const card = () => (
        <>
          <button type="button" hidden>
            Hidden
          </button>
          <div inert>
            <button type="button">Inert</button>
          </div>
          <button type="button" aria-disabled="true">
            Unavailable
          </button>
          <button type="button">Install</button>
        </>
      );
      render(
        <Toolbox {...defaultProps} initialItems={[{ ...details[0]!, renderDetails: card }]} />
      );
      await user.click(screen.getByText('Card'));
      await afterSlide();

      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('button', { name: 'Install' })).toHaveFocus();
      await user.keyboard('{ArrowUp}');
      expect(screen.getByRole('group', { name: 'Card' })).toHaveFocus();
    });

    it('walks only the Tab stops of a view that marks no targets', async () => {
      const user = userEvent.setup();
      const card = () => (
        <>
          <button type="button" tabIndex={-1}>
            Copy
          </button>
          <button type="button">Install</button>
        </>
      );
      render(
        <Toolbox {...defaultProps} initialItems={[{ ...details[0]!, renderDetails: card }]} />
      );
      await user.click(screen.getByText('Card'));
      await afterSlide();

      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('button', { name: 'Install' })).toHaveFocus();
    });

    it('walks only the marked targets when the view marks any, informational rows included', async () => {
      const user = userEvent.setup();
      const card = () => (
        <>
          <p tabIndex={-1} {...TOOLBOX_NAV_ITEM_PROPS}>
            Version 2.0.0
          </p>
          <a href="https://example.com">View source</a>
          <button type="button" {...TOOLBOX_NAV_ITEM_PROPS}>
            Install
          </button>
          {/* A marked wrapper takes no focus itself, so it is no stop, and nothing in it is chosen. */}
          <div {...TOOLBOX_NAV_ITEM_PROPS}>
            <button type="button">Inside a wrapper</button>
          </div>
        </>
      );
      render(
        <Toolbox {...defaultProps} initialItems={[{ ...details[0]!, renderDetails: card }]} />
      );
      await user.click(screen.getByText('Card'));
      await afterSlide();

      await user.keyboard('{ArrowDown}');
      expect(screen.getByText('Version 2.0.0')).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      const install = screen.getByRole('button', { name: 'Install' });
      expect(install).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(install).toHaveFocus();

      // From a control left out of the walk, the arrows go on from where it sits.
      screen.getByRole('link', { name: 'View source' }).focus();
      await user.keyboard('{ArrowDown}');
      expect(install).toHaveFocus();
      screen.getByRole('link', { name: 'View source' }).focus();
      await user.keyboard('{ArrowUp}');
      expect(screen.getByText('Version 2.0.0')).toHaveFocus();

      install.focus();
      await user.keyboard('{ArrowUp}');
      expect(screen.getByText('Version 2.0.0')).toHaveFocus();
    });

    it('goes back on ArrowLeft from the details or a control in them, but not from one that uses it', async () => {
      const user = userEvent.setup();
      const card = () => (
        <>
          <button type="button">Install</button>
          <input aria-label="Filter activities" />
          <input type="range" aria-label="Page size" />
          <input type="radio" aria-label="Latest" />
        </>
      );
      render(
        <Toolbox
          {...defaultProps}
          initialItems={[{ ...details[0]!, renderDetails: card }, details[1]!]}
        />
      );

      await user.click(screen.getByText('Card'));
      await afterSlide();
      await user.keyboard('{ArrowLeft}');
      expect(screen.getByText('Other card')).toBeInTheDocument();

      await afterSlide();
      await user.click(screen.getByText('Card'));
      await afterSlide();
      await user.keyboard('{ArrowDown}{ArrowLeft}');
      expect(screen.getByText('Other card')).toBeInTheDocument();

      await afterSlide();
      await user.click(screen.getByText('Card'));
      await afterSlide();
      await user.click(screen.getByRole('textbox', { name: 'Filter activities' }));
      await user.keyboard('{ArrowLeft}');
      expect(screen.getByRole('button', { name: 'Install' })).toBeInTheDocument();

      await user.click(screen.getByRole('slider', { name: 'Page size' }));
      await user.keyboard('{ArrowLeft}');
      await user.click(screen.getByRole('radio', { name: 'Latest' }));
      await user.keyboard('{ArrowLeft}');
      expect(screen.getByRole('button', { name: 'Install' })).toBeInTheDocument();
    });

    it('points the search field at the restored highlight when the details close', async () => {
      const user = userEvent.setup();
      render(<Toolbox {...defaultProps} initialItems={details} />);

      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');
      await afterSlide();
      expect(screen.getByRole('group', { name: 'Other card' })).toHaveFocus();

      await user.keyboard('{Escape}');
      await afterSlide();
      const field = screen.getByPlaceholderText('Search');
      expect(document.querySelector('[aria-selected="true"]')).toHaveTextContent('Other card');
      expect(field).toHaveAttribute('aria-activedescendant', 'toolbox-item-other-card');
    });

    it('leaves focus where the content put it', async () => {
      const user = userEvent.setup();
      const Card = () => (
        <button type="button" ref={(el) => el?.focus()}>
          Install
        </button>
      );
      render(
        <Toolbox
          {...defaultProps}
          initialItems={[{ ...details[0]!, renderDetails: () => <Card /> }]}
        />
      );

      await user.keyboard('{ArrowDown}{Enter}');
      expect(screen.getByRole('button', { name: 'Install' })).toHaveFocus();
    });

    it('takes focus back to the details after a click on something that takes none', async () => {
      const user = userEvent.setup();
      const card = () => (
        <>
          <p>About this card</p>
          <button type="button">Install</button>
        </>
      );
      render(
        <Toolbox {...defaultProps} initialItems={[{ ...details[0]!, renderDetails: card }]} />
      );
      await user.click(screen.getByText('Card'));
      await afterSlide();
      await user.keyboard('{ArrowDown}');

      await user.click(screen.getByText('About this card'));
      expect(screen.getByRole('group', { name: 'Card' })).toHaveFocus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('button', { name: 'Install' })).toHaveFocus();
    });

    it('keeps focus where the user moved it when the open item updates', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<Toolbox {...defaultProps} initialItems={details} />);
      await user.click(screen.getByText('Card'));
      await afterSlide();
      await user.keyboard('{ArrowDown}');
      const install = screen.getByRole('button', { name: 'Install Card' });
      expect(install).toHaveFocus();

      rerender(
        <Toolbox
          {...defaultProps}
          initialItems={[{ ...details[0]!, data: { installing: true } }, ...details.slice(1)]}
        />
      );
      expect(screen.getByRole('button', { name: 'Install Card' })).toHaveFocus();
    });

    it('marks the row as one that opens more, with a chevron', () => {
      render(<Toolbox {...defaultProps} initialItems={details} />);

      const row = screen.getByRole('option', { name: /^Card/ });
      expect(row).toHaveAccessibleDescription('Has submenu');
      expect(row.querySelector('svg')).not.toBeNull();
    });

    it('turns into a list when the open item comes back with children instead', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<Toolbox {...defaultProps} initialItems={details} />);
      await user.click(screen.getByText('Card'));

      const installed: ListItem[] = [
        { id: 'card', name: 'Card', data: {}, children: [{ id: 'run', name: 'Run', data: {} }] },
      ];
      rerender(<Toolbox {...defaultProps} initialItems={installed} />);

      expect(await screen.findByText('Run')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Search')).not.toHaveAttribute('readonly');
      expect(screen.getByPlaceholderText('Search')).toHaveFocus();
      expect(screen.queryByTestId('toolbox-details')).not.toBeInTheDocument();
    });
  });

  describe('getSearchEmptySuggestions', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    const httpRequest: ListItem = {
      id: 'http-request',
      name: 'HTTP Request',
      data: { value: 'http' },
      icon: { name: 'globe' },
    };
    const mcpServers: ListItem = {
      id: 'mcp-servers',
      name: 'MCP servers',
      data: { value: 'mcp' },
      children: [{ id: 'mcp-1', name: 'MCP server 1', data: { value: 'mcp-1' } }],
    };
    const suggestionItems = [httpRequest, mcpServers];
    const withSuggestions = () => vi.fn(() => ({ items: suggestionItems }));

    it('is not called while the search has results', async () => {
      const getSearchEmptySuggestions = withSuggestions();
      render(<Toolbox {...defaultProps} getSearchEmptySuggestions={getSearchEmptySuggestions} />);

      await user.type(screen.getByPlaceholderText('Search'), 'Item');

      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(getSearchEmptySuggestions).not.toHaveBeenCalled();
      expect(screen.queryByText('HTTP Request')).not.toBeInTheDocument();
    });

    it('is not called while a search is still pending', async () => {
      const getSearchEmptySuggestions = withSuggestions();
      const onSearch = vi.fn(() => new Promise<ListItem[]>(() => {}));
      render(
        <Toolbox
          {...defaultProps}
          onSearch={onSearch}
          getSearchEmptySuggestions={getSearchEmptySuggestions}
        />
      );

      await user.type(screen.getByPlaceholderText('Search'), 'xyz');

      expect(getSearchEmptySuggestions).not.toHaveBeenCalled();
    });

    it('shows the suggestions under the no-matches message at the top level', async () => {
      const getSearchEmptySuggestions = withSuggestions();
      render(<Toolbox {...defaultProps} getSearchEmptySuggestions={getSearchEmptySuggestions} />);

      await user.type(screen.getByPlaceholderText('Search'), 'xyz');

      expect(getSearchEmptySuggestions).toHaveBeenLastCalledWith({
        query: 'xyz',
        isTopLevelSearch: true,
        currentCategory: undefined,
        categoryPath: [],
        currentItems: mockItems,
      });
      expect(screen.getByTestId('toolbox-search-empty-notice')).toHaveTextContent(
        'No matching nodes found'
      );
      expect(screen.getByTestId('list-section-header')).toHaveTextContent('Try instead');
      expect(screen.getAllByRole('option')).toHaveLength(2);
      expect(screen.getByRole('option', { name: 'HTTP Request' })).toHaveAccessibleDescription(
        'Try instead'
      );
      expect(screen.getByRole('option', { name: 'MCP servers' })).toBeInTheDocument();
      expect(screen.queryByTestId('toolbox-empty-state')).not.toBeInTheDocument();
    });

    it('passes the drilled-in category when searching inside it', async () => {
      const getSearchEmptySuggestions = withSuggestions();
      render(<Toolbox {...defaultProps} getSearchEmptySuggestions={getSearchEmptySuggestions} />);

      await user.click(screen.getByText('Item 2'));
      await user.type(screen.getByPlaceholderText('Search'), 'xyz');

      expect(getSearchEmptySuggestions).toHaveBeenLastCalledWith({
        query: 'xyz',
        isTopLevelSearch: false,
        currentCategory: expect.objectContaining({ id: 'item-2' }),
        categoryPath: [expect.objectContaining({ id: 'item-2' })],
        currentItems: mockItems[1]!.children,
      });
      expect(screen.getByText('HTTP Request')).toBeInTheDocument();
    });

    describe('categoryPath', () => {
      // One listing reachable from two parents under the same id.
      const shared: ListItem = {
        id: 'shared',
        name: 'Shared',
        data: { value: 'shared' },
        children: [{ id: 'shared-leaf', name: 'Shared leaf', data: { value: 'shared-leaf' } }],
      };
      const nestedItems: ListItem[] = [
        { id: 'parent-a', name: 'Parent A', data: { value: 'a' }, children: [shared] },
        {
          id: 'parent-b',
          name: 'Parent B',
          data: { value: 'b' },
          children: [{ id: 'group-b', name: 'Group B', data: { value: 'g' }, children: [shared] }],
        },
      ];
      const pathIds = (fn: ReturnType<typeof withSuggestions>) =>
        (fn.mock.lastCall as unknown as [{ categoryPath: ListItem[] }])[0].categoryPath.map(
          (category) => category.id
        );

      it('is empty at the top level', async () => {
        const getSearchEmptySuggestions = withSuggestions();
        render(
          <Toolbox
            {...defaultProps}
            initialItems={nestedItems}
            getSearchEmptySuggestions={getSearchEmptySuggestions}
          />
        );

        await user.type(screen.getByPlaceholderText('Search'), 'xyz');

        expect(pathIds(getSearchEmptySuggestions)).toEqual([]);
      });

      it('lists every category drilled into, in order', async () => {
        const getSearchEmptySuggestions = withSuggestions();
        render(
          <Toolbox
            {...defaultProps}
            initialItems={nestedItems}
            getSearchEmptySuggestions={getSearchEmptySuggestions}
          />
        );

        await user.click(screen.getByText('Parent A'));
        await user.click(await screen.findByText('Shared'));
        await user.type(screen.getByPlaceholderText('Search'), 'xyz');

        expect(pathIds(getSearchEmptySuggestions)).toEqual(['parent-a', 'shared']);
      });

      it('follows the route taken to a category listed under two parents', async () => {
        const getSearchEmptySuggestions = withSuggestions();
        render(
          <Toolbox
            {...defaultProps}
            initialItems={nestedItems}
            getSearchEmptySuggestions={getSearchEmptySuggestions}
          />
        );

        await user.click(screen.getByText('Parent B'));
        await user.click(await screen.findByText('Group B'));
        await user.click(await screen.findByText('Shared'));
        await user.type(screen.getByPlaceholderText('Search'), 'xyz');

        expect(pathIds(getSearchEmptySuggestions)).toEqual(['parent-b', 'group-b', 'shared']);
      });

      it('drops a category once the user goes back out of it', async () => {
        const getSearchEmptySuggestions = withSuggestions();
        render(
          <Toolbox
            {...defaultProps}
            initialItems={nestedItems}
            getSearchEmptySuggestions={getSearchEmptySuggestions}
          />
        );

        await user.click(screen.getByText('Parent B'));
        await user.click(await screen.findByText('Group B'));
        await user.click(screen.getByRole('button', { name: /back/i }));
        await user.type(await screen.findByPlaceholderText('Search'), 'xyz');

        expect(pathIds(getSearchEmptySuggestions)).toEqual(['parent-b']);
      });
    });

    it('uses the returned title as the section header', async () => {
      render(
        <Toolbox
          {...defaultProps}
          getSearchEmptySuggestions={() => ({ title: 'Other ways', items: suggestionItems })}
        />
      );

      await user.type(screen.getByPlaceholderText('Search'), 'xyz');

      expect(screen.getByTestId('list-section-header')).toHaveTextContent('Other ways');
    });

    it.each([
      ['null', () => null],
      ['no items', () => ({ title: 'Unused', items: [] })],
    ])('keeps the built-in empty state when it returns %s', async (_label, getSearchEmptySuggestions) => {
      render(<Toolbox {...defaultProps} getSearchEmptySuggestions={getSearchEmptySuggestions} />);

      await user.type(screen.getByPlaceholderText('Search'), 'xyz');

      expect(screen.getByTestId('toolbox-empty-state')).toHaveTextContent(
        'No matching nodes found'
      );
      expect(screen.queryByTestId('toolbox-search-empty-notice')).not.toBeInTheDocument();
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('still never calls renderEmptyState during search', async () => {
      const renderEmptyState = vi.fn(() => <div data-testid="custom-empty">empty</div>);
      render(
        <Toolbox
          {...defaultProps}
          renderEmptyState={renderEmptyState}
          getSearchEmptySuggestions={withSuggestions()}
        />
      );

      await user.type(screen.getByPlaceholderText('Search'), 'xyz');

      expect(renderEmptyState).not.toHaveBeenCalled();
    });

    it('selects a suggestion on click', async () => {
      const onItemSelect = vi.fn();
      render(
        <Toolbox
          {...defaultProps}
          onItemSelect={onItemSelect}
          getSearchEmptySuggestions={withSuggestions()}
        />
      );

      await user.type(screen.getByPlaceholderText('Search'), 'xyz');
      await user.click(screen.getByRole('option', { name: 'HTTP Request' }));

      expect(onItemSelect).toHaveBeenCalledWith(httpRequest);
    });

    it('reaches the suggestions with ArrowDown from the search bar and selects with Enter', async () => {
      const onItemSelect = vi.fn();
      render(
        <Toolbox
          {...defaultProps}
          onItemSelect={onItemSelect}
          getSearchEmptySuggestions={withSuggestions()}
        />
      );
      const searchInput = screen.getByPlaceholderText('Search');

      await user.type(searchInput, 'xyz');
      await user.keyboard('{ArrowDown}');

      expect(screen.getByRole('option', { name: 'HTTP Request' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
      expect(searchInput).toHaveAttribute('aria-activedescendant', 'toolbox-item-http-request');

      await user.keyboard('{Enter}');

      expect(onItemSelect).toHaveBeenCalledWith(httpRequest);
    });

    it('drills into a suggestion that has children', async () => {
      const onItemSelect = vi.fn();
      render(
        <Toolbox
          {...defaultProps}
          onItemSelect={onItemSelect}
          getSearchEmptySuggestions={withSuggestions()}
        />
      );

      await user.type(screen.getByPlaceholderText('Search'), 'xyz');
      await user.click(screen.getByRole('option', { name: 'MCP servers' }));

      expect(onItemSelect).not.toHaveBeenCalled();
      expect(screen.getByRole('heading', { name: 'MCP servers' })).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Search')).toHaveValue('');
      expect(screen.getByText('MCP server 1')).toBeInTheDocument();
    });

    it('announces the suggestion count with the no-matches message', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<Toolbox {...defaultProps} getSearchEmptySuggestions={withSuggestions()} />);

      await timedUser.type(screen.getByPlaceholderText('Search'), 'xyz');
      await act(() => vi.advanceTimersByTimeAsync(500));

      expect(screen.getByRole('status')).toHaveTextContent(
        'No matching nodes found. Suggestions: 2'
      );
      vi.useRealTimers();
    });
  });

  describe('renderBelowSearch', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('renders its content between the search field and the list', () => {
      render(
        <Toolbox
          {...defaultProps}
          renderBelowSearch={() => <div data-testid="below-search">suggested</div>}
        />
      );

      const search = screen.getByPlaceholderText('Search');
      const below = screen.getByTestId('below-search');
      const firstRow = screen.getByText('Item 1');
      expect(search.compareDocumentPosition(below) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(
        below.compareDocumentPosition(firstRow) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it('tells the renderer whether a search is active, so it can hide itself', async () => {
      const renderBelowSearch = vi.fn(({ isSearching }: { isSearching: boolean }) =>
        isSearching ? null : <div data-testid="below-search">suggested</div>
      );
      render(<Toolbox {...defaultProps} renderBelowSearch={renderBelowSearch} />);
      expect(renderBelowSearch).toHaveBeenLastCalledWith({
        query: '',
        isSearching: false,
        currentCategory: undefined,
        categoryPath: [],
      });

      await user.type(screen.getByPlaceholderText('Search'), 'Item');
      expect(renderBelowSearch).toHaveBeenLastCalledWith(
        expect.objectContaining({ query: 'Item', isSearching: true })
      );
      expect(screen.queryByTestId('below-search')).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Clear search' }));
      expect(screen.getByTestId('below-search')).toBeInTheDocument();
    });

    it('passes the drilled-in category', async () => {
      const renderBelowSearch = vi.fn(() => null);
      render(<Toolbox {...defaultProps} renderBelowSearch={renderBelowSearch} />);

      await user.click(screen.getByText('Item 2'));

      expect(renderBelowSearch).toHaveBeenLastCalledWith({
        query: '',
        isSearching: false,
        currentCategory: expect.objectContaining({ id: 'item-2' }),
        categoryPath: [expect.objectContaining({ id: 'item-2' })],
      });
    });

    it('passes the path of categories drilled into, root first', async () => {
      const nested: ListItem[] = [
        {
          id: 'outer',
          name: 'Outer',
          data: {},
          children: [
            {
              id: 'inner',
              name: 'Inner',
              data: {},
              children: [{ id: 'leaf', name: 'Leaf', data: {} }],
            },
          ],
        },
      ];
      const renderBelowSearch = vi.fn(() => null);
      render(
        <Toolbox {...defaultProps} initialItems={nested} renderBelowSearch={renderBelowSearch} />
      );
      const pathIds = () =>
        (
          renderBelowSearch.mock.lastCall as unknown as [{ categoryPath: ListItem[] }]
        )[0].categoryPath.map((item) => item.id);

      await user.click(screen.getByText('Outer'));
      await user.click(await screen.findByText('Inner'));
      expect(pathIds()).toEqual(['outer', 'inner']);

      await user.click(screen.getByRole('button', { name: /back/i }));
      expect(pathIds()).toEqual(['outer']);
    });
  });

  describe('Keyboard shortcuts', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should close toolbox when Escape is pressed at root level', async () => {
      const onClose = vi.fn();
      render(<Toolbox {...defaultProps} onClose={onClose} />);

      await user.keyboard('{Escape}');

      expect(onClose).toHaveBeenCalled();
    });

    it('returns focus to whatever opened it when Escape closes it', async () => {
      const opener = document.createElement('button');
      document.body.appendChild(opener);
      opener.focus();
      render(<Toolbox {...defaultProps} />);
      screen.getByPlaceholderText('Search').focus();

      await user.keyboard('{Escape}');

      expect(opener).toHaveFocus();
      opener.remove();
    });

    it('leaves focus alone when Escape closes it after Tab already moved focus out', async () => {
      const opener = document.createElement('button');
      const elsewhere = document.createElement('button');
      document.body.append(opener, elsewhere);
      opener.focus();
      render(<Toolbox {...defaultProps} />);
      elsewhere.focus();

      await user.keyboard('{Escape}');

      expect(elsewhere).toHaveFocus();
      opener.remove();
      elsewhere.remove();
    });

    it('leaves focus where the user clicked when an outside click closes it', async () => {
      const opener = document.createElement('button');
      const elsewhere = document.createElement('button');
      document.body.append(opener, elsewhere);
      opener.focus();
      const onClose = vi.fn();
      render(<Toolbox {...defaultProps} onClose={onClose} />);

      await user.click(elsewhere);

      expect(onClose).toHaveBeenCalled();
      expect(opener).not.toHaveFocus();
      opener.remove();
      elsewhere.remove();
    });

    it('should navigate back when Escape is pressed in nested view', async () => {
      const onClose = vi.fn();
      render(<Toolbox {...defaultProps} onClose={onClose} />);

      // Navigate to children
      await user.click(screen.getByText('Item 2'));

      // Press Escape
      await user.keyboard('{Escape}');

      // Should navigate back, not close
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('Keyboard navigation', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    const getActiveItem = () => document.querySelector('[aria-selected="true"]');

    it('opens the active row tooltip on keyboard navigation until the pointer moves', async () => {
      render(<Toolbox {...defaultProps} />);

      await user.keyboard('{ArrowDown}');
      const [first] = screen.getAllByTestId('tooltip');
      expect(first).toHaveAttribute('data-open', 'true');

      fireEvent.pointerMove(screen.getByTestId('toolbox-container'));
      expect(first).toHaveAttribute('data-open', 'false');
    });

    it('closes the active row tooltip when Tab takes focus out of the search field', async () => {
      render(<Toolbox {...defaultProps} />);
      screen.getByPlaceholderText('Search').focus();

      await user.keyboard('{ArrowDown}');
      const [first] = screen.getAllByTestId('tooltip');
      expect(first).toHaveAttribute('data-open', 'true');

      await user.tab();
      expect(first).toHaveAttribute('data-open', 'false');
    });

    it('should move focus from search to first item on ArrowDown', async () => {
      render(<Toolbox {...defaultProps} />);

      const searchInput = screen.getByPlaceholderText('Search');
      expect(searchInput).toHaveFocus();

      // ArrowDown from search should highlight first item
      await user.keyboard('{ArrowDown}');

      const activeItem = getActiveItem();
      expect(activeItem).toBeInTheDocument();
      expect(activeItem).toHaveTextContent('Item 1');
    });

    it('should move focus back to search on ArrowUp from first item', async () => {
      render(<Toolbox {...defaultProps} />);

      const searchInput = screen.getByPlaceholderText('Search');

      // Navigate to first item
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 1');

      // ArrowUp should return to search
      await user.keyboard('{ArrowUp}');
      expect(getActiveItem()).not.toBeInTheDocument();
      expect(searchInput).toHaveFocus();
    });

    it('should navigate between items with ArrowDown/ArrowUp', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to first item
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 1');

      // Navigate to second item
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 2');

      // Navigate back to first item
      await user.keyboard('{ArrowUp}');
      expect(getActiveItem()).toHaveTextContent('Item 1');
    });

    it('should select item with Enter', async () => {
      const onItemSelect = vi.fn();
      render(<Toolbox {...defaultProps} onItemSelect={onItemSelect} />);

      // Navigate to first item and press Enter
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{Enter}');

      expect(onItemSelect).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'item-1', name: 'Item 1' })
      );
    });

    it('should navigate into children with Enter on item with children', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to Item 2 (has children) and press Enter
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 2');

      await user.keyboard('{Enter}');

      // Should now show children
      expect(screen.getByText('Child 1')).toBeInTheDocument();
      expect(screen.queryByText('Item 1')).not.toBeInTheDocument();
      // Active index should reset
      expect(getActiveItem()).not.toBeInTheDocument();
    });

    it('should jump to first item on Home', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to second item
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 2');

      // Home should jump to first item
      await user.keyboard('{Home}');
      expect(getActiveItem()).toHaveTextContent('Item 1');
    });

    it('should jump to last item on End', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to first item
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 1');

      // End should jump to last item
      await user.keyboard('{End}');
      expect(getActiveItem()).toHaveTextContent('Item 2');
    });

    it('should reset active index when search query changes', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to an item
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 1');

      // Type in search — focus returns to input, active index resets
      const searchInput = screen.getByPlaceholderText('Search');
      await user.click(searchInput);
      await user.type(searchInput, 'a');

      expect(getActiveItem()).not.toBeInTheDocument();
    });

    it('should reset active index when navigating into children', async () => {
      render(<Toolbox {...defaultProps} />);

      // Highlight Item 2 (has children)
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 2');

      // Click to navigate into children — active index should reset
      await user.click(screen.getByText('Item 2'));
      expect(screen.getByText('Child 1')).toBeInTheDocument();
      expect(getActiveItem()).not.toBeInTheDocument();
    });

    it('should skip section headers during navigation', async () => {
      const itemsWithSections: ListItem[] = [
        {
          id: 'unsectioned',
          name: 'Unsectioned Item',
          data: {},
          icon: { name: 'star' },
        },
        {
          id: 'sectioned-1',
          name: 'Sectioned Item 1',
          data: {},
          icon: { name: 'star' },
          section: 'Group A',
        },
        {
          id: 'sectioned-2',
          name: 'Sectioned Item 2',
          data: {},
          icon: { name: 'star' },
          section: 'Group A',
        },
      ];

      render(<Toolbox {...defaultProps} initialItems={itemsWithSections} />);

      // First ArrowDown: Unsectioned Item
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Unsectioned Item');

      // Second ArrowDown: should skip "Group A" header and land on Sectioned Item 1
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Sectioned Item 1');

      // Third ArrowDown: Sectioned Item 2
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Sectioned Item 2');
    });

    describe('a row with selectable false', () => {
      const withInfoRows: ListItem[] = [
        { id: 'status', name: 'Installed · v1.0.0', data: {}, selectable: false },
        { id: 'first', name: 'First', data: {} },
        { id: 'note', name: 'Read only', data: {}, selectable: false },
        { id: 'last', name: 'Last', data: {} },
        { id: 'footer', name: 'Footer', data: {}, selectable: false },
      ];

      it('is skipped by ArrowDown, ArrowUp, Home and End', async () => {
        render(<Toolbox {...defaultProps} initialItems={withInfoRows} />);
        const searchInput = screen.getByPlaceholderText('Search');

        await user.keyboard('{ArrowDown}');
        expect(getActiveItem()).toHaveTextContent('First');
        await user.keyboard('{ArrowDown}');
        expect(getActiveItem()).toHaveTextContent('Last');
        await user.keyboard('{ArrowUp}');
        expect(getActiveItem()).toHaveTextContent('First');
        await user.keyboard('{End}');
        expect(getActiveItem()).toHaveTextContent('Last');
        await user.keyboard('{Home}');
        expect(getActiveItem()).toHaveTextContent('First');
        await user.keyboard('{ArrowUp}');
        expect(getActiveItem()).not.toBeInTheDocument();
        expect(searchInput).not.toHaveAttribute('aria-activedescendant');
      });

      it('leaves the highlight on the search box when no row can take it', async () => {
        render(<Toolbox {...defaultProps} initialItems={[withInfoRows[0]!]} />);

        await user.keyboard('{ArrowDown}');
        expect(getActiveItem()).not.toBeInTheDocument();
        expect(screen.getByPlaceholderText('Search')).not.toHaveAttribute('aria-activedescendant');
      });

      it('ignores a click and reports no hover', async () => {
        const onItemSelect = vi.fn();
        const onItemHover = vi.fn();
        render(
          <Toolbox
            {...defaultProps}
            initialItems={withInfoRows}
            onItemSelect={onItemSelect}
            onItemHover={onItemHover}
          />
        );

        await user.hover(screen.getByText('Installed · v1.0.0'));
        await user.click(screen.getByText('Installed · v1.0.0'));

        expect(onItemSelect).not.toHaveBeenCalled();
        expect(onItemHover).not.toHaveBeenCalled();
      });

      it('stays in the listbox as an option that cannot be chosen', () => {
        render(<Toolbox {...defaultProps} initialItems={withInfoRows} />);

        const status = screen.getByRole('option', { name: /Installed · v1\.0\.0/ });
        expect(status).toHaveAttribute('aria-disabled', 'true');
        expect(status).toHaveAttribute('aria-selected', 'false');
        expect(status.tagName).not.toBe('BUTTON');
        expect(screen.getByRole('option', { name: /First/ }).tagName).toBe('BUTTON');
      });

      it('keeps focus, and with it the arrow keys, in the search box when clicked', async () => {
        render(<Toolbox {...defaultProps} initialItems={withInfoRows} />);
        const searchInput = screen.getByPlaceholderText('Search');

        await user.click(screen.getByText('Installed · v1.0.0'));
        expect(searchInput).toHaveFocus();
        await user.keyboard('{ArrowDown}');
        expect(getActiveItem()).toHaveTextContent('First');
      });

      it('gives up the highlight when a refresh puts it on the row', async () => {
        const items: ListItem[] = [withInfoRows[1]!, withInfoRows[3]!];
        const { rerender } = render(<Toolbox {...defaultProps} initialItems={items} />);
        const searchInput = screen.getByPlaceholderText('Search');

        await user.keyboard('{ArrowDown}{ArrowDown}');
        expect(getActiveItem()).toHaveTextContent('Last');
        rerender(<Toolbox {...defaultProps} initialItems={withInfoRows.slice(1, 4)} />);

        expect(getActiveItem()).not.toBeInTheDocument();
        expect(searchInput).not.toHaveAttribute('aria-activedescendant');
        await user.keyboard('{ArrowDown}');
        expect(getActiveItem()).toHaveTextContent('First');
      });

      it('keeps focus in the search box when the host stops presses from bubbling', async () => {
        const { container } = render(<Toolbox {...defaultProps} initialItems={withInfoRows} />);
        // Below React's root listener, as a host's own wrapper would be.
        container.firstElementChild?.addEventListener('mousedown', (event) =>
          event.stopPropagation()
        );
        const searchInput = screen.getByPlaceholderText('Search');

        await user.click(screen.getByText('Installed · v1.0.0'));
        expect(searchInput).toHaveFocus();
      });
    });

    it('should work with ArrowDown after search filters results', async () => {
      render(<Toolbox {...defaultProps} />);

      const searchInput = screen.getByPlaceholderText('Search');
      await user.type(searchInput, 'Child');

      // Wait for search results
      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // ArrowDown from search into filtered results
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Child 1');
    });

    it('should navigate into children with ArrowRight on item with children', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to Item 2 (has children)
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 2');

      // ArrowRight should drill into children
      await user.keyboard('{ArrowRight}');
      expect(screen.getByText('Child 1')).toBeInTheDocument();
      expect(screen.queryByText('Item 1')).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Item 2, items: 1');
    });

    it('should not navigate with ArrowRight on leaf item', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to Item 1 (no children)
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 1');

      // ArrowRight should do nothing
      await user.keyboard('{ArrowRight}');
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();
    });

    it('should navigate back with ArrowLeft when in nested view', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} />);

      // Navigate to Item 2 and drill in with ArrowRight
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowRight}');
      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // Advance past transition duration (150ms)
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Highlight a child
      await timedUser.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Child 1');

      // ArrowLeft should go back to parent
      await timedUser.keyboard('{ArrowLeft}');
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();

      vi.useRealTimers();
    });

    it('should wrap to first item when ArrowDown is pressed at last item', async () => {
      render(<Toolbox {...defaultProps} />);

      // Navigate to last item (Item 2)
      await user.keyboard('{ArrowDown}');
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 2');

      // ArrowDown at last item should wrap to first
      await user.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Item 1');
    });

    it('lets Tab and Shift+Tab follow the page focus order inside a category', async () => {
      render(
        <>
          <Toolbox {...defaultProps} />
          <button type="button">After toolbox</button>
        </>
      );
      const searchInput = screen.getByPlaceholderText('Search');

      await user.click(screen.getByText('Item 2'));
      expect(searchInput).toHaveFocus();

      await user.keyboard('{Shift>}{Tab}{/Shift}');
      expect(screen.getByRole('button', { name: 'Back' })).toHaveFocus();

      await user.tab();
      await user.type(searchInput, 'Child');
      await user.tab();
      expect(screen.getByRole('button', { name: 'Clear search' })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'After toolbox' })).toHaveFocus();
    });

    it('should navigate back with ArrowLeft from empty search input in nested view', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} />);

      // Navigate into children
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowRight}');
      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // Advance past transition duration
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Focus is on search input (activeIndex === -1), search is empty
      // ArrowLeft should navigate back
      await timedUser.keyboard('{ArrowLeft}');
      expect(screen.getByText('Item 1')).toBeInTheDocument();
      expect(screen.getByText('Item 2')).toBeInTheDocument();

      vi.useRealTimers();
    });

    it('should not navigate back with ArrowLeft when search has text', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} />);

      // Navigate into children
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowRight}');
      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // Advance past transition duration
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Type in search box
      const searchInput = screen.getByPlaceholderText('Search');
      await timedUser.type(searchInput, 'Child');

      // ArrowLeft should not navigate back — allow cursor movement in search
      await timedUser.keyboard('{ArrowLeft}');
      expect(screen.queryByText('Item 1')).not.toBeInTheDocument();
      expect(screen.getByText('Child 1')).toBeInTheDocument();

      vi.useRealTimers();
    });
  });

  describe('Callbacks', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should call onBack callback when navigating back', async () => {
      const onBack = vi.fn();
      render(<Toolbox {...defaultProps} onBack={onBack} />);

      // Navigate to children
      await user.click(screen.getByText('Item 2'));

      // Click back
      await user.click(screen.getByRole('button', { name: /back/i }));

      expect(onBack).toHaveBeenCalled();
    });
  });

  describe('Active index restoration on back navigation', () => {
    const nestedItems: ListItem[] = [
      {
        id: 'item-1',
        name: 'Item 1',
        data: {},
        icon: { name: 'star' },
      },
      {
        id: 'item-2',
        name: 'Item 2',
        data: {},
        icon: { name: 'star' },
      },
      {
        id: 'category',
        name: 'Category',
        data: {},
        icon: { name: 'folder' },
        children: [
          {
            id: 'child-1',
            name: 'Child 1',
            data: {},
            icon: { name: 'file' },
          },
          {
            id: 'subcategory',
            name: 'Subcategory',
            data: {},
            icon: { name: 'folder' },
            children: [
              {
                id: 'grandchild-1',
                name: 'Grandchild 1',
                data: {},
                icon: { name: 'file' },
              },
            ],
          },
        ],
      },
      {
        id: 'item-3',
        name: 'Item 3',
        data: {},
        icon: { name: 'star' },
      },
    ];

    const getActiveItem = () => document.querySelector('[aria-selected="true"]');

    it('should restore active index when navigating back via keyboard (ArrowLeft)', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} initialItems={nestedItems} />);

      // Navigate to Category (3rd item)
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Category');

      // Enter the category
      await timedUser.keyboard('{ArrowRight}');
      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // Wait for transition
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Navigate back
      await timedUser.keyboard('{ArrowLeft}');

      // Should restore to Category (the item we entered from)
      expect(getActiveItem()).toHaveTextContent('Category');

      vi.useRealTimers();
    });

    it('should restore active index when navigating back via mouse click', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} initialItems={nestedItems} />);

      // Click Category to enter it (mouse click)
      await timedUser.click(screen.getByText('Category'));
      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // Wait for transition
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Click back button
      await timedUser.click(screen.getByRole('button', { name: /back/i }));

      // Should restore to Category
      expect(getActiveItem()).toHaveTextContent('Category');

      vi.useRealTimers();
    });

    it('should restore correct index through multiple levels of nesting', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} initialItems={nestedItems} />);

      // Navigate to Category and enter it
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Category');
      await timedUser.keyboard('{ArrowRight}');
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Navigate to Subcategory and enter it
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Subcategory');
      await timedUser.keyboard('{ArrowRight}');
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Should be in Subcategory now
      expect(screen.getByText('Grandchild 1')).toBeInTheDocument();

      // Go back to Category level — should restore Subcategory
      await timedUser.keyboard('{ArrowLeft}');
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(getActiveItem()).toHaveTextContent('Subcategory');

      // Go back to root — should restore Category
      await timedUser.keyboard('{ArrowLeft}');
      expect(getActiveItem()).toHaveTextContent('Category');

      vi.useRealTimers();
    });

    it('should reset to search bar on back if search was active when entering', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      // Use onSearch that returns the category item so we can enter it from search
      const categoryItem = nestedItems.find((i) => i.id === 'category')!;
      const onSearch = vi.fn().mockResolvedValue([categoryItem]);

      render(<Toolbox {...defaultProps} initialItems={nestedItems} onSearch={onSearch} />);

      // Search for "Category"
      const searchInput = screen.getByPlaceholderText('Search');
      await timedUser.type(searchInput, 'cat');

      // Navigate to Category result and enter it
      await timedUser.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Category');
      await timedUser.keyboard('{Enter}');
      await act(() => vi.advanceTimersByTimeAsync(200));

      expect(screen.getByText('Child 1')).toBeInTheDocument();

      // Navigate back
      await timedUser.keyboard('{ArrowLeft}');

      // Should reset to search bar, not restore the search result index
      expect(getActiveItem()).not.toBeInTheDocument();
      expect(searchInput).toHaveFocus();

      vi.useRealTimers();
    });

    it('should produce same restoration behavior for keyboard Enter and mouse click', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      // Test keyboard path
      const { unmount } = render(<Toolbox {...defaultProps} initialItems={nestedItems} />);

      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      await timedUser.keyboard('{ArrowDown}');
      expect(getActiveItem()).toHaveTextContent('Category');
      await timedUser.keyboard('{Enter}');
      await act(() => vi.advanceTimersByTimeAsync(200));
      await timedUser.keyboard('{ArrowLeft}');
      const keyboardRestoredItem = getActiveItem();

      unmount();

      // Test mouse path
      render(<Toolbox {...defaultProps} initialItems={nestedItems} />);

      await timedUser.click(screen.getByText('Category'));
      await act(() => vi.advanceTimersByTimeAsync(200));
      await timedUser.click(screen.getByRole('button', { name: /back/i }));
      const mouseRestoredItem = getActiveItem();

      // Both should restore to Category
      expect(keyboardRestoredItem).toHaveTextContent('Category');
      expect(mouseRestoredItem).toHaveTextContent('Category');

      vi.useRealTimers();
    });
  });

  describe('Smart item updates (initialItems prop changes)', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should update items when at root level and initialItems change', () => {
      const initialItems: ListItem[] = [
        {
          id: 'item-1',
          name: 'Initial Item 1',
          data: {},
          icon: { name: 'star' },
        },
      ];

      const { rerender } = render(<Toolbox {...defaultProps} initialItems={initialItems} />);

      expect(screen.getByText('Initial Item 1')).toBeInTheDocument();

      const updatedItems: ListItem[] = [
        {
          id: 'item-1',
          name: 'Updated Item 1',
          data: {},
          icon: { name: 'star' },
        },
        {
          id: 'item-2',
          name: 'New Item 2',
          data: {},
          icon: { name: 'favorite' },
        },
      ];

      rerender(<Toolbox {...defaultProps} initialItems={updatedItems} />);

      // Should show updated items
      expect(screen.getByText('Updated Item 1')).toBeInTheDocument();
      expect(screen.getByText('New Item 2')).toBeInTheDocument();
    });

    it('should preserve navigation and update children when initialItems change during nested view', async () => {
      const v1Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent v1',
          data: {},
          icon: { name: 'folder' },
          children: [
            {
              id: 'child-1',
              name: 'Child v1',
              data: {},
              icon: { name: 'file' },
            },
          ],
        },
      ];

      const { rerender } = render(<Toolbox {...defaultProps} initialItems={v1Items} />);

      // Navigate to children
      await user.click(screen.getByText('Parent v1'));
      expect(screen.getByText('Child v1')).toBeInTheDocument();
      expect(screen.getByText('Parent v1')).toBeInTheDocument(); // Title

      // Update items while in nested view
      const v2Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent v2 Updated',
          data: {},
          icon: { name: 'folder' },
          children: [
            {
              id: 'child-1',
              name: 'Child v2 Updated',
              data: {},
              icon: { name: 'file' },
            },
            {
              id: 'child-2',
              name: 'New Child',
              data: {},
              icon: { name: 'file' },
            },
          ],
        },
      ];

      rerender(<Toolbox {...defaultProps} initialItems={v2Items} />);

      // Should still be in children view with updated data
      expect(screen.getByText('Child v2 Updated')).toBeInTheDocument();
      expect(screen.getByText('New Child')).toBeInTheDocument();
      // Title should update to new parent name
      expect(screen.getByText('Parent v2 Updated')).toBeInTheDocument();
      // Should not navigate back to root
      expect(screen.queryByText('Test Toolbox')).not.toBeInTheDocument();
    });

    it('should keep stale items when parent is removed from initialItems', async () => {
      const v1Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent 1',
          data: {},
          icon: { name: 'folder' },
          children: [
            {
              id: 'child-1',
              name: 'Original Child',
              data: {},
              icon: { name: 'file' },
            },
          ],
        },
      ];

      const { rerender } = render(<Toolbox {...defaultProps} initialItems={v1Items} />);

      // Navigate to children
      await user.click(screen.getByText('Parent 1'));
      expect(screen.getByText('Original Child')).toBeInTheDocument();

      // Update items - remove parent
      const v2Items: ListItem[] = [
        {
          id: 'parent-2',
          name: 'Different Parent',
          data: {},
          icon: { name: 'folder' },
        },
      ];

      rerender(<Toolbox {...defaultProps} initialItems={v2Items} />);

      // Should keep showing original child (stale data)
      expect(screen.getByText('Original Child')).toBeInTheDocument();
      // User can still navigate back and see updated items
      await user.click(screen.getByRole('button', { name: /back/i }));
      expect(screen.getByText('Different Parent')).toBeInTheDocument();
      expect(screen.queryByText('Parent 1')).not.toBeInTheDocument();
    });

    it('should update navigation stack with refreshed parent data', async () => {
      const v1Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent v1',
          data: {},
          icon: { name: 'folder' },
          children: [
            {
              id: 'child-1',
              name: 'Child 1',
              data: {},
              icon: { name: 'file' },
              children: [
                {
                  id: 'grandchild-1',
                  name: 'Grandchild v1',
                  data: {},
                  icon: { name: 'file' },
                },
              ],
            },
          ],
        },
      ];

      const { rerender } = render(<Toolbox {...defaultProps} initialItems={v1Items} />);

      // Navigate: Root -> Parent -> Child
      await user.click(screen.getByText('Parent v1'));
      await user.click(screen.getByText('Child 1'));
      expect(screen.getByText('Grandchild v1')).toBeInTheDocument();

      // Update items while at deepest level
      const v2Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent v2 Updated',
          data: {},
          icon: { name: 'folder' },
          children: [
            {
              id: 'child-1',
              name: 'Child 1 Updated',
              data: {},
              icon: { name: 'file' },
              children: [
                {
                  id: 'grandchild-1',
                  name: 'Grandchild v2 Updated',
                  data: {},
                  icon: { name: 'file' },
                },
              ],
            },
          ],
        },
      ];

      rerender(<Toolbox {...defaultProps} initialItems={v2Items} />);

      // Should show updated grandchild
      expect(screen.getByText('Grandchild v2 Updated')).toBeInTheDocument();

      // Navigate back once
      await user.click(screen.getByRole('button', { name: /back/i }));

      // Should show updated child
      expect(screen.getByText('Child 1 Updated')).toBeInTheDocument();

      // Navigate back again
      await user.click(screen.getByRole('button', { name: /back/i }));

      // Should show updated parent
      expect(screen.getByText('Parent v2 Updated')).toBeInTheDocument();
    });

    it('should handle dynamic children (function) when initialItems update', async () => {
      const dynamicChildrenFn = vi.fn().mockResolvedValue([
        {
          id: 'dynamic-child-1',
          name: 'Dynamically Loaded Child',
          data: {},
          icon: { name: 'file' },
        },
      ]);

      const v1Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent with Dynamic Children',
          data: {},
          icon: { name: 'folder' },
          children: dynamicChildrenFn,
        },
      ];

      const { rerender } = render(<Toolbox {...defaultProps} initialItems={v1Items} />);

      // Navigate to trigger dynamic loading
      await user.click(screen.getByText('Parent with Dynamic Children'));
      expect(dynamicChildrenFn).toHaveBeenCalledWith('parent-1', 'Parent with Dynamic Children');
      expect(screen.getByText('Dynamically Loaded Child')).toBeInTheDocument();

      // Update items - parent still has function-based children
      const v2Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent Updated',
          data: {},
          icon: { name: 'folder' },
          children: dynamicChildrenFn, // Same function reference
        },
      ];

      rerender(<Toolbox {...defaultProps} initialItems={v2Items} />);

      // Should keep showing the dynamically loaded children
      // (not re-fetch since children are already loaded)
      expect(screen.getByText('Dynamically Loaded Child')).toBeInTheDocument();
      // Title should update
      expect(screen.getByText('Parent Updated')).toBeInTheDocument();
      // Should not call the function again
      expect(dynamicChildrenFn).toHaveBeenCalledTimes(1);
    });

    it('should not trigger updates when initialItems reference is the same', () => {
      const items: ListItem[] = [
        {
          id: 'item-1',
          name: 'Item 1',
          data: {},
          icon: { name: 'star' },
        },
      ];

      const { rerender } = render(<Toolbox {...defaultProps} initialItems={items} />);

      expect(screen.getByText('Item 1')).toBeInTheDocument();

      // Rerender with same reference
      rerender(<Toolbox {...defaultProps} initialItems={items} />);

      // Should still show the same item (no re-render issues)
      expect(screen.getByText('Item 1')).toBeInTheDocument();
    });

    it('should update items when multiple properties change at once', async () => {
      const v1Items: ListItem[] = [
        {
          id: 'item-1',
          name: 'Item 1',
          data: { value: 'v1' },
          icon: { name: 'star' },
          color: 'red',
        },
      ];

      const { rerender } = render(<Toolbox {...defaultProps} initialItems={v1Items} />);

      expect(screen.getByText('Item 1')).toBeInTheDocument();

      // Update with all properties changed
      const v2Items: ListItem[] = [
        {
          id: 'item-1',
          name: 'Item 1 Updated',
          data: { value: 'v2' },
          icon: { name: 'favorite' },
          color: 'blue',
          description: 'New description',
        },
      ];

      rerender(<Toolbox {...defaultProps} initialItems={v2Items} />);

      // Should show updated item
      expect(screen.getByText('Item 1 Updated')).toBeInTheDocument();
      expect(screen.queryByText('Item 1')).not.toBeInTheDocument();
    });

    it('should handle adding and removing items at nested level', async () => {
      const v1Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent',
          data: {},
          icon: { name: 'folder' },
          children: [
            {
              id: 'child-1',
              name: 'Child 1',
              data: {},
              icon: { name: 'file' },
            },
            {
              id: 'child-2',
              name: 'Child 2',
              data: {},
              icon: { name: 'file' },
            },
          ],
        },
      ];

      const { rerender } = render(<Toolbox {...defaultProps} initialItems={v1Items} />);

      // Navigate to children
      await user.click(screen.getByText('Parent'));
      expect(screen.getByText('Child 1')).toBeInTheDocument();
      expect(screen.getByText('Child 2')).toBeInTheDocument();

      // Update: remove child-1, add child-3
      const v2Items: ListItem[] = [
        {
          id: 'parent-1',
          name: 'Parent',
          data: {},
          icon: { name: 'folder' },
          children: [
            {
              id: 'child-2',
              name: 'Child 2',
              data: {},
              icon: { name: 'file' },
            },
            {
              id: 'child-3',
              name: 'Child 3',
              data: {},
              icon: { name: 'file' },
            },
          ],
        },
      ];

      rerender(<Toolbox {...defaultProps} initialItems={v2Items} />);

      // Should show updated children list
      expect(screen.queryByText('Child 1')).not.toBeInTheDocument();
      expect(screen.getByText('Child 2')).toBeInTheDocument();
      expect(screen.getByText('Child 3')).toBeInTheDocument();
    });

    describe('a category listed under several parents', () => {
      const leaf = (id: string, name: string): ListItem => ({ id, name, data: {} });
      // `Shared` sits under Parent A and, one level deeper, under Parent B > Group B.
      const tree = (version: string, groupB = true): ListItem[] => [
        {
          id: 'parent-a',
          name: 'Parent A',
          data: {},
          children: [
            { id: 'shared', name: 'Shared', data: {}, children: [leaf('a-leaf', `A ${version}`)] },
          ],
        },
        {
          id: 'parent-b',
          name: 'Parent B',
          data: {},
          children: [
            leaf('b-other', `B other ${version}`),
            ...(groupB
              ? [
                  {
                    id: 'group-b',
                    name: 'Group B',
                    data: {},
                    children: [
                      leaf('group-b-other', `Group B other ${version}`),
                      {
                        id: 'shared',
                        name: 'Shared',
                        data: {},
                        children: [leaf('b-leaf', `B ${version}`)],
                      },
                    ],
                  },
                ]
              : []),
          ],
        },
      ];
      const pathIds = (fn: ReturnType<typeof vi.fn>) =>
        (fn.mock.lastCall as unknown as [{ categoryPath: ListItem[] }])[0].categoryPath.map(
          (category) => category.id
        );

      it('stays on the route taken when the tree refreshes', async () => {
        const getSearchEmptySuggestions = vi.fn(() => null);
        const props = { ...defaultProps, getSearchEmptySuggestions };
        const { rerender } = render(<Toolbox {...props} initialItems={tree('v1')} />);

        await user.click(screen.getByText('Parent B'));
        await user.click(await screen.findByText('Group B'));
        await user.click(await screen.findByText('Shared'));
        expect(await screen.findByText('B v1')).toBeInTheDocument();

        rerender(<Toolbox {...props} initialItems={tree('v2')} />);

        expect(await screen.findByText('B v2')).toBeInTheDocument();
        expect(screen.queryByText('A v2')).not.toBeInTheDocument();

        await user.type(screen.getByPlaceholderText('Search'), 'xyz');
        expect(pathIds(getSearchEmptySuggestions)).toEqual(['parent-b', 'group-b', 'shared']);

        await user.click(screen.getByRole('button', { name: /back/i }));
        expect(await screen.findByText('Group B other v2')).toBeInTheDocument();
      });

      it('keeps a removed category on the route and picks it up again once it returns', async () => {
        const getSearchEmptySuggestions = vi.fn(() => null);
        const props = { ...defaultProps, getSearchEmptySuggestions };
        const { rerender } = render(<Toolbox {...props} initialItems={tree('v1')} />);

        await user.click(screen.getByText('Parent B'));
        await user.click(await screen.findByText('Group B'));
        await user.click(await screen.findByText('Shared'));

        rerender(<Toolbox {...props} initialItems={tree('v2', false)} />);

        // The route is broken above `Shared`, so its stale items stay.
        expect(screen.getByText('B v1')).toBeInTheDocument();
        await user.type(screen.getByPlaceholderText('Search'), 'xyz');
        expect(pathIds(getSearchEmptySuggestions)).toEqual(['parent-b', 'group-b', 'shared']);
        await user.clear(screen.getByPlaceholderText('Search'));

        rerender(<Toolbox {...props} initialItems={tree('v3')} />);

        expect(await screen.findByText('B v3')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /back/i }));
        expect(await screen.findByText('Group B other v3')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /back/i }));
        expect(await screen.findByText('B other v3')).toBeInTheDocument();
      });
    });

    describe('how a category was reached', () => {
      const groupB = (version: string): ListItem => ({
        id: 'group-b',
        name: 'Group B',
        data: {},
        children: [{ id: 'g-leaf', name: `G ${version}`, data: {} }],
      });
      const tree = (version: string, nested = false): ListItem[] => [
        { id: 'other', name: 'Other', data: {} },
        {
          id: 'parent-b',
          name: 'Parent B',
          data: {},
          children: nested
            ? [{ id: 'wrapper', name: 'Wrapper', data: {}, children: [groupB(version)] }]
            : [groupB(version)],
        },
      ];

      it('does not move a category clicked in the list onto a deeper copy', async () => {
        const { rerender } = render(<Toolbox {...defaultProps} initialItems={tree('v1')} />);

        await user.click(screen.getByText('Parent B'));
        await user.click(await screen.findByText('Group B'));
        expect(await screen.findByText('G v1')).toBeInTheDocument();

        // Group B is no longer a direct child of Parent B, only a descendant.
        rerender(<Toolbox {...defaultProps} initialItems={tree('v2', true)} />);

        expect(screen.getByText('G v1')).toBeInTheDocument();
        expect(screen.queryByText('G v2')).not.toBeInTheDocument();
      });

      it('refreshes a category opened from search results', async () => {
        const v1 = tree('v1');
        const onSearch = vi.fn().mockResolvedValue([(v1[1]!.children as ListItem[])[0]!]);
        const { rerender } = render(
          <Toolbox {...defaultProps} initialItems={v1} onSearch={onSearch} />
        );

        await user.type(screen.getByPlaceholderText('Search'), 'group');
        await user.click(await screen.findByText('Group B'));
        expect(await screen.findByText('G v1')).toBeInTheDocument();

        rerender(<Toolbox {...defaultProps} initialItems={tree('v2')} onSearch={onSearch} />);

        expect(await screen.findByText('G v2')).toBeInTheDocument();
      });

      it('refreshes a nested category opened by initialCategoryId', async () => {
        const { rerender } = render(
          <Toolbox {...defaultProps} initialItems={tree('v1')} initialCategoryId="group-b" />
        );
        expect(await screen.findByText('G v1')).toBeInTheDocument();

        rerender(
          <Toolbox {...defaultProps} initialItems={tree('v2')} initialCategoryId="group-b" />
        );

        expect(await screen.findByText('G v2')).toBeInTheDocument();
      });
    });
  });

  describe('Scroll position preservation', () => {
    const scrollableItems: ListItem[] = [
      {
        id: 'category-a',
        name: 'Category A',
        data: {},
        icon: { name: 'folder' },
        children: Array.from({ length: 20 }, (_, i) => ({
          id: `a-child-${i}`,
          name: `A Child ${i}`,
          data: {},
          icon: { name: 'file' },
        })),
      },
      {
        id: 'category-b',
        name: 'Category B',
        data: {},
        icon: { name: 'folder' },
        children: [
          {
            id: 'b-sub',
            name: 'B Subcategory',
            data: {},
            icon: { name: 'folder' },
            children: [
              { id: 'b-grandchild', name: 'B Grandchild', data: {}, icon: { name: 'file' } },
            ],
          },
        ],
      },
    ];

    const getListContainer = () => screen.getByRole('listbox') as HTMLDivElement;

    const scrollList = (top: number) => {
      const el = getListContainer();
      el.scrollTop = top;
      el.dispatchEvent(new Event('scroll'));
    };

    it('restores the exact scrollTop on back navigation', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} initialItems={scrollableItems} />);

      // Scroll the root list to 240.
      act(() => scrollList(240));

      // Enter Category A.
      await timedUser.click(screen.getByText('Category A'));
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Fresh entry: child list is at top.
      expect(getListContainer().scrollTop).toBe(0);

      // Scroll the child list so we can tell whether we restore the parent's position.
      act(() => scrollList(80));

      // Back out.
      await timedUser.click(screen.getByRole('button', { name: /back/i }));
      await act(() => vi.advanceTimersByTimeAsync(200));

      expect(getListContainer().scrollTop).toBe(240);

      vi.useRealTimers();
    });

    it('scrolls to top when entering a branch for the first time', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} initialItems={scrollableItems} />);

      act(() => scrollList(320));

      await timedUser.click(screen.getByText('Category B'));
      await act(() => vi.advanceTimersByTimeAsync(200));

      expect(getListContainer().scrollTop).toBe(0);

      vi.useRealTimers();
    });

    it('restores independent scroll positions through multiple levels', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(<Toolbox {...defaultProps} initialItems={scrollableItems} />);

      // Root scrolled to 150.
      act(() => scrollList(150));

      // Push into Category B.
      await timedUser.click(screen.getByText('Category B'));
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(getListContainer().scrollTop).toBe(0);
      act(() => scrollList(60));

      // Push into B Subcategory.
      await timedUser.click(screen.getByText('B Subcategory'));
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(getListContainer().scrollTop).toBe(0);

      // Back to B — restores 60.
      await timedUser.click(screen.getByRole('button', { name: /back/i }));
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(getListContainer().scrollTop).toBe(60);

      // Back to root — restores 150.
      await timedUser.click(screen.getByRole('button', { name: /back/i }));
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(getListContainer().scrollTop).toBe(150);

      vi.useRealTimers();
    });

    it('does not record scrollTop captured during an active search', async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      const categoryA = scrollableItems[0]!;
      const onSearch = vi.fn().mockResolvedValue([categoryA]);

      render(<Toolbox {...defaultProps} initialItems={scrollableItems} onSearch={onSearch} />);

      // Open search and let search-result scroll happen.
      const searchInput = screen.getByPlaceholderText('Search');
      await timedUser.type(searchInput, 'cat');
      await act(() => vi.advanceTimersByTimeAsync(200));
      act(() => scrollList(500));

      // Push into Category A from search results.
      await timedUser.click(screen.getByText('Category A'));
      await act(() => vi.advanceTimersByTimeAsync(200));

      // Back out — should restore to 0 (search-time scroll is not stored).
      await timedUser.click(screen.getByRole('button', { name: /back/i }));
      await act(() => vi.advanceTimersByTimeAsync(200));
      expect(getListContainer().scrollTop).toBe(0);

      vi.useRealTimers();
    });

    it('clears the navigation stack on close', async () => {
      const onClose = vi.fn();
      const { unmount } = render(
        <Toolbox {...defaultProps} initialItems={scrollableItems} onClose={onClose} />
      );

      await userEvent.setup().click(screen.getByText('Category A'));
      expect(screen.getByRole('button', { name: /back/i })).toBeInTheDocument();

      // Escape at the root would close — but we're nested, so Escape goes back.
      // Trigger close via click-outside instead.
      await userEvent.setup().click(document.body);
      expect(onClose).toHaveBeenCalled();

      unmount();

      // Re-mount: stack state is a brand-new instance; no back button is shown
      // and the root list renders from scratch.
      render(<Toolbox {...defaultProps} initialItems={scrollableItems} onClose={onClose} />);
      expect(screen.queryByRole('button', { name: /back/i })).not.toBeInTheDocument();
      expect(screen.getByText('Category A')).toBeInTheDocument();
    });
  });

  describe('childrenLoading', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('renders skeletons when drilling into an item with childrenLoading=true and empty children', async () => {
      const items: ListItem[] = [
        {
          id: 'parent',
          name: 'Loading Parent',
          data: {},
          children: [],
          childrenLoading: true,
        },
      ];

      render(<Toolbox {...defaultProps} initialItems={items} />);
      await user.click(screen.getByText('Loading Parent'));

      expect(screen.getAllByTestId('list-item-skeleton')).toHaveLength(3);
      expect(screen.queryByText('No nodes found')).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('renders preemptive section headers when childrenLoading provides sections', async () => {
      const items: ListItem[] = [
        {
          id: 'parent',
          name: 'Loading Parent',
          data: {},
          children: [],
          childrenLoading: { sections: [{ name: 'Published', count: 2 }] },
        },
      ];

      render(<Toolbox {...defaultProps} initialItems={items} />);
      await user.click(screen.getByText('Loading Parent'));

      expect(screen.getByText('Published')).toBeInTheDocument();
      expect(screen.getAllByTestId('list-item-skeleton')).toHaveLength(2);
    });

    it('appends skeletons after partially-loaded children to signal "more on the way"', async () => {
      // Multi-source categories load progressively — Apollo keeps showing
      // skeletons as long as the parent flags `childrenLoading`, so the user
      // knows additional items are still arriving.
      const items: ListItem[] = [
        {
          id: 'parent',
          name: 'Loading Parent',
          data: {},
          children: [{ id: 'child', name: 'Real Child', data: {} }],
          childrenLoading: true,
        },
      ];

      render(<Toolbox {...defaultProps} initialItems={items} />);
      await user.click(screen.getByText('Loading Parent'));

      expect(screen.getByText('Real Child')).toBeInTheDocument();
      expect(screen.getAllByTestId('list-item-skeleton')).toHaveLength(3);
    });

    it('skips skeleton sentinels when navigating via arrow keys', async () => {
      // Skeletons are presentational — keyboard nav must land on the real
      // item, not on placeholder rows. Without the fix, ArrowDown would set
      // the active descendant to a skeleton row.
      vi.useFakeTimers({ shouldAdvanceTime: true });
      const timedUser = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      render(
        <Toolbox
          {...defaultProps}
          initialItems={[
            {
              id: 'parent',
              name: 'Loading Parent',
              data: {},
              children: [{ id: 'real-child', name: 'Real Child', data: {} }],
              childrenLoading: true,
            } as ListItem,
          ]}
        />
      );
      await timedUser.click(screen.getByText('Loading Parent'));
      // Wait past the forward-transition timeout so the new level has stably
      // rendered and the search bar is back in focus.
      await act(() => vi.advanceTimersByTimeAsync(200));

      await timedUser.keyboard('{ArrowDown}');

      const activeItem = document.querySelector('[aria-selected="true"]');
      expect(activeItem).toHaveAttribute('id', 'toolbox-item-real-child');

      vi.useRealTimers();
    });

    it('does not call onItemSelect or onItemHover for skeleton clicks/hovers', async () => {
      const onItemSelect = vi.fn();
      const onItemHover = vi.fn();
      const items: ListItem[] = [
        {
          id: 'parent',
          name: 'Loading Parent',
          data: {},
          children: [],
          childrenLoading: true,
        },
      ];

      render(
        <Toolbox
          {...defaultProps}
          initialItems={items}
          onItemSelect={onItemSelect}
          onItemHover={onItemHover}
        />
      );
      await user.click(screen.getByText('Loading Parent'));

      const skeletonRows = screen.getAllByTestId('list-item-skeleton');
      // Click the skeleton's parent <button> (the row), not the inner div.
      const firstRow = skeletonRows[0]!.parentElement!;
      await user.click(firstRow);
      await user.hover(firstRow);

      expect(onItemSelect).not.toHaveBeenCalled();
      expect(onItemHover).not.toHaveBeenCalled();
    });

    it('suppresses skeletons during search', async () => {
      const items: ListItem[] = [
        {
          id: 'parent',
          name: 'Loading Parent',
          data: {},
          children: [{ id: 'child', name: 'Real Child', data: {} }],
          childrenLoading: true,
        },
      ];

      render(<Toolbox {...defaultProps} initialItems={items} />);
      await user.click(screen.getByText('Loading Parent'));
      expect(screen.getAllByTestId('list-item-skeleton').length).toBeGreaterThan(0);

      await user.type(screen.getByPlaceholderText('Search'), 'Real');
      expect(screen.queryByTestId('list-item-skeleton')).not.toBeInTheDocument();
    });
  });
});
