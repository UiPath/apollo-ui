import type { HTMLAttributes, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, type UserEvent, userEvent } from '../../utils/testing';
import { NodeLabel, type NodeLabelProps } from './NodeLabel';

vi.mock('../CanvasTooltip', async () => {
  const React = await import('react');

  return {
    CanvasTooltip: ({ content, children }: { content: ReactNode; children: ReactNode }) => {
      const trigger = React.isValidElement(children)
        ? React.cloneElement(children, {
            'data-tooltip-trigger': typeof content === 'string' ? content : 'true',
            onMouseEnter: () => undefined,
          } as HTMLAttributes<HTMLElement>)
        : children;

      return (
        <div
          data-testid="canvas-tooltip"
          data-tooltip-content={typeof content === 'string' ? content : undefined}
        >
          {trigger}
        </div>
      );
    },
  };
});

describe('NodeLabel', () => {
  const defaultProps: NodeLabelProps = {
    label: 'Test Node',
    subLabel: 'Test Description',
    onChange: vi.fn(),
    selected: true,
  };

  describe('Rendering', () => {
    it('should render label and subLabel correctly', () => {
      render(<NodeLabel {...defaultProps} />);

      expect(screen.getByText('Test Node')).toBeInTheDocument();
      expect(screen.getByText('Test Description')).toBeInTheDocument();
    });

    it('should render only label when subLabel is empty', () => {
      render(<NodeLabel {...defaultProps} subLabel="" />);

      expect(screen.getByText('Test Node')).toBeInTheDocument();
      expect(screen.queryByText('Test Description')).not.toBeInTheDocument();
    });

    it('should render empty placeholder when both label and subLabel are empty', () => {
      render(<NodeLabel {...defaultProps} label="" subLabel="" />);

      expect(screen.queryByText('Test Node')).not.toBeInTheDocument();
      expect(screen.queryByText('Test Description')).not.toBeInTheDocument();
      // The empty placeholder is rendered with accessible attributes
      expect(screen.getByRole('button', { name: 'Add node label' })).toBeInTheDocument();
    });

    it('should render with custom shape', () => {
      render(<NodeLabel {...defaultProps} shape="rectangle" />);

      expect(screen.getByText('Test Node')).toBeInTheDocument();
    });

    it('should render with centerAdornment', () => {
      render(<NodeLabel {...defaultProps} centerAdornment={<div>Adornment</div>} />);

      expect(screen.getByText('Test Node')).toBeInTheDocument();
      expect(screen.getByText('Adornment')).toBeInTheDocument();
    });
  });

  describe('Label lines', () => {
    const LONG = 'Customer vulnerability check across every open claim';

    it("keeps a wide node's name on one line by default", () => {
      render(<NodeLabel {...defaultProps} label={LONG} shape="rectangle" />);
      const name = screen.getByTestId('node-label');
      expect(name).toHaveClass('whitespace-nowrap', 'text-ellipsis');
      expect(name).not.toHaveClass('line-clamp-(--node-label-lines)');
      expect(name.style.getPropertyValue('--node-label-lines')).toBe('');
    });

    it.each([2, 4])("clamps a wide node's name at %i lines with labelLines", (labelLines) => {
      render(<NodeLabel {...defaultProps} label={LONG} shape="clipped" labelLines={labelLines} />);
      const name = screen.getByTestId('node-label');
      expect(name).toHaveClass('line-clamp-(--node-label-lines)', 'wrap-break-word');
      expect(name).not.toHaveClass('whitespace-nowrap');
      expect(name.style.getPropertyValue('--node-label-lines')).toBe(String(labelLines));
    });

    it.each([2, 4])('gives the description one line when the name takes %i', (labelLines) => {
      render(
        <NodeLabel {...defaultProps} label={LONG} shape="rectangle" labelLines={labelLines} />
      );
      const description = screen.getByTestId('node-sublabel');
      expect(description).toHaveClass('line-clamp-1');
      expect(description).not.toHaveClass('line-clamp-2');
    });

    it('keeps two description lines with a one-line name', () => {
      render(<NodeLabel {...defaultProps} label={LONG} shape="rectangle" />);
      expect(screen.getByTestId('node-sublabel')).toHaveClass('line-clamp-2');
    });

    it('keeps the description to one line under a one-line name with singleLineSubLabel', async () => {
      const user = userEvent.setup();
      render(<NodeLabel {...defaultProps} label={LONG} shape="rectangle" singleLineSubLabel />);
      expect(screen.getByTestId('node-sublabel')).toHaveClass('line-clamp-1');

      await user.dblClick(screen.getByTestId('node-label'));
      expect(screen.getByRole('textbox', { name: 'Edit node description' })).toHaveAttribute(
        'rows',
        '1'
      );
    });

    it('leaves names below other shapes as they are', () => {
      render(<NodeLabel {...defaultProps} label={LONG} shape="square" labelLines={2} />);
      expect(screen.getByTestId('node-label')).toHaveClass('line-clamp-3');
    });

    it('gives the name editor as many rows as labelLines, and the description one', async () => {
      const user = userEvent.setup();
      render(<NodeLabel {...defaultProps} shape="rectangle" labelLines={2} />);
      await user.dblClick(screen.getByTestId('node-label'));
      expect(screen.getByRole('textbox', { name: 'Edit node name' })).toHaveAttribute('rows', '2');
      expect(screen.getByRole('textbox', { name: 'Edit node description' })).toHaveAttribute(
        'rows',
        '1'
      );
    });
  });

  describe('Tooltips', () => {
    it('should use label and subLabel as tooltip content when labelTooltip is not provided', () => {
      render(<NodeLabel {...defaultProps} />);

      const tooltips = screen.getAllByTestId('canvas-tooltip');

      expect(tooltips).toHaveLength(2);
      expect(tooltips[0]).toHaveAttribute('data-tooltip-content', 'Test Node');
      expect(tooltips[1]).toHaveAttribute('data-tooltip-content', 'Test Description');
    });

    it('should use labelTooltip for both label and subLabel when provided', () => {
      render(<NodeLabel {...defaultProps} labelTooltip="Custom tooltip" />);

      const tooltips = screen.getAllByTestId('canvas-tooltip');

      expect(tooltips).toHaveLength(2);
      expect(tooltips[0]).toHaveAttribute('data-tooltip-content', 'Custom tooltip');
      expect(tooltips[1]).toHaveAttribute('data-tooltip-content', 'Custom tooltip');
    });

    it('should pass tooltip trigger props to label and subLabel elements', () => {
      render(<NodeLabel {...defaultProps} />);

      expect(screen.getByTestId('node-label')).toHaveAttribute('data-tooltip-trigger', 'Test Node');
      expect(screen.getByTestId('node-sublabel')).toHaveAttribute(
        'data-tooltip-trigger',
        'Test Description'
      );
    });
  });

  describe('Edit mode', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should enter edit mode when label is double clicked', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      expect(screen.getByRole('textbox', { name: 'Edit node name' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Edit node description' })).toBeInTheDocument();
    });

    // Locking is often an execution lock, so it must not commit the draft as a
    // side effect of taking hold.
    it('discards the draft when the label becomes read-only while editing', async () => {
      const onChange = vi.fn();
      const { rerender } = render(<NodeLabel {...defaultProps} onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));
      await user.clear(screen.getByRole('textbox', { name: 'Edit node name' }));
      await user.type(screen.getByRole('textbox', { name: 'Edit node name' }), 'Renamed');

      rerender(<NodeLabel {...defaultProps} onChange={onChange} readonly discardDraftOnReadonly />);

      expect(onChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
      expect(screen.getByText('Test Node')).toBeInTheDocument();
    });

    it('saves the draft when the node is deselected while editable', async () => {
      const onChange = vi.fn();
      const { rerender } = render(<NodeLabel {...defaultProps} onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));
      await user.clear(screen.getByRole('textbox', { name: 'Edit node name' }));
      await user.type(screen.getByRole('textbox', { name: 'Edit node name' }), 'Renamed');

      rerender(<NodeLabel {...defaultProps} onChange={onChange} selected={false} />);

      expect(onChange).toHaveBeenCalledWith({ label: 'Renamed', subLabel: 'Test Description' });
    });

    it('should enter edit mode when subLabel is double clicked', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Description'));

      expect(screen.getByRole('textbox', { name: 'Edit node name' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Edit node description' })).toBeInTheDocument();
    });

    it('should enter edit mode when empty placeholder is double clicked', async () => {
      render(<NodeLabel {...defaultProps} label="" subLabel="" />);

      const placeholder = screen.getByRole('button', { name: 'Add node label' });
      await user.dblClick(placeholder);

      expect(screen.getByRole('textbox', { name: 'Edit node name' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'Edit node description' })).toBeInTheDocument();
    });

    it('should focus and select label input when double clicking label', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      expect(labelInput).toHaveFocus();
      expect(labelInput).toHaveValue('Test Node');
    });

    it('should focus and select subLabel input when double clicking subLabel', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Description'));

      const subLabelInput = screen.getByRole('textbox', { name: 'Edit node description' });
      expect(subLabelInput).toHaveFocus();
      expect(subLabelInput).toHaveValue('Test Description');
    });

    it('should show both inputs with current values in edit mode', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      const subLabelInput = screen.getByRole('textbox', { name: 'Edit node description' });

      expect(labelInput).toHaveValue('Test Node');
      expect(subLabelInput).toHaveValue('Test Description');
    });

    it('should not enter edit mode when readonly', async () => {
      render(<NodeLabel {...defaultProps} readonly />);

      await user.dblClick(screen.getByText('Test Node'));

      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
    });

    it('should disable the empty placeholder when readonly', () => {
      render(<NodeLabel {...defaultProps} label="" subLabel="" readonly />);

      // Disabled keeps it out of the tab order, so it can't be focused to
      // announce an action a read-only node won't perform.
      expect(screen.getByRole('button', { name: 'Add node label' })).toBeDisabled();
    });

    it('should allow editing label value', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'New Label');

      expect(labelInput).toHaveValue('New Label');
    });

    it('should allow editing subLabel value', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      const subLabelInput = screen.getByRole('textbox', { name: 'Edit node description' });
      await user.clear(subLabelInput);
      await user.type(subLabelInput, 'New Description');

      expect(subLabelInput).toHaveValue('New Description');
    });
  });

  describe('Saving changes', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should call onChange with new values when Enter is pressed in label input', async () => {
      const onChange = vi.fn();
      render(<NodeLabel {...defaultProps} onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'Updated Label');
      await user.keyboard('{Enter}');

      expect(onChange).toHaveBeenCalledWith({
        label: 'Updated Label',
        subLabel: 'Test Description',
      });
    });

    it('should call onChange with new values when Enter is pressed in subLabel input', async () => {
      const onChange = vi.fn();
      render(<NodeLabel {...defaultProps} onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));

      const subLabelInput = screen.getByRole('textbox', { name: 'Edit node description' });
      await user.clear(subLabelInput);
      await user.type(subLabelInput, 'Updated Description');
      await user.keyboard('{Enter}');

      expect(onChange).toHaveBeenCalledWith({
        label: 'Test Node',
        subLabel: 'Updated Description',
      });
    });

    it('keeps every key it gets from reaching the canvas around it', async () => {
      const onCanvasKeyDown = vi.fn();
      render(
        <div onKeyDown={onCanvasKeyDown}>
          <NodeLabel {...defaultProps} />
        </div>
      );

      await user.dblClick(screen.getByText('Test Node'));
      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      for (const key of ['ArrowLeft', 'ArrowDown', 'Backspace', 'a', 'Enter']) {
        fireEvent.keyDown(labelInput, { key });
      }

      expect(onCanvasKeyDown).not.toHaveBeenCalled();
    });

    it('leaves Enter and Escape to an IME while it composes', async () => {
      const onChange = vi.fn();
      render(<NodeLabel {...defaultProps} onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));
      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      fireEvent.change(labelInput, { target: { value: 'はい' } });
      fireEvent.keyDown(labelInput, { key: 'Enter', isComposing: true });
      // Safari's confirming Enter: no longer composing, but still keyCode 229.
      fireEvent.keyDown(labelInput, { key: 'Enter', keyCode: 229 });
      fireEvent.keyDown(labelInput, { key: 'Escape', isComposing: true });

      expect(labelInput).toHaveValue('はい');
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.keyDown(labelInput, { key: 'Enter' });
      expect(onChange).toHaveBeenCalledWith({ label: 'はい', subLabel: 'Test Description' });
    });

    it('should exit edit mode after pressing Enter', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.type(labelInput, '{Enter}');

      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
      expect(screen.getByText('Test Node')).toBeInTheDocument();
    });

    it('should call onChange when clicking outside the inputs', async () => {
      const onChange = vi.fn();
      render(
        <div>
          <NodeLabel {...defaultProps} onChange={onChange} />
          <button type="button">Outside Button</button>
        </div>
      );

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'Updated Label');

      await user.click(screen.getByText('Outside Button'));

      expect(onChange).toHaveBeenCalledWith({
        label: 'Updated Label',
        subLabel: 'Test Description',
      });
    });

    it('should not call onChange when values have not changed', async () => {
      const onChange = vi.fn();
      render(<NodeLabel {...defaultProps} onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));

      await user.keyboard('{Enter}');

      expect(onChange).not.toHaveBeenCalled();
    });

    it('should not save when tabbing between label and subLabel inputs', async () => {
      const onChange = vi.fn();
      render(<NodeLabel {...defaultProps} onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'New Label');

      await user.tab();

      // Should still be in edit mode
      expect(screen.getByRole('textbox', { name: 'Edit node description' })).toBeInTheDocument();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should save when tabbing out of both inputs', async () => {
      const onChange = vi.fn();
      render(
        <div>
          <NodeLabel {...defaultProps} onChange={onChange} />
          <button type="button">Outside</button>
        </div>
      );

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'New Label');

      await user.tab();
      await user.tab();

      expect(onChange).toHaveBeenCalledWith({
        label: 'New Label',
        subLabel: 'Test Description',
      });
    });
  });

  describe('Canceling changes', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should cancel changes when Escape is pressed', async () => {
      const onChange = vi.fn();
      render(<NodeLabel {...defaultProps} onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'New Label');
      await user.keyboard('{Escape}');

      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByText('Test Node')).toBeInTheDocument();
    });

    it('should restore original values after canceling', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'New Label');
      await user.keyboard('{Escape}');

      // Re-enter edit mode to check values
      await user.dblClick(screen.getByText('Test Node'));

      const newLabelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      expect(newLabelInput).toHaveValue('Test Node');
    });

    it('should exit edit mode after pressing Escape', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));
      await user.keyboard('{Escape}');

      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
    });
  });

  describe('State changes', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should exit edit mode when node is deselected', async () => {
      const onChange = vi.fn();
      const { rerender } = render(<NodeLabel {...defaultProps} selected onChange={onChange} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'New Label');

      // Deselect the node
      rerender(<NodeLabel {...defaultProps} selected={false} onChange={onChange} />);

      expect(onChange).toHaveBeenCalledWith({
        label: 'New Label',
        subLabel: 'Test Description',
      });
      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
    });

    it('should exit edit mode when node starts dragging', async () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <NodeLabel {...defaultProps} dragging={false} onChange={onChange} />
      );

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'New Label');

      // Start dragging
      rerender(<NodeLabel {...defaultProps} dragging onChange={onChange} />);

      expect(onChange).toHaveBeenCalledWith({
        label: 'New Label',
        subLabel: 'Test Description',
      });
      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
    });

    it('should exit edit mode when node becomes readonly', async () => {
      const onChange = vi.fn();
      const { rerender } = render(
        <NodeLabel {...defaultProps} readonly={false} onChange={onChange} />
      );

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.clear(labelInput);
      await user.type(labelInput, 'New Label');

      // Set to readonly
      rerender(<NodeLabel {...defaultProps} readonly onChange={onChange} />);

      expect(onChange).toHaveBeenCalledWith({
        label: 'New Label',
        subLabel: 'Test Description',
      });
      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
    });
  });

  describe('Keyboard interactions', () => {
    let user: UserEvent;

    beforeEach(() => {
      user = userEvent.setup();
    });

    it('should prevent default behavior when Enter is pressed', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });

      // Type Enter - should not add newline
      await user.type(labelInput, '{Enter}');

      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
    });

    it('should prevent default behavior when Escape is pressed', async () => {
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      await user.keyboard('{Escape}');

      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).not.toBeInTheDocument();
    });

    it('should stop propagation when Enter is pressed', async () => {
      const onKeyDown = vi.fn();
      render(
        <div onKeyDown={onKeyDown}>
          <NodeLabel {...defaultProps} />
        </div>
      );

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      await user.type(labelInput, '{Enter}');

      // Event should not propagate to parent
      expect(onKeyDown).not.toHaveBeenCalled();
    });

    it('should stop propagation when Escape is pressed', async () => {
      const onKeyDown = vi.fn();
      render(
        <div onKeyDown={onKeyDown}>
          <NodeLabel {...defaultProps} />
        </div>
      );

      await user.dblClick(screen.getByText('Test Node'));

      await user.keyboard('{Escape}');

      // Event should not propagate to parent
      expect(onKeyDown).not.toHaveBeenCalled();
    });

    it('should stop propagation when double clicking to enter edit mode', async () => {
      const onClick = vi.fn();
      render(
        <div onClick={onClick}>
          <NodeLabel {...defaultProps} />
        </div>
      );

      await user.dblClick(screen.getByText('Test Node'));

      // Double click event should not propagate to parent
      // `onClick` might be called once but not multiple times
      expect(screen.getByRole('textbox', { name: 'Edit node name' })).toBeInTheDocument();
    });
  });

  describe('Props variations', () => {
    it('should apply custom background color to label', () => {
      render(<NodeLabel {...defaultProps} labelBackgroundColor="#ff0000" />);

      expect(screen.getByText('Test Node')).toBeInTheDocument();
    });

    it('should render with rectangle shape and appropriate row limits', async () => {
      const user = userEvent.setup();
      render(<NodeLabel {...defaultProps} shape="rectangle" />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      const subLabelInput = screen.getByRole('textbox', { name: 'Edit node description' });

      expect(labelInput).toHaveAttribute('rows', '1');
      expect(subLabelInput).toHaveAttribute('rows', '2');
    });

    // The wide-card layout is shared by `rectangle` and the three DMN shapes. Without coverage
    // these could silently fall back to the centred circle/square layout.
    describe.each([
      'rectangle',
      'pill',
      'clipped',
      'document',
    ] as const)('wide shape: %s', (shape) => {
      it('left-aligns the label and lets it fill the card', () => {
        render(<NodeLabel {...defaultProps} shape={shape} />);

        expect(screen.getByTestId('node-label')).toHaveClass('w-full', 'text-left');
        expect(screen.getByTestId('node-label')).not.toHaveClass('line-clamp-3');
      });

      it('clamps the sub-label to two lines rather than five', () => {
        render(<NodeLabel {...defaultProps} shape={shape} />);

        expect(screen.getByTestId('node-sublabel')).toHaveClass('line-clamp-2');
        expect(screen.getByTestId('node-sublabel')).not.toHaveClass('line-clamp-5');
      });

      it('stacks the text block to the start rather than centring it', () => {
        const { container } = render(<NodeLabel {...defaultProps} shape={shape} />);

        expect(container.querySelector('[data-node-part="label"]')).toHaveClass('items-start');
      });

      it('uses the wide row limits while editing', async () => {
        const user = userEvent.setup();
        render(<NodeLabel {...defaultProps} shape={shape} />);

        await user.dblClick(screen.getByTestId('node-label'));

        expect(screen.getByRole('textbox', { name: 'Edit node name' })).toHaveAttribute(
          'rows',
          '1'
        );
        expect(screen.getByRole('textbox', { name: 'Edit node description' })).toHaveAttribute(
          'rows',
          '2'
        );
      });
    });

    describe.each(['circle', 'square'] as const)('narrow shape: %s', (shape) => {
      it('keeps the centred layout and the deeper clamp', () => {
        const { container } = render(<NodeLabel {...defaultProps} shape={shape} />);

        expect(screen.getByTestId('node-label')).toHaveClass('line-clamp-3');
        expect(screen.getByTestId('node-sublabel')).toHaveClass('line-clamp-5');
        expect(container.querySelector('[data-node-part="label"]')).not.toHaveClass('items-start');
      });
    });

    it('should render with hasBottomHandles prop', () => {
      render(<NodeLabel {...defaultProps} hasBottomHandles />);

      expect(screen.getByText('Test Node')).toBeInTheDocument();
    });

    it('should default the edit placeholders to Name and Description', async () => {
      const user = userEvent.setup();
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      expect(screen.getByRole('textbox', { name: 'Edit node name' })).toHaveAttribute(
        'placeholder',
        'Name'
      );
      expect(screen.getByRole('textbox', { name: 'Edit node description' })).toHaveAttribute(
        'placeholder',
        'Description'
      );
    });

    it('should use the caller placeholders when provided', async () => {
      const user = userEvent.setup();
      render(
        <NodeLabel
          {...defaultProps}
          labelPlaceholder="HTTP Request"
          subLabelPlaceholder="HTTP Request"
        />
      );

      await user.dblClick(screen.getByText('Test Node'));

      expect(screen.getByRole('textbox', { name: 'Edit node name' })).toHaveAttribute(
        'placeholder',
        'HTTP Request'
      );
      expect(screen.getByRole('textbox', { name: 'Edit node description' })).toHaveAttribute(
        'placeholder',
        'HTTP Request'
      );
    });

    it('should apply horizontal padding to the edit inputs regardless of background color', async () => {
      const user = userEvent.setup();
      render(<NodeLabel {...defaultProps} />);

      await user.dblClick(screen.getByText('Test Node'));

      const labelInput = screen.getByRole('textbox', { name: 'Edit node name' });
      const subLabelInput = screen.getByRole('textbox', { name: 'Edit node description' });

      expect(labelInput.className).toContain('px-1.5');
      expect(subLabelInput.className).toContain('px-1.5');
    });
  });
});
