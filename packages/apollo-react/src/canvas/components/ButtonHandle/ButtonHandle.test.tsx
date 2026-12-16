import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canvasEventBus } from '../../utils/CanvasEventBus';
import type { ButtonHandleConfig, HandleMouseEvent } from './ButtonHandle';
import { ButtonHandle, ButtonHandles } from './ButtonHandle';
import { getHandleHitRegionClipPath, getWrappedLabelClearance } from './ButtonHandleLayoutUtils';

// The connection being dragged, as xyflow's store would hold it; read through `useConnection`.
type MockConnection =
  | { inProgress: false }
  | {
      inProgress: true;
      fromNode: { id: string; parentId?: string };
      fromHandle: { type: 'source' | 'target' };
    };
const mockConnection = vi.hoisted(() => ({
  current: { inProgress: false } as MockConnection,
}));
// What `useStore` reads besides the connection: the nodes and whether the canvas lets nodes connect.
type MockStore = {
  nodeLookup: Map<string, { connectable?: boolean; parentId?: string }>;
  nodesConnectable: boolean;
  /** Where an open click-to-connect connection started. */
  connectionClickStartHandle?: { nodeId: string; type: 'source' | 'target'; id: string | null };
};
const mockStore = vi.hoisted(() => ({
  current: { nodeLookup: new Map(), nodesConnectable: true } as MockStore,
}));

// Mock @xyflow/react Handle component
vi.mock('@uipath/apollo-react/canvas/xyflow/react', () => ({
  useConnection: (selector: (connection: MockConnection) => unknown) =>
    selector(mockConnection.current),
  useStore: (selector: (state: MockStore & { connection: MockConnection }) => unknown) =>
    selector({ ...mockStore.current, connection: mockConnection.current }),
  useStoreApi: () => ({ getState: () => ({ nodeLookup: new Map() }) }),
  useUpdateNodeInternals: () => () => {},
  Handle: ({ children, isConnectable, isConnectableStart, isConnectableEnd, ...props }: any) => {
    // Filter out styled-component props that shouldn't be passed to DOM elements
    const domProps = Object.keys(props).reduce((acc: any, key) => {
      if (!key.startsWith('$')) {
        acc[key] = props[key];
      }
      return acc;
    }, {});

    return (
      <div
        data-testid="handle"
        data-is-connectable={isConnectable}
        data-is-connectable-start={isConnectableStart}
        data-is-connectable-end={isConnectableEnd}
        {...domProps}
      >
        {children}
      </div>
    );
  },
  Position: {
    Top: 'top',
    Bottom: 'bottom',
    Left: 'left',
    Right: 'right',
  },
}));

describe('getWrappedLabelClearance', () => {
  const target = (label: string, extra = {}) => ({
    type: 'target',
    label,
    labelWrap: true,
    ...extra,
  });

  it('clears one 16px line per word of the tallest wrapped target label', () => {
    expect(getWrappedLabelClearance([target('Knowledge model')])).toBe(40);
    expect(getWrappedLabelClearance([target('Knowledge model'), target('One two three')])).toBe(56);
  });

  it('ignores one-word, unwrapped, hidden and source labels', () => {
    expect(getWrappedLabelClearance([target('Model')])).toBe(0);
    expect(getWrappedLabelClearance([target('Knowledge model', { labelWrap: false })])).toBe(0);
    expect(getWrappedLabelClearance([target('Knowledge model', { visible: false })])).toBe(0);
    expect(getWrappedLabelClearance([target('Knowledge model', { type: 'source' })])).toBe(0);
  });

  it('ignores a target with incomingAddButton, whose label sits under the "+", except under smart handles', () => {
    const withButton = target('Knowledge model', { incomingAddButton: true });
    expect(getWrappedLabelClearance([withButton])).toBe(0);
    expect(getWrappedLabelClearance([withButton], { smartHandles: true })).toBe(40);
    // Turned off, the label is a plain target label again and wraps.
    expect(getWrappedLabelClearance([{ ...withButton, showButton: false }])).toBe(40);
  });
});

describe('ButtonHandles', () => {
  it('draws a labelWrap label one word per line, and keeps other labels on one line', () => {
    const handles: ButtonHandleConfig[] = [
      { id: 'a', type: 'target', handleType: 'input', label: 'Knowledge model', labelWrap: true },
      { id: 'b', type: 'target', handleType: 'input', label: 'Knowledge source' },
      { id: 'c', type: 'target', handleType: 'input', label: '日本語入力', labelWrap: true },
    ];
    render(<ButtonHandles handles={handles} nodeId="n" position={Position.Bottom} />);

    const line = (text: string) => screen.getByText(text);
    expect(line('Knowledge')).toHaveClass('block');
    expect(line('model')).toHaveClass('block');
    expect(line('Knowledge').closest('.absolute')).toHaveClass('whitespace-nowrap', 'text-center');
    // No spaces, so one line, never broken between characters.
    expect(line('日本語入力')).toHaveClass('block');
    expect(line('Knowledge source')).not.toHaveClass('block');
  });

  it('keeps a handle with handleVisibility always and its notch showing at rest', () => {
    const notch = { icon: 'dot', color: 'success' } as const;
    const { container } = render(
      <ButtonHandles
        handles={[
          { id: 'kept', type: 'source', handleType: 'output', notch, handleVisibility: 'always' },
          { id: 'hidden', type: 'source', handleType: 'output', notch },
        ]}
        nodeId="n"
        position={Position.Right}
        visible={false}
        showNotches={false}
      />
    );
    const [kept, hidden] = [...container.querySelectorAll('[data-handle-notch]')];
    expect(kept).toHaveClass('border-success');
    expect(hidden).toHaveClass('border-transparent');
    expect(kept.closest('.opacity-100, .opacity-0')).toHaveClass('opacity-100');
    expect(hidden.closest('.opacity-100, .opacity-0')).toHaveClass('opacity-0');
  });

  it('draws a notch style on outward handles only', () => {
    const handles: ButtonHandleConfig[] = [
      {
        id: 'complete',
        type: 'target',
        handleType: 'input',
        label: 'Complete',
        notch: { icon: 'dot', color: 'success' },
      },
      {
        id: 'exit',
        type: 'target',
        handleType: 'input',
        label: 'Exit',
        notch: { icon: 'cross', color: 'error' },
      },
      { id: 'plain', type: 'target', handleType: 'input' },
    ];
    const { container, rerender } = render(
      <ButtonHandles handles={handles} nodeId="n" position={Position.Right} />
    );
    const notches = () =>
      [...container.querySelectorAll('[data-handle-notch]')].map((el) =>
        el.getAttribute('data-handle-notch')
      );
    expect(notches()).toEqual(['dot', 'cross']);

    // Inner container handles: drawn on the right, connecting on the left.
    rerender(
      <ButtonHandles
        handles={handles}
        nodeId="n"
        position={Position.Right}
        connectionPosition={Position.Left}
      />
    );
    expect(notches()).toEqual([]);
  });

  it('renders multiple handles', () => {
    const handles: ButtonHandleConfig[] = [
      { id: 'handle1', type: 'source', handleType: 'output' },
      { id: 'handle2', type: 'target', handleType: 'input' },
    ];

    render(<ButtonHandles handles={handles} nodeId="test-node" position={Position.Right} />);

    const handleElements = screen.getAllByTestId('handle');
    expect(handleElements).toHaveLength(2);
  });

  it('renders handle with label', () => {
    const handles: ButtonHandleConfig[] = [
      { id: 'handle1', type: 'source', handleType: 'output', label: 'Output Handle' },
    ];

    render(<ButtonHandles handles={handles} nodeId="test-node" position={Position.Right} />);

    expect(screen.getByText('Output Handle')).toBeInTheDocument();
  });

  it('renders handle with label icon', () => {
    const TestIcon = () => <span data-testid="test-icon">Icon</span>;
    const handles: ButtonHandleConfig[] = [
      {
        id: 'handle1',
        type: 'source',
        handleType: 'output',
        label: 'With Icon',
        labelIcon: <TestIcon />,
      },
    ];

    render(<ButtonHandles handles={handles} nodeId="test-node" position={Position.Right} />);

    expect(screen.getByTestId('test-icon')).toBeInTheDocument();
    expect(screen.getByText('With Icon')).toBeInTheDocument();
  });

  it('calls onClick when button is clicked', async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    const handles: ButtonHandleConfig[] = [
      {
        id: 'handle1',
        type: 'source',
        handleType: 'output',
        showButton: true,
        onAction: handleClick,
      },
    ];

    render(
      <ButtonHandles
        handles={handles}
        nodeId="test-node"
        position={Position.Right}
        selected={true}
        visible={true}
      />
    );

    // The add button is an apollo-wind Button rendered inside HandleAddButton
    const addButton = screen.getByRole('button');
    await user.click(addButton);

    expect(handleClick).toHaveBeenCalledOnce();
    expect(handleClick).toHaveBeenCalledWith(
      expect.objectContaining({
        handleId: 'handle1',
        nodeId: 'test-node',
      })
    );
  });

  it('does not render button when showButton is false', () => {
    const handleClick = vi.fn();
    const handles: ButtonHandleConfig[] = [
      {
        id: 'handle1',
        type: 'source',
        handleType: 'output',
        showButton: false,
        onAction: handleClick,
      },
    ];

    render(<ButtonHandles handles={handles} nodeId="test-node" position={Position.Right} />);

    const buttons = screen.queryAllByTestId('ap-icon');
    expect(buttons).toHaveLength(0);
  });

  it('applies selected styles', () => {
    const handles: ButtonHandleConfig[] = [{ id: 'handle1', type: 'source', handleType: 'output' }];

    const { rerender } = render(
      <ButtonHandles
        handles={handles}
        nodeId="test-node"
        position={Position.Right}
        selected={false}
      />
    );

    // Check that it renders without selected state
    expect(screen.getByTestId('handle')).toBeInTheDocument();

    // Re-render with selected state
    rerender(
      <ButtonHandles
        handles={handles}
        nodeId="test-node"
        position={Position.Right}
        selected={true}
      />
    );

    // Should still render
    expect(screen.getByTestId('handle')).toBeInTheDocument();
  });

  it('handles visibility prop', () => {
    const handles: ButtonHandleConfig[] = [{ id: 'handle1', type: 'source', handleType: 'output' }];

    const { rerender } = render(
      <ButtonHandles
        handles={handles}
        nodeId="test-node"
        position={Position.Right}
        visible={true}
      />
    );

    const handle = screen.getByTestId('handle');
    expect(handle).toHaveClass('opacity-100');
    expect(handle).not.toHaveClass('pointer-events-auto!');

    rerender(
      <ButtonHandles
        handles={handles}
        nodeId="test-node"
        position={Position.Right}
        visible={false}
      />
    );

    expect(handle).toHaveClass('pointer-events-none!', 'opacity-0');
  });

  it('positions handles correctly for different positions', () => {
    const handles: ButtonHandleConfig[] = [
      { id: 'handle1', type: 'source', handleType: 'output' },
      { id: 'handle2', type: 'source', handleType: 'output' },
    ];

    const { rerender } = render(
      <ButtonHandles handles={handles} nodeId="test-node" position={Position.Top} />
    );

    let handleElements = screen.getAllByTestId('handle');
    expect(handleElements[0]).toHaveStyle({ left: '33.33333333333333%' });
    expect(handleElements[1]).toHaveStyle({ left: '66.66666666666666%' });

    rerender(<ButtonHandles handles={handles} nodeId="test-node" position={Position.Right} />);

    handleElements = screen.getAllByTestId('handle');
    expect(handleElements[0]).toHaveStyle({ top: '33.33333333333333%' });
    expect(handleElements[1]).toHaveStyle({ top: '66.66666666666666%' });
  });

  it('renders artifact handle type correctly', () => {
    const handles: ButtonHandleConfig[] = [
      { id: 'handle1', type: 'source', handleType: 'artifact' },
    ];

    render(<ButtonHandles handles={handles} nodeId="test-node" position={Position.Right} />);

    // The artifact handle is connectable the edge should render
    expect(screen.getByTestId('handle')).toBeInTheDocument();
  });

  it('renders handle without color prop', () => {
    const handles: ButtonHandleConfig[] = [
      {
        id: 'handle1',
        type: 'source',
        handleType: 'output',
      },
    ];

    render(<ButtonHandles handles={handles} nodeId="test-node" position={Position.Right} />);

    expect(screen.getByTestId('handle')).toBeInTheDocument();
  });

  it('should not apply bottom positioning when handles are only at left and right', () => {
    const leftHandles: ButtonHandleConfig[] = [
      { id: 'left-handle', type: 'target', handleType: 'input' },
    ];
    const rightHandles: ButtonHandleConfig[] = [
      { id: 'right-handle', type: 'source', handleType: 'output' },
    ];

    render(
      <>
        <ButtonHandles handles={leftHandles} nodeId="test-node" position={Position.Left} />
        <ButtonHandles handles={rightHandles} nodeId="test-node" position={Position.Right} />
      </>
    );

    const handleElements = screen.getAllByTestId('handle');
    expect(handleElements).toHaveLength(2);

    // Verify no bottom positioning is applied - handles should use top positioning for left/right
    handleElements.forEach((el) => {
      expect(el).not.toHaveStyle({ bottom: '0' });
    });
  });

  it('should not apply top edge positioning when handles are only at bottom', () => {
    const bottomHandles: ButtonHandleConfig[] = [
      { id: 'bottom-handle-1', type: 'source', handleType: 'artifact' },
      { id: 'bottom-handle-2', type: 'source', handleType: 'artifact' },
    ];

    render(<ButtonHandles handles={bottomHandles} nodeId="test-node" position={Position.Bottom} />);

    const handleElements = screen.getAllByTestId('handle');
    expect(handleElements).toHaveLength(2);

    // Bottom handles should have bottom: 0, not top: 0
    handleElements.forEach((el) => {
      expect(el).toHaveStyle({ bottom: '0' });
      expect(el).not.toHaveStyle({ top: '0' });
    });
  });

  describe('hover bridge', () => {
    const renderGroup = (showButton?: boolean) =>
      render(
        <ButtonHandles
          handles={[
            { id: 'out', type: 'source', handleType: 'output', onAction: vi.fn(), showButton },
          ]}
          nodeId="n"
          position={Position.Bottom}
          selected
        />
      );
    const bridge = (container: HTMLElement) =>
      container.querySelector('.pointer-events-auto.cursor-default');

    it('bridges the gap to a source handle that can show an add button', () => {
      const { container } = renderGroup();

      expect(bridge(container)).toBeInTheDocument();
    });

    it('adds no bridge for a source handle with showButton false', () => {
      const { container } = renderGroup(false);

      expect(bridge(container)).not.toBeInTheDocument();
    });
  });

  describe('add button on a target handle (incomingAddButton)', () => {
    const renderTarget = (handle: Partial<ButtonHandleConfig> = {}) =>
      render(
        <ButtonHandles
          handles={[
            { id: 'in', type: 'target', handleType: 'input', onAction: vi.fn(), ...handle },
          ]}
          nodeId="n"
          position={Position.Bottom}
          selected
        />
      );
    const bridge = (container: HTMLElement) =>
      container.querySelector('.pointer-events-auto.cursor-default');

    it('draws no "+" on a target handle by default, even with showButton', () => {
      const { container } = renderTarget({ showButton: true });

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(bridge(container)).not.toBeInTheDocument();
    });

    it('draws the "+" and its hover bridge when the target handle opts in', () => {
      const { container } = renderTarget({ incomingAddButton: true });

      expect(screen.getByRole('button', { name: 'Add incoming node' })).toBeInTheDocument();
      expect(bridge(container)).toBeInTheDocument();
    });

    it('names a labelled incoming "+" after the handle it adds into', () => {
      renderTarget({ incomingAddButton: true, label: 'Requirements' });

      expect(
        screen.getByRole('button', { name: 'Add node into Requirements handle' })
      ).toBeInTheDocument();
    });

    it('still hides it for showButton false, and draws the label as a plain target label', () => {
      const { container } = renderTarget({
        incomingAddButton: true,
        showButton: false,
        label: 'Knowledge model',
        labelWrap: true,
      });

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(bridge(container)).not.toBeInTheDocument();
      // One line per word, as a target label without a "+".
      expect(container.querySelectorAll('span.block')).toHaveLength(2);
    });

    it('shows it on hover or selection, as a source "+" does', () => {
      const handles: ButtonHandleConfig[] = [
        {
          id: 'in',
          type: 'target',
          handleType: 'input',
          onAction: vi.fn(),
          incomingAddButton: true,
        },
      ];
      const { rerender } = render(
        <ButtonHandles handles={handles} nodeId="n" position={Position.Bottom} />
      );
      expect(screen.queryByRole('button')).not.toBeInTheDocument();

      rerender(<ButtonHandles handles={handles} nodeId="n" position={Position.Bottom} hovered />);
      expect(screen.getByRole('button', { name: 'Add incoming node' })).toBeInTheDocument();
    });

    it('reports a target-handle action to the callback and the canvas event bus', async () => {
      const user = userEvent.setup();
      const onAction = vi.fn();
      const busSpy = vi.fn();
      const unsubscribe = canvasEventBus.on('handle:action', busSpy);
      renderTarget({ incomingAddButton: true, onAction });

      await user.click(screen.getByRole('button'));
      unsubscribe();

      const expected = {
        handleId: 'in',
        nodeId: 'n',
        type: 'target',
        handleType: 'input',
        position: Position.Bottom,
      };
      expect(onAction).toHaveBeenCalledWith(expect.objectContaining(expected));
      expect(busSpy).toHaveBeenCalledWith(expect.objectContaining(expected));
    });

    it("leaves a source handle's action marked as a source", async () => {
      const user = userEvent.setup();
      const onAction = vi.fn();
      render(
        <ButtonHandles
          handles={[
            { id: 'out', type: 'source', handleType: 'output', showButton: true, onAction },
          ]}
          nodeId="n"
          position={Position.Top}
          selected
        />
      );

      await user.click(screen.getByRole('button'));

      expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'source' }));
    });
  });

  describe('hover-gated labels (labelVisibility)', () => {
    const hoverHandle: ButtonHandleConfig = {
      id: 'tool',
      type: 'source',
      handleType: 'artifact',
      label: 'Tools',
      showButton: true,
      labelVisibility: 'hover',
      onAction: vi.fn(),
    };

    const getLabelClass = () =>
      screen.getByText('Tools').closest('[class*="transition-opacity"]')?.className ?? '';

    it('hides the label when the node is neither hovered nor selected', () => {
      render(<ButtonHandles handles={[hoverHandle]} nodeId="n" position={Position.Top} />);
      expect(getLabelClass()).toContain('opacity-0');
    });

    it('reveals the label when the node is hovered', () => {
      render(<ButtonHandles handles={[hoverHandle]} nodeId="n" position={Position.Top} hovered />);
      expect(getLabelClass()).toContain('opacity-100');
    });

    it('reveals the label when the node is selected', () => {
      render(<ButtonHandles handles={[hoverHandle]} nodeId="n" position={Position.Top} selected />);
      expect(getLabelClass()).toContain('opacity-100');
    });

    it('wraps an inward label with labelWrap', () => {
      render(
        <ButtonHandles
          handles={[{ ...hoverHandle, label: 'Knowledge model', labelWrap: true }]}
          nodeId="n"
          position={Position.Top}
          connectionPosition={Position.Bottom}
        />
      );
      expect(screen.getByText('Knowledge')).toHaveClass('block');
      expect(screen.getByText('model')).toHaveClass('block');
      expect(screen.getByText('model').parentElement).toHaveClass('text-center');
    });

    it('hover-gates the inward label when connectionPosition differs from position', () => {
      const { rerender } = render(
        <ButtonHandles
          handles={[hoverHandle]}
          nodeId="n"
          position={Position.Top}
          connectionPosition={Position.Bottom}
        />
      );
      expect(getLabelClass()).toContain('opacity-0');

      rerender(
        <ButtonHandles
          handles={[hoverHandle]}
          nodeId="n"
          position={Position.Top}
          connectionPosition={Position.Bottom}
          hovered
        />
      );
      expect(getLabelClass()).toContain('opacity-100');
    });

    // Prefix match: this PR gives the add button a more specific accessible
    // name ("Add node from {label} handle") instead of the bare "Add node",
    // so an exact-match selector would stop finding it.
    const queryAddButton = () => document.querySelector('[aria-label^="Add node"]');

    it('reserves the add button slot while the node is unlocked', () => {
      render(<ButtonHandles handles={[hoverHandle]} nodeId="n" position={Position.Top} />);
      expect(queryAddButton()).toBeDisabled();
    });

    it('drops the add button slot when the node is locked', () => {
      render(<ButtonHandles handles={[hoverHandle]} nodeId="n" position={Position.Top} isLocked />);
      expect(queryAddButton()).toBeNull();
      expect(screen.getByText('Tools')).toBeInTheDocument();
    });

    it('drops the add button slot when the handle opts out of a button', () => {
      render(
        <ButtonHandles
          handles={[{ ...hoverHandle, showButton: false }]}
          nodeId="n"
          position={Position.Top}
        />
      );
      expect(queryAddButton()).toBeNull();
    });

    it('names the add button after its label on inward handles too, without a duplicate visual label', () => {
      // Inward handles (connectionPosition !== position) render their own visual
      // label via InwardHandleContent — HandleButton must still pick up the same
      // text for its accessible name (via label + renderLabel={false}) without
      // rendering a second, duplicate "Tools" label of its own.
      render(
        <ButtonHandles
          handles={[hoverHandle]}
          nodeId="n"
          position={Position.Top}
          connectionPosition={Position.Bottom}
          hovered
        />
      );

      expect(
        screen.getByRole('button', { name: 'Add node from Tools handle' })
      ).toBeInTheDocument();
      expect(screen.getAllByText('Tools')).toHaveLength(1);
    });

    it('keeps a default (always) label visible regardless of hover/selection', () => {
      const alwaysHandle: ButtonHandleConfig = {
        id: 'tool',
        type: 'source',
        handleType: 'artifact',
        label: 'Tools',
        showButton: true,
        onAction: vi.fn(),
      };
      render(<ButtonHandles handles={[alwaysHandle]} nodeId="n" position={Position.Top} />);
      expect(getLabelClass()).toContain('opacity-100');
    });
  });

  describe('Grid-aligned positioning', () => {
    it('uses grid-aligned positioning for Top handles when nodeWidth is provided', () => {
      const handles: ButtonHandleConfig[] = [
        { id: 'handle1', type: 'source', handleType: 'output' },
        { id: 'handle2', type: 'source', handleType: 'output' },
      ];

      // With nodeWidth=96, gridSize=16: ideal=32, rounded=32, span=32, start=32.
      // Positions: [32, 64] → 33.333...%, 66.666...%
      render(
        <ButtonHandles
          handles={handles}
          nodeId="test-node"
          position={Position.Top}
          nodeWidth={96}
        />
      );

      const handleElements = screen.getAllByTestId('handle');
      expect(handleElements).toHaveLength(2);

      expect(handleElements[0]).toHaveStyle({ left: '33.33333333333333%' });
      expect(handleElements[1]).toHaveStyle({ left: '66.66666666666666%' });
    });

    it('uses grid-aligned positioning for Left handles when nodeHeight is provided', () => {
      const handles: ButtonHandleConfig[] = [
        { id: 'handle1', type: 'target', handleType: 'input' },
        { id: 'handle2', type: 'target', handleType: 'input' },
      ];

      // Same logic as Top handles but uses nodeHeight for vertical positioning
      render(
        <ButtonHandles
          handles={handles}
          nodeId="test-node"
          position={Position.Left}
          nodeHeight={96}
        />
      );

      const handleElements = screen.getAllByTestId('handle');
      expect(handleElements).toHaveLength(2);

      expect(handleElements[0]).toHaveStyle({ top: '33.33333333333333%' });
      expect(handleElements[1]).toHaveStyle({ top: '66.66666666666666%' });
    });

    it('falls back to percentage-based positioning when node dimensions are not provided', () => {
      const handles: ButtonHandleConfig[] = [
        { id: 'handle1', type: 'source', handleType: 'output' },
        { id: 'handle2', type: 'source', handleType: 'output' },
      ];

      // Without node dimensions, should use percentage-based positioning
      render(<ButtonHandles handles={handles} nodeId="test-node" position={Position.Top} />);

      const handleElements = screen.getAllByTestId('handle');

      // Percentage-based: (1/3)*100 = 33.33% and (2/3)*100 = 66.66%
      expect(handleElements[0]).toHaveStyle({ left: '33.33333333333333%' });
      expect(handleElements[1]).toHaveStyle({ left: '66.66666666666666%' });
    });

    it('uses nodeWidth for Top/Bottom positions, not nodeHeight', () => {
      const handles: ButtonHandleConfig[] = [
        { id: 'handle1', type: 'source', handleType: 'output' },
      ];

      // Provide both dimensions - Top position should use nodeWidth
      render(
        <ButtonHandles
          handles={handles}
          nodeId="test-node"
          position={Position.Top}
          nodeWidth={160}
          nodeHeight={80}
        />
      );

      const handleElements = screen.getAllByTestId('handle');
      expect(handleElements).toHaveLength(1);

      // Single handle with nodeWidth=160 should be centered at 80px = 50%
      expect(handleElements[0]).toHaveStyle({ left: '50%' });
    });

    it('uses nodeHeight for Left/Right positions, not nodeWidth', () => {
      const handles: ButtonHandleConfig[] = [
        { id: 'handle1', type: 'target', handleType: 'input' },
      ];

      // Provide both dimensions - Left position should use nodeHeight
      render(
        <ButtonHandles
          handles={handles}
          nodeId="test-node"
          position={Position.Left}
          nodeWidth={160}
          nodeHeight={80}
        />
      );

      const handleElements = screen.getAllByTestId('handle');
      expect(handleElements).toHaveLength(1);

      // nodeHeight=80 → exact center (40) is half a grid step off (gridSize=16).
      // Snap rounds to 48 (60%) so the handle stays grid-aligned.
      expect(handleElements[0]).toHaveStyle({ top: '60%' });
    });
  });

  describe('Hover handlers', () => {
    it('invokes onMouseEnter with the HandleMouseEvent payload and emits handle:mouseenter on the bus', async () => {
      const user = userEvent.setup();
      const onMouseEnter = vi.fn();
      const busSpy = vi.fn();

      const unsubscribe = canvasEventBus.on('handle:mouseenter', busSpy);

      const handles: ButtonHandleConfig[] = [
        {
          id: 'handle1',
          type: 'source',
          handleType: 'output',
          showButton: true,
          onAction: vi.fn(),
          onMouseEnter,
        },
      ];

      render(
        <ButtonHandles
          handles={handles}
          nodeId="test-node"
          position={Position.Right}
          selected={true}
          visible={true}
        />
      );

      const button = screen.getByRole('button');
      await user.hover(button);

      const expectedPayload: HandleMouseEvent = {
        handleId: 'handle1',
        nodeId: 'test-node',
        handleType: 'output',
        position: Position.Right,
      };
      expect(onMouseEnter).toHaveBeenCalledWith(expectedPayload);
      expect(busSpy).toHaveBeenCalledWith(expect.objectContaining(expectedPayload));

      unsubscribe();
    });

    it('invokes onMouseLeave with the HandleMouseEvent payload and emits handle:mouseleave on the bus', async () => {
      const user = userEvent.setup();
      const onMouseLeave = vi.fn();
      const busSpy = vi.fn();

      const unsubscribe = canvasEventBus.on('handle:mouseleave', busSpy);

      const handles: ButtonHandleConfig[] = [
        {
          id: 'handle1',
          type: 'source',
          handleType: 'output',
          showButton: true,
          onAction: vi.fn(),
          onMouseLeave,
        },
      ];

      render(
        <ButtonHandles
          handles={handles}
          nodeId="test-node"
          position={Position.Right}
          selected={true}
          visible={true}
        />
      );

      const button = screen.getByRole('button');
      await user.hover(button);
      await user.unhover(button);

      const expectedPayload: HandleMouseEvent = {
        handleId: 'handle1',
        nodeId: 'test-node',
        handleType: 'output',
        position: Position.Right,
      };
      expect(onMouseLeave).toHaveBeenCalledWith(expectedPayload);
      expect(busSpy).toHaveBeenCalledWith(expect.objectContaining(expectedPayload));

      unsubscribe();
    });

    it('emits bus events even when no onMouseEnter/onMouseLeave callbacks are wired', async () => {
      const user = userEvent.setup();
      const enterSpy = vi.fn();
      const leaveSpy = vi.fn();

      const unsubscribeEnter = canvasEventBus.on('handle:mouseenter', enterSpy);
      const unsubscribeLeave = canvasEventBus.on('handle:mouseleave', leaveSpy);

      const handles: ButtonHandleConfig[] = [
        {
          id: 'handle1',
          type: 'source',
          handleType: 'output',
          showButton: true,
          onAction: vi.fn(),
        },
      ];

      render(
        <ButtonHandles
          handles={handles}
          nodeId="test-node"
          position={Position.Right}
          selected={true}
          visible={true}
        />
      );

      const button = screen.getByRole('button');
      await user.hover(button);
      await user.unhover(button);

      const expectedPayload = {
        handleId: 'handle1',
        nodeId: 'test-node',
        handleType: 'output',
        position: Position.Right,
      };
      expect(enterSpy).toHaveBeenCalledWith(expect.objectContaining(expectedPayload));
      expect(leaveSpy).toHaveBeenCalledWith(expect.objectContaining(expectedPayload));

      unsubscribeEnter();
      unsubscribeLeave();
    });
  });
});

describe('ButtonHandle opt-in interaction options', () => {
  const renderHandle = (props: Partial<React.ComponentProps<typeof ButtonHandle>> = {}) =>
    render(
      <ButtonHandle
        id="handle1"
        nodeId="test-node"
        type="source"
        handleType="output"
        position={Position.Right}
        onAction={vi.fn()}
        {...props}
      />
    );
  const notch = () => screen.getByTestId('handle').querySelector('.border-2');

  it("keeps an explicit addButtonAriaLabel over the incoming '+' default name", () => {
    renderHandle({
      type: 'target',
      handleType: 'input',
      position: Position.Bottom,
      incomingAddButton: true,
      addButtonAriaLabel: 'Add a requirement',
    });

    expect(screen.getByRole('button', { name: 'Add a requirement' })).toBeInTheDocument();
  });

  it('keeps the whole handle grabbable and the button full size by default', () => {
    renderHandle();

    expect(screen.getByTestId('handle')).not.toHaveClass('pointer-events-none!');
    expect(screen.getByRole('button')).not.toHaveClass('h-5');
    expect(notch()).not.toHaveClass('border-transparent');
  });

  describe('buttonReveal="expand-on-hover"', () => {
    it('shows a small button in place of the notch until the handle is hovered', async () => {
      const user = userEvent.setup();
      renderHandle({ buttonReveal: 'expand-on-hover' });

      expect(screen.getByRole('button')).toHaveClass('h-5', 'w-5');
      expect(notch()).toHaveClass('border-transparent');

      await user.hover(screen.getByRole('button'));
      expect(screen.getByRole('button')).not.toHaveClass('h-5');

      await user.unhover(screen.getByRole('button'));
      expect(screen.getByRole('button')).toHaveClass('h-5');
    });

    it('stays expanded through mouse down so a click still lands on the button', async () => {
      const user = userEvent.setup();
      const onAction = vi.fn();
      renderHandle({ buttonReveal: 'expand-on-hover', onAction });

      await user.pointer([
        { target: screen.getByRole('button') },
        { keys: '[MouseLeft>]', target: screen.getByRole('button') },
      ]);
      expect(screen.getByRole('button')).not.toHaveClass('h-5');

      await user.pointer({ keys: '[/MouseLeft]' });
      expect(onAction).toHaveBeenCalledTimes(1);
    });

    it('keeps the buttons of a selected node small until one is hovered', () => {
      renderHandle({ buttonReveal: 'expand-on-hover', selected: true });

      expect(screen.getByRole('button')).toHaveClass('h-5');
    });

    it('shows the notch when the button is not, as when connecting', () => {
      renderHandle({ buttonReveal: 'expand-on-hover', showButton: false });

      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(notch()).not.toHaveClass('border-transparent');
    });

    it('hides the notch along with a hidden handle so it cannot flash on reveal', () => {
      renderHandle({ buttonReveal: 'expand-on-hover', showButton: false, visible: false });

      expect(notch()).toHaveClass('border-transparent');
    });
  });
});

describe('ButtonHandle host options', () => {
  const renderHandle = (props: Partial<React.ComponentProps<typeof ButtonHandle>> = {}) =>
    render(
      <ButtonHandle
        id="handle1"
        nodeId="test-node"
        type="source"
        handleType="output"
        position={Position.Right}
        onAction={vi.fn()}
        {...props}
      />
    );
  const handle = () => screen.getByTestId('handle');
  const visuals = () => document.querySelector('[data-handle-visuals]') as HTMLElement;

  it('straddles the node edge with its visuals inside the handle by default', () => {
    renderHandle();

    expect(handle()).toHaveStyle({ width: '24px', height: '50%', right: '0px' });
    expect(handle().style.clipPath).toBe('');
    expect(handle()).toContainElement(screen.getByRole('button'));
    expect(handle().querySelector('.border-2')).not.toBeNull();
    expect(visuals()).toBeNull();
  });

  it('keeps its events off the canvas event bus with emitCanvasEvents off', () => {
    const onAction = vi.fn();
    const busSpy = vi.fn();
    const unsubscribers = (
      ['handle:action', 'handle:mouseenter', 'handle:mouseleave'] as const
    ).map((event) => canvasEventBus.on(event, busSpy));
    renderHandle({ onAction, emitCanvasEvents: false });

    fireEvent.mouseEnter(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('button'));
    fireEvent.mouseLeave(screen.getByRole('button'));
    for (const unsubscribe of unsubscribers) unsubscribe();

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(busSpy).not.toHaveBeenCalled();
  });

  it('puts addButtonTestId on the add button', () => {
    renderHandle({ addButtonTestId: 'add-right' });

    expect(screen.getByTestId('add-right')).toBe(screen.getByRole('button'));
  });

  describe('anchor="node"', () => {
    it('fills the node so edges anchor on its border', () => {
      renderHandle({ anchor: 'node' });

      expect(handle()).toHaveStyle({
        top: '0px',
        right: '0px',
        bottom: '0px',
        left: '0px',
        width: '100%',
        height: '100%',
        transform: 'none',
      });
    });

    it('renders the notch, button and label outside the handle element', () => {
      renderHandle({ anchor: 'node', label: 'Next' });

      expect(handle()).toBeEmptyDOMElement();
      expect(visuals()).toContainElement(screen.getByRole('button'));
      expect(visuals().querySelector('.border-2')).not.toBeNull();
      expect(visuals()).toHaveTextContent('Next');
      // Where an edge-anchored handle sits, so the visuals keep their place.
      expect(visuals()).toHaveStyle({ width: '24px', height: '50%', right: '0px' });
    });

    it('renders a label without a button outside the handle too', () => {
      renderHandle({ anchor: 'node', type: 'target', onAction: undefined, label: 'In' });

      expect(handle()).toBeEmptyDOMElement();
      expect(visuals()).toHaveTextContent('In');
    });

    it.each([
      [
        Position.Top,
        'inset(0 max(0px, calc(50% - 12px)) calc(100% - 8px) max(0px, calc(50% - 12px)))',
      ],
      [
        Position.Right,
        'inset(max(0px, calc(50% - 12px)) 0 max(0px, calc(50% - 12px)) calc(100% - 8px))',
      ],
      [
        Position.Bottom,
        'inset(calc(100% - 8px) max(0px, calc(50% - 12px)) 0 max(0px, calc(50% - 12px)))',
      ],
      [
        Position.Left,
        'inset(max(0px, calc(50% - 12px)) calc(100% - 8px) max(0px, calc(50% - 12px)) 0)',
      ],
    ])('clips the %s handle to a button-sized strip in the middle of its side by default', (position, clipPath) => {
      expect(getHandleHitRegionClipPath(position)).toBe(clipPath);
      renderHandle({ anchor: 'node', position });
      expect(handle().style.clipPath).toBe(clipPath);
    });

    it.each([
      [Position.Top, 'inset(0 calc(40%) R calc(60%))'],
      [Position.Right, 'inset(calc(60%) 0 calc(40%) R)'],
      [Position.Bottom, 'inset(R calc(40%) 0 calc(60%))'],
      [Position.Left, 'inset(calc(60%) R calc(40%) 0)'],
    ])('centers the %s strip on a handle the grid moves off the middle', (position, insets) => {
      renderHandle({ anchor: 'node', position, nodeWidth: 80, nodeHeight: 80 });

      const isVertical = position === Position.Top || position === Position.Bottom;
      expect(visuals()).toHaveStyle(isVertical ? { left: '60%' } : { top: '60%' });
      expect(handle().style.clipPath).toBe(
        insets
          .replace(/calc\((\d+%)\)/g, 'max(0px, calc($1 - 12px))')
          .replace('R', 'calc(100% - 8px)')
      );
    });

    it.each([
      [Position.Top, 'polygon(50% 50%, 0% 0%, 100% 0%)'],
      [Position.Right, 'polygon(50% 50%, 100% 0%, 100% 100%)'],
      [Position.Bottom, 'polygon(50% 50%, 100% 100%, 0% 100%)'],
      [Position.Left, 'polygon(50% 50%, 0% 100%, 0% 0%)'],
    ])('clips the %s handle to its quarter of the node for hitRegion="quadrant"', (position, clipPath) => {
      expect(getHandleHitRegionClipPath(position, 'quadrant')).toBe(clipPath);
      renderHandle({ anchor: 'node', position, hitRegion: 'quadrant' });
      expect(handle().style.clipPath).toBe(clipPath);
    });

    describe('notch grab zone', () => {
      const grabZone = () => document.querySelector('[data-handle-grab-zone]') as HTMLElement;

      it('marks the shown notch as part of the handle so xyflow connects from it', () => {
        renderHandle({ anchor: 'node', position: Position.Left });

        expect(grabZone()).toHaveClass('source', 'nodrag', 'nopan', 'pointer-events-auto');
        expect(grabZone()).toHaveAttribute('data-handleid', 'handle1');
        expect(grabZone()).toHaveAttribute('data-handlepos', 'left');
        expect(grabZone().querySelector('.border-2')).not.toBeNull();
      });

      it('takes the type of a target handle', () => {
        renderHandle({ anchor: 'node', type: 'target', onAction: undefined });

        expect(grabZone()).toHaveClass('target');
        expect(grabZone()).not.toHaveClass('source');
      });

      it("passes a press and hover on to the handle's and the host's handlers", async () => {
        const user = userEvent.setup();
        const handlers = {
          onPointerDown: vi.fn(),
          onMouseDown: vi.fn(),
          onMouseEnter: vi.fn(),
          onMouseLeave: vi.fn(),
        };
        renderHandle({ anchor: 'node', handleProps: handlers });
        const notch = () => grabZone().querySelector('.border-2');

        await user.hover(grabZone());
        expect(handlers.onMouseEnter).toHaveBeenCalledTimes(1);
        expect(notch()).toHaveClass('bg-brand');

        fireEvent.pointerDown(grabZone());
        fireEvent.mouseDown(grabZone());
        expect(handlers.onPointerDown).toHaveBeenCalledTimes(1);
        expect(handlers.onMouseDown).toHaveBeenCalledTimes(1);

        await user.unhover(grabZone());
        expect(handlers.onMouseLeave).toHaveBeenCalledTimes(1);
        expect(notch()).not.toHaveClass('bg-brand');
      });

      it('anchors on the node even when a different connection side is given', () => {
        renderHandle({ anchor: 'node', position: Position.Left, connectionPosition: Position.Top });

        expect(grabZone()).toHaveAttribute('data-handlepos', 'left');
      });

      it('fills the notch while highlighted, as hover does', () => {
        const { unmount } = renderHandle({ anchor: 'node' });
        expect(grabZone().querySelector('.border-2')).not.toHaveClass('bg-brand');
        unmount();

        renderHandle({ anchor: 'node', highlighted: true });
        expect(grabZone().querySelector('.border-2')).toHaveClass('bg-brand');
      });

      it('is inert while the notch or the handle is hidden', () => {
        const { unmount } = renderHandle({ anchor: 'node', showNotches: false });
        expect(grabZone()).toBeNull();
        unmount();

        renderHandle({ anchor: 'node', visible: false });
        expect(grabZone()).toBeNull();
      });

      it('is inert while the "+" stands in for the notch', () => {
        renderHandle({ anchor: 'node', buttonReveal: 'expand-on-hover' });

        expect(grabZone()).toBeNull();
      });

      it('keeps a press on the "+" away from the host handlers', () => {
        const onPointerDown = vi.fn();
        const onMouseDown = vi.fn();
        renderHandle({ anchor: 'node', handleProps: { onPointerDown, onMouseDown } });

        fireEvent.pointerDown(screen.getByRole('button'));
        fireEvent.mouseDown(screen.getByRole('button'));
        expect(onPointerDown).not.toHaveBeenCalled();
        expect(onMouseDown).not.toHaveBeenCalled();
      });

      it('does not exist on an edge-anchored handle', () => {
        renderHandle();

        expect(grabZone()).toBeNull();
        expect(document.querySelector('[data-handleid]')).toBeNull();
        expect(handle().querySelector('.source')).toBeNull();
      });
    });

    it('keeps a hidden handle in the DOM but inert', () => {
      renderHandle({ anchor: 'node', visible: false, showButton: false });

      expect(handle()).toHaveClass('pointer-events-none!');
      expect(visuals()).toHaveClass('opacity-0', 'pointer-events-none');
    });

    it('expands the button on hover of the handle or the button, selected or not', async () => {
      const user = userEvent.setup();
      const { rerender } = renderHandle({ anchor: 'node', buttonReveal: 'expand-on-hover' });
      const notch = () => visuals().querySelector('.border-2');

      expect(screen.getByRole('button')).toHaveClass('h-5', 'w-5');
      expect(notch()).toHaveClass('border-transparent');

      await user.hover(handle());
      expect(screen.getByRole('button')).not.toHaveClass('h-5');

      await user.hover(screen.getByRole('button'));
      expect(screen.getByRole('button')).not.toHaveClass('h-5');

      await user.unhover(screen.getByRole('button'));
      expect(screen.getByRole('button')).toHaveClass('h-5');

      rerender(
        <ButtonHandle
          id="handle1"
          nodeId="test-node"
          type="source"
          handleType="output"
          position={Position.Right}
          onAction={vi.fn()}
          anchor="node"
          buttonReveal="expand-on-hover"
          selected
        />
      );
      expect(screen.getByRole('button')).toHaveClass('h-5', 'rounded-md');

      await user.hover(handle());
      expect(screen.getByRole('button')).not.toHaveClass('h-5');
    });

    it('shows the notch in place of a hidden button, and no notch for showNotches={false}', () => {
      const { unmount } = renderHandle({
        anchor: 'node',
        buttonReveal: 'expand-on-hover',
        showButton: false,
      });
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(visuals().querySelector('.border-2')).not.toHaveClass('border-transparent');
      unmount();

      renderHandle({ anchor: 'node', showNotches: false });
      expect(visuals().querySelector('.border-2')).toHaveClass('border-transparent');
    });

    it('still fires onAction from the button', async () => {
      const user = userEvent.setup();
      const onAction = vi.fn();
      renderHandle({ anchor: 'node', onAction });

      await user.click(screen.getByRole('button'));
      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({ handleId: 'handle1', nodeId: 'test-node' })
      );
    });
  });

  describe.each(['edge', 'node'] as const)('handleProps with anchor="%s"', (anchor) => {
    it('forwards connectability, attributes, class and style to the handle', () => {
      const onPointerDown = vi.fn();
      renderHandle({
        anchor,
        handleProps: {
          isConnectable: false,
          isConnectableStart: false,
          isConnectableEnd: true,
          onPointerDown,
          className: 'host-class',
          style: { zIndex: 7, width: '10px' },
          'data-role': 'target',
        },
      });

      expect(handle()).toHaveAttribute('data-is-connectable', 'false');
      expect(handle()).toHaveAttribute('data-is-connectable-start', 'false');
      expect(handle()).toHaveAttribute('data-is-connectable-end', 'true');
      expect(handle()).toHaveAttribute('data-role', 'target');
      expect(handle()).toHaveClass('host-class', 'border-0!');
      // Host style wins over apollo's.
      expect(handle()).toHaveStyle({ zIndex: '7', width: '10px' });

      fireEvent.pointerDown(handle());
      expect(onPointerDown).toHaveBeenCalledTimes(1);
    });

    it("runs the host's mouse handlers alongside apollo's own", async () => {
      const user = userEvent.setup();
      const onMouseEnter = vi.fn();
      const onMouseLeave = vi.fn();
      const onMouseDown = vi.fn();
      renderHandle({
        anchor,
        buttonReveal: 'expand-on-hover',
        handleProps: { onMouseEnter, onMouseLeave, onMouseDown },
      });

      await user.hover(handle());
      expect(onMouseEnter).toHaveBeenCalledTimes(1);
      // Apollo's own hover tracking still expands the button.
      expect(screen.getByRole('button')).not.toHaveClass('h-5');

      fireEvent.mouseDown(handle());
      expect(onMouseDown).toHaveBeenCalledTimes(1);

      await user.unhover(handle());
      expect(onMouseLeave).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('button')).toHaveClass('h-5');
    });
  });

  it('forwards handleProps to an inward handle as well', () => {
    renderHandle({
      connectionPosition: Position.Left,
      handleProps: { className: 'host-class', 'data-role': 'loop' },
    });

    expect(handle()).toHaveClass('host-class');
    expect(handle()).toHaveAttribute('data-role', 'loop');
  });
});

describe('connectAnywhere', () => {
  const dragFrom = (nodeId: string, type: 'source' | 'target', parentId?: string) => {
    mockConnection.current = {
      inProgress: true,
      fromNode: { id: nodeId, parentId },
      fromHandle: { type },
    };
  };
  const dropZone = () => document.querySelector('[data-node-drop-zone]');
  const renderTarget = (props: Partial<React.ComponentProps<typeof ButtonHandle>> = {}) =>
    render(
      <div className="relative">
        <ButtonHandle
          id="in"
          nodeId="decision"
          type="target"
          handleType="input"
          position={Position.Bottom}
          connectAnywhere
          {...props}
        />
      </div>
    );

  afterEach(() => {
    mockConnection.current = { inProgress: false };
    mockStore.current = { nodeLookup: new Map(), nodesConnectable: true };
  });

  it('draws no notch on the handle, which stays in place for edges to attach to', () => {
    renderTarget({ selected: true });
    expect(screen.getByTestId('handle')).toHaveAttribute('id', 'in');
    expect(screen.getByTestId('handle').querySelector('.border-2')).toHaveClass(
      'border-transparent'
    );
  });

  it('draws no notch on a handle drawn inside the node', () => {
    const notches = (connectAnywhere: boolean) => {
      const { container, unmount } = render(
        <ButtonHandles
          nodeId="decision"
          position={Position.Top}
          connectionPosition={Position.Bottom}
          selected
          handles={[{ id: 'out', type: 'source', handleType: 'output', connectAnywhere }]}
        />
      );
      const classes = [...container.querySelectorAll('.border-2')].map((notch) => notch.className);
      unmount();
      return classes;
    };
    expect(notches(false).some((c) => !c.includes('border-transparent'))).toBe(true);
    expect(notches(true).every((c) => c.includes('border-transparent'))).toBe(true);
  });

  it('keeps the notch of a handle without it', () => {
    renderTarget({ connectAnywhere: false, selected: true });
    expect(screen.getByTestId('handle').querySelector('.border-2')).not.toHaveClass(
      'border-transparent'
    );
  });

  it('covers the node with a drop target xyflow reads as this handle while a source is dragged from another node', () => {
    dragFrom('source-node', 'source');
    renderTarget();

    const zone = dropZone();
    expect(zone).toHaveClass('react-flow__handle', 'target', 'connectable', 'connectableend');
    // Without these the zone is not under the pointer: xyflow's handle class turns pointer events off.
    expect(zone).toHaveClass('absolute!', 'inset-0!', 'pointer-events-auto!');
    expect(zone).toHaveAttribute('data-nodeid', 'decision');
    expect(zone).toHaveAttribute('data-handleid', 'in');
    // After the real handle, so a lookup by id finds the real one first.
    expect(screen.getByTestId('handle').compareDocumentPosition(zone as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it('keeps the same handle element as the drop target comes and goes, so edges stay attached', () => {
    dragFrom('source-node', 'source');
    const at = (visible: boolean) => (
      <div className="relative">
        <ButtonHandle
          id="in"
          nodeId="decision"
          type="target"
          handleType="input"
          position={Position.Bottom}
          connectAnywhere
          visible={visible}
        />
      </div>
    );
    const { rerender } = render(at(false));
    const handle = screen.getByTestId('handle');
    expect(dropZone()).toBeNull();

    rerender(at(true));
    expect(dropZone()).not.toBeNull();
    expect(screen.getByTestId('handle')).toBe(handle);

    rerender(at(false));
    expect(dropZone()).toBeNull();
    expect(screen.getByTestId('handle')).toBe(handle);
  });

  it("takes no drop from a node inside a container on the container's outer handle, only on an inner one", () => {
    mockStore.current = {
      nodeLookup: new Map([
        ['decision', {}],
        ['child', { parentId: 'decision' }],
      ]),
      nodesConnectable: true,
    };
    dragFrom('child', 'source', 'decision');
    const renderGroup = (connectionPosition: Position) =>
      render(
        <div className="relative">
          <ButtonHandles
            nodeId="decision"
            position={Position.Right}
            connectionPosition={connectionPosition}
            handles={[{ id: 'in', type: 'target', handleType: 'input', connectAnywhere: true }]}
          />
        </div>
      );

    const outer = renderGroup(Position.Right);
    expect(dropZone()).toBeNull();
    outer.unmount();

    renderGroup(Position.Left);
    expect(dropZone()).toHaveAttribute('data-handleid', 'in');
  });

  it('reads inner or outer from an explicit boundary over where the handle connects', () => {
    mockStore.current = {
      nodeLookup: new Map([
        ['decision', {}],
        ['child', { parentId: 'decision' }],
      ]),
      nodesConnectable: true,
    };
    dragFrom('child', 'source', 'decision');
    const renderGroup = (boundary: 'outer' | 'inner', connectionPosition: Position) =>
      render(
        <div className="relative">
          <ButtonHandles
            nodeId="decision"
            position={Position.Right}
            connectionPosition={connectionPosition}
            boundary={boundary}
            handles={[{ id: 'in', type: 'target', handleType: 'input', connectAnywhere: true }]}
          />
        </div>
      );

    const outer = renderGroup('outer', Position.Left);
    expect(dropZone()).toBeNull();
    outer.unmount();

    renderGroup('inner', Position.Right);
    expect(dropZone()).toHaveAttribute('data-handleid', 'in');
  });

  it('has no drop target outside a drag, during a drag from this node or from a handle of its own type', () => {
    const { unmount } = renderTarget();
    expect(dropZone()).toBeNull();
    unmount();

    dragFrom('decision', 'source');
    const second = renderTarget();
    expect(dropZone()).toBeNull();
    second.unmount();

    dragFrom('other', 'target');
    renderTarget();
    expect(dropZone()).toBeNull();
  });

  it('takes lines dragged from a target on a source handle, as the source', () => {
    dragFrom('decision-2', 'target');
    renderTarget({ id: 'out', type: 'source', handleType: 'output', position: Position.Top });
    expect(dropZone()).toHaveClass('source');
    expect(dropZone()).toHaveAttribute('data-handleid', 'out');
  });

  it('has no drop target for a handle that cannot end a connection', () => {
    dragFrom('source-node', 'source');
    const { unmount } = renderTarget({ handleProps: { isConnectableEnd: false } });
    expect(dropZone()).toBeNull();
    unmount();

    renderTarget({ handleProps: { isConnectable: false } });
    expect(dropZone()).toBeNull();
  });

  it('has no drop target for a hidden handle', () => {
    dragFrom('source-node', 'source');
    renderTarget({ visible: false });
    expect(dropZone()).toBeNull();
  });

  it('has no drop target on a node that is not connectable, by its own setting or the canvas', () => {
    dragFrom('source-node', 'source');
    mockStore.current = {
      nodeLookup: new Map([['decision', { connectable: false }]]),
      nodesConnectable: true,
    };
    const first = renderTarget();
    expect(dropZone()).toBeNull();
    first.unmount();

    mockStore.current = { nodeLookup: new Map([['decision', {}]]), nodesConnectable: false };
    const second = renderTarget();
    expect(dropZone()).toBeNull();
    second.unmount();

    // As in xyflow, the node's own setting wins over the canvas.
    mockStore.current = {
      nodeLookup: new Map([['decision', { connectable: true }]]),
      nodesConnectable: false,
    };
    renderTarget();
    expect(dropZone()).not.toBeNull();
  });

  it('passes through ButtonHandles', () => {
    dragFrom('source-node', 'source');
    render(
      <ButtonHandles
        nodeId="decision"
        position={Position.Bottom}
        handles={[
          { id: 'in', type: 'target', handleType: 'input', connectAnywhere: true },
          { id: 'other', type: 'target', handleType: 'input' },
        ]}
      />
    );
    expect(document.querySelectorAll('[data-node-drop-zone]')).toHaveLength(1);
    expect(dropZone()).toHaveAttribute('data-handleid', 'in');
  });

  it('leaves the node to the other handles for a handle of a hidden group, kept for its edges', () => {
    dragFrom('source-node', 'source');
    renderTarget({ inHiddenGroup: true });

    expect(dropZone()).toBeNull();
    expect(screen.getByTestId('handle')).toHaveAttribute('id', 'in');
  });

  describe('with click-to-connect', () => {
    const clickConnectFrom = (nodeId: string) => {
      mockStore.current = {
        ...mockStore.current,
        connectionClickStartHandle: { nodeId, type: 'source', id: 'out' },
      };
    };
    const notch = () => screen.getByTestId('handle').querySelector('.border-2');

    it('draws the notch again while a click-connection from another node waits for its end', () => {
      clickConnectFrom('source-node');
      renderTarget({ selected: true });

      expect(notch()).not.toHaveClass('border-transparent');
      expect(dropZone()).toBeNull();
    });

    // There the "+" stands in for the notch, and a click on it adds a node instead.
    it.each([
      'edge',
      'node',
    ] as const)('draws the notch beside an expand-on-hover "+" too (anchor="%s")', (anchor) => {
      const plusAsHandle = {
        selected: true,
        incomingAddButton: true,
        onAction: vi.fn(),
        buttonReveal: 'expand-on-hover',
        anchor,
      } as const;
      const anyNotch = () => document.querySelector('.border-2');

      const before = renderTarget(plusAsHandle);
      expect(anyNotch()).toHaveClass('border-transparent');
      before.unmount();

      clickConnectFrom('source-node');
      renderTarget(plusAsHandle);
      expect(anyNotch()).not.toHaveClass('border-transparent');
      expect(screen.getByRole('button', { name: 'Add incoming node' })).toBeInTheDocument();
    });

    it('keeps the notch hidden for a click-connection started on its own node', () => {
      clickConnectFrom('decision');
      renderTarget({ selected: true });

      expect(notch()).toHaveClass('border-transparent');
    });
  });

  describe('with an incoming "+" on the same handle (incomingAddButton)', () => {
    const renderBoth = (onAction = vi.fn()) =>
      render(
        <ButtonHandles
          nodeId="decision"
          position={Position.Bottom}
          selected
          handles={[
            {
              id: 'in',
              type: 'target',
              handleType: 'input',
              incomingAddButton: true,
              connectAnywhere: true,
              onAction,
            },
          ]}
        />
      );
    const plus = () => screen.getByRole('button', { name: 'Add incoming node' });

    it('draws the "+" and no dot, with no drop target outside a drag', () => {
      renderBoth();

      expect(plus()).toBeInTheDocument();
      expect(screen.getByTestId('handle').querySelector('.border-2')).toHaveClass(
        'border-transparent'
      );
      expect(dropZone()).toBeNull();
    });

    it('clicks through to a target-handle action', async () => {
      const user = userEvent.setup();
      const onAction = vi.fn();
      renderBoth(onAction);

      await user.click(plus());

      expect(onAction).toHaveBeenCalledWith(
        expect.objectContaining({ handleId: 'in', nodeId: 'decision', type: 'target' })
      );
    });

    it('starts a line from its own handle when dragged', () => {
      renderBoth();
      const onHandleMouseDown = vi.fn();
      screen.getByTestId('handle').addEventListener('mousedown', onHandleMouseDown);

      fireEvent.pointerDown(plus(), { clientX: 100, clientY: 100 });
      fireEvent.pointerMove(document, { clientX: 100, clientY: 120 });
      fireEvent.pointerUp(document);

      expect(onHandleMouseDown).toHaveBeenCalledOnce();
    });

    it('takes a line from another card on the whole card, not one dragged from its own "+"', () => {
      dragFrom('decision', 'target');
      const own = renderBoth();
      expect(dropZone()).toBeNull();
      expect(plus()).toBeInTheDocument();
      own.unmount();

      dragFrom('source-node', 'source');
      renderBoth();
      expect(dropZone()).toHaveAttribute('data-handleid', 'in');
      // The zone is its own element after the handle; the "+" stays inside the handle.
      expect(dropZone()?.contains(plus())).toBe(false);
      expect(screen.getByTestId('handle').contains(plus())).toBe(true);
    });
  });
});
