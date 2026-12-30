import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContainerNodeData } from './ContainerNode.types';

const {
  mockUpdateNodeData,
  mockButtonHandles,
  mockConnecting,
  mockExecutionState,
  mockGetContainerResizeMinimums,
  mockManifest,
  mockNodeToolbar,
  mockReadOnlyNodeIds,
  mockStoreApi,
  mockStoredNodes,
  mockUpdateNodeInternals,
  mockValidationState,
} = vi.hoisted(() => ({
  mockUpdateNodeData: vi.fn(),
  // biome-ignore lint/suspicious/noExplicitAny: captures the handle group props for assertions
  mockButtonHandles: vi.fn() as any,
  mockConnecting: { current: false },
  mockExecutionState: { current: undefined as unknown },
  mockGetContainerResizeMinimums: vi.fn(() => ({
    left: 410,
    right: 420,
    top: 230,
    bottom: 240,
  })),
  mockManifest: {
    current: {
      display: { label: 'Loop', icon: 'repeat', shape: 'container' },
      handleConfiguration: [],
    } as Record<string, unknown>,
  },
  // biome-ignore lint/suspicious/noExplicitAny: captures the toolbar props for assertions
  mockNodeToolbar: vi.fn() as any,
  mockReadOnlyNodeIds: { current: new Set<string>() as ReadonlySet<string> },
  mockStoreApi: { getState: vi.fn() },
  mockStoredNodes: {
    current: new Map<string, { height?: number; style?: { height?: unknown } }>(),
  },
  mockUpdateNodeInternals: vi.fn(),
  mockValidationState: { current: undefined as unknown },
}));

vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@uipath/apollo-react/canvas/xyflow/react')>()),
  NodeResizeControl: ({
    children,
    minHeight,
    minWidth,
    onResize,
    onResizeEnd,
    onResizeStart,
    position,
  }: {
    children?: React.ReactNode;
    minHeight?: number;
    minWidth?: number;
    onResize?: (
      event: React.MouseEvent<HTMLDivElement>,
      params: { width: number; height: number }
    ) => void;
    onResizeEnd?: () => void;
    onResizeStart?: () => void;
    position?: string;
  }) => (
    <div
      data-testid={`node-resize-control-${position}`}
      data-min-height={minHeight}
      data-min-width={minWidth}
      onMouseDown={onResizeStart}
      onMouseMove={(event) => onResize?.(event, { width: 130, height: 77 })}
      onMouseUp={onResizeEnd}
    >
      {children}
    </div>
  ),
  useStore: (selector: unknown) => {
    const state = {
      connection: { inProgress: mockConnecting.current },
      nodes: [],
      nodeLookup: mockStoredNodes.current,
      parentLookup: new Map(),
    };

    return typeof selector === 'function' ? selector(state) : false;
  },
  useUpdateNodeInternals: () => mockUpdateNodeInternals,
  useStoreApi: () => mockStoreApi,
  useReactFlow: () => ({ updateNodeData: mockUpdateNodeData }),
}));

vi.mock('../../utils/container', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../utils/container')>()),
  getContainerResizeMinimums: mockGetContainerResizeMinimums,
}));

vi.mock('../../core', () => ({
  useOptionalNodeTypeRegistry: () => ({
    getManifest: () => mockManifest.current,
  }),
}));

vi.mock('../../hooks', () => ({
  useNodeExecutionState: () => mockExecutionState.current,
  useElementValidationStatus: () => mockValidationState.current,
  useToolbarActionStoreContext: () => undefined,
}));

vi.mock('../../utils/icon-registry', () => ({
  CanvasIcon: ({ icon }: { icon: string }) => <span data-testid={`canvas-icon-${icon}`} />,
}));

vi.mock('../../utils/toolbar-resolver', () => ({
  resolveToolbar: () => undefined,
}));

vi.mock('../BaseCanvas/BaseCanvasModeProvider', () => ({
  useBaseCanvasMode: () => ({ mode: 'design' }),
}));

const mockConnectedHandleIds = vi.hoisted(() => ({ current: new Set<string>() }));

vi.mock('../BaseCanvas/ConnectedHandlesContext', () => ({
  useConnectedHandles: () => mockConnectedHandleIds.current,
}));

vi.mock('../BaseCanvas/SelectionStateContext', () => ({
  useSelectionState: () => ({ multipleNodesSelected: false }),
}));

vi.mock('../BaseCanvas/ReadOnlyNodesContext', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../BaseCanvas/ReadOnlyNodesContext')>()),
  useIsNodeReadOnly: (nodeId: string) => mockReadOnlyNodeIds.current.has(nodeId),
}));

vi.mock('../ButtonHandle', () => ({
  ButtonHandles: (props: Record<string, unknown>) => {
    mockButtonHandles(props);
    return null;
  },
}));

vi.mock('../Toolbar', () => ({
  NodeToolbar: (props: Record<string, unknown>) => {
    mockNodeToolbar(props);
    return null;
  },
}));

import { LoopNode } from '../LoopNode/LoopNode';
import { ContainerCanvasNode } from './ContainerCanvasNode';
import { ContainerNode } from './ContainerNode';

const defaultProps: NodeProps<Node<ContainerNodeData>> = {
  id: 'container-1',
  type: 'container',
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

type ContainerProps = Partial<React.ComponentProps<typeof ContainerNode>>;

function renderContainer(props: ContainerProps = {}) {
  render(<ContainerNode {...defaultProps} {...props} />);
  return getRoot();
}

function getRoot() {
  return document.querySelector('[data-container]') as HTMLElement;
}

function getHeader() {
  return document.querySelector('[data-container-header]') as HTMLElement;
}

function setContainerDisplay(container: Record<string, unknown> | undefined) {
  mockManifest.current = {
    display: { label: 'Error handler', icon: 'triangle-alert', shape: 'container', container },
    handleConfiguration: [],
  };
}

beforeEach(() => {
  mockUpdateNodeData.mockClear();
  mockUpdateNodeInternals.mockClear();
  mockConnecting.current = false;
  mockExecutionState.current = undefined;
  mockReadOnlyNodeIds.current = new Set<string>();
  mockStoredNodes.current = new Map();
  mockValidationState.current = undefined;
  setContainerDisplay(undefined);
});

describe('ContainerNode root', () => {
  it('exposes a labelled group with the container kind', () => {
    const root = renderContainer({ kind: 'error-handler', className: 'host-class' });

    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('Error handler');
    expect(root.getAttribute('data-container-kind')).toBe('error-handler');
    expect(root.hasAttribute('data-loop-container')).toBe(false);
    expect(root.className).toContain('host-class');
  });

  it('defaults the kind to container and uses generic test ids', () => {
    const root = renderContainer();

    expect(root.getAttribute('data-container-kind')).toBe('container');
    expect(screen.getByTestId('container-node-header')).toBeTruthy();
    expect(screen.getByTestId('container-body-frame')).toBeTruthy();
    expect(screen.queryByTestId('loop-node-header')).toBeNull();
  });

  it('takes the kind from the manifest when no prop is passed', () => {
    setContainerDisplay({ kind: 'scope' });

    expect(renderContainer().getAttribute('data-container-kind')).toBe('scope');
  });

  it('drops its resize corners while a line is dragged, so they take no drop', () => {
    const { unmount } = render(<ContainerNode {...defaultProps} />);
    expect(screen.queryAllByTestId(/^node-resize-control-/)).toHaveLength(4);
    unmount();

    mockConnecting.current = true;
    render(<ContainerNode {...defaultProps} />);
    expect(screen.queryAllByTestId(/^node-resize-control-/)).toHaveLength(0);
  });

  // reactflow-reset.css keys the sticky-note stacking rules off [data-container].
  it.each(['container', 'error-handler', 'loop'])('sets data-container for kind %s', (kind) => {
    expect(renderContainer({ kind }).hasAttribute('data-container')).toBe(true);
  });
});

describe('ContainerNode toolbar', () => {
  const TOP_TOOLBAR = {
    actions: [{ id: 'delete', icon: 'trash', label: 'Delete', onAction: vi.fn() }],
    position: 'top' as const,
  };
  const lastOffset = () => mockNodeToolbar.mock.calls.at(-1)?.[0]?.offsetToolbar;
  const topTarget = (boundary: 'outer' | 'inner', labelWrap: boolean) => ({
    display: { label: 'Loop', icon: 'repeat', shape: 'container' },
    handleConfiguration: [
      {
        position: 'top',
        boundary,
        handles: [
          { id: 'in', type: 'target', handleType: 'input', label: 'Knowledge model', labelWrap },
        ],
      },
    ],
  });

  it("clears a wrapped outer label on the toolbar's side", () => {
    mockManifest.current = topTarget('outer', true);
    renderContainer({ toolbarConfig: TOP_TOOLBAR, selected: true });
    expect(lastOffset()).toBe(40);
    expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(false);
  });

  const withOuterSource = () => {
    const manifest = topTarget('outer', true);
    manifest.handleConfiguration[0].handles.push({
      id: 'out',
      type: 'source',
      handleType: 'output',
      label: 'Out',
      labelWrap: false,
    });
    return manifest;
  };

  it('keeps the full hover bridge while the outer add button is hidden', () => {
    mockManifest.current = withOuterSource();
    renderContainer({ toolbarConfig: TOP_TOOLBAR, selected: false });
    expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(false);
    expect(lastOffset()).toBe(40);
  });

  it('drops the hover bridge when an outer add button shares the wrapped label side', () => {
    mockManifest.current = withOuterSource();
    renderContainer({ toolbarConfig: TOP_TOOLBAR, selected: true });
    expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(true);
    // The shown "+" and its label reach further than a two-line wrapped label.
    expect(lastOffset()).toBe(48);
  });

  it('clears an outer incoming "+" on the wrapped label side, as it does a source "+"', () => {
    const manifest = topTarget('outer', true);
    manifest.handleConfiguration[0].handles.push({
      id: 'in-add',
      type: 'target',
      handleType: 'input',
      label: 'In',
      labelWrap: false,
      incomingAddButton: true,
    } as (typeof manifest.handleConfiguration)[0]['handles'][0]);
    mockManifest.current = manifest;
    renderContainer({ toolbarConfig: TOP_TOOLBAR, selected: true });
    expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(true);
    expect(lastOffset()).toBe(48);
  });

  it('clears a three-line wrapped label that reaches past the outer add button', () => {
    const manifest = withOuterSource();
    manifest.handleConfiguration[0].handles[0].label = 'One two three';
    mockManifest.current = manifest;
    renderContainer({ toolbarConfig: TOP_TOOLBAR, selected: true });
    expect(mockNodeToolbar.mock.calls.at(-1)?.[0]?.clearsAddButton).toBe(true);
    expect(lastOffset()).toBe(56);
  });

  it('adds no wrapped-label offset to a left toolbar', () => {
    mockManifest.current = {
      ...topTarget('outer', true),
      handleConfiguration: [
        { ...topTarget('outer', true).handleConfiguration[0], position: 'left' },
      ],
    };
    renderContainer({
      toolbarConfig: { ...TOP_TOOLBAR, position: 'left' as const },
      selected: true,
    });
    expect(lastOffset()).toBeUndefined();
  });

  it('adds no offset for an unwrapped label or an inner one', () => {
    mockManifest.current = topTarget('outer', false);
    renderContainer({ toolbarConfig: TOP_TOOLBAR, selected: true });
    expect(lastOffset()).toBeUndefined();

    cleanup();
    mockManifest.current = topTarget('inner', true);
    renderContainer({ toolbarConfig: TOP_TOOLBAR, selected: true });
    expect(lastOffset()).toBeUndefined();
  });
});

describe('ContainerNode internals', () => {
  const flushFrame = () =>
    act(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));

  it('updates the internals of containers mounted together in one call', async () => {
    render(
      <>
        <ContainerNode {...defaultProps} id="a" />
        <ContainerNode {...defaultProps} id="b" />
        <ContainerNode {...defaultProps} id="c" />
      </>
    );
    await flushFrame();

    expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(1);
    expect(mockUpdateNodeInternals).toHaveBeenCalledWith(['a', 'b', 'c']);
  });

  it('updates the internals again when the container is resized', async () => {
    const { rerender } = render(<ContainerNode {...defaultProps} width={400} height={300} />);
    await flushFrame();
    mockUpdateNodeInternals.mockClear();

    rerender(<ContainerNode {...defaultProps} width={500} height={300} />);
    await flushFrame();

    expect(mockUpdateNodeInternals).toHaveBeenCalledTimes(1);
    expect(mockUpdateNodeInternals).toHaveBeenCalledWith(['container-1']);
  });
});

describe('ContainerNode header', () => {
  it('renders no badge by default', () => {
    renderContainer();

    expect(getHeader().children).toHaveLength(1);
  });

  it('renders a text badge from the manifest', () => {
    setContainerDisplay({ badge: 'Catch' });
    renderContainer();

    expect(screen.getByText('Catch')).toBeTruthy();
  });

  it('lets headerBadges override the manifest badge', () => {
    setContainerDisplay({ badge: 'Catch' });
    renderContainer({ headerBadges: <span>From props</span> });

    expect(screen.queryByText('Catch')).toBeNull();
    expect(screen.getByText('From props')).toBeTruthy();
  });

  it('lets headerBadges={null} hide the preset badge', () => {
    renderContainer({
      defaults: { headerBadges: <span>Preset badge</span> },
      headerBadges: null,
    });

    expect(screen.queryByText('Preset badge')).toBeNull();
  });

  it('lets badge: false in the manifest hide the preset badge', () => {
    setContainerDisplay({ badge: false });
    renderContainer({ defaults: { headerBadges: <span>Preset badge</span> } });

    expect(screen.queryByText('Preset badge')).toBeNull();
  });

  it('renders headerEnd before the badges', () => {
    renderContainer({
      headerBadges: <span>Badge</span>,
      headerEnd: <span>End</span>,
    });

    const trailing = screen.getByText('Badge').parentElement as HTMLElement;
    expect(Array.from(trailing.children).map((child) => child.textContent)).toEqual([
      'End',
      'Badge',
    ]);
  });

  it('renders the subtitle, with props winning over the manifest', () => {
    setContainerDisplay({ subtitle: 'From manifest' });
    const { unmount } = render(<ContainerNode {...defaultProps} />);
    expect(screen.getByText('From manifest')).toBeTruthy();
    unmount();

    renderContainer({ subtitle: 'From props' });
    expect(screen.getByText('From props')).toBeTruthy();
    expect(screen.queryByText('From manifest')).toBeNull();
  });

  it('passes the default parts to renderHeader', () => {
    const renderHeader = vi.fn(({ title, badges }) => (
      <div data-testid="custom-header">
        {title}
        {badges}
      </div>
    ));
    renderContainer({ renderHeader, headerBadges: <span>Badge</span>, subtitle: 'Sub' });

    expect(screen.getByTestId('custom-header').textContent).toBe('Error handlerBadge');
    const parts = renderHeader.mock.calls[0]?.[0];
    expect(parts).toMatchObject({ subtitle: expect.anything(), badges: expect.anything() });
    expect(parts.icon).toBeTruthy();
    // The header shell stays so drag and adornment spacing keep working.
    expect(getHeader().getAttribute('data-testid')).toBe('container-node-header');
  });

  it('falls back to the preset icon, then the generic icon, when the manifest has none', () => {
    mockManifest.current = {
      display: { label: 'Error handler', shape: 'container' },
      handleConfiguration: [],
    };
    const { unmount } = render(<ContainerNode {...defaultProps} defaults={{ icon: 'repeat' }} />);
    expect(screen.getByTestId('canvas-icon-repeat')).toBeTruthy();
    unmount();

    renderContainer();
    expect(screen.getByTestId('canvas-icon-box')).toBeTruthy();
  });
});

describe('ContainerNode empty state', () => {
  it('uses the default label', () => {
    renderContainer({ onAddFirstChild: vi.fn() });

    expect(screen.getByRole('button', { name: 'Add node to container' })).toBeTruthy();
  });

  it('uses the manifest label, then the prop label', () => {
    setContainerDisplay({ emptyStateLabel: 'Add a step to run on error' });
    const { unmount } = render(<ContainerNode {...defaultProps} onAddFirstChild={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Add a step to run on error' })).toBeTruthy();
    unmount();

    renderContainer({ onAddFirstChild: vi.fn(), emptyStateLabel: 'From props' });
    expect(screen.getByRole('button', { name: 'From props' })).toBeTruthy();
  });

  it('calls onAddFirstChild from the button', () => {
    const onAddFirstChild = vi.fn();
    renderContainer({ onAddFirstChild });

    fireEvent.click(screen.getByRole('button', { name: 'Add node to container' }));
    expect(onAddFirstChild).toHaveBeenCalledTimes(1);
  });

  it('replaces the button with renderEmptyState', () => {
    const onAddFirstChild = vi.fn();
    renderContainer({
      onAddFirstChild,
      renderEmptyState: ({ onAddFirstChild: add, isLoading }) => (
        <button type="button" onClick={add}>
          Custom {isLoading ? 'loading' : 'ready'}
        </button>
      ),
    });

    expect(screen.queryByRole('button', { name: 'Add node to container' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Custom ready' }));
    expect(onAddFirstChild).toHaveBeenCalledTimes(1);
  });

  it('shows renderEmptyState even without onAddFirstChild', () => {
    renderContainer({ renderEmptyState: () => <span>Nothing here yet</span> });

    expect(screen.getByText('Nothing here yet')).toBeTruthy();
  });

  it('hides the empty state when the node is read-only', () => {
    mockReadOnlyNodeIds.current = new Set(['container-1']);
    renderContainer({ onAddFirstChild: vi.fn() });

    expect(screen.queryByRole('button', { name: 'Add node to container' })).toBeNull();
  });
});

describe('ContainerNode appearance', () => {
  it('uses the solid default frame and dashed body', () => {
    const root = renderContainer();

    expect(root.className).toContain('border-border');
    expect(root.className).not.toContain('border-dashed');
    expect(root.className).toContain('rounded-[20px]');
    expect(screen.getByTestId('container-body-frame').getAttribute('data-body-frame')).toBe(
      'dashed'
    );
  });

  it('applies the manifest appearance', () => {
    setContainerDisplay({
      borderStyle: 'dashed',
      accent: 'warning',
      radius: 'xl',
      bodyFrame: 'solid',
    });
    const root = renderContainer();

    expect(root.className).toContain('border-dashed');
    expect(root.className).toContain('border-warning');
    expect(root.className).toContain('rounded-xl');
    expect(screen.getByTestId('container-body-frame').getAttribute('data-body-frame')).toBe(
      'solid'
    );
  });

  it('merges appearance props over the manifest field by field', () => {
    setContainerDisplay({ borderStyle: 'dashed', accent: 'warning' });
    const root = renderContainer({ appearance: { accent: 'error' }, bodyFrame: 'none' });

    expect(root.className).toContain('border-dashed');
    expect(root.className).toContain('border-error');
    expect(root.className).not.toContain('border-warning');
    expect(screen.getByTestId('container-body-frame').getAttribute('data-body-frame')).toBe('none');
  });

  it('lets a status border win over the accent', () => {
    mockExecutionState.current = 'Failed';
    const root = renderContainer({ appearance: { accent: 'warning' } });

    expect(root.className).toContain('border-error');
    expect(root.className).not.toContain('border-warning');
  });
});

describe('LoopNode preset', () => {
  function renderLoop(props: Partial<React.ComponentProps<typeof LoopNode>> = {}) {
    render(<LoopNode {...defaultProps} {...props} />);
    return document.querySelector('[data-loop-container]') as HTMLElement;
  }

  it('keeps the loop markers and mode pill', () => {
    mockManifest.current = {
      display: { label: 'Loop', icon: 'repeat', shape: 'container' },
      handleConfiguration: [],
    };
    const root = renderLoop({ onAddFirstChild: vi.fn() });

    expect(root.getAttribute('data-container-kind')).toBe('loop');
    expect(screen.getByTestId('loop-node-header')).toBeTruthy();
    expect(screen.getByTestId('loop-body-frame')).toBeTruthy();
    expect(screen.getByText('Sequential')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add node to loop' })).toBeTruthy();
  });

  it('lets props and the manifest override the loop defaults', () => {
    setContainerDisplay({ badge: false, emptyStateLabel: 'From manifest' });
    renderLoop({ onAddFirstChild: vi.fn() });

    expect(screen.queryByText('Sequential')).toBeNull();
    expect(screen.getByRole('button', { name: 'From manifest' })).toBeTruthy();
  });
});

describe('ContainerCanvasNode preset selection', () => {
  const innerEntryHandle = [
    {
      position: 'left',
      boundary: 'inner',
      handles: [{ id: 'entry', type: 'source', handleType: 'output' }],
    },
  ];

  it('uses the loop preset when the manifest has no display.container', () => {
    mockManifest.current = {
      display: { label: 'Loop', icon: 'repeat', shape: 'container' },
      handleConfiguration: [],
    };
    render(<ContainerCanvasNode {...defaultProps} />);

    expect(getRoot().getAttribute('data-container-kind')).toBe('loop');
    expect(screen.getByText('Sequential')).toBeTruthy();
  });

  it('uses the generic container when the manifest sets display.container', () => {
    mockManifest.current = {
      display: {
        label: 'Error handler',
        icon: 'triangle-alert',
        shape: 'container',
        container: { kind: 'error-handler', emptyStateLabel: 'Add a step to run on error' },
      },
      handleConfiguration: innerEntryHandle,
    };
    render(<ContainerCanvasNode {...defaultProps} />);

    expect(getRoot().getAttribute('data-container-kind')).toBe('error-handler');
    expect(screen.queryByText('Sequential')).toBeNull();
    // An inner source handle alone is enough for the add-first-step button.
    expect(screen.getByRole('button', { name: 'Add a step to run on error' })).toBeTruthy();
  });

  it('keeps the loop preset when display.container sets kind: loop', () => {
    mockManifest.current = {
      display: {
        label: 'Loop',
        icon: 'repeat',
        shape: 'container',
        container: { kind: 'loop', subtitle: 'For each item' },
      },
      handleConfiguration: [],
    };
    render(<ContainerCanvasNode {...defaultProps} />);

    expect(screen.getByText('Sequential')).toBeTruthy();
    expect(screen.getByText('For each item')).toBeTruthy();
  });
});

describe('ContainerNode subtitle', () => {
  it('keeps line breaks and shows at most two lines', () => {
    renderContainer({ data: { display: { subLabel: 'First line\nSecond line\nThird line' } } });

    const subtitle = screen.getByTestId('container-node-subtitle');
    expect(subtitle.textContent).toBe('First line\nSecond line\nThird line');
    expect(subtitle.className).toContain('whitespace-pre-line');
    expect(subtitle.className).toContain('line-clamp-2');
    expect(subtitle.className).not.toContain('truncate');
  });
});

describe('ContainerNode inline label editing', () => {
  function titleEl() {
    return screen.getByTestId('container-node-title');
  }

  it('is off by default', () => {
    renderContainer({ selected: true });

    fireEvent.doubleClick(titleEl());
    expect(screen.queryByRole('textbox', { name: 'Edit container name' })).toBeNull();
  });

  it('renames the title and subtitle when enabled', () => {
    renderContainer({ selected: true, labelEditable: true, data: { display: { foo: 1 } } });

    fireEvent.doubleClick(titleEl());
    const title = screen.getByRole('textbox', { name: 'Edit container name' });
    const subtitle = screen.getByRole('textbox', { name: 'Edit container description' });
    expect((title as HTMLTextAreaElement).value).toBe('Error handler');

    fireEvent.change(title, { target: { value: '  On failure  ' } });
    fireEvent.change(subtitle, { target: { value: 'Retries twice' } });
    fireEvent.keyDown(subtitle, { key: 'Enter' });

    expect(mockUpdateNodeData).toHaveBeenCalledWith('container-1', {
      display: { foo: 1, label: 'On failure', subLabel: 'Retries twice' },
    });
  });

  it('marks the title and subtitle as label parts, in view and while editing', () => {
    renderContainer({
      selected: true,
      labelEditable: true,
      data: { display: { subLabel: 'Retries twice' } },
    });

    expect(titleEl().getAttribute('data-node-part')).toBe('label');
    expect(screen.getByTestId('container-node-subtitle').getAttribute('data-node-part')).toBe(
      'label'
    );
    fireEvent.doubleClick(titleEl());
    for (const name of ['Edit container name', 'Edit container description']) {
      expect(screen.getByRole('textbox', { name }).getAttribute('data-node-part')).toBe('label');
    }
  });

  it('leaves text that cannot be edited unmarked, so the host keeps its double-click', () => {
    renderContainer({
      selected: true,
      subtitle: 'Fixed subtitle',
      data: { display: { subLabel: 'Ignored' } },
    });

    expect(titleEl().getAttribute('data-node-part')).toBeNull();
    expect(screen.getByTestId('container-node-subtitle').getAttribute('data-node-part')).toBeNull();
  });

  it('can be enabled from the manifest', () => {
    setContainerDisplay({ labelEditable: true });
    renderContainer({ selected: true });

    fireEvent.doubleClick(titleEl());
    expect(screen.getByRole('textbox', { name: 'Edit container name' })).toBeTruthy();
  });

  it('lets the prop turn editing off over the manifest', () => {
    setContainerDisplay({ labelEditable: true });
    renderContainer({ selected: true, labelEditable: false });

    fireEvent.doubleClick(titleEl());
    expect(screen.queryByRole('textbox', { name: 'Edit container name' })).toBeNull();
  });

  it('cancels on Escape without writing', () => {
    renderContainer({ selected: true, labelEditable: true });

    fireEvent.doubleClick(titleEl());
    const title = screen.getByRole('textbox', { name: 'Edit container name' });
    fireEvent.change(title, { target: { value: 'Changed' } });
    fireEvent.keyDown(title, { key: 'Escape' });

    expect(mockUpdateNodeData).not.toHaveBeenCalled();
    expect(titleEl().textContent).toBe('Error handler');
  });

  it('removes a cleared subtitle so the manifest subtitle shows again', () => {
    setContainerDisplay({ subtitle: 'From manifest' });
    renderContainer({
      selected: true,
      labelEditable: true,
      data: { display: { subLabel: 'From node' } },
    });

    expect(screen.getByText('From node')).toBeTruthy();
    fireEvent.doubleClick(screen.getByTestId('container-node-subtitle'));
    const subtitle = screen.getByRole('textbox', { name: 'Edit container description' });
    expect((subtitle as HTMLTextAreaElement).value).toBe('From node');
    fireEvent.change(subtitle, { target: { value: '' } });
    fireEvent.keyDown(subtitle, { key: 'Enter' });

    expect(mockUpdateNodeData).toHaveBeenCalledWith('container-1', { display: {} });
  });

  it('does not offer the subtitle when it comes from a prop', () => {
    renderContainer({ selected: true, labelEditable: true, subtitle: 'Fixed' });

    // The title can be edited, so the host leaves it to the rename. The fixed
    // subtitle cannot, so it stays unmarked and the host keeps its double-click.
    expect(titleEl().getAttribute('data-node-part')).toBe('label');
    expect(screen.getByTestId('container-node-subtitle').getAttribute('data-node-part')).toBeNull();

    fireEvent.doubleClick(titleEl());
    expect(screen.queryByRole('textbox', { name: 'Edit container description' })).toBeNull();
    const title = screen.getByRole('textbox', { name: 'Edit container name' });
    fireEvent.change(title, { target: { value: 'Renamed' } });
    fireEvent.keyDown(title, { key: 'Enter' });

    expect(mockUpdateNodeData).toHaveBeenCalledWith('container-1', {
      display: { label: 'Renamed' },
    });
  });

  it('is not editable when the node is locked', () => {
    mockReadOnlyNodeIds.current = new Set(['container-1']);
    renderContainer({ selected: true, labelEditable: true });

    fireEvent.doubleClick(titleEl());
    expect(screen.queryByRole('textbox', { name: 'Edit container name' })).toBeNull();
  });

  it('commits the draft when the node is deselected', () => {
    const { rerender } = render(<ContainerNode {...defaultProps} selected labelEditable />);

    fireEvent.doubleClick(titleEl());
    fireEvent.change(screen.getByRole('textbox', { name: 'Edit container name' }), {
      target: { value: 'Renamed' },
    });
    rerender(<ContainerNode {...defaultProps} selected={false} labelEditable />);

    expect(mockUpdateNodeData).toHaveBeenCalledWith('container-1', {
      display: { label: 'Renamed' },
    });
  });

  it('works on loops when enabled', () => {
    mockManifest.current = {
      display: { label: 'Loop', icon: 'repeat', shape: 'container' },
      handleConfiguration: [],
    };
    render(<LoopNode {...defaultProps} selected labelEditable />);

    fireEvent.doubleClick(titleEl());
    expect(screen.getByRole('textbox', { name: 'Edit container name' })).toBeTruthy();
  });
});

describe('ContainerNode handle groups', () => {
  const notchHandle = (id: string, handleType: 'input' | 'output') => ({
    id,
    type: handleType === 'input' ? 'target' : 'source',
    handleType,
    handleVisibility: 'always' as const,
  });

  function renderedHandle(id: string) {
    const calls = mockButtonHandles.mock.calls as [
      { handles: { id: string; handleVisibility?: string }[] },
    ][];
    return calls
      .flatMap(([props]) => props.handles)
      .filter((handle) => handle.id === id)
      .at(-1);
  }

  it('keeps handleVisibility on handles of a visible group, outer and inner', () => {
    mockButtonHandles.mockClear();
    renderContainer({
      data: {
        handleConfigurations: [
          { position: 'left', handles: [notchHandle('outer-in', 'input')] },
          { position: 'left', boundary: 'inner', handles: [notchHandle('inner-in', 'output')] },
        ],
      },
    });

    expect(renderedHandle('outer-in')?.handleVisibility).toBe('always');
    expect(renderedHandle('inner-in')?.handleVisibility).toBe('always');
  });

  it('drops handleVisibility on handles of a hidden group, outer and inner', () => {
    mockButtonHandles.mockClear();
    renderContainer({
      data: {
        handleConfigurations: [
          { position: 'left', visible: false, handles: [notchHandle('outer-in', 'input')] },
          {
            position: 'left',
            boundary: 'inner',
            visible: false,
            handles: [notchHandle('inner-in', 'output')],
          },
        ],
      },
    });

    expect(renderedHandle('outer-in')?.handleVisibility).toBeUndefined();
    expect(renderedHandle('inner-in')?.handleVisibility).toBeUndefined();
  });

  it('marks the handles of a hidden group, so connectAnywhere keeps them off the node', () => {
    mockButtonHandles.mockClear();
    mockConnectedHandleIds.current = new Set(['hidden-outer', 'hidden-inner']);
    const anywhere = (id: string, handleType: 'input' | 'output') => ({
      ...notchHandle(id, handleType),
      connectAnywhere: true,
    });
    try {
      renderContainer({
        data: {
          handleConfigurations: [
            { position: 'top', handles: [anywhere('shown', 'input')] },
            { position: 'left', visible: false, handles: [anywhere('hidden-outer', 'input')] },
            {
              position: 'left',
              boundary: 'inner',
              visible: false,
              handles: [anywhere('hidden-inner', 'output')],
            },
          ],
        },
      });
    } finally {
      mockConnectedHandleIds.current = new Set();
    }

    const handle = (id: string) =>
      renderedHandle(id) as { inHiddenGroup?: boolean; showHandle?: boolean } | undefined;
    expect(handle('shown')?.inHiddenGroup).toBeFalsy();
    // Still shown, to anchor its edge, but taking no drops on the node.
    expect(handle('hidden-outer')).toMatchObject({ showHandle: true, inHiddenGroup: true });
    expect(handle('hidden-inner')).toMatchObject({ showHandle: true, inHiddenGroup: true });
  });

  it("passes each group's boundary to its handles", () => {
    mockButtonHandles.mockClear();
    renderContainer({
      data: {
        handleConfigurations: [
          { position: 'left', handles: [notchHandle('outer-in', 'input')] },
          { position: 'left', boundary: 'inner', handles: [notchHandle('inner-in', 'output')] },
        ],
      },
    });

    const calls = mockButtonHandles.mock.calls as [
      { boundary?: string; handles: { id: string }[] },
    ][];
    const boundaryOf = (id: string) =>
      calls.filter(([props]) => props.handles.some((handle) => handle.id === id)).at(-1)?.[0]
        .boundary;
    expect(boundaryOf('outer-in')).toBe('outer');
    expect(boundaryOf('inner-in')).toBe('inner');
  });
});

describe('ContainerNode collapsed', () => {
  const handleGroups = [
    { position: 'left', handles: [{ id: 'outer-in', type: 'target', handleType: 'input' }] },
    {
      position: 'left',
      boundary: 'inner',
      handles: [{ id: 'inner-start', type: 'source', handleType: 'output' }],
    },
  ];

  it('renders the expanded look by default, with no toggle', () => {
    renderContainer({ width: 300, height: 200 });

    expect(screen.getByTestId('container-body-frame')).toBeTruthy();
    expect(screen.queryByTestId('container-node-collapse-toggle')).toBeNull();
    expect(getRoot().style.height).toBe('200px');
  });

  it('hides the body frame, inner handles, resize controls and empty state', () => {
    mockButtonHandles.mockClear();
    renderContainer({
      collapsed: true,
      selected: true,
      onAddFirstChild: vi.fn(),
      data: { handleConfigurations: handleGroups },
    });

    expect(screen.queryByTestId('container-body-frame')).toBeNull();
    expect(screen.queryByTestId('node-resize-control-bottom-right')).toBeNull();
    expect(screen.queryByTestId('container-resize-corner-indicator-bottom-right')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add node to container' })).toBeNull();
    // Inner handles stay mounted for their edges, but never show.
    const calls = mockButtonHandles.mock.calls as [
      { handles: { id: string; showHandle?: boolean }[] },
    ][];
    const last = new Map(
      calls.flatMap(([props]) => props.handles.map((handle) => [handle.id, handle] as const))
    );
    expect(last.has('outer-in')).toBe(true);
    expect(last.get('inner-start')?.showHandle).toBe(false);
  });

  it('fits its header when the host stores no height, ignoring the measured one', () => {
    // React Flow passes the measured height as `height` when the node stores none.
    renderContainer({ collapsed: true, width: 300, height: 320 });
    expect(getRoot().style.height).toBe('');
    expect(getRoot().style.minHeight).toBe('');
  });

  it('places handles by the stored height, not the measured expanded one', () => {
    const lastNodeHeight = () => {
      const calls = mockButtonHandles.mock.calls as [{ nodeHeight?: number }][];
      return calls.at(-1)?.[0].nodeHeight;
    };
    mockButtonHandles.mockClear();
    renderContainer({ collapsed: true, height: 320, data: { handleConfigurations: handleGroups } });
    expect(lastNodeHeight()).toBe(0);
    cleanup();

    mockStoredNodes.current = new Map([[defaultProps.id, { height: 120 }]]);
    mockButtonHandles.mockClear();
    renderContainer({ collapsed: true, height: 120, data: { handleConfigurations: handleGroups } });
    expect(lastNodeHeight()).toBe(120);
  });

  it('keeps a height the host stores on the node or its style', () => {
    mockStoredNodes.current = new Map([[defaultProps.id, { height: 120 }]]);
    renderContainer({ collapsed: true, width: 300, height: 120 });
    expect(getRoot().style.height).toBe('120px');
    cleanup();

    mockStoredNodes.current = new Map([[defaultProps.id, { style: { height: 96 } }]]);
    renderContainer({ collapsed: true, width: 300, height: 96 });
    expect(getRoot().style.height).toBe('96px');
  });

  it('reads data.collapsed when no prop is passed, and the prop wins over it', () => {
    renderContainer({ data: { collapsed: true } });
    expect(screen.queryByTestId('container-body-frame')).toBeNull();
    cleanup();

    renderContainer({ collapsed: false, data: { collapsed: true } });
    expect(screen.getByTestId('container-body-frame')).toBeTruthy();
  });

  it('draws section titles and group brackets from data.collapsedDecorations', () => {
    const collapsedDecorations = {
      sections: [{ id: 'seq', label: 'Sequential tasks', top: 73 }],
      groups: [{ top: 121, height: 84, label: 'Parallel' }],
    };
    renderContainer({ data: { collapsed: true, collapsedDecorations } });

    const title = screen.getByTestId('collapsed-section-seq');
    expect(title.textContent).toBe('Sequential tasks');
    expect(title.style.top).toBe('71px');
    const group = screen.getByTestId('collapsed-group');
    expect(group.style.top).toBe('119px');
    expect(group.style.height).toBe('84px');
    expect(group.textContent).toBe('Parallel');
    cleanup();

    renderContainer({ collapsed: false, data: { collapsedDecorations } });
    expect(screen.queryByTestId('collapsed-decorations')).toBeNull();
  });

  it('limits a long group label to the bracket height', () => {
    const groupLabel = 'Run these activities in parallel';
    renderContainer({
      data: {
        collapsed: true,
        collapsedDecorations: {
          sections: [],
          groups: [{ top: 121, height: 84, label: groupLabel }],
        },
      },
    });
    const label = screen.getByText(groupLabel);
    expect(label.style.maxWidth).toBe('84px');
    expect(label.classList.contains('truncate')).toBe(true);
  });

  it('shows a button that calls onToggleCollapsed and reports its state', () => {
    const onToggleCollapsed = vi.fn();
    renderContainer({ onToggleCollapsed });

    const toggle = screen.getByRole('button', { name: 'Collapse' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('canvas-icon-minimize-2')).toBeTruthy();
    fireEvent.click(toggle);
    expect(onToggleCollapsed).toHaveBeenCalledTimes(1);
    cleanup();

    renderContainer({ collapsed: true, onToggleCollapsed });
    const expand = screen.getByRole('button', { name: 'Expand' });
    expect(expand.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByTestId('canvas-icon-maximize-2')).toBeTruthy();
  });

  it('passes the toggle to renderHeader', () => {
    const renderHeader = vi.fn(() => null);
    renderContainer({ onToggleCollapsed: vi.fn(), renderHeader });

    expect(renderHeader).toHaveBeenCalledWith(
      expect.objectContaining({ collapseToggle: expect.anything() })
    );
  });
});
