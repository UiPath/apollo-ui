import { setupI18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useCollapsedRowGroupLabels } from './useCollapsedRowGroupLabels';

describe('useCollapsedRowGroupLabels', () => {
  it('gives the English labels without a provider', () => {
    const { result } = renderHook(() => useCollapsedRowGroupLabels());
    expect(result.current.moveUp).toBe('Move up');
    expect(result.current.addTaskToParallelGroupBelow).toBe('Add task to parallel group below');
  });

  it("translates with StageNode's messages", () => {
    const i18n = setupI18n({
      locale: 'de',
      messages: { de: { 'stage-node.move-up': 'Nach oben verschieben' } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider i18n={i18n}>{children}</I18nProvider>
    );
    const { result } = renderHook(() => useCollapsedRowGroupLabels(), { wrapper });
    expect(result.current.moveUp).toBe('Nach oben verschieben');
  });
});
