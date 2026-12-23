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

// It measures the path, which jsdom cannot: an enabled toolbar gets a fixed spot once the pointer
// has moved over the path, or straight away when it starts at the middle.
const pointer = vi.hoisted(() => ({ onPath: false }));
vi.mock('../Toolbar/EdgeToolbar/useEdgeToolbarPositioning', () => ({
  useEdgeToolbarPositioning: ({
    isEnabled,
    startAtMidpoint,
  }: {
    isEnabled: boolean;
    startAtMidpoint?: boolean;
  }) => ({
    positionData:
      isEnabled && (pointer.onPath || startAtMidpoint)
        ? { offsetPosition: { x: 0, y: 0 }, pathPosition: { x: 0, y: 0 } }
        : null,
  }),
}));

vi.mock('../Toolbar/EdgeToolbar', () => ({
  EdgeToolbar: ({
    edgeId,
    config,
    variant,
  }: {
    edgeId: string;
    variant?: string;
    config: { actions: { id: string; label: string; onAction: (edgeId: string) => void }[] };
  }) => (
    <g data-testid="edge-toolbar" data-variant={variant ?? 'inline'}>
      {config.actions.map((action) => (
        <text key={action.id} onClick={() => action.onAction(edgeId)}>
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
  { actions = {}, mode = 'design' }: { actions?: CaseActions; mode?: 'design' | 'view' } = {}
) => (
  <ReactFlowProvider>
    <StoreProbe />
    <BaseCanvasModeProvider mode={mode}>
      <CaseActionsProvider value={actions}>
        <svg>
          <StageEdge {...props} />
        </svg>
      </CaseActionsProvider>
    </BaseCanvasModeProvider>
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
    it("ends at the outer edge of each handle's notch, with Flow's arrow", () => {
      render(tree(edgeProps()));

      // The anchors sit 12px off the border; the notches reach 4px past it.
      expect(path().getAttribute('d')).toBe('M 340 32 L 636 32');
      expect(arrow().getAttribute('points')).toMatch(/^628,32 /);
      expect(arrow().style.transform).toBe('translate(8px, 0px)');
    });

    it('runs a re-entry dashed below both stages, from bottom to bottom', () => {
      render(tree(edgeProps({ reEntry: true }, { source: 'b', target: 'a' })));
      placeStages();

      expect(path().getAttribute('d')).toBe(
        'M 808 120 L 808 144 Q 808 160 792 160 L 184 160 Q 168 160 168 144 L 168 120'
      );
      expect(path().style.strokeDasharray).not.toBe('');
      // The arrow points up into the stage's bottom border.
      expect(arrow().getAttribute('points')).toMatch(/^168,128 /);
      expect(arrow().style.transform).toBe('translate(0px, -8px)');
    });

    it('draws a re-entry being run back from its target to its source', () => {
      render(tree(edgeProps({ reEntry: true, reExit: true }, { source: 'b', target: 'a' })));
      placeStages();

      expect(path().getAttribute('d')).toMatch(/^M 168 120 .* L 808 120$/);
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
        'M 168 124 L 168 148 Q 168 164 184 164 L 792 164 Q 808 164 808 148 L 808 124'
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

    it('runs a dot along its path only while in progress', () => {
      const { rerender } = render(
        tree(edgeProps({ executionStatus: ElementStatusValues.Completed }))
      );
      expect(document.querySelector('circle animateMotion')).toBeNull();

      rerender(tree(edgeProps({ executionStatus: ElementStatusValues.InProgress })));
      expect(document.querySelector('circle animateMotion')).not.toBeNull();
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
    it("shows the host's actions inline while the edge is the only one selected", () => {
      // Selected with no pointer on the path, say from the keyboard: it starts at the middle.
      pointer.onPath = false;
      render(tree(edgeProps({}, { selected: true }), { actions: hostActions }));

      expect(screen.getByTestId('edge-toolbar')).toHaveAttribute('data-variant', 'inline');
      fireEvent.click(screen.getByText('Delete'));
      expect(deleteEdge).toHaveBeenCalledWith('edge');
    });

    it('shows it on hover too, in any canvas mode', () => {
      render(tree(edgeProps(), { actions: hostActions, mode: 'view' }));
      expect(screen.queryByTestId('edge-toolbar')).toBeNull();

      pointer.onPath = true;
      fireEvent.mouseEnter(path().closest('g')!);
      expect(screen.getByTestId('edge-toolbar')).toBeInTheDocument();
      pointer.onPath = false;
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

  it("fades the path and arrow by the style's opacity, as Flow's edges do", () => {
    render(tree(edgeProps({}, { style: { opacity: 0.4 } })));

    expect(path().style.opacity).toBe('0.4');
    expect(arrow().style.opacity).toBe('0.4');
  });

  describe('label', () => {
    it("shows the data label over the edge's own label prop", () => {
      render(tree(edgeProps({ label: 'From data' }, { label: 'From prop' })));

      expect(label()).toHaveTextContent('From data');
    });

    it('keeps the label prop for a host that passes one', () => {
      render(tree(edgeProps({}, { label: 'From prop' })));

      expect(label()).toHaveTextContent('From prop');
    });

    it("draws a host's own label content as given, with no renaming", () => {
      const renameEdge = vi.fn();
      render(
        tree(edgeProps({}, { selected: true, label: <strong>Escalated</strong> }), {
          actions: { renameEdge },
        })
      );

      expect(label()?.querySelector('strong')).toHaveTextContent('Escalated');
      expect(screen.queryByText('Add label')).toBeNull();
      fireEvent.doubleClick(label()!);
      expect(screen.queryByLabelText('Edit label')).toBeNull();
    });

    it('draws a label of 0 read-only, as other host content', () => {
      render(
        tree(edgeProps({}, { selected: true, label: 0 }), { actions: { renameEdge: vi.fn() } })
      );

      expect(label()).toHaveTextContent('0');
      expect(label()).not.toHaveAttribute('data-placeholder');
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
