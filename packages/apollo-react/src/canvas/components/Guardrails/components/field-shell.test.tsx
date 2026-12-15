import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectArbitrary } from '../../../../test/density';
import { FieldShell } from './field-shell';

describe('FieldShell', () => {
  it('renders the error border only when invalid', () => {
    const { rerender } = render(<FieldShell data-testid="shell" />);
    expect(screen.getByTestId('shell')).not.toHaveClass('border-error');

    rerender(<FieldShell data-testid="shell" invalid />);
    expect(screen.getByTestId('shell')).toHaveClass('border-error');
  });
});

describe('FieldShell compact density', () => {
  it('keeps its padding without a host, and is compact with the host', () => {
    render(<FieldShell data-testid="shell" />);
    const shell = screen.getByTestId('shell');
    expect(shell).toHaveClass('px-3', 'px-control-3');
    expectArbitrary(shell.className, 'py', 8, 4);
  });

  it('lets a caller padding win', () => {
    render(<FieldShell data-testid="shell" className="px-1 py-1" />);
    const shell = screen.getByTestId('shell');
    expect(shell).toHaveClass('px-1', 'py-1');
    expect(shell).not.toHaveClass('px-control-3');
    expect(shell.className).not.toContain('py-[');
  });
});
