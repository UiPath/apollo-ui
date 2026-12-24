import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { RowMenu, toolbarToMenuItems } from './RowMenu';

describe('toolbarToMenuItems', () => {
  it('lists the actions, a divider, then the overflow actions, and runs them for the node', () => {
    const onDelete = vi.fn();
    const items = toolbarToMenuItems('n1', {
      actions: [
        { id: 'delete', icon: 'trash', label: 'Delete', onAction: onDelete },
        { id: 'separator' as const },
      ],
      overflowActions: [{ id: 'copy', icon: 'copy', onAction: vi.fn(), disabled: true }],
    });
    expect(items.map((item) => ('type' in item ? 'divider' : item.id))).toEqual([
      'delete',
      'divider',
      'copy',
    ]);
    const [del, , copy] = items as { label: string; disabled?: boolean; onClick: () => void }[];
    expect(copy.label).toBe('copy');
    expect(copy.disabled).toBe(true);
    del.onClick();
    expect(onDelete).toHaveBeenCalledWith('n1', undefined);
  });

  it('keeps a colored action icon in its color, as the toolbar does', () => {
    const [item] = toolbarToMenuItems('n1', {
      actions: [{ id: 'run', icon: 'play', color: 'rgb(1, 2, 3)', onAction: vi.fn() }],
    }) as { icon: React.ReactElement<{ color?: string }> }[];
    expect(item?.icon.props.color).toBe('rgb(1, 2, 3)');
  });

  it('keeps a custom action icon in its color', () => {
    const [item] = toolbarToMenuItems('n1', {
      actions: [
        {
          id: 'run',
          icon: <svg data-testid="custom-action-icon" stroke="currentColor" />,
          color: 'rgb(1, 2, 3)',
          onAction: vi.fn(),
        },
      ],
    }) as { icon: React.ReactElement }[];
    render(<>{item?.icon}</>);
    expect(screen.getByTestId('custom-action-icon').parentElement?.style.color).toBe(
      'rgb(1, 2, 3)'
    );
  });

  it('passes the menu trigger to an action, as the toolbar passes its button', () => {
    const onAction = vi.fn();
    const trigger = document.createElement('button');
    const [item] = toolbarToMenuItems(
      'n1',
      { actions: [{ id: 'a', icon: 'x', onAction }] },
      () => trigger
    ) as { onClick: () => void }[];
    item?.onClick();
    expect(onAction).toHaveBeenCalledWith('n1', trigger);
  });

  it('reports hover to the action for the node', () => {
    const onHoverChange = vi.fn();
    const [item] = toolbarToMenuItems('n1', {
      actions: [{ id: 'a', icon: 'x', onAction: vi.fn(), onHoverChange }],
    }) as { onHover?: (hovered: boolean) => void }[];
    item?.onHover?.(true);
    item?.onHover?.(false);
    expect(onHoverChange.mock.calls).toEqual([
      ['n1', true],
      ['n1', false],
    ]);
  });

  it('drops a divider left at the end by an overflow separator', () => {
    const items = toolbarToMenuItems('n1', {
      actions: [{ id: 'a', icon: 'x', onAction: vi.fn() }],
      overflowActions: [{ id: 'separator' as const }],
    });
    expect(items).toHaveLength(1);
  });

  it('logs a failing action instead of throwing', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const [item] = toolbarToMenuItems('n1', {
      actions: [
        {
          id: 'a',
          icon: 'x',
          onAction: () => {
            throw new Error('boom');
          },
        },
      ],
    }) as { onClick: () => void }[];
    expect(() => item?.onClick()).not.toThrow();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it('drops dividers at the ends', () => {
    const items = toolbarToMenuItems('n1', {
      actions: [{ id: 'separator' as const }, { id: 'a', icon: 'x', onAction: vi.fn() }],
    });
    expect(items).toHaveLength(1);
  });
});

describe('RowMenu', () => {
  it('shows a menu button only when there are actions', () => {
    const { rerender } = render(<RowMenu nodeId="n1" config={{ actions: [] }} />);
    expect(screen.queryByTestId('row-menu')).toBeNull();
    rerender(
      <RowMenu nodeId="n1" config={{ actions: [{ id: 'a', icon: 'x', onAction: vi.fn() }] }} />
    );
    expect(screen.getByTestId('row-menu')).toBeTruthy();
  });

  it('updates an open menu when an action becomes disabled', () => {
    const onAction = vi.fn();
    const action = { id: 'delete', icon: 'trash', label: 'Delete', onAction, testId: 'del' };
    const { rerender } = render(<RowMenu nodeId="n1" config={{ actions: [action] }} />);
    fireEvent.keyDown(screen.getByTestId('row-menu'), { key: 'Enter' });
    expect(screen.getByTestId('del').hasAttribute('data-disabled')).toBe(false);
    rerender(<RowMenu nodeId="n1" config={{ actions: [{ ...action, disabled: true }] }} />);
    const item = screen.getByTestId('del');
    expect(item.hasAttribute('data-disabled')).toBe(true);
    fireEvent.click(item);
    expect(onAction).not.toHaveBeenCalled();
  });

  it('draws no menu when the toolbar has only separators', () => {
    render(<RowMenu nodeId="n1" config={{ actions: [{ id: 'separator' }] }} />);
    expect(screen.queryByTestId('row-menu')).toBeNull();
  });

  it.each([true, false])('shows a toggle action as a checkbox item, checked: %s', (isToggled) => {
    render(
      <RowMenu
        nodeId="n1"
        config={{
          actions: [{ id: 'bp', icon: 'flag', label: 'Breakpoint', isToggled, onAction: vi.fn() }],
        }}
      />
    );
    fireEvent.keyDown(screen.getByTestId('row-menu'), { key: 'Enter' });
    const item = screen.getByRole('menuitemcheckbox', { name: 'Breakpoint' });
    expect(item.getAttribute('aria-checked')).toBe(String(isToggled));
  });
});
