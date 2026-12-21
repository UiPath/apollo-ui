import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { type HostEdgeData, useHostEdgeToolbar } from './hostEdge';

const ACTION = { id: 'delete', icon: 'trash', label: 'Delete', onAction: vi.fn() };

const toolbarFor = (data: HostEdgeData, state = { selected: true, soleSelected: true }) => {
  const edgeToolbar = vi.fn(() => [ACTION]);
  const { result } = renderHook(() =>
    useHostEdgeToolbar({ edgeToolbar, id: 'edge', type: 'flow', data, isHovered: false, ...state })
  );
  return { edgeToolbar, ...result.current };
};

describe('useHostEdgeToolbar', () => {
  it('asks the host for the toolbar of an edge selected alone', () => {
    const { edgeToolbar, enabled, config } = toolbarFor({});

    expect(edgeToolbar).toHaveBeenCalledWith({ id: 'edge', type: 'flow', data: {} });
    expect(enabled).toBe(true);
    expect(config.actions).toEqual([ACTION]);
  });

  it.each<[string, HostEdgeData]>([
    ['hidden', { hidden: true }],
    ['a preview', { preview: true }],
    ['dimmed', { dimmed: true }],
  ])('never asks the host while the edge is %s', (_, data) => {
    const { edgeToolbar, enabled } = toolbarFor(data);

    expect(edgeToolbar).not.toHaveBeenCalled();
    expect(enabled).toBe(false);
  });

  it('leaves a multi-selection without one', () => {
    const { edgeToolbar } = toolbarFor({}, { selected: true, soleSelected: false });

    expect(edgeToolbar).not.toHaveBeenCalled();
  });
});
