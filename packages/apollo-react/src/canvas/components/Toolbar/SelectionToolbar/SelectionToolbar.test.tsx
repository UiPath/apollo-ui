import { setupI18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, userEvent } from '../../../utils/testing';
import { SelectionToolbar, SelectionToolbarContent } from './SelectionToolbar';
import type { SelectionToolbarAction, SelectionToolbarProps } from './SelectionToolbar.types';

// React Flow's NodeToolbar draws into a live instance; only it is replaced, to see what it is given.
const nodeToolbarProps = vi.fn();
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@uipath/apollo-react/canvas/xyflow/react')>()),
  NodeToolbar: ({ children, ...rest }: { children: React.ReactNode }) => {
    nodeToolbarProps(rest);
    return <div>{children}</div>;
  },
}));

const action = (id: string, label: string, over: Partial<SelectionToolbarAction> = {}) => ({
  id,
  icon: 'copy',
  label,
  onAction: vi.fn(),
  ...over,
});

const renderContent = (over: Partial<SelectionToolbarProps> = {}) => {
  const props: SelectionToolbarProps = {
    nodeIds: ['a', 'b'],
    actions: [action('tidy', 'Tidy selected')],
    overflowActions: [action('copy', 'Copy'), action('delete', 'Delete', { disabled: true })],
    ...over,
  };
  render(<SelectionToolbarContent {...props} />);
  return props;
};

describe('SelectionToolbar', () => {
  it('stays hidden for one node, which keeps its own node toolbar, and for none', () => {
    const { rerender } = render(<SelectionToolbar nodeIds={['a']} actions={[action('x', 'X')]} />);
    expect(screen.queryByTestId('selection-toolbar')).toBeNull();
    rerender(<SelectionToolbar nodeIds={[]} actions={[action('x', 'X')]} />);
    expect(screen.queryByTestId('selection-toolbar')).toBeNull();
  });

  it("anchors to the whole selection, overriding NodeToolbar's hide-on-multi-select default", () => {
    nodeToolbarProps.mockClear();
    render(<SelectionToolbar nodeIds={['a', 'b', 'c']} actions={[action('x', 'X')]} />);
    expect(nodeToolbarProps).toHaveBeenCalledWith(
      expect.objectContaining({ nodeId: ['a', 'b', 'c'], isVisible: true })
    );
  });
});

describe('SelectionToolbarContent', () => {
  it('names the toolbar and its buttons', () => {
    renderContent({ ariaLabel: 'Actions for the selected elements' });
    expect(
      screen.getByRole('toolbar', { name: 'Actions for the selected elements' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tidy selected' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'More options' })).toBeInTheDocument();
  });

  it('runs a button with the selected node ids', async () => {
    const { actions } = renderContent();
    await userEvent.click(screen.getByRole('button', { name: 'Tidy selected' }));
    expect(actions[0]?.onAction).toHaveBeenCalledTimes(1);
    expect(actions[0]?.onAction).toHaveBeenCalledWith(['a', 'b']);
  });

  it('runs a button with the latest node ids, though the buttons are not rebuilt for them', async () => {
    const actions = [action('tidy', 'Tidy selected')];
    const { rerender } = render(<SelectionToolbarContent nodeIds={['a', 'b']} actions={actions} />);
    rerender(<SelectionToolbarContent nodeIds={['a', 'b', 'c']} actions={actions} />);
    await userEvent.click(screen.getByRole('button', { name: 'Tidy selected' }));
    expect(actions[0]?.onAction).toHaveBeenCalledWith(['a', 'b', 'c']);
  });

  it('keeps a press on the bar itself from panning or dragging the canvas', () => {
    renderContent();
    expect(screen.getByTestId('selection-toolbar')).toHaveClass('nodrag', 'nopan');
  });

  it('shows a disabled button rather than hiding it, so the toolbar keeps its width', () => {
    renderContent({ actions: [action('tidy', 'Tidy selected', { disabled: true })] });
    expect(screen.getByRole('button', { name: 'Tidy selected' })).toBeDisabled();
  });

  it('opens the overflow to the right, as the node toolbar does, and runs an item', async () => {
    const { overflowActions } = renderContent();
    await userEvent.click(screen.getByRole('button', { name: 'More options' }));
    const menu = screen.getByRole('menu');
    expect(menu).toHaveAttribute('data-side', 'right');
    expect(screen.getByTestId('selection-toolbar-delete')).toHaveAttribute('data-disabled');

    await userEvent.click(screen.getByRole('menuitem', { name: 'Copy' }));
    expect(overflowActions?.[0]?.onAction).toHaveBeenCalledWith(['a', 'b']);
  });

  it('opens the overflow without blocking the canvas, as a modal menu would', async () => {
    renderContent();
    await userEvent.click(screen.getByRole('button', { name: 'More options' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(document.body.style.pointerEvents).not.toBe('none');
  });

  it('marks a button or overflow item whose panel is open as expanded', async () => {
    renderContent({
      actions: [action('tidy', 'Tidy selected', { isExpanded: true }), action('align', 'Align')],
      overflowActions: [action('copy', 'Copy', { isExpanded: true })],
    });

    expect(screen.getByRole('button', { name: 'Tidy selected' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Align' })).not.toHaveAttribute('aria-expanded');
    await userEvent.click(screen.getByTestId('selection-toolbar-overflow'));
    expect(screen.getByRole('menuitem', { name: 'Copy' })).toHaveAttribute('aria-expanded', 'true');
  });

  it("carries a button's and an overflow item's own test id", async () => {
    renderContent({
      actions: [action('tidy', 'Tidy selected', { testId: 'tidy-button' })],
      overflowActions: [action('copy', 'Copy', { testId: 'copy-item' }), action('cut', 'Cut')],
    });

    expect(screen.getByTestId('tidy-button')).toHaveAccessibleName('Tidy selected');
    await userEvent.click(screen.getByTestId('selection-toolbar-overflow'));
    expect(screen.getByTestId('copy-item')).toHaveTextContent('Copy');
    expect(screen.getByTestId('selection-toolbar-cut')).toHaveTextContent('Cut');
  });

  it('leaves the overflow out when it has no items', () => {
    renderContent({ overflowActions: [] });
    expect(screen.queryByTestId('selection-toolbar-overflow')).toBeNull();
  });

  // tailwind-merge dedupes only within one variant, so an unprefixed override would leave the menu's base classes standing.
  it("does not let apollo-wind's base menu classes leak past the overrides", async () => {
    renderContent();
    await userEvent.click(screen.getByRole('button', { name: 'More options' }));
    const menu = screen.getByRole('menu');
    expect(menu.className).toContain('future:rounded-md');
    expect(menu.className).not.toContain('future:rounded-lg');
    const item = screen.getByTestId('selection-toolbar-copy');
    expect(item.className).toContain('focus:text-(--canvas-foreground)');
    expect(item.className).not.toContain('focus:text-accent-foreground');
  });

  it('names the toolbar and its overflow from the catalog, and lets the props override them', () => {
    const i18n = setupI18n({
      locale: 'es',
      messages: {
        es: {
          'canvas.toolbar.selection_actions': 'Acciones de la selección',
          'canvas.toolbar.more_options': 'Más opciones',
        },
      },
    });
    const props: SelectionToolbarProps = {
      nodeIds: ['a', 'b'],
      actions: [],
      overflowActions: [action('copy', 'Copy')],
    };
    const { rerender } = render(
      <I18nProvider i18n={i18n}>
        <SelectionToolbarContent {...props} />
      </I18nProvider>
    );
    expect(screen.getByRole('toolbar', { name: 'Acciones de la selección' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Más opciones' })).toBeInTheDocument();

    rerender(
      <I18nProvider i18n={i18n}>
        <SelectionToolbarContent {...props} ariaLabel="Group actions" overflowLabel="More" />
      </I18nProvider>
    );
    expect(screen.getByRole('toolbar', { name: 'Group actions' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument();
  });
});
