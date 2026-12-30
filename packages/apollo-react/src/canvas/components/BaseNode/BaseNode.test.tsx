import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import type { BaseNodeData } from './BaseNode.types';

const DEFAULT_MANIFEST = {
  display: { label: 'Test Node', shape: 'square', icon: 'test-icon' },
  handleConfiguration: [],
} as const;

// Hoisted mocks — available inside vi.mock factories
const {
  mockUpdateNode,
  mockUpdateNodeData,
  mockGetNode,
  mockUpdateNodeInternals,
  mockStoreApi,
  mockNodeState,
  mockHandleConfigs,
  mockManifest,
  mockUseButtonHandles,
  mockOverrideConfig,
  mockValidationStatus,
  mockMode,
  mockMultipleNodesSelected,
  mockIsConnecting,
  mockConnectedHandleIds,
  mockNodeToolbar,
  mockSmartHandle,
  mockNodeLabel,
  mockReadOnlyNodeIds,
  mockResolvedToolbar,
} = vi.hoisted(() => ({
  mockUpdateNode: vi.fn(),
  mockUpdateNodeData: vi.fn(),
  mockGetNode: vi.fn(),
  mockUpdateNodeInternals: vi.fn(),
  mockStoreApi: { getState: vi.fn() },
  // Simulates React Flow's stored node: updateNode writes height here, getNode reads it.
  mockNodeState: { current: { height: undefined as number | undefined } },
  mockHandleConfigs: { current: undefined as HandleGroupManifest[] | undefined },
  mockManifest: {
    current: {
      display: { label: 'Test Node', shape: 'square', icon: 'test-icon' },
      handleConfiguration: [],
    } as Record<string, unknown>,
  },
  // biome-ignore lint/suspicious/noExplicitAny: hook receives a broad typed options object
  mockUseButtonHandles: vi.fn() as any,
  mockOverrideConfig: { current: {} as Record<string, unknown> },
  mockValidationStatus: { current: undefined as { validationStatus?: string } | undefined },
  mockMode: { current: 'design' as string },
  mockMultipleNodesSelected: { current: false },
  mockIsConnecting: { current: false },
  mockConnectedHandleIds: { current: new Set<string>() },
  // biome-ignore lint/suspicious/noExplicitAny: captures the toolbar props for assertions
  mockNodeToolbar: vi.fn() as any,
  // biome-ignore lint/suspicious/noExplicitAny: captures the smart handle props for assertions
  mockSmartHandle: vi.fn() as any,
  // biome-ignore lint/suspicious/noExplicitAny: captures the label props for assertions
  mockNodeLabel: vi.fn() as any,
  mockReadOnlyNodeIds: { current: new Set<string>() as ReadonlySet<string> },
  mockResolvedToolbar: { current: undefined as Record<string, unknown> | undefined },
}));

// getNode reflects whatever updateNode last wrote, so the height-sync effect converges
// exactly as it does against React Flow's real store.
mockGetNode.mockImplementation(() => mockNodeState.current);
mockUpdateNode.mockImplementation((_id: string, patch: { height?: number }) => {
  if (patch?.height !== undefined) {
    mockNodeState.current = { ...mockNodeState.current, height: patch.height };
  }
});

// xyflow is globally mocked in canvas-mocks.ts; extend with test-specific overrides.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@uipath/apollo-react/canvas/xyflow/react')>()),
  useStore: () => mockIsConnecting.current,
  useUpdateNodeInternals: () => mockUpdateNodeInternals,
  useStoreApi: () => mockStoreApi,
  useReactFlow: () => ({
    updateNodeData: mockUpdateNodeData,
    updateNode: mockUpdateNode,
    getNode: mockGetNode,
  }),
}));

vi.mock('../../hooks', () => ({
  useNodeExecutionState: () => undefined,
  useElementValidationStatus: () => mockValidationStatus.current,
  useToolbarActionStoreContext: () => undefined,
}));

vi.mock('../../core', () => ({
  useNodeTypeRegistry: () => ({
    getManifest: () => mockManifest.current,
  }),
}));

vi.mock('../BaseCanvas/BaseCanvasModeProvider', () => ({
  useBaseCanvasMode: () => ({ mode: mockMode.current }),
}));
vi.mock('../BaseCanvas/ReadOnlyNodesContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../BaseCanvas/ReadOnlyNodesContext')>()),
  useIsNodeReadOnly: (nodeId: string) => mockReadOnlyNodeIds.current.has(nodeId),
}));
vi.mock('../BaseCanvas/ConnectedHandlesContext', () => ({
  useConnectedHandles: () => mockConnectedHandleIds.current,
}));
vi.mock('../BaseCanvas/SelectionStateContext', () => ({
  useSelectionState: () => ({ multipleNodesSelected: mockMultipleNodesSelected.current }),
}));
vi.mock('../Toolbar', () => ({
  NodeToolbar: (props: Record<string, unknown>) => {
    mockNodeToolbar(props);
    return null;
  },
}));
vi.mock('../BaseCanvas/CanvasThemeContext', () => ({
  useCanvasTheme: () => ({ isDarkMode: false }),
}));
vi.mock('../ButtonHandle/useButtonHandles', () => ({
  useButtonHandles: (opts: unknown) => {
    mockUseButtonHandles(opts);
    return null;
  },
}));
vi.mock('../ButtonHandle/SmartHandle', () => ({
  SmartHandle: (props: unknown) => {
    mockSmartHandle(props);
    return null;
  },
  SmartHandleProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock('./BaseNodeConfigContext', () => ({
  useBaseNodeOverrideConfig: () => ({
    handleConfigurations: mockHandleConfigs.current,
    ...mockOverrideConfig.current,
  }),
}));
vi.mock('../../utils/adornment-resolver', () => ({ resolveAdornments: () => ({}) }));
vi.mock('../../utils/toolbar-resolver', () => ({
  resolveToolbar: () => mockResolvedToolbar.current,
}));
vi.mock('@uipath/apollo-wind', () => ({
  Skeleton: (props: Record<string, unknown>) => <div {...props} />,
  cn: (...args: unknown[]) =>
    args
      .flat(Infinity)
      .filter((v): v is string => typeof v === 'string' && v.length > 0)
      .join(' '),
}));
vi.mock('./RowMenu', () => ({
  RowMenu: ({ config }: { config: { actions: unknown[] } }) =>
    config.actions.length > 0 ? <div data-testid="row-menu" /> : null,
}));
vi.mock('@uipath/apollo-react/canvas/utils', () => ({
  cx: (...args: unknown[]) => args.filter(Boolean).join(' '),
  CanvasIcon: ({ icon }: { icon: string }) => <span data-testid={`canvas-icon-${icon}`} />,
}));
vi.mock('../../utils/icon-registry', () => ({
  getIcon: () => () => <div data-testid="node-icon">Icon</div>,
  CanvasIcon: ({ icon }: { icon: string }) => <span data-testid={`canvas-icon-${icon}`} />,
}));
vi.mock('../../utils/manifest-resolver', async (importOriginal) => ({
  resolveHandles: (await importOriginal<typeof import('../../utils/manifest-resolver')>())
    .resolveHandles,
  resolveDisplay: (display: Record<string, unknown> | undefined) => ({
    label: 'Test Node',
    subLabel: 'Test SubLabel',
    shape: 'square',
    icon: 'test-icon',
    ...display,
  }),
}));

vi.mock('./NodeLabel', () => ({
  NodeLabel: (props: { label?: string }) => {
    mockNodeLabel(props);
    return <div data-testid="node-label">{props.label}</div>;
  },
}));

import { NODE_BADGE_INSET_CIRCLE, NODE_BADGE_INSET_SQUARE, NODE_BADGE_SIZE } from '../../constants';
import type { HandleGroupManifest } from '../../schema';
import { BaseNode } from './BaseNode';

const defaultProps: NodeProps<Node<BaseNodeData>> = {
  id: 'test-node',
  type: 'test',
  data: {},
  selected: false,
  dragging: false,
  draggable: true,
  zIndex: 0,
  isConnectable: true,
  positionAbsoluteX: 0,
  positionAbsoluteY: 0,
  selectable: true,
  deletable: true,
};

// Handle spacing: 2.5 grid units × 16px = 40px per handle
const makeHandles = (position: Position, count: number): HandleGroupManifest[] => [
  {
    position,
    handles: Array.from({ length: count }, (_, i) => ({
      id: `h${i}`,
      type: 'target',
      handleType: 'input',
    })),
  },
];

describe('BaseNode', () => {
  afterEach(() => {
    mockUpdateNode.mockClear();
    mockUpdateNodeData.mockClear();
    mockGetNode.mockClear();
    mockUpdateNodeInternals.mockClear();
    mockNodeState.current = { height: undefined };
    mockUseButtonHandles.mockClear();
    mockNodeToolbar.mockClear();
    mockNodeLabel.mockClear();
    mockReadOnlyNodeIds.current = new Set();
    mockResolvedToolbar.current = undefined;
    mockHandleConfigs.current = undefined;
    mockManifest.current = { ...DEFAULT_MANIFEST };
    mockOverrideConfig.current = {};
    mockValidationStatus.current = undefined;
    mockMode.current = 'design';
    mockMultipleNodesSelected.current = false;
    mockIsConnecting.current = false;
    mockConnectedHandleIds.current = new Set();
  });

  describe('Row layout', () => {
    it('draws a 36px row with the icon and label, without the label below the node', () => {
      const { container } = render(
        <BaseNode {...defaultProps} width={250} data={{ layout: 'row' }} />
      );
      const row = container.querySelector('[data-node-layout="row"]') as HTMLElement;
      expect(row).not.toBeNull();
      expect(row.style.height).toBe('36px');
      expect(row.style.width).toBe('250px');
      expect(row.textContent).toContain('Test Node');
      expect(mockNodeLabel).not.toHaveBeenCalled();
    });

    it('puts the toolbar actions in a menu button instead of the floating toolbar', () => {
      mockResolvedToolbar.current = {
        actions: [{ id: 'delete', icon: 'trash', label: 'Delete', onAction: vi.fn() }],
      };
      render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      expect(mockNodeToolbar).not.toHaveBeenCalled();
      expect(screen.getByTestId('row-menu')).toBeTruthy();
    });

    it('draws the bottom adornments as a marker before the icon and a corner chip', () => {
      mockOverrideConfig.current = {
        adornments: { bottomLeft: <i>entry</i>, bottomRight: <i>mocked</i> },
      };
      render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      const marker = screen.getByTestId('row-marker');
      expect(marker.textContent).toBe('entry');
      // The marker sits immediately before the task icon.
      expect(marker.nextElementSibling).toContainElement(screen.getByTestId('node-icon'));
      expect(screen.getByTestId('row-corner')).toHaveClass('absolute', '-right-1.5', '-top-1.5');
      expect(screen.getByTestId('row-corner').textContent).toBe('mocked');
    });

    it.each([
      'row',
      undefined,
    ] as const)('dashes the border for borderStyle="dashed" in layout=%s', (layout) => {
      const { container, rerender } = render(
        <BaseNode {...defaultProps} data={{ layout, borderStyle: 'dashed' }} />
      );
      const node = () =>
        layout === 'row'
          ? (container.querySelector('[data-node-layout="row"]') as HTMLElement)
          : screen.getByTestId('base-container');
      expect(node()).toHaveClass('border-dashed');
      rerender(<BaseNode {...defaultProps} data={{ layout }} />);
      expect(node()).not.toHaveClass('border-dashed');
    });

    it('shows a skeleton for the icon and hides the menu while loading', () => {
      mockResolvedToolbar.current = {
        actions: [{ id: 'delete', icon: 'trash', label: 'Delete', onAction: vi.fn() }],
      };
      const { container, rerender } = render(
        <BaseNode {...defaultProps} data={{ layout: 'row', loading: true }} />
      );
      const row = () => container.querySelector('[data-node-layout="row"]');
      expect(row()).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByTestId('skeleton-icon')).toBeTruthy();
      expect(screen.queryByTestId('node-icon')).not.toBeInTheDocument();
      expect(screen.queryByTestId('row-menu')).toBeNull();
      rerender(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      expect(row()).not.toHaveAttribute('aria-busy');
      expect(screen.queryByTestId('skeleton-icon')).toBeNull();
      expect(screen.getByTestId('node-icon')).toBeInTheDocument();
      expect(screen.getByTestId('row-menu')).toBeTruthy();
    });

    it('draws a pending suggestion on the row border, over run status', () => {
      const { container } = render(
        <BaseNode
          {...defaultProps}
          data={{ layout: 'row', suggestionType: 'add', executionStatus: 'Failed' } as never}
        />
      );
      const row = container.querySelector('[data-node-layout="row"]') as HTMLElement;
      expect(row).toHaveClass('border-success');
      expect(row).toHaveAttribute('data-suggestion-type', 'add');
      expect(row.style.borderColor).toBe('');
    });

    it('renames in place on double-click', () => {
      render(
        <BaseNode {...defaultProps} selected data={{ layout: 'row', display: { label: 'Old' } }} />
      );
      fireEvent.doubleClick(screen.getByTestId('node-label'));
      const input = screen.getByRole('textbox', { name: 'Edit node name' });
      fireEvent.change(input, { target: { value: 'New name' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(mockUpdateNodeData).toHaveBeenCalledWith(
        'test-node',
        expect.objectContaining({ display: expect.objectContaining({ label: 'New name' }) })
      );
    });

    it('can still be renamed after its name is cleared', () => {
      render(
        <BaseNode {...defaultProps} selected data={{ layout: 'row', display: { label: '' } }} />
      );
      const label = screen.getByTestId('node-label');
      expect(label.textContent).not.toBe('');
      fireEvent.doubleClick(label);
      expect(screen.getByRole('textbox', { name: 'Edit node name' })).toBeTruthy();
    });

    it('renames a row without changing its stored description', () => {
      mockOverrideConfig.current = { subLabelComponent: <span>Custom description</span> };
      render(
        <BaseNode
          {...defaultProps}
          selected
          data={{ layout: 'row', display: { label: 'Old', subLabel: '  Keep this description  ' } }}
        />
      );
      fireEvent.doubleClick(screen.getByTestId('node-label'));
      const input = screen.getByRole('textbox', { name: 'Edit node name' });
      fireEvent.change(input, { target: { value: 'New name' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(mockUpdateNodeData).toHaveBeenCalledWith(
        defaultProps.id,
        expect.objectContaining({
          display: expect.objectContaining({
            label: 'New name',
            // A name-only edit keeps the exact stored description, including whitespace.
            subLabel: '  Keep this description  ',
          }),
        })
      );
    });

    it('saves a row rename when blur has no related target', () => {
      render(
        <BaseNode {...defaultProps} selected data={{ layout: 'row', display: { label: 'Old' } }} />
      );
      fireEvent.doubleClick(screen.getByTestId('node-label'));
      const input = screen.getByRole('textbox', { name: 'Edit node name' });
      fireEvent.change(input, { target: { value: 'New name' } });
      fireEvent.blur(input, { relatedTarget: null });
      expect(mockUpdateNodeData).toHaveBeenCalledWith(
        defaultProps.id,
        expect.objectContaining({ display: expect.objectContaining({ label: 'New name' }) })
      );
      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).toBeNull();
    });

    it('does not rename when the node cannot be edited', () => {
      mockMode.current = 'view';
      render(<BaseNode {...defaultProps} selected data={{ layout: 'row' }} />);
      fireEvent.doubleClick(screen.getByTestId('node-label'));
      expect(screen.queryByRole('textbox', { name: 'Edit node name' })).toBeNull();
    });

    it.each([
      ['ERROR', 'var(--color-error-icon)'],
      ['WARNING', 'var(--color-warning-icon)'],
    ])('shows a %s validation in the border, ahead of the run status', (severity, color) => {
      mockValidationStatus.current = { validationStatus: severity };
      mockOverrideConfig.current = { executionStatusOverride: 'Completed' };
      const { container } = render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      const row = container.querySelector('[data-node-layout="row"]') as HTMLElement;
      expect(row.style.borderColor).toBe(color);
    });

    it('shows the run status in the border and the status and breakpoint adornments', () => {
      mockOverrideConfig.current = {
        executionStatusOverride: 'Failed',
        adornments: { topLeft: <span>bp</span>, topRight: <span>status</span> },
      };
      const { container } = render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      const row = container.querySelector('[data-node-layout="row"]') as HTMLElement;
      expect(row.style.borderColor).toBe('var(--color-error-icon)');
      expect(screen.getByTestId('row-status').textContent).toBe('status');
      expect(screen.getByTestId('row-breakpoint').textContent).toBe('bp');
    });

    it('stores the row height and hides add buttons', () => {
      render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      expect(mockUpdateNode).toHaveBeenCalledWith('test-node', { height: 36 });
      expect(mockUseButtonHandles.mock.lastCall?.[0]).toMatchObject({
        showAddButton: false,
        nodeHeight: 36,
        nodeWidth: 246,
      });
    });

    it('disables a custom add-button predicate on a selected row', () => {
      mockOverrideConfig.current = {
        shouldShowAddButtonFn: (opts: { showAddButton: boolean; selected: boolean }) =>
          opts.showAddButton || opts.selected,
      };
      render(<BaseNode {...defaultProps} selected data={{ layout: 'row' }} />);
      const options = mockUseButtonHandles.mock.lastCall?.[0];
      expect(options?.shouldShowAddButtonFn?.({ showAddButton: false, selected: true })).toBe(
        false
      );
    });

    it('stops a row drag on a read-only canvas', () => {
      mockMode.current = 'readonly';
      const { container } = render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      const row = container.querySelector('[data-node-layout="row"]') as HTMLElement;
      expect(row.className).toContain('nodrag');
    });

    it('stops a row drag on a read-only canvas when the row has no manifest', () => {
      mockMode.current = 'view';
      mockManifest.current = undefined as unknown as typeof mockManifest.current;
      const { container } = render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      expect(container.querySelector('.nodrag')).not.toBeNull();
    });

    it('lets a row drag in design mode', () => {
      const { container } = render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      const row = container.querySelector('[data-node-layout="row"]') as HTMLElement;
      expect(row.className).not.toContain('nodrag');
    });

    it('lets a locked row drag in design mode', () => {
      mockReadOnlyNodeIds.current = new Set([defaultProps.id]);
      const { container } = render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      const row = container.querySelector('[data-node-layout="row"]') as HTMLElement;
      expect(row.className).not.toContain('nodrag');
    });

    it('shows the selected border', () => {
      const { container } = render(
        <BaseNode {...defaultProps} selected data={{ layout: 'row' }} />
      );
      const row = container.querySelector('[data-node-layout="row"]') as HTMLElement;
      expect(row.className).toContain('border-(--canvas-primary)');
    });
  });

  describe('Suggestion state', () => {
    it('renders the suggestion border from node data', () => {
      const { container } = render(<BaseNode {...defaultProps} data={{ suggestionType: 'add' }} />);
      expect(container.querySelector('.border-success')).not.toBeNull();
    });

    it('override config takes precedence over node data', () => {
      mockOverrideConfig.current = { suggestionType: 'delete' };
      const { container } = render(<BaseNode {...defaultProps} data={{ suggestionType: 'add' }} />);
      expect(container.querySelector('.border-error')).not.toBeNull();
      expect(container.querySelector('.border-success')).toBeNull();
    });

    it('a null override suppresses the node data suggestion', () => {
      mockOverrideConfig.current = { suggestionType: null };
      const { container } = render(<BaseNode {...defaultProps} data={{ suggestionType: 'add' }} />);
      expect(container.querySelector('[data-suggestion-type]')).toBeNull();
      expect(container.querySelector('.border-success')).toBeNull();
    });
  });

  describe('Node internals', () => {
    it('updates the internals of nodes mounted together in one call', async () => {
      render(
        <>
          <BaseNode {...defaultProps} id="a" />
          <BaseNode {...defaultProps} id="b" />
          <BaseNode {...defaultProps} id="c" />
        </>
      );
      await act(async () => {});

      expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(1);
      expect(mockUpdateNodeInternals).toHaveBeenCalledWith(['a', 'b', 'c']);
    });

    it('updates the internals again when the handles change after mount', async () => {
      mockHandleConfigs.current = makeHandles(Position.Left, 2);
      const { rerender } = render(<BaseNode {...defaultProps} />);
      await act(async () => {});
      mockUpdateNodeInternals.mockClear();

      mockHandleConfigs.current = [
        ...makeHandles(Position.Left, 2),
        ...makeHandles(Position.Right, 1),
      ];
      rerender(<BaseNode {...defaultProps} data={{}} />);
      await act(async () => {});

      expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(1);
      expect(mockUpdateNodeInternals).toHaveBeenCalledWith(['test-node']);
    });
  });

  // The handle count sets `--node-h` (the node height), which is also written to
  // React Flow's node.height so measured height, edges, and handle spacing agree.
  // It is a pure function of handles/footer (never reads the measured height), so the
  // write-back is idempotent and converges (no flicker loop).
  // Height = max(96 default | footer height, (maxHandlesPerSide * 2 + 2) * 16).
  describe('Height computation (floor + node.height sync)', () => {
    // Read the `--node-h` CSS var off the outer wrapper (parent of base-container).
    const floorVar = () =>
      screen.getByTestId('base-container').parentElement?.style.getPropertyValue('--node-h');

    it('sets the floor to the 96px default when handles fit within it', () => {
      // 2 handles → (2*2+2)*16 = 96 == default
      mockHandleConfigs.current = makeHandles(Position.Left, 2);
      render(<BaseNode {...defaultProps} />);
      expect(floorVar()).toBe('96px');
    });

    it('expands the floor to fit the handle count', () => {
      // 4 handles → (4*2+2)*16 = 160 > 96 default
      mockHandleConfigs.current = makeHandles(Position.Left, 4);
      render(<BaseNode {...defaultProps} />);
      expect(floorVar()).toBe('160px');
    });

    it('uses max of left and right handle counts', () => {
      // 2 left, 4 right → uses 4 → 160px
      mockHandleConfigs.current = [
        ...makeHandles(Position.Left, 2),
        ...makeHandles(Position.Right, 4),
      ];
      render(<BaseNode {...defaultProps} />);
      expect(floorVar()).toBe('160px');
    });

    it('derives height from handles/footer, not the incoming height prop', () => {
      mockHandleConfigs.current = makeHandles(Position.Left, 2);
      const { rerender } = render(<BaseNode {...defaultProps} height={500} />);
      expect(floorVar()).toBe('96px');
      rerender(<BaseNode {...defaultProps} height={12} data={{}} />);
      expect(floorVar()).toBe('96px');
    });

    it('writes the floor to node.height and converges without repeat writes', () => {
      // 3 handles → 128px floor, written once to node.height.
      mockHandleConfigs.current = makeHandles(Position.Left, 3);
      const { rerender } = render(<BaseNode {...defaultProps} />);
      expect(mockUpdateNode).toHaveBeenCalledWith('test-node', { height: 128 });
      expect(mockUpdateNode).toHaveBeenCalledTimes(1);

      // Re-render with the handle set unchanged: node.height already equals the floor,
      // so the guard skips the write — no oscillation.
      mockUpdateNode.mockClear();
      rerender(<BaseNode {...defaultProps} data={{}} />);
      expect(mockUpdateNode).not.toHaveBeenCalled();
    });

    it('does not write when node.height already equals the floor', () => {
      // Persisted node already at the correct height → no redundant write on mount.
      mockNodeState.current = { height: 96 };
      mockHandleConfigs.current = makeHandles(Position.Left, 2);
      render(<BaseNode {...defaultProps} />);
      expect(mockUpdateNode).not.toHaveBeenCalled();
    });

    it('deflates the floor and settles when a handle is removed (MST-11677)', () => {
      mockHandleConfigs.current = makeHandles(Position.Left, 3);
      const { rerender } = render(<BaseNode {...defaultProps} />);
      expect(floorVar()).toBe('128px');
      expect(mockUpdateNode).toHaveBeenLastCalledWith('test-node', { height: 128 });

      // Remove a handle → floor drops to 96, written once, then settles.
      mockUpdateNode.mockClear();
      mockHandleConfigs.current = makeHandles(Position.Left, 2);
      rerender(<BaseNode {...defaultProps} data={{}} />);
      expect(floorVar()).toBe('96px');
      expect(mockUpdateNode).toHaveBeenCalledWith('test-node', { height: 96 });

      mockUpdateNode.mockClear();
      rerender(<BaseNode {...defaultProps} data={{}} />);
      expect(floorVar()).toBe('96px');
      expect(mockUpdateNode).not.toHaveBeenCalledWith('test-node', { height: 128 });
      expect(mockUpdateNode).not.toHaveBeenCalled();
    });

    it('uses the fixed footer height as the floor when it exceeds the handle floor', () => {
      mockOverrideConfig.current = { footerComponent: 'footer', footerVariant: 'single' };
      mockHandleConfigs.current = makeHandles(Position.Left, 2);
      render(<BaseNode {...defaultProps} />);
      expect(floorVar()).toBe('160px');
    });

    describe('display.height', () => {
      const withHeight = (height: number, shape = 'rectangle') => {
        mockManifest.current = {
          ...DEFAULT_MANIFEST,
          display: { ...DEFAULT_MANIFEST.display, shape, height },
        };
      };

      it('uses the display height when the handles fit within it', () => {
        withHeight(64);
        mockHandleConfigs.current = makeHandles(Position.Left, 1);
        render(<BaseNode {...defaultProps} />);
        expect(floorVar()).toBe('64px');
        expect(mockUpdateNode).toHaveBeenCalledWith('test-node', { height: 64 });
      });

      it('scales the icon tile and icon with the height', () => {
        withHeight(64);
        render(<BaseNode {...defaultProps} />);
        const vars = screen.getByTestId('base-container').parentElement?.style;
        // Tile: the height less a 16/96 gap (80/96 of it). Icon: 40/96 of the height.
        expect(vars?.getPropertyValue('--inner-w')).toBe(`${64 - 64 * (16 / 96)}px`);
        expect(vars?.getPropertyValue('--icon-size')).toBe(`${(64 * 40) / 96}px`);
      });

      it('still grows to fit the side handles', () => {
        // 2 handles → (2*2+2)*16 = 96 > 64
        withHeight(64);
        mockHandleConfigs.current = makeHandles(Position.Left, 2);
        render(<BaseNode {...defaultProps} />);
        expect(floorVar()).toBe('96px');
      });

      it('lets a footer keep its own fixed height', () => {
        withHeight(64);
        mockOverrideConfig.current = { footerComponent: 'footer', footerVariant: 'single' };
        render(<BaseNode {...defaultProps} />);
        expect(floorVar()).toBe('160px');
      });

      it('can be taller than the default', () => {
        withHeight(128);
        render(<BaseNode {...defaultProps} />);
        expect(floorVar()).toBe('128px');
      });

      it.each(['square', 'circle'])('is ignored by a %s, which keeps the default', (shape) => {
        withHeight(64, shape);
        render(<BaseNode {...defaultProps} />);
        expect(floorVar()).toBe('96px');
      });
    });

    describe('display.iconSize compact', () => {
      const nodeVar = (name: string) =>
        screen.getByTestId('base-container').parentElement?.style.getPropertyValue(name);
      const compact = (height: number, shape = 'rectangle') => {
        mockManifest.current = {
          ...DEFAULT_MANIFEST,
          display: { ...DEFAULT_MANIFEST.display, shape, height, iconSize: 'compact' },
        };
      };

      it('makes the tile about two-thirds of a 64px node and the icon 60% of the tile', () => {
        compact(64);
        render(<BaseNode {...defaultProps} />);
        expect(nodeVar('--inner-w')).toBe('44px');
        expect(nodeVar('--inner-h')).toBe('44px');
        expect(nodeVar('--icon-size')).toBe('26px');
        // Even padding around the tile: (64 - 44) / 2, less the 1px border.
        expect(nodeVar('--node-gap')).toBe('9px');
        // The default tile's corner ratio, 24/80.
        expect(Number.parseFloat(nodeVar('--inner-radius') ?? '')).toBeCloseTo(44 * 0.3, 6);
      });

      it('scales on a 96px node', () => {
        compact(96);
        render(<BaseNode {...defaultProps} />);
        expect(nodeVar('--inner-w')).toBe('64px');
        expect(nodeVar('--icon-size')).toBe('38px');
      });

      it('keeps a pill tile round', () => {
        compact(64, 'pill');
        render(<BaseNode {...defaultProps} />);
        expect(nodeVar('--inner-radius')).toBe('9999px');
      });
    });

    it('passes the computed height to handles, ignoring the measured height prop', () => {
      // 4 handles → computedHeight 160. A stale/small measured prop must be ignored so
      // handles are grid-aligned from the first render (no percentage→grid jump).
      mockHandleConfigs.current = makeHandles(Position.Left, 4);
      render(<BaseNode {...defaultProps} height={12} />);
      const opts = mockUseButtonHandles.mock.calls.at(-1)?.[0] as {
        nodeHeight?: number;
        nodeWidth?: number;
      };
      expect(opts.nodeHeight).toBe(160);
      expect(opts.nodeWidth).toBe(96); // getContainerWidth default for a square node
    });
  });

  describe('Loading state', () => {
    it.each([
      { loading: true, expectSkeleton: true },
      { loading: false, expectSkeleton: false },
      { loading: undefined, expectSkeleton: false },
    ])('renders skeleton=$expectSkeleton when loading=$loading', ({ loading, expectSkeleton }) => {
      const data = loading !== undefined ? { loading } : {};
      render(<BaseNode {...defaultProps} data={data} />);

      if (expectSkeleton) {
        expect(screen.getByTestId('skeleton-icon')).toBeInTheDocument();
        expect(screen.queryByTestId('node-icon')).not.toBeInTheDocument();
      } else {
        expect(screen.queryByTestId('skeleton-icon')).not.toBeInTheDocument();
        expect(screen.getByTestId('node-icon')).toBeInTheDocument();
      }
    });

    it('still renders label when loading', () => {
      render(<BaseNode {...defaultProps} data={{ loading: true }} />);

      expect(screen.getByTestId('skeleton-icon')).toBeInTheDocument();
      expect(screen.getByText('Test Node')).toBeInTheDocument();
    });
  });

  describe('Stacked treatment', () => {
    it('sets data-stacked when manifest.drillable is true', () => {
      mockManifest.current = { ...DEFAULT_MANIFEST, drillable: true };
      render(<BaseNode {...defaultProps} />);
      expect(screen.getByTestId('base-container')).toHaveAttribute('data-stacked', 'true');
    });

    it('sets data-stacked when data.isCollapsed is true', () => {
      render(<BaseNode {...defaultProps} data={{ isCollapsed: true }} />);
      expect(screen.getByTestId('base-container')).toHaveAttribute('data-stacked', 'true');
    });

    it('omits data-stacked when neither drillable nor collapsed', () => {
      render(<BaseNode {...defaultProps} />);
      expect(screen.getByTestId('base-container')).not.toHaveAttribute('data-stacked');
    });
  });

  // Initials badge fallback (Priority 3 in BaseNode's icon resolution): when
  // neither `iconComponent` nor `display.icon` is supplied, render the
  // shared InitialsBadge derived from `display.label` so missing icons look
  // consistent with the canvas ListView's same fallback.
  //
  // Note: the resolveDisplay mock above pre-fills `icon: 'test-icon'`, so
  // tests must explicitly pass an empty-string sentinel to model the
  // "no icon" path that resolveDisplay produces in reality (option-b
  // sentinel — see manifest-resolver.ts).
  describe('Initials badge fallback', () => {
    it('renders the initials badge when display.icon is the empty-string sentinel', () => {
      mockManifest.current = {
        ...DEFAULT_MANIFEST,
        display: { label: 'Microsoft Foundry', shape: 'square', icon: '' },
      };
      render(<BaseNode {...defaultProps} />);
      // The badge renders aria-hidden with the first character of the label.
      const badge = screen.getByText('M', { selector: '[aria-hidden="true"]' });
      expect(badge).toBeInTheDocument();
    });

    it('does not render the initials badge when display.icon is provided', () => {
      mockManifest.current = {
        ...DEFAULT_MANIFEST,
        display: { label: 'Microsoft Foundry', shape: 'square', icon: 'star' },
      };
      render(<BaseNode {...defaultProps} />);
      // No aria-hidden 'M' span — the registered icon takes the slot.
      expect(screen.queryByText('M', { selector: '[aria-hidden="true"]' })).not.toBeInTheDocument();
    });
  });

  // BaseNode forwards the consumer-facing `onHandleMouseEnter`/`onHandleMouseLeave`
  // from `BaseNodeOverrideConfigProvider` into `useButtonHandles` as
  // `handleMouseEnter`/`handleMouseLeave`. Trigger those by reaching into the
  // captured hook arguments and invoking them with a synthetic payload.
  describe('Handle hover handlers', () => {
    it('forwards onHandleMouseEnter/onHandleMouseLeave overrides and fires with the payload', () => {
      const onHandleMouseEnter = vi.fn();
      const onHandleMouseLeave = vi.fn();
      mockOverrideConfig.current = { onHandleMouseEnter, onHandleMouseLeave };

      render(<BaseNode {...defaultProps} />);

      expect(mockUseButtonHandles).toHaveBeenCalled();
      const opts = mockUseButtonHandles.mock.calls.at(-1)?.[0] as {
        handleMouseEnter?: (e: unknown) => void;
        handleMouseLeave?: (e: unknown) => void;
      };
      expect(opts.handleMouseEnter).toBe(onHandleMouseEnter);
      expect(opts.handleMouseLeave).toBe(onHandleMouseLeave);

      const payload = {
        handleId: 'output',
        nodeId: 'test-node',
        handleType: 'output',
        position: Position.Right,
      };
      opts.handleMouseEnter?.(payload);
      opts.handleMouseLeave?.(payload);

      expect(onHandleMouseEnter).toHaveBeenCalledWith(payload);
      expect(onHandleMouseLeave).toHaveBeenCalledWith(payload);
    });
  });

  describe('display.labelLines', () => {
    it('passes the display labelLines to the label', () => {
      mockManifest.current = {
        ...DEFAULT_MANIFEST,
        display: { ...DEFAULT_MANIFEST.display, shape: 'rectangle', labelLines: 2 },
      };
      render(<BaseNode {...defaultProps} />);
      expect(mockNodeLabel.mock.calls.at(-1)?.[0]?.labelLines).toBe(2);
    });
  });

  describe('display.shadowType', () => {
    it('passes the display shadowType to the container', () => {
      mockManifest.current = {
        ...DEFAULT_MANIFEST,
        display: { ...DEFAULT_MANIFEST.display, shadowType: 'dense' },
      };
      render(<BaseNode {...defaultProps} />);
      expect(screen.getByTestId('base-container')).toHaveClass(
        'shadow-(--canvas-node-shadow-dense-rest)'
      );
    });
  });

  describe('display.singleLineSubLabel', () => {
    it('passes the display singleLineSubLabel to the label', () => {
      mockManifest.current = {
        ...DEFAULT_MANIFEST,
        display: { ...DEFAULT_MANIFEST.display, shape: 'rectangle', singleLineSubLabel: true },
      };
      render(<BaseNode {...defaultProps} />);
      expect(mockNodeLabel.mock.calls.at(-1)?.[0]?.singleLineSubLabel).toBe(true);
    });
  });

  describe('Action needed badge', () => {
    it('renders as an accessible clickable control and invokes onActionNeeded', () => {
      const onActionNeeded = vi.fn();
      mockOverrideConfig.current = {
        executionStatusOverride: 'ActionNeeded',
        onActionNeeded,
      };

      render(<BaseNode {...defaultProps} />);

      const actionBadge = screen.getByRole('button', { name: 'Action needed' });
      expect(actionBadge).toHaveClass('cursor-pointer');
      expect(actionBadge).toHaveClass('nodrag');
      expect(actionBadge).toHaveClass('focus-visible:outline-2');

      fireEvent.click(actionBadge);

      expect(onActionNeeded).toHaveBeenCalledWith('test-node');
    });

    it('stays actionable on a row, in place of the status icon', () => {
      const onActionNeeded = vi.fn();
      mockOverrideConfig.current = {
        executionStatusOverride: 'ActionNeeded',
        onActionNeeded,
        adornments: { topRight: <span>status</span> },
      };
      render(<BaseNode {...defaultProps} data={{ layout: 'row' }} />);
      expect(screen.queryByTestId('row-status')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Action needed' }));
      expect(onActionNeeded).toHaveBeenCalledWith('test-node');
    });

    // The chip replaces the top-right badge, so it takes the same inset as that badge slot.
    it.each([
      ['square', NODE_BADGE_INSET_SQUARE],
      ['circle', NODE_BADGE_INSET_CIRCLE],
      ['pill', NODE_BADGE_INSET_CIRCLE],
    ] as const)('sits at the top-right badge inset on a %s', (shape, inset) => {
      mockManifest.current = {
        ...DEFAULT_MANIFEST,
        display: { ...DEFAULT_MANIFEST.display, shape },
      };
      mockOverrideConfig.current = { executionStatusOverride: 'ActionNeeded' };

      render(<BaseNode {...defaultProps} />);

      const actionBadge = screen.getByRole('button', { name: 'Action needed' });
      expect(actionBadge.style.top).toBe(`${inset}px`);
      expect(actionBadge.style.left).toBe(`calc(var(--node-w) - ${inset + NODE_BADGE_SIZE}px)`);
    });
  });

  describe('Toolbar offset', () => {
    type Handle = HandleGroupManifest['handles'][number];

    const TOP_TOOLBAR = {
      actions: [
        { id: 'edit', icon: 'edit', label: 'Edit', onAction: vi.fn() },
        { id: 'separator' },
        { id: 'delete', icon: 'trash', label: 'Delete', onAction: vi.fn() },
      ],
      overflowActions: [{ id: 'rename', icon: 'pencil', label: 'Rename', onAction: vi.fn() }],
      position: 'top',
    };

    const buttonHandle: Handle = {
      id: 'src',
      type: 'source',
      handleType: 'output',
      showButton: true,
    };
    const labelHandle: Handle = {
      id: 'art',
      type: 'source',
      handleType: 'artifact',
      label: 'Memory',
      showButton: false,
    };
    const labelHandleButtonOmitted: Handle = {
      id: 'art',
      type: 'source',
      handleType: 'artifact',
      label: 'Memory',
      showButton: false,
    };
    const buttonAndLabelHandle: Handle = {
      id: 'src-labeled',
      type: 'source',
      handleType: 'output',
      label: 'Output',
      showButton: true,
    };

    const topHandles = (...handles: Handle[]): HandleGroupManifest[] => [
      { position: Position.Top, handles },
    ];

    const renderNode = (overrides: Partial<NodeProps<Node<BaseNodeData>>> = {}) => {
      mockOverrideConfig.current = { toolbarConfig: TOP_TOOLBAR };
      return render(<BaseNode {...defaultProps} {...overrides} />);
    };

    // The latest `offsetToolbar` value handed to NodeToolbar.
    const offset = () => mockNodeToolbar.mock.calls.at(-1)?.[0]?.offsetToolbar;

    it('does not offset when no handle is configured at the toolbar side', () => {
      mockHandleConfigs.current = [];
      renderNode({ selected: true });
      expect(offset()).toBe(false);
    });

    it('does not offset when the handle is on a different side than the toolbar', () => {
      mockHandleConfigs.current = [{ position: Position.Bottom, handles: [buttonHandle] }];
      renderNode({ selected: true });
      expect(offset()).toBe(false);
    });

    it("offsets for 'button' when a selected node shows a source add button", () => {
      mockHandleConfigs.current = topHandles(buttonHandle);
      renderNode({ selected: true });
      expect(offset()).toBe('button');
    });

    it('does not offset for a button in readonly mode (button is not rendered)', () => {
      mockMode.current = 'readonly';
      mockHandleConfigs.current = topHandles(buttonHandle);
      renderNode({ selected: true });
      expect(offset()).toBe(false);
    });

    it("keeps a manifest handle's labelWrap through to the handles", () => {
      mockHandleConfigs.current = undefined;
      mockManifest.current = {
        ...DEFAULT_MANIFEST,
        handleConfiguration: [
          {
            position: Position.Bottom,
            handles: [
              {
                id: 'in',
                type: 'target',
                handleType: 'input',
                label: 'Knowledge model',
                labelWrap: true,
              },
            ],
          },
        ],
      };
      renderNode({ selected: true });

      const opts = mockUseButtonHandles.mock.calls.at(-1)?.[0] as {
        handleConfigurations: HandleGroupManifest[];
      };
      expect(opts.handleConfigurations[0]?.handles[0]?.labelWrap).toBe(true);
    });

    it("keeps a manifest handle's incomingAddButton through to the handles", () => {
      mockHandleConfigs.current = undefined;
      mockManifest.current = {
        ...DEFAULT_MANIFEST,
        handleConfiguration: [
          {
            position: Position.Bottom,
            handles: [{ id: 'in', type: 'target', handleType: 'input', incomingAddButton: true }],
          },
        ],
      };
      renderNode({ selected: true });

      const opts = mockUseButtonHandles.mock.calls.at(-1)?.[0] as {
        handleConfigurations: HandleGroupManifest[];
      };
      expect(opts.handleConfigurations[0]?.handles[0]?.incomingAddButton).toBe(true);
    });

    const targetWithButton: Handle = {
      id: 'in',
      type: 'target',
      handleType: 'input',
      incomingAddButton: true,
    };

    it('clears the add button of a target handle that opts in on the toolbar side', () => {
      mockHandleConfigs.current = topHandles(targetWithButton);
      renderNode({ selected: true });
      expect(offset()).toBe('button');
      expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(true);
    });

    // Whether a selected node lifts its label for a single bottom handle.
    const hasBottomHandles = (handle: Handle, data: BaseNodeData = {}) => {
      cleanup();
      mockHandleConfigs.current = [{ position: Position.Bottom, handles: [handle] }];
      render(<BaseNode {...defaultProps} data={data} selected />);
      return mockNodeLabel.mock.calls.at(-1)?.[0]?.hasBottomHandles;
    };

    it('does not lift the label for a source in a hidden bottom group', () => {
      cleanup();
      mockHandleConfigs.current = [
        { position: Position.Bottom, visible: false, handles: [{ id: 'out', type: 'source' }] },
      ];
      render(<BaseNode {...defaultProps} selected />);
      expect(mockNodeLabel.mock.calls.at(-1)?.[0]?.hasBottomHandles).toBe(false);
    });

    it('lifts the label for a bottom target "+" only when one is drawn', () => {
      expect(hasBottomHandles(targetWithButton)).toBe(true);
      expect(hasBottomHandles({ ...targetWithButton, incomingAddButton: undefined })).toBe(false);
      expect(hasBottomHandles({ ...targetWithButton, showButton: false })).toBe(false);
      expect(hasBottomHandles({ ...targetWithButton, visible: false })).toBe(false);
      expect(hasBottomHandles(targetWithButton, { useSmartHandles: true })).toBe(false);
    });

    it('does not lift the label for an incoming "+" with showButton true that is not drawn', () => {
      const shown = { ...targetWithButton, showButton: true };

      expect(hasBottomHandles(shown)).toBe(true);
      expect(hasBottomHandles({ ...shown, visible: false })).toBe(false);
      expect(hasBottomHandles(shown, { useSmartHandles: true })).toBe(false);
      mockMultipleNodesSelected.current = true;
      expect(hasBottomHandles(shown)).toBe(false);
      mockMultipleNodesSelected.current = false;
      mockMode.current = 'readonly';
      expect(hasBottomHandles(shown)).toBe(false);
    });

    it('does not lift the label for a bottom target "+" on hover alone', () => {
      // Lifting on hover would move the label out from under the pointer and back.
      mockHandleConfigs.current = [{ position: Position.Bottom, handles: [targetWithButton] }];
      const { container } = render(<BaseNode {...defaultProps} />);
      fireEvent.mouseEnter(container.firstChild as Element);

      expect(mockNodeLabel.mock.calls.at(-1)?.[0]?.hasBottomHandles).toBe(false);
    });

    it('does not lift the label for a custom shouldShowAddButtonFn unless the "+" is drawn', () => {
      // AgentNode-style predicate: true at rest, but the "+" waits for its handle to show.
      mockOverrideConfig.current = {
        shouldShowAddButtonFn: (o: { showAddButton: boolean; selected: boolean }) =>
          o.showAddButton || o.selected,
      };
      mockHandleConfigs.current = [{ position: Position.Bottom, handles: [targetWithButton] }];
      const lifted = (props: Partial<typeof defaultProps>) => {
        cleanup();
        render(<BaseNode {...defaultProps} {...props} />);
        return mockNodeLabel.mock.calls.at(-1)?.[0]?.hasBottomHandles;
      };

      expect(lifted({})).toBe(false);
      expect(lifted({ selected: true, dragging: true })).toBe(false);
      expect(lifted({ selected: true })).toBe(true);

      // While dragging, only a connected or always-shown handle still draws its "+".
      mockHandleConfigs.current = [
        {
          position: Position.Bottom,
          handles: [{ ...targetWithButton, handleVisibility: 'always' }],
        },
      ];
      expect(lifted({ selected: true, dragging: true })).toBe(true);
      mockHandleConfigs.current = [
        { position: Position.Bottom, visible: false, handles: [targetWithButton] },
      ];
      expect(lifted({ selected: true })).toBe(false);
      // A connected handle shows, and draws its "+", even in a hidden group.
      mockConnectedHandleIds.current = new Set([targetWithButton.id]);
      expect(lifted({ selected: true, dragging: true })).toBe(true);
    });

    it('does not clear a target handle without incomingAddButton, or with showButton false', () => {
      mockHandleConfigs.current = topHandles({ ...targetWithButton, incomingAddButton: undefined });
      renderNode({ selected: true });
      expect(offset()).toBe(false);

      cleanup();
      mockHandleConfigs.current = topHandles({ ...targetWithButton, showButton: false });
      renderNode({ selected: true });
      expect(offset()).toBe(false);
    });

    it('does not clear a target "+" under smart handles, which never draw one', () => {
      mockHandleConfigs.current = topHandles({ ...targetWithButton, showButton: true });
      renderNode({ selected: true, data: { useSmartHandles: true } });
      expect(offset()).toBe(false);
    });

    const wrappedTarget = (label: string): Handle => ({
      id: label,
      type: 'target',
      handleType: 'input',
      label,
      labelWrap: true,
    });

    it('offsets by one line per word of the tallest wrapped label on the toolbar side', () => {
      mockHandleConfigs.current = topHandles(wrappedTarget('Knowledge model'));
      renderNode({ selected: true });
      expect(offset()).toBe(40);

      cleanup();
      mockHandleConfigs.current = topHandles(
        wrappedTarget('Knowledge model'),
        wrappedTarget('One two three')
      );
      renderNode({ selected: true });
      expect(offset()).toBe(56);
    });

    it('counts the words of a wrapped label template as it renders', () => {
      mockHandleConfigs.current = topHandles(wrappedTarget('{inputs.portLabel}'));
      renderNode({ selected: true, data: { inputs: { portLabel: 'One two three' } } });
      expect(offset()).toBe(56);
    });

    it("keeps 'label' for a wrapped label beside a left toolbar", () => {
      mockOverrideConfig.current = { toolbarConfig: { ...TOP_TOOLBAR, position: 'left' } };
      mockHandleConfigs.current = [
        { position: Position.Left, handles: [wrappedTarget('One two three')] },
      ];
      render(<BaseNode {...defaultProps} selected />);
      expect(offset()).toBe('label');
    });

    it('clears the taller of an add button and a wrapped label on the same side', () => {
      mockHandleConfigs.current = topHandles(buttonHandle, wrappedTarget('One two three four'));
      renderNode({ selected: true });
      expect(offset()).toBe(72);
      // The add button still covers the gap, so the toolbar adds no hover bridge over it.
      expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(true);

      cleanup();
      mockHandleConfigs.current = topHandles(buttonHandle, wrappedTarget('Knowledge model'));
      renderNode({ selected: true });
      expect(offset()).toBe('button');
    });

    it('leaves the hover bridge on for a wrapped label with no add button beside it', () => {
      mockHandleConfigs.current = topHandles(wrappedTarget('Knowledge model'));
      renderNode({ selected: true });
      expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(false);
    });

    it('clears only a wrapped label while the add button is hidden', () => {
      mockHandleConfigs.current = topHandles(buttonHandle, wrappedTarget('One two three'));
      mockMode.current = 'readonly';
      renderNode({ selected: true });
      expect(offset()).toBe(56);
      expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(false);

      cleanup();
      mockMode.current = 'design';
      mockIsConnecting.current = true;
      renderNode({ selected: true });
      expect(offset()).toBe(56);
      expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(false);
    });

    it('offsets for and passes through a wrapped label in smart handles mode', () => {
      mockHandleConfigs.current = topHandles(wrappedTarget('One two three'));
      renderNode({ selected: true, data: { useSmartHandles: true } });
      expect(offset()).toBe(56);
      expect(mockSmartHandle.mock.calls.at(-1)?.[0]?.labelWrap).toBe(true);
    });

    it("keeps 'label' for a one-word wrapped label, which stays on one line", () => {
      mockHandleConfigs.current = topHandles(wrappedTarget('Model'));
      renderNode({ selected: true });
      expect(offset()).toBe('label');
    });

    it("offsets for 'label' when a labeled handle has no visible button", () => {
      mockHandleConfigs.current = topHandles(labelHandle);
      renderNode({ selected: true });
      expect(offset()).toBe('label');
    });

    it("offsets for 'label' when a labeled handle has omitted button in smart handles mode", () => {
      mockHandleConfigs.current = topHandles(labelHandleButtonOmitted);
      renderNode({ selected: true, data: { useSmartHandles: true } });
      expect(offset()).toBe('label');
    });

    it("offsets for 'label' on a labeled handle even in readonly mode", () => {
      mockMode.current = 'readonly';
      mockHandleConfigs.current = topHandles(labelHandle);
      renderNode({ selected: true });
      expect(offset()).toBe('label');
    });

    it("prefers 'button' over 'label' when both are shown", () => {
      mockHandleConfigs.current = topHandles(buttonAndLabelHandle);
      renderNode({ selected: true });
      expect(offset()).toBe('button');
    });

    it("falls back to 'label' when the button is hidden but the label shows", () => {
      mockMode.current = 'readonly';
      mockHandleConfigs.current = topHandles(buttonAndLabelHandle);
      renderNode({ selected: true });
      expect(offset()).toBe('label');
    });

    it('does not offset while multiple nodes are selected', () => {
      mockMultipleNodesSelected.current = true;
      mockHandleConfigs.current = topHandles(labelHandle);
      renderNode({ selected: true });
      expect(offset()).toBe(false);
    });

    it('ignores a handle group that is not visible', () => {
      mockHandleConfigs.current = [
        { position: Position.Top, visible: false, handles: [labelHandle] },
      ];
      renderNode({ selected: true });
      expect(offset()).toBe(false);
    });

    it('ignores an individually hidden handle', () => {
      mockHandleConfigs.current = topHandles({ ...labelHandle, visible: false });
      renderNode({ selected: true });
      expect(offset()).toBe(false);
    });

    it('offsets a ButtonHandle add button on hover alone (not selected)', () => {
      mockHandleConfigs.current = topHandles(buttonHandle);
      const { container } = renderNode({ selected: false });
      expect(offset()).toBe(false);
      fireEvent.mouseEnter(container.firstChild as Element);
      expect(offset()).toBe('button');
    });

    it('requires selection — not just hover — for a SmartHandle add button', () => {
      mockHandleConfigs.current = topHandles(buttonHandle);
      const { container } = renderNode({ selected: false, data: { useSmartHandles: true } });
      fireEvent.mouseEnter(container.firstChild as Element);
      expect(offset()).toBe(false);
    });

    it('does not apply the button offset while a connection is in progress', () => {
      // ButtonHandle add buttons are hidden during connect; the offset must match.
      mockIsConnecting.current = true;
      mockHandleConfigs.current = topHandles(buttonHandle);
      renderNode({ selected: true });
      expect(offset()).toBe(false);
    });

    it('falls back to the label offset while connecting when the handle is labeled', () => {
      mockIsConnecting.current = true;
      mockHandleConfigs.current = topHandles(buttonAndLabelHandle);
      renderNode({ selected: true });
      expect(offset()).toBe('label');
    });

    it('honors a custom shouldShowAddButtonFn (parity with useButtonHandles)', () => {
      // AgentNode-style predicate shows the add button whenever selected — even in
      // readonly, where the default predicate would not. The offset must follow it.
      mockMode.current = 'readonly';
      mockOverrideConfig.current = {
        toolbarConfig: TOP_TOOLBAR,
        shouldShowAddButtonFn: (o: { showAddButton: boolean; selected: boolean }) =>
          o.showAddButton || o.selected,
      };
      mockHandleConfigs.current = topHandles(buttonHandle);
      render(<BaseNode {...defaultProps} selected={true} />);
      expect(offset()).toBe('button');
    });
  });

  describe('Locked handles', () => {
    const isLocked = () => mockUseButtonHandles.mock.calls.at(-1)?.[0]?.isLocked;

    it('is unlocked in design mode', () => {
      render(<BaseNode {...defaultProps} />);
      expect(isLocked()).toBe(false);
    });

    it('is locked in canvas-wide readonly', () => {
      mockMode.current = 'readonly';
      render(<BaseNode {...defaultProps} />);
      expect(isLocked()).toBe(true);
    });

    it('is locked for a per-node lock in design mode', () => {
      mockReadOnlyNodeIds.current = new Set([defaultProps.id]);
      render(<BaseNode {...defaultProps} selected={true} />);
      expect(isLocked()).toBe(true);
    });

    it('stays unlocked while connecting, so the label does not shift mid-gesture', () => {
      mockIsConnecting.current = true;
      render(<BaseNode {...defaultProps} selected={true} />);
      expect(isLocked()).toBe(false);
    });
  });

  // A node listed in BaseCanvas `readOnlyNodeIds` loses its editing affordances
  // even while the canvas is in design mode: add buttons and label editing are
  // hidden, and the toolbar stays mounted with every action disabled.
  // NodeLabel and NodeToolbar are module-mocked above, so the label/toolbar
  // contract is asserted on the props they receive.
  describe('when individual nodes are locked', () => {
    const NODE_ID = defaultProps.id;

    const TOP_TOOLBAR = {
      actions: [
        { id: 'edit', icon: 'edit', label: 'Edit', onAction: vi.fn() },
        { id: 'separator' },
        { id: 'delete', icon: 'trash', label: 'Delete', onAction: vi.fn() },
      ],
      overflowActions: [{ id: 'rename', icon: 'pencil', label: 'Rename', onAction: vi.fn() }],
      position: 'top',
    };

    const renderNode = (overrides: Partial<NodeProps<Node<BaseNodeData>>> = {}) => {
      mockOverrideConfig.current = { toolbarConfig: TOP_TOOLBAR };
      return render(<BaseNode {...defaultProps} {...overrides} />);
    };

    // The latest `readonly` value handed to NodeLabel.
    const labelReadonly = () => mockNodeLabel.mock.calls.at(-1)?.[0]?.readonly;

    // The latest config handed to NodeToolbar.
    const toolbarConfig = () => mockNodeToolbar.mock.calls.at(-1)?.[0]?.config;

    it('keeps the toolbar mounted but disables every action when the node is locked', () => {
      mockReadOnlyNodeIds.current = new Set([NODE_ID]);
      renderNode({ selected: true });
      const config = toolbarConfig();
      expect(config.actions).toEqual([
        expect.objectContaining({ id: 'edit', disabled: true }),
        { id: 'separator' },
        expect.objectContaining({ id: 'delete', disabled: true }),
      ]);
      expect(config.overflowActions).toEqual([
        expect.objectContaining({ id: 'rename', disabled: true }),
      ]);
    });

    it('leaves the toolbar config untouched when the node is not locked', () => {
      renderNode({ selected: true });
      expect(toolbarConfig()).toBe(TOP_TOOLBAR);
    });

    it('keeps the toolbar visible in non-design modes unless the node is locked', () => {
      mockMode.current = 'readonly';
      renderNode({ selected: true });
      expect(mockNodeToolbar).toHaveBeenCalled();
    });

    it('prevents label editing when the node is locked', () => {
      mockMode.current = 'design';
      mockReadOnlyNodeIds.current = new Set([NODE_ID]);
      renderNode({ selected: true });
      expect(labelReadonly()).toBe(true);
    });

    it('keeps an unlocked node editable', () => {
      mockMode.current = 'design';
      mockReadOnlyNodeIds.current = new Set(['some-other-node']);
      renderNode({ selected: true });
      expect(labelReadonly()).toBe(false);
    });

    it('hides connection add buttons when the node is locked', () => {
      mockMode.current = 'design';
      mockReadOnlyNodeIds.current = new Set([NODE_ID]);
      renderNode({ selected: true });
      const opts = mockUseButtonHandles.mock.calls.at(-1)?.[0] as { showAddButton?: boolean };
      expect(opts.showAddButton).toBe(false);
    });
  });

  // NodeLabel is module-mocked above, so the inline edit is driven through the
  // onChange it receives, as useInlineLabelEditing would call it on commit.
  describe('Inline label editing', () => {
    const commitLabel = (values: { label: string; subLabel: string }) =>
      act(() => mockNodeLabel.mock.calls.at(-1)?.[0]?.onChange(values));

    it('stores an empty label when the name is cleared', () => {
      render(
        <BaseNode {...defaultProps} id="script1" data={{ display: { label: 'Fetch orders' } }} />
      );
      commitLabel({ label: '', subLabel: '' });
      expect(mockUpdateNodeData).toHaveBeenCalledWith('script1', { display: { label: '' } });
    });

    it('drops an empty subLabel', () => {
      render(<BaseNode {...defaultProps} data={{ display: { label: 'A', subLabel: 'B' } }} />);
      commitLabel({ label: 'A', subLabel: '' });
      expect(mockUpdateNodeData).toHaveBeenCalledWith('test-node', { display: { label: 'A' } });
    });

    it('keeps the other display fields', () => {
      render(
        <BaseNode
          {...defaultProps}
          data={{ display: { label: 'A', icon: 'mail', color: 'red' } }}
        />
      );
      commitLabel({ label: 'B', subLabel: 'Details' });
      expect(mockUpdateNodeData).toHaveBeenCalledWith('test-node', {
        display: { label: 'B', subLabel: 'Details', icon: 'mail', color: 'red' },
      });
    });
  });

  describe('Hidden toolbar actions', () => {
    const MANIFEST_TOOLBAR = {
      actions: [
        { id: 'set-default', icon: 'star', label: 'Set as default', onAction: vi.fn() },
        { id: 'delete', icon: 'trash', label: 'Delete', onAction: vi.fn() },
      ],
      overflowActions: [
        { id: 'duplicate', icon: 'copy', label: 'Duplicate', onAction: vi.fn() },
        { id: 'set-default', icon: 'star', label: 'Set as default', onAction: vi.fn() },
      ],
    };

    const toolbarConfig = () => mockNodeToolbar.mock.calls.at(-1)?.[0]?.config;
    const ids = (actions: { id: string }[] | undefined) => actions?.map((action) => action.id);

    beforeEach(() => {
      mockResolvedToolbar.current = MANIFEST_TOOLBAR;
    });

    it('drops the listed actions from the bar and the overflow menu', () => {
      mockOverrideConfig.current = { hiddenToolbarActionIds: ['set-default'] };
      render(<BaseNode {...defaultProps} selected />);
      expect(ids(toolbarConfig().actions)).toEqual(['delete']);
      expect(ids(toolbarConfig().overflowActions)).toEqual(['duplicate']);
    });

    it('passes the resolved toolbar through unchanged when nothing is hidden', () => {
      render(<BaseNode {...defaultProps} selected />);
      expect(toolbarConfig()).toBe(MANIFEST_TOOLBAR);
    });

    it('renders no toolbar when every action is hidden', () => {
      mockOverrideConfig.current = {
        hiddenToolbarActionIds: ['set-default', 'delete', 'duplicate'],
      };
      render(<BaseNode {...defaultProps} selected />);
      expect(mockNodeToolbar).not.toHaveBeenCalled();
    });
  });
});
