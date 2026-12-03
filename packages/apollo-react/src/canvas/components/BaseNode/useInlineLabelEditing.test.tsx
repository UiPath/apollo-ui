import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useInlineLabelEditing } from './useInlineLabelEditing';

const doubleClick = { stopPropagation: () => {} } as React.MouseEvent;

describe('useInlineLabelEditing', () => {
  it('keeps editing for a host that does not track selection', () => {
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useInlineLabelEditing({ label: 'Review', subLabel: '', onChange })
    );

    act(() => result.current.handleDoubleClick(result.current.labelInputRef)(doubleClick));

    expect(result.current.isEditing).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('ends an edit, storing it, once the node is deselected', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      ({ selected }: { selected: boolean }) =>
        useInlineLabelEditing({ label: 'Review', subLabel: '', selected, onChange }),
      { initialProps: { selected: true } }
    );

    act(() => result.current.handleDoubleClick(result.current.labelInputRef)(doubleClick));
    act(() => result.current.setLocalLabel('Approve'));
    rerender({ selected: false });

    expect(result.current.isEditing).toBe(false);
    expect(onChange).toHaveBeenCalledWith({ label: 'Approve', subLabel: '' });
  });
});
