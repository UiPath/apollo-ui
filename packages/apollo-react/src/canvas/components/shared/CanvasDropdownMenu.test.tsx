import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CanvasDropdownMenu } from './CanvasDropdownMenu';

describe('CanvasDropdownMenu', () => {
  it('reports hover on an item, and the leave when the menu closes', () => {
    const onHover = vi.fn();
    const items = [{ id: 'a', label: 'Action', onClick: vi.fn(), onHover }];
    const props = { onOpenChange: vi.fn(), menuItems: items, onItemClick: vi.fn() };
    const { rerender } = render(<CanvasDropdownMenu open {...props} />);
    fireEvent.pointerEnter(screen.getByText('Action'));
    expect(onHover).toHaveBeenLastCalledWith(true);
    rerender(<CanvasDropdownMenu open={false} {...props} />);
    expect(onHover).toHaveBeenLastCalledWith(false);
  });

  it('reports hover on a disabled item through its wrapper', () => {
    const onHover = vi.fn();
    const items = [{ id: 'a', label: 'Action', onClick: vi.fn(), onHover, disabled: true }];
    render(
      <CanvasDropdownMenu open onOpenChange={vi.fn()} menuItems={items} onItemClick={vi.fn()} />
    );
    fireEvent.pointerEnter(screen.getByTestId('canvas-menu-item-hover-target'));
    expect(onHover).toHaveBeenLastCalledWith(true);
  });

  it('marks an action whose panel is open as expanded', () => {
    const items = [{ id: 'a', label: 'Action', onClick: vi.fn(), isExpanded: true }];
    render(
      <CanvasDropdownMenu open onOpenChange={vi.fn()} menuItems={items} onItemClick={vi.fn()} />
    );
    expect(screen.getByRole('menuitem').getAttribute('aria-expanded')).toBe('true');
  });
});
