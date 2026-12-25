import { ReactFlowProvider, useStoreApi } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '../../../utils/testing';
import { useCanvasLabelEditing } from '../../shared/labelEditing';
import { EditableEdgeLabel, type EditableEdgeLabelStrings } from './EditableEdgeLabel';

// The renderer portals into a container only a mounted ReactFlow provides.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@uipath/apollo-react/canvas/xyflow/react')>()),
  EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) => children,
  ViewportPortal: ({ children }: { children: React.ReactNode }) => children,
}));

let store: ReturnType<typeof useStoreApi>;
let startLabelEdit: (elementId: string) => boolean;
function StoreProbe() {
  store = useStoreApi();
  startLabelEdit = useCanvasLabelEditing().startLabelEdit;
  return null;
}

type LabelProps = Partial<React.ComponentProps<typeof EditableEdgeLabel>>;

const STRINGS: EditableEdgeLabelStrings = {
  editLabel: 'Edit label',
  edgeLabelPlaceholder: 'Add label',
};

/** Renders a selected label; `rerender` merges new props over the first ones. */
const show = (props: LabelProps = {}) => {
  const ui = (next: LabelProps) => (
    <ReactFlowProvider>
      <StoreProbe />
      <EditableEdgeLabel
        edgeId="flow"
        x={160}
        y={40}
        color="red"
        selected
        strings={STRINGS}
        {...next}
      />
    </ReactFlowProvider>
  );
  const result = render(ui(props));
  return { ...result, rerender: (next: LabelProps) => result.rerender(ui({ ...props, ...next })) };
};

const label = () => document.querySelector('[data-edge-label="flow"]') as HTMLElement;

describe('Editable edge label', () => {
  it('fades and ignores the pointer only when dimmed', () => {
    const { rerender } = show({ text: 'Yes' });
    expect(label()).not.toHaveAttribute('data-dimmed');
    expect(label().className).toContain('pointer-events-auto');

    rerender({ dimmed: true });
    expect(label()).toHaveAttribute('data-dimmed', 'true');
    expect(label().className).toContain('pointer-events-none');
    expect(label().className).not.toContain('pointer-events-auto');
  });

  it("lets a caller's class win, say to keep it off the pointer", () => {
    show({ text: 'Yes', className: 'pointer-events-none' });

    expect(label().className).toContain('pointer-events-none');
    expect(label().className).not.toContain('pointer-events-auto');
    expect(label().className).not.toContain('opacity-30');
  });

  it("draws Flow's bordered chip as the chip variant, its border in the given color", () => {
    show({ text: 'Yes', variant: 'chip', color: 'red', selected: true });

    expect(label().className).toContain('rounded');
    expect(label().className).toContain('shadow-');
    expect(label().style.borderColor).toBe('red');
    expect(label().style.color).toBe('');
    expect(label().style.getPropertyValue('-webkit-text-stroke')).toBe('');
  });

  it('centers the chip on its point and cuts long text to one line', () => {
    show({ text: 'Yes', variant: 'chip' });

    expect(label().style.transform).toBe('translate(-50%, -50%) translate(160px, 40px)');
    for (const name of ['nodrag', 'nopan', 'max-w-48', 'whitespace-nowrap', 'text-ellipsis']) {
      expect(label().className).toContain(name);
    }
  });

  it('falls back to core color tokens for the chip when canvas tokens are unresolved', () => {
    show({ text: 'Yes', variant: 'chip' });

    expect(label().className).toContain('bg-[var(--canvas-background,var(--color-background))]');
    expect(label().className).toContain('text-[var(--canvas-foreground,var(--color-foreground))]');
  });

  it('passes hover on to its edge', () => {
    const onMouseEnter = vi.fn();
    const onMouseLeave = vi.fn();
    show({ text: 'Yes', onMouseEnter, onMouseLeave });

    fireEvent.mouseEnter(label());
    fireEvent.mouseLeave(label());

    expect(onMouseEnter).toHaveBeenCalledOnce();
    expect(onMouseLeave).toHaveBeenCalledOnce();
  });

  it('draws only haloed text at rest, and its box while the flow is selected', () => {
    const { rerender } = show({ text: 'Yes', selected: false });
    expect(label().className).toContain('border-transparent');
    expect(label().className).not.toContain('bg-');
    expect(label().style.paintOrder).toBe('stroke fill');
    // A status color tints the text, not a border.
    expect(label().style.color).toBe('red');

    rerender({ selected: true });
    expect(label().className).toContain('border-(--canvas-primary)');
    expect(label().className).toContain('transparent_70%');
  });

  it('eases only its offset, so the point itself follows the path at once', () => {
    show({ text: 'Yes', offset: { x: 0, y: 20 } });

    expect(label().style.transform).toContain('translate(160px, 40px)');
    expect(label().style.getPropertyValue('--edge-label-offset')).toBe('0px 20px');
    expect(label().className).toContain('transition-[background-color,border-color,translate]');
  });

  it('carries its offset into a drag without easing it away', () => {
    const onMove = vi.fn();
    show({ text: 'Yes', offset: { x: 0, y: 20 }, onMove });

    fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(label(), { clientX: 325, clientY: 170 });
    expect(label().style.transform).toContain('translate(185px, 30px)');
    expect(label().style.getPropertyValue('--edge-label-offset')).toBe('0px 0px');
    expect(label().className).not.toContain(',translate]');
    fireEvent.pointerUp(label(), { clientX: 325, clientY: 170 });

    expect(onMove).toHaveBeenCalledWith('flow', { x: 185, y: 30 });
  });

  it('leaves the placeholder on one line, without the halo', () => {
    show();

    expect(label().className).toContain('whitespace-nowrap');
    expect(label().style.paintOrder).toBe('');
  });

  describe('renaming', () => {
    it('edits inline on double-click and stores the new label on Enter', () => {
      const onRename = vi.fn();
      show({ text: 'Yes', onRename });

      fireEvent.doubleClick(screen.getByText('Yes'));
      const editor = screen.getByLabelText('Edit label');
      expect(editor).toHaveValue('Yes');
      fireEvent.change(editor, { target: { value: 'Approved' } });
      fireEvent.keyDown(screen.getByLabelText('Edit label'), { key: 'Enter' });

      expect(onRename).toHaveBeenCalledWith('flow', 'Approved');
      expect(screen.queryByLabelText('Edit label')).not.toBeInTheDocument();
    });

    it('leaves Enter and Escape to an IME while it composes', () => {
      const onRename = vi.fn();
      show({ text: 'Yes', onRename });

      fireEvent.doubleClick(screen.getByText('Yes'));
      const editor = screen.getByLabelText('Edit label');
      fireEvent.change(editor, { target: { value: 'はい' } });
      fireEvent.keyDown(editor, { key: 'Enter', isComposing: true });
      // Safari's confirming Enter: no longer composing, but still keyCode 229.
      fireEvent.keyDown(editor, { key: 'Enter', keyCode: 229 });
      fireEvent.keyDown(editor, { key: 'Escape', isComposing: true });

      expect(screen.getByLabelText('Edit label')).toHaveValue('はい');
      expect(onRename).not.toHaveBeenCalled();
      fireEvent.keyDown(editor, { key: 'Enter' });
      expect(onRename).toHaveBeenCalledWith('flow', 'はい');
    });

    it('keeps arrow keys in the editor, centered as the label is', () => {
      const onCanvasKeyDown = vi.fn();
      document.addEventListener('keydown', onCanvasKeyDown);
      try {
        show({ text: 'Yes', onRename: vi.fn() });

        fireEvent.doubleClick(screen.getByText('Yes'));
        const editor = screen.getByLabelText('Edit label');
        fireEvent.keyDown(editor, { key: 'ArrowLeft' });
        fireEvent.keyDown(editor, { key: 'ArrowUp' });

        expect(onCanvasKeyDown).not.toHaveBeenCalled();
        expect(editor.className).toContain('[text-align:inherit]');
        expect(label().className).toContain('text-center');
      } finally {
        document.removeEventListener('keydown', onCanvasKeyDown);
      }
    });

    it('wraps a long label instead of cutting it off', () => {
      show({ text: 'Approved by the regional manager' });

      expect(label().className).toContain('whitespace-pre-wrap');
      expect(label().className).not.toContain('text-ellipsis');
    });

    it('keeps measuring the label after it moves to another layer', () => {
      const observed: Element[] = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          observe = (element: Element) => observed.push(element);
          disconnect = () => {};
        }
      );
      try {
        const { rerender } = show({ text: 'Yes', onSizeChange: vi.fn() });
        const first = label();

        rerender({ zIndex: 1100 });

        expect(label()).not.toBe(first);
        expect(observed.at(-1)).toBe(label());
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('keeps editing on a click or double-click inside the editor', () => {
      const onRename = vi.fn();
      show({ text: 'Yes', onRename });

      fireEvent.doubleClick(screen.getByText('Yes'));
      const editor = screen.getByLabelText('Edit label');
      fireEvent.change(editor, { target: { value: 'Approved' } });
      fireEvent.click(editor);
      fireEvent.doubleClick(editor);

      expect(screen.getByLabelText('Edit label')).toHaveValue('Approved');
      expect(onRename).not.toHaveBeenCalled();
    });

    it('stores on blur and discards on Escape', () => {
      const onRename = vi.fn();
      show({ text: 'Yes', onRename });

      fireEvent.doubleClick(screen.getByText('Yes'));
      fireEvent.change(screen.getByLabelText('Edit label'), { target: { value: 'Dropped' } });
      fireEvent.keyDown(screen.getByLabelText('Edit label'), { key: 'Escape' });
      expect(onRename).not.toHaveBeenCalled();

      fireEvent.doubleClick(screen.getByText('Yes'));
      fireEvent.change(screen.getByLabelText('Edit label'), { target: { value: 'Kept' } });
      fireEvent.blur(screen.getByLabelText('Edit label'));
      expect(onRename).toHaveBeenCalledWith('flow', 'Kept');
    });

    it('keeps a context menu on the editor from reaching the flow', () => {
      const { container } = show({ text: 'Yes', onRename: vi.fn() });
      // React handles events at its root, so a listener above it sees what propagates past.
      const onContextMenu = vi.fn();
      container.parentElement!.addEventListener('contextmenu', onContextMenu);

      fireEvent.contextMenu(screen.getByText('Yes'));
      expect(onContextMenu).toHaveBeenCalledTimes(1);

      fireEvent.doubleClick(screen.getByText('Yes'));
      fireEvent.contextMenu(screen.getByLabelText('Edit label'));
      expect(onContextMenu).toHaveBeenCalledTimes(1);
      container.parentElement!.removeEventListener('contextmenu', onContextMenu);
    });

    it('starts from a translatable placeholder when there is no label', () => {
      const onRename = vi.fn();
      show({ onRename, strings: { ...STRINGS, edgeLabelPlaceholder: 'Beschriftung' } });

      fireEvent.doubleClick(screen.getByText('Beschriftung'));
      fireEvent.change(screen.getByLabelText('Edit label'), { target: { value: 'New' } });
      fireEvent.keyDown(screen.getByLabelText('Edit label'), { key: 'Enter' });

      expect(onRename).toHaveBeenCalledWith('flow', 'New');
    });

    it("uses the canvas's own copy when the host passes none", () => {
      show({ onRename: vi.fn(), strings: undefined });

      fireEvent.doubleClick(screen.getByText('Add label'));
      expect(screen.getByLabelText('Edit label')).toBeInTheDocument();
    });

    it('cancels an edit when renaming stops being available', () => {
      const onRename = vi.fn();
      const { rerender } = show({ text: 'Yes', onRename });

      fireEvent.doubleClick(screen.getByText('Yes'));
      fireEvent.change(screen.getByLabelText('Edit label'), { target: { value: 'Draft' } });
      rerender({ onRename: undefined });

      expect(screen.queryByLabelText('Edit label')).not.toBeInTheDocument();
      expect(label()).toHaveTextContent('Yes');
      expect(onRename).not.toHaveBeenCalled();
    });

    it('does not edit when the host cannot rename', () => {
      show({ text: 'Yes', onMove: vi.fn() });

      fireEvent.doubleClick(screen.getByText('Yes'));

      expect(screen.queryByLabelText('Edit label')).not.toBeInTheDocument();
    });
  });

  describe('host-started editing', () => {
    const start = () => {
      let opened = false;
      act(() => {
        opened = startLabelEdit('flow');
      });
      return opened;
    };

    it('opens the editor, focused, on a selected flow, and keeps the draft when started again', () => {
      const onRename = vi.fn();
      show({ text: 'Yes', onRename });

      expect(start()).toBe(true);
      expect(screen.getByLabelText('Edit label')).toHaveFocus();
      fireEvent.change(screen.getByLabelText('Edit label'), { target: { value: 'No' } });

      expect(start()).toBe(true);
      expect(screen.getByLabelText('Edit label')).toHaveValue('No');
      fireEvent.keyDown(screen.getByLabelText('Edit label'), { key: 'Enter' });
      expect(onRename).toHaveBeenCalledWith('flow', 'No');
    });

    it('opens nothing on a flow that is not selected, or that the host cannot rename', () => {
      const { rerender } = show({ text: 'Yes', onRename: vi.fn(), selected: false });
      expect(start()).toBe(false);

      rerender({ selected: true, onRename: undefined });
      expect(start()).toBe(false);
      expect(screen.queryByLabelText('Edit label')).toBeNull();
    });
  });

  describe('selecting', () => {
    const selectEdges = () => {
      const addSelectedEdges = vi.fn();
      store.setState({
        addSelectedEdges,
        edgeLookup: new Map([['flow', { id: 'flow' }]]) as never,
      });
      return addSelectedEdges;
    };

    it('selects its flow on click, carrying its id as an edge element does', () => {
      show({ text: 'Yes', selected: false });
      const addSelectedEdges = selectEdges();

      expect(label()).toHaveAttribute('data-id', 'flow');
      fireEvent.click(label());

      expect(addSelectedEdges).toHaveBeenCalledWith(['flow']);
    });

    it.each([
      [false, true, false],
      [true, false, true],
    ])('lets a flow selectable=%s override the canvas setting %s', (own, canvas, selects) => {
      show({ text: 'Yes', selected: false });
      const addSelectedEdges = selectEdges();
      store.setState({
        elementsSelectable: canvas,
        edgeLookup: new Map([['flow', { id: 'flow', selectable: own }]]) as never,
      });

      fireEvent.click(label());

      expect(addSelectedEdges).toHaveBeenCalledTimes(selects ? 1 : 0);
    });

    it('takes a selected flow out of a multi-selection on a modifier-click', () => {
      show({ text: 'Yes' });
      const addSelectedEdges = selectEdges();
      const unselectNodesAndEdges = vi.fn();
      const edge = { id: 'flow', selected: true };
      store.setState({
        multiSelectionActive: true,
        unselectNodesAndEdges,
        edgeLookup: new Map([['flow', edge]]) as never,
      });

      fireEvent.click(label());

      expect(unselectNodesAndEdges).toHaveBeenCalledWith({ nodes: [], edges: [edge] });
      expect(addSelectedEdges).not.toHaveBeenCalled();
    });

    it('keeps the click a drag ends with from taking the flow out of a multi-selection', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove });
      const unselectNodesAndEdges = vi.fn();
      const edge = { id: 'flow', selected: true };
      store.setState({
        multiSelectionActive: true,
        unselectNodesAndEdges,
        edgeLookup: new Map([['flow', edge]]) as never,
      });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 320, clientY: 200 });
      fireEvent.pointerUp(label(), { clientX: 320, clientY: 200 });
      fireEvent.click(label());
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(unselectNodesAndEdges).not.toHaveBeenCalled();

      // The next press is a click of its own again.
      fireEvent.pointerDown(label(), { button: 0, clientX: 320, clientY: 200 });
      fireEvent.pointerUp(label(), { clientX: 320, clientY: 200 });
      fireEvent.click(label());
      expect(unselectNodesAndEdges).toHaveBeenCalledWith({ nodes: [], edges: [edge] });
    });

    it('leaves a click to the edge when it does not select on click', () => {
      const onEdgeClick = vi.fn();
      render(
        <ReactFlowProvider>
          <StoreProbe />
          {/* Stands in for the edge's own click handler. */}
          <button type="button" onClick={onEdgeClick}>
            <EditableEdgeLabel edgeId="flow" x={0} y={0} text="Yes" selectOnClick={false} />
          </button>
        </ReactFlowProvider>
      );
      const addSelectedEdges = selectEdges();

      fireEvent.click(label());

      expect(addSelectedEdges).not.toHaveBeenCalled();
      expect(onEdgeClick).toHaveBeenCalledOnce();
    });

    it('leaves the selection alone when elements are not selectable', () => {
      show({ text: 'Yes', selected: false });
      const addSelectedEdges = selectEdges();
      store.setState({ elementsSelectable: false });

      fireEvent.click(label());

      expect(addSelectedEdges).not.toHaveBeenCalled();
    });
  });

  describe('moving', () => {
    const dragBy = (dx: number, dy: number) => {
      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 300 + dx, clientY: 200 + dy });
      fireEvent.pointerUp(label(), { clientX: 300 + dx, clientY: 200 + dy });
    };

    it('lightens its box and grabs while it is dragged', () => {
      show({ text: 'Yes', onMove: vi.fn() });
      expect(label().className).toContain('cursor-grab');

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 320, clientY: 200 });
      expect(label()).toHaveAttribute('data-dragging', 'true');
      expect(label().className).toContain('cursor-grabbing');
      expect(label().className).toContain('transparent_85%');

      fireEvent.pointerUp(label(), { clientX: 320, clientY: 200 });
      expect(label()).not.toHaveAttribute('data-dragging');
    });

    it('treats a press that barely moves as a click, not a drag', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove });

      dragBy(1, 1);

      expect(onMove).not.toHaveBeenCalled();
    });

    it('reports the label center in flow coordinates when the drag ends', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove });

      dragBy(25, -30);

      expect(onMove).toHaveBeenCalledTimes(1);
      expect(onMove).toHaveBeenCalledWith('flow', { x: 185, y: 10 });
      expect(label().style.transform).toContain('translate(185px, 10px)');
    });

    it('holds the drag within the bounds it is given, as it moves and where it ends', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove, constrain: ({ x, y }) => ({ x: Math.min(x, 170), y }) });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 325, clientY: 170 });
      expect(label().style.transform).toContain('translate(170px, 10px)');
      fireEvent.pointerUp(label(), { clientX: 325, clientY: 170 });

      expect(onMove).toHaveBeenCalledWith('flow', { x: 170, y: 10 });
    });

    it('starts a second drag from where the label is shown, before the host stores the first', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove });

      dragBy(25, -30);
      dragBy(10, 10);

      expect(onMove).toHaveBeenLastCalledWith('flow', { x: 195, y: 20 });
      expect(label().style.transform).toContain('translate(195px, 20px)');
    });

    it('follows the host back to the point a drag started from', () => {
      const { rerender } = show({ text: 'Yes', onMove: vi.fn() });

      dragBy(25, -30);
      rerender({ x: 185, y: 10 });
      rerender({ x: 160, y: 40 });

      expect(label().style.transform).toContain('translate(160px, 40px)');
    });

    it('ends a drag whose release never reached it, where it was last shown', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 325, clientY: 170 });
      fireEvent.lostPointerCapture(label());

      expect(label()).not.toHaveAttribute('data-dragging');
      expect(onMove).toHaveBeenCalledWith('flow', { x: 185, y: 10 });
    });

    it('lets go of a drag when its flow is deselected', () => {
      const onMove = vi.fn();
      const { rerender } = show({ text: 'Yes', onMove });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 325, clientY: 170 });
      rerender({ selected: false });

      expect(label()).not.toHaveAttribute('data-dragging');
      expect(label().style.transform).toContain('translate(160px, 40px)');
      fireEvent.pointerUp(label(), { clientX: 325, clientY: 170 });
      expect(onMove).not.toHaveBeenCalled();
    });

    it('does not resume a drag whose flow was deselected and selected again before the release', () => {
      const onMove = vi.fn();
      const { rerender } = show({ text: 'Yes', onMove });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 325, clientY: 170 });
      rerender({ selected: false });
      rerender({ selected: true });
      fireEvent.pointerMove(label(), { clientX: 330, clientY: 160 });

      expect(label()).not.toHaveAttribute('data-dragging');
      expect(label().style.transform).toContain('translate(160px, 40px)');
      fireEvent.pointerUp(label(), { clientX: 330, clientY: 160 });
      expect(onMove).not.toHaveBeenCalled();
    });

    it('does not start a drag from a press its flow was deselected during', () => {
      const onMove = vi.fn();
      const { rerender } = show({ text: 'Yes', onMove });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      rerender({ selected: false });
      rerender({ selected: true });
      fireEvent.pointerMove(label(), { clientX: 330, clientY: 160 });

      expect(label()).not.toHaveAttribute('data-dragging');
      fireEvent.pointerUp(label(), { clientX: 330, clientY: 160 });
      expect(onMove).not.toHaveBeenCalled();
    });

    it('starts a new drag on a press after one whose pointer went away', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 320, clientY: 200 });
      // No release, and the capture is gone: the next press starts over from where the label is.
      label().hasPointerCapture = () => false;
      dragBy(10, 0);

      expect(onMove).toHaveBeenCalledTimes(1);
      expect(onMove).toHaveBeenCalledWith('flow', { x: 190, y: 40 });
    });

    it('brings back its selected offset when a drop onto the midpoint is undone', () => {
      const { rerender } = show({ text: 'Yes', offset: { x: 0, y: 20 }, onMove: vi.fn() });

      // From the offset spot back onto the midpoint, which the host then stores.
      dragBy(0, -20);
      rerender({ offset: { x: 0, y: 0 } });
      rerender({ offset: { x: 0, y: 20 } });

      expect(label().style.transform).toContain('translate(160px, 40px)');
      expect(label().style.getPropertyValue('--edge-label-offset')).toBe('0px 20px');
    });

    it('ignores a press that never moves', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerUp(label(), { clientX: 300, clientY: 200 });

      expect(onMove).not.toHaveBeenCalled();
    });

    it('drops a drag in progress when moving stops being available', () => {
      const { rerender } = show({ text: 'Yes', onMove: vi.fn() });

      fireEvent.pointerDown(label(), { button: 0, clientX: 300, clientY: 200 });
      fireEvent.pointerMove(label(), { clientX: 325, clientY: 170 });
      expect(label().style.transform).toContain('translate(185px, 10px)');

      rerender({ onMove: undefined });
      expect(label().style.transform).toContain('translate(160px, 40px)');

      fireEvent.pointerMove(label(), { clientX: 335, clientY: 180 });
      fireEvent.pointerUp(label(), { clientX: 335, clientY: 180 });
      expect(label().style.transform).toContain('translate(160px, 40px)');
    });

    it('follows only the pointer that started the drag', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove });

      fireEvent.pointerDown(label(), { button: 0, pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerDown(label(), { button: 0, pointerId: 2, clientX: 310, clientY: 200 });
      fireEvent.pointerMove(label(), { pointerId: 2, clientX: 400, clientY: 200 });
      fireEvent.pointerUp(label(), { pointerId: 2, clientX: 400, clientY: 200 });
      expect(onMove).not.toHaveBeenCalled();

      fireEvent.pointerMove(label(), { pointerId: 1, clientX: 325, clientY: 170 });
      fireEvent.pointerUp(label(), { pointerId: 1, clientX: 325, clientY: 170 });
      expect(onMove).toHaveBeenCalledTimes(1);
      expect(onMove).toHaveBeenCalledWith('flow', { x: 185, y: 10 });
    });

    it('only moves the label of a selected flow', () => {
      const onMove = vi.fn();
      show({ text: 'Yes', onMove, selected: false });

      dragBy(25, -30);

      expect(onMove).not.toHaveBeenCalled();
      expect(label().style.transform).toContain('translate(160px, 40px)');
    });
  });
});
