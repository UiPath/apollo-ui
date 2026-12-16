import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useExecutionStatusLabel } from './useExecutionStatusLabel';

describe('useExecutionStatusLabel', () => {
  it('returns localized labels for every renderable execution status', () => {
    const { result } = renderHook(() => useExecutionStatusLabel());
    const getLabel = result.current;

    expect(getLabel('InProgress')).toBe('In progress');
    expect(getLabel('Completed')).toBe('Completed');
    expect(getLabel('Paused')).toBe('Paused');
    expect(getLabel('Failed')).toBe('Failed');
    expect(getLabel('Cancelled')).toBe('Cancelled');
    expect(getLabel('UserCancelled')).toBe('Cancelled');
    expect(getLabel('Stopped')).toBe('Stopped');
    expect(getLabel('Terminated')).toBe(
      'Stopped while running. The case stopped before this task could finish.'
    );
    expect(getLabel('Terminated', 'stage')).toBe(
      'Stopped while in progress. The case stopped before this stage could complete.'
    );
    expect(getLabel('NotExecuted')).toBe('Not started');
    expect(getLabel('Warning')).toBe('Warning');
    expect(getLabel('EarlyExit')).toBe('Early exit');
  });

  it('returns an empty string for undefined or unknown statuses', () => {
    const { result } = renderHook(() => useExecutionStatusLabel());
    const getLabel = result.current;

    expect(getLabel(undefined)).toBe('');
    // Unknown statuses still type-check via the string union, but in practice the
    // upstream API can return values we don't render an icon for; treat them as empty.
    expect(getLabel('Unknown' as never)).toBe('');
  });
});
