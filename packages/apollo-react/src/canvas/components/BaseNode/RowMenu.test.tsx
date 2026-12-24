import { render, screen } from '@testing-library/react';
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
    expect(onDelete).toHaveBeenCalledWith('n1');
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
});
