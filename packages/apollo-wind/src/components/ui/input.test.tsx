import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
import { Input } from './input';
import { Label } from './label';

describe('Input', () => {
  // Webview hosts (VS Code, Studio Desktop) add an unlayered `input:focus` outline, which beats a layered
  // utility unless it is `!important`, so the field would show the host's outline inside its own ring.
  it('removes the focus outline with an important utility', () => {
    render(<Input />);
    expect(screen.getByRole('textbox')).toHaveClass('focus-visible:outline-none!');
  });

  it('renders input field', () => {
    render(<Input placeholder="Enter text" />);
    expect(screen.getByPlaceholderText(/enter text/i)).toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <div>
        <Label htmlFor="test-input">Test Input</Label>
        <Input id="test-input" />
      </div>
    );
    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });

  it('accepts user input', async () => {
    const user = userEvent.setup();
    render(<Input placeholder="Type here" />);
    const input = screen.getByPlaceholderText(/type here/i);

    await user.type(input, 'Hello World');
    expect(input).toHaveValue('Hello World');
  });

  it('handles different input types', () => {
    const { rerender } = render(<Input type="text" />);
    expect(screen.getByRole('textbox')).toHaveAttribute('type', 'text');

    rerender(<Input type="email" />);
    expect(screen.getByRole('textbox')).toHaveAttribute('type', 'email');
  });

  it('handles disabled state', () => {
    render(<Input disabled />);
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('accepts custom className', () => {
    render(<Input className="custom-input" />);
    expect(screen.getByRole('textbox')).toHaveClass('custom-input');
  });

  it('renders inline validation and associates it with the input', () => {
    render(<Input id="node-name" error="Enter a unique name before saving." />);
    const input = screen.getByRole('textbox');
    const message = screen.getByText('Enter a unique name before saving.');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'node-name-error');
    expect(input).toHaveAttribute('aria-errormessage', 'node-name-error');
    expect(message).toHaveAttribute('id', 'node-name-error');
    expect(message).toHaveTextContent('Enter a unique name before saving.');
    expect(message).toHaveClass('text-xs', 'leading-4', 'text-error');
  });

  it('preserves existing descriptions when rendering inline validation', () => {
    render(
      <>
        <p id="name-help">Use a unique node name.</p>
        <Input id="node-name" aria-describedby="name-help" error="Name is already in use." />
      </>
    );

    expect(screen.getByRole('textbox')).toHaveAttribute(
      'aria-describedby',
      'name-help node-name-error'
    );
  });

  it('forwards ref correctly', () => {
    const ref = { current: null };
    render(<Input ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('applies ghost variant classes', () => {
    render(<Input variant="ghost" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('bg-surface-overlay');
    expect(input).not.toHaveClass('border-input');
  });

  it('applies xs size classes', () => {
    render(<Input size="xs" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('h-6', 'text-xs', 'rounded');
  });

  it('applies ghost variant and xs size together', () => {
    render(<Input variant="ghost" size="xs" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('h-6', 'text-xs', 'rounded', 'bg-surface-overlay');
    expect(input).not.toHaveClass('border-input');
  });

  describe('Future focus ring', () => {
    it.each([
      ['default', 'default'],
      ['ghost', 'xs'],
    ] as const)('applies the primary ring for variant=%s size=%s', (variant, size) => {
      render(<Input variant={variant} size={size} />);
      expect(screen.getByRole('textbox')).toHaveClass('future:focus-visible:ring-primary');
    });

    it('keeps the error ring above the primary ring when invalid', () => {
      render(<Input aria-invalid />);
      expect(screen.getByRole('textbox')).toHaveClass(
        'future:aria-invalid:focus-visible:ring-error'
      );
    });

    it('lets consumers override the focus color', () => {
      render(<Input className="future:focus-visible:ring-foreground" />);
      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('future:focus-visible:ring-foreground');
      expect(input).not.toHaveClass('future:focus-visible:ring-primary');
    });
  });

  it('applies none variant without any future theme box classes', () => {
    render(<Input variant="none" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('border-0', 'bg-transparent');
    expect(input).not.toHaveClass('border-input');
    expect(
      [...input.classList].filter(
        (name) => name.startsWith('future:') && !name.includes('focus-visible:ring-')
      )
    ).toEqual([]);
  });

  it('lets className draw the box for the none variant', () => {
    render(<Input variant="none" className="h-[34px] rounded border bg-background" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveClass('h-[34px]', 'rounded', 'border', 'bg-background');
    expect(input).not.toHaveClass('h-9', 'rounded-md', 'border-0', 'bg-transparent');
  });
});
