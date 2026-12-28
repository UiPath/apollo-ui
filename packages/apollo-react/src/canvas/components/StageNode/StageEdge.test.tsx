import {
  type EdgeProps,
  Position,
  ReactFlowProvider,
  useStoreApi,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { act } from 'react';
import { createPortal } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';
import { ElementStatusValues } from '../../types/execution';
import { ValidationErrorSeverity } from '../../types/validation';
import { fireEvent, render, screen } from '../../utils/testing';
import { BaseCanvasModeProvider } from '../BaseCanvas';
import { ReadOnlyNodesProvider } from '../BaseCanvas/ReadOnlyNodesContext';
import { EDGE_COLORS, EDGE_CONSTANTS } from '../Edges/shared/constants';
import { StageEdge } from './StageEdge';
import { type CaseActions, CaseActionsProvider, type StageEdgeData } from './StageEdge.types';

// The shared setup mocks XYFlow; the edge is checked against the real store. Only the label
// layer is stubbed, since it portals into a container that only a mounted ReactFlow provides. It
// still portals out of the SVG, so the label editor is an HTML textarea.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async () => ({
  ...(await vi.importActual<object>('@uipath/apollo-react/canvas/xyflow/react')),
  EdgeLabelRenderer: ({ children }: { children: React.ReactNode }) =>
    createPortal(children, document.body),
}));

vi.mock('../Toolbar/EdgeToolbar', () => ({
  EdgeToolbar: ({
    edgeId,
    config,
    variant,
    layout,
    hoverBridge,
    positioning,
  }: {
    edgeId: string;
    variant?: string;
    layout?: string;
    hoverBridge?: { side: string };
    positioning: { offsetPosition: { x: number; y: number } };
    config: {
      actions: {
        id: string;
        label: string;
        disabled?: boolean;
        onAction: (edgeId: string) => void;
      }[];
    };
  }) => (
    <g
      data-testid="edge-toolbar"
      data-variant={variant ?? 'inline'}
      data-layout={layout}
      data-bridge={hoverBridge?.side}
      data-x={positioning.offsetPosition.x}
      data-y={positioning.offsetPosition.y}
    >
      {config.actions.map((action) => (
        <text
          key={action.id}
          data-disabled={action.disabled || undefined}
          onClick={() => action.onAction(edgeId)}
        >
          {action.label}
        </text>
      ))}
    </g>
  ),
}));

const deleteEdge = vi.fn();
const hostActions: CaseActions = {
  edgeToolbar: () => [
    { id: 'delete', icon: 'trash', label: 'Delete', onAction: (edgeId) => deleteEdge(edgeId) },
  ],
};

// Two stages side by side, the anchors xyflow gives at the far side of their 24px handles.
const edgeProps = (data: StageEdgeData = {}, extra: Partial<EdgeProps> = {}) =>
  ({
    id: 'edge',
    type: 'stage',
    source: 'a',
    target: 'b',
    sourceHandleId: 'output',
    targetHandleId: 'input',
    sourceX: 348,
    sourceY: 32,
    sourcePosition: Position.Right,
    targetX: 628,
    targetY: 32,
    targetPosition: Position.Left,
    data,
    ...extra,
  }) as EdgeProps & { data: StageEdgeData };

let store: ReturnType<typeof useStoreApi>;
function StoreProbe() {
  store = useStoreApi();
  return null;
}

const tree = (
  props: ReturnType<typeof edgeProps>,
  {
    actions = {},
    mode = 'design',
    locked,
  }: { actions?: CaseActions; mode?: 'design' | 'view'; locked?: ReadonlySet<string> } = {}
) => (
  <ReactFlowProvider>
    <StoreProbe />
    <ReadOnlyNodesProvider readOnlyNodeIds={locked}>
      <BaseCanvasModeProvider mode={mode}>
        <CaseActionsProvider value={actions}>
          <svg>
            <StageEdge {...props} />
          </svg>
        </CaseActionsProvider>
      </BaseCanvasModeProvider>
    </ReadOnlyNodesProvider>
  </ReactFlowProvider>
);

/** Stage `a` at the origin and `b` at x=640, each 336x120, with their side handles. */
const placeStages = () =>
  act(() =>
    store.setState({
      nodeLookup: new Map<string, object>([
        [
          'a',
          {
            measured: { width: 336, height: 120 },
            internals: {
              positionAbsolute: { x: 0, y: 0 },
              handleBounds: { source: [{ id: 'output', x: 324, y: 20, width: 24, height: 24 }] },
            },
          },
        ],
        [
          'b',
          {
            measured: { width: 336, height: 120 },
            internals: {
              positionAbsolute: { x: 640, y: 0 },
              handleBounds: { target: [{ id: 'input', x: -12, y: 20, width: 24, height: 24 }] },
            },
          },
        ],
      ]) as never,
    })
  );

const path = () => document.querySelector('.react-flow__edge-path') as SVGPathElement;
const arrow = () => document.querySelector('polygon') as SVGPolygonElement;
const label = () => document.querySelector('[data-edge-label="edge"]') as HTMLElement | null;

describe('Case stage edge', () => {
  describe('route', () => {
    it("runs to Flow's arrow at the outer edge of the target's notch, stopping under its tip", () => {
      render(tree(edgeProps()));

      // The anchors sit 12px off the border; the notches reach 4px past it. The arrow's tip is
      // there, at x=636, and the line stops 3px short of it, so its square end stays under it.
      expect(path().getAttribute('d')).toBe('M 340 32 L 633 32');
      expect(arrow().getAttribute('points')).toMatch(/^628,32 /);
      expect(arrow().style.transform).toBe('translate(8px, 0px)');
    });

    it('runs a re-entry dashed below both stages, from bottom to bottom', () => {
      render(tree(edgeProps({ reEntry: true }, { source: 'b', target: 'a' })));
      placeStages();

      expect(path().getAttribute('d')).toBe(
        'M 808 120 L 808 144 Q 808 160 792 160 L 184 160 Q 168 160 168 144 L 168 123'
      );
      expect(path().style.strokeDasharray).not.toBe('');
      // The arrow points up into the stage's bottom border.
      expect(arrow().getAttribute('points')).toMatch(/^168,128 /);
      expect(arrow().style.transform).toBe('translate(0px, -8px)');
    });

    it('draws a re-entry being run back from its target to its source', () => {
      render(tree(edgeProps({ reEntry: true, reExit: true }, { source: 'b', target: 'a' })));
      placeStages();

      expect(path().getAttribute('d')).toMatch(/^M 168 120 .* L 808 123$/);
    });

    it("takes a re-entry connected to the stages' bottom handles as xyflow gives it", () => {
      render(
        tree(
          edgeProps(
            { reEntry: true },
            {
              sourceHandleId: 'bottom',
              targetHandleId: 'bottom',
              sourceX: 168,
              sourceY: 132,
              sourcePosition: Position.Bottom,
              targetX: 808,
              targetY: 132,
              targetPosition: Position.Bottom,
            }
          )
        )
      );

      // From the notches, as on the side handles, and below both before turning back.
      expect(path().getAttribute('d')).toBe(
        'M 168 124 L 168 148 Q 168 164 184 164 L 792 164 Q 808 164 808 148 L 808 127'
      );
    });
  });

  describe('colors', () => {
    it("rests in Flow's edge color, or the host stroke", () => {
      const { unmount } = render(tree(edgeProps()));
      expect(path().style.stroke).toBe(EDGE_COLORS.default);
      unmount();

      render(tree({ ...edgeProps(), stroke: 'red' } as never));
      expect(path().style.stroke).toBe('red');
    });

    it('shows an execution status over a validation one, and a modification over both', () => {
      const { rerender } = render(
        tree(edgeProps({ validationStatus: ValidationErrorSeverity.ERROR }))
      );
      expect(path().style.stroke).toBe('var(--canvas-error-icon)');

      rerender(
        tree(
          edgeProps({
            validationStatus: ValidationErrorSeverity.ERROR,
            executionStatus: ElementStatusValues.Completed,
          })
        )
      );
      expect(path().style.stroke).toBe('var(--canvas-success-icon)');

      rerender(
        tree(edgeProps({ executionStatus: ElementStatusValues.Completed, modification: 'add' }))
      );
      expect(path().style.stroke).toBe(EDGE_COLORS.diffAdded);
    });

    it("draws a selected edge in Flow's selected color and width, over a status", () => {
      render(tree(edgeProps({ executionStatus: ElementStatusValues.Failed }, { selected: true })));

      expect(path().style.stroke).toBe(EDGE_COLORS.selected);
      expect(path()).toHaveAttribute('stroke-width', String(EDGE_CONSTANTS.SELECTED_STROKE_WIDTH));
    });

    it("keeps a host's stroke width over a stylesheet's, widening it while selected", () => {
      const { rerender } = render(tree(edgeProps({}, { strokeWidth: 3 } as Partial<EdgeProps>)));
      expect(path().style.strokeWidth).toBe('3');

      rerender(tree(edgeProps({}, { strokeWidth: 3, selected: true } as Partial<EdgeProps>)));
      expect(Number(path().style.strokeWidth)).toBeGreaterThan(3);
    });

    it("leaves the width to the stylesheet without a host's, as Flow's edges do", () => {
      render(tree(edgeProps()));

      expect(path().style.strokeWidth).toBe('');
    });

    it('runs a dot along its path only while in progress', () => {
      const { rerender } = render(
        tree(edgeProps({ executionStatus: ElementStatusValues.Completed }))
      );
      expect(document.querySelector('circle animateMotion')).toBeNull();

      rerender(tree(edgeProps({ executionStatus: ElementStatusValues.InProgress })));
      expect(document.querySelector('circle animateMotion')).not.toBeNull();
    });

    it("fades the running dot by the style's opacity, with the path", () => {
      render(
        tree(
          edgeProps({ executionStatus: ElementStatusValues.InProgress }, { style: { opacity: 0 } })
        )
      );

      expect(document.querySelector('circle')?.closest('g[opacity]')).toHaveAttribute(
        'opacity',
        '0'
      );
    });
  });

  describe('states', () => {
    it('draws a preview dashed and primary, with no toolbar or label editing', () => {
      const renameEdge = vi.fn();
      render(
        tree(edgeProps({ preview: true, label: 'Next' }, { selected: true }), {
          actions: { ...hostActions, renameEdge },
        })
      );

      expect(path().style.stroke).toBe(EDGE_COLORS.selected);
      expect(path().style.strokeDasharray).not.toBe('');
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();
      expect(label()).toHaveClass('pointer-events-none');

      fireEvent.doubleClick(label()!);
      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('draws nothing while hidden', () => {
      render(tree(edgeProps({ hidden: true, label: 'Next' })));

      expect(path()).toBeNull();
      expect(label()).toBeNull();
    });

    it('fades a dimmed edge and takes it off the pointer, with no toolbar', () => {
      render(tree(edgeProps({ dimmed: true }, { selected: true }), { actions: hostActions }));

      expect(path().closest('g[data-dimmed]')).not.toBeNull();
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();
    });
  });

  describe('toolbar', () => {
    it("shows the host's actions as BPMN's bar while the edge is the only one selected", () => {
      render(tree(edgeProps({}, { selected: true }), { actions: hostActions }));

      const toolbar = screen.getByTestId('edge-toolbar');
      expect(toolbar).toHaveAttribute('data-variant', 'bar');
      fireEvent.click(screen.getByText('Delete'));
      expect(deleteEdge).toHaveBeenCalledWith('edge');
    });

    it('disables its actions between two locked stages, but those allowed when locked', () => {
      render(
        tree(edgeProps({}, { selected: true }), {
          actions: {
            edgeToolbar: () => [
              { id: 'delete', icon: 'trash', label: 'Delete', onAction: deleteEdge },
              { id: 'copy', icon: 'copy', label: 'Copy', allowWhenLocked: true, onAction: vi.fn() },
            ],
          },
          locked: new Set(['a', 'b']),
        })
      );

      expect(screen.getByText('Delete')).toHaveAttribute('data-disabled', 'true');
      expect(screen.getByText('Copy')).not.toHaveAttribute('data-disabled');
    });

    it('fixes it above the middle of a horizontal run, bridged to the path for the pointer', () => {
      render(tree(edgeProps({}, { selected: true }), { actions: hostActions }));

      const toolbar = screen.getByTestId('edge-toolbar');
      expect(toolbar).toHaveAttribute('data-layout', 'row');
      expect(toolbar).toHaveAttribute('data-bridge', 'bottom');
      // 30px above the path, which runs level at y=32 between the stages.
      expect(toolbar).toHaveAttribute('data-y', '2');
    });

    it('stands it beside a vertical run, in a column', () => {
      render(
        tree(
          edgeProps(
            {},
            {
              selected: true,
              sourceX: 168,
              sourceY: 132,
              sourcePosition: Position.Bottom,
              targetX: 168,
              targetY: 400,
              targetPosition: Position.Top,
            }
          ),
          { actions: hostActions }
        )
      );

      const toolbar = screen.getByTestId('edge-toolbar');
      expect(toolbar).toHaveAttribute('data-layout', 'column');
      expect(toolbar).toHaveAttribute('data-bridge', 'left');
    });

    it('shows it on hover too, in any canvas mode', () => {
      render(tree(edgeProps(), { actions: hostActions, mode: 'view' }));
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();

      fireEvent.mouseEnter(path().closest('g')!);
      expect(screen.getByTestId('edge-toolbar')).toBeInTheDocument();
    });

    it('shows none in a multi-selection, or without a host', () => {
      const { unmount } = render(tree(edgeProps({}, { selected: true })));
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();
      unmount();

      render(tree(edgeProps({}, { selected: true }), { actions: hostActions }));
      act(() =>
        store.setState({
          edges: [
            { id: 'edge', selected: true },
            { id: 'other', selected: true },
          ] as never,
        })
      );
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();
    });
  });

  it("fades the path, its selection outline and the arrow by the style's opacity", () => {
    render(tree(edgeProps({}, { selected: true, style: { opacity: 0 } })));

    const faded = path().closest('g[opacity]');
    expect(faded).toHaveAttribute('opacity', '0');
    expect(faded).toContainElement(document.querySelector<SVGElement>('.react-flow__edge-outline'));
    expect(faded).toContainElement(arrow());
  });

  describe('label', () => {
    const offset = () => label()?.style.getPropertyValue('--edge-label-offset');

    it("draws BPMN's muted text on the path at rest, moved below it while selected", () => {
      const { rerender } = render(tree(edgeProps({ label: 'Approved' })));
      expect(offset()).toBe('0px 0px');
      expect(label()?.style.color).toBe('');

      rerender(tree(edgeProps({ label: 'Approved' }, { selected: true })));
      // 10px below the path to the label's near edge, which jsdom measures as 0px tall.
      expect(offset()).toBe('0px 10px');
    });

    it('takes the modification color, as a BPMN flow label does', () => {
      render(tree(edgeProps({ label: 'Approved', modification: 'add' })));

      expect(label()?.style.color).not.toBe('');
    });

    it('leaves a stored label position where the host put it, selected or not', () => {
      render(
        tree(edgeProps({ label: 'Approved', labelPosition: { x: 400, y: 80 } }, { selected: true }))
      );

      expect(offset()).toBe('0px 0px');
      expect(label()?.style.transform).toContain('translate(400px, 80px)');
    });

    it('drags a selected label when the host stores the move, held near the path', () => {
      const moveEdgeLabel = vi.fn();
      render(
        tree(edgeProps({ label: 'Approved' }, { selected: true }), {
          actions: { moveEdgeLabel },
        })
      );

      fireEvent.pointerDown(label()!, { button: 0, clientX: 0, clientY: 0 });
      fireEvent.pointerMove(label()!, { clientX: 0, clientY: 200 });
      fireEvent.pointerUp(label()!, { clientX: 0, clientY: 200 });

      expect(moveEdgeLabel).toHaveBeenCalledTimes(1);
      const [edgeId, position] = moveEdgeLabel.mock.calls[0]!;
      expect(edgeId).toBe('edge');
      // Held within 40px of the path, which runs level at y=32.
      expect(position.y).toBeLessThanOrEqual(72);
    });

    it('takes no drag without a host to store it', () => {
      render(tree(edgeProps({ label: 'Approved' }, { selected: true })));

      expect(label()?.className).not.toContain('cursor-grab');
    });

    it("shows the data label over the edge's own label prop", () => {
      render(tree(edgeProps({ label: 'From data' }, { label: 'From prop' })));

      expect(label()).toHaveTextContent('From data');
    });

    it('keeps the label prop for a host that passes one', () => {
      render(tree(edgeProps({}, { label: 'From prop' })));

      expect(label()).toHaveTextContent('From prop');
    });

    it("draws no label prop that isn't text", () => {
      render(tree(edgeProps({}, { label: <strong>Escalated</strong> })));

      expect(label()).toBeNull();
    });

    it('takes no renaming between two locked stages', () => {
      render(
        tree(edgeProps({ label: 'Approved' }, { selected: true }), {
          actions: { renameEdge: vi.fn() },
          locked: new Set(['a', 'b']),
        })
      );

      fireEvent.doubleClick(label()!);

      expect(screen.queryByLabelText('Edit label')).toBeNull();
    });

    it('renames inline on double-click, starting from a placeholder when there is none', () => {
      const renameEdge = vi.fn();
      render(tree(edgeProps({}, { selected: true }), { actions: { renameEdge } }));

      fireEvent.doubleClick(screen.getByText('Add label'));
      fireEvent.change(screen.getByLabelText('Edit label'), { target: { value: 'Approved' } });
      fireEvent.keyDown(screen.getByLabelText('Edit label'), { key: 'Enter' });

      expect(renameEdge).toHaveBeenCalledWith('edge', 'Approved');
    });

    it('takes no edits outside design mode, or without renameEdge', () => {
      const { unmount } = render(
        tree(edgeProps({}, { selected: true }), { actions: { renameEdge: vi.fn() }, mode: 'view' })
      );
      expect(screen.queryByText('Add label')).toBeNull();
      unmount();

      render(tree(edgeProps({ label: 'Approved' }, { selected: true })));
      fireEvent.doubleClick(label()!);
      expect(screen.queryByLabelText('Edit label')).toBeNull();
    });
  });
});
