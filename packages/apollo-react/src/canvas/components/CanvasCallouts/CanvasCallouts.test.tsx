import { createEvent } from '@testing-library/react';
import {
  type Edge,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useStoreApi,
  ViewportPortal,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { axe } from 'jest-axe';
import { type ReactNode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '../../utils/testing';
import { CanvasCallouts } from './CanvasCallouts';
import type { CanvasCallout, CanvasCalloutsProps } from './CanvasCallouts.types';

// Real React Flow (the shared setup mocks it): the callouts read its store and nest a second one.
vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => importOriginal());

function TestNode({ data }: NodeProps) {
  return <span>{String(data.label)}</span>;
}
const nodeTypes = { test: TestNode };

const node = (id: string, x: number, label = id): Node => ({
  id,
  type: 'test',
  position: { x, y: 200 },
  data: { label },
  measured: { width: 100, height: 60 },
  handles: [],
});
const NODES = [node('a', 0), node('b', 200), node('far', 6000)];
const CALLOUT: CanvasCallout = { id: 'one', nodeIds: ['a', 'b'] };

let store: ReturnType<typeof useStoreApi>;
function StoreProbe() {
  store = useStoreApi();
  return null;
}

interface CanvasProps extends Partial<CanvasCalloutsProps> {
  /** The callouts open at first, for a test that lets the user change them. */
  open?: CanvasCallout[];
  nodes?: Node[];
  edges?: Edge[];
  children?: ReactNode;
}

/** A plain React Flow, as a host without `BaseCanvas` has it. */
function Canvas({ open = [], nodes = NODES, edges = [], children, ...props }: CanvasProps) {
  const [callouts, setCallouts] = useState(open);
  return (
    <ReactFlowProvider>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        width={1600}
        height={900}
        defaultViewport={{ x: 100, y: 100, zoom: 0.4 }}
        minZoom={0.1}
        maxZoom={4}
      >
        <StoreProbe />
        <CanvasCallouts
          nodeTypes={nodeTypes}
          callouts={callouts}
          onCalloutsChange={setCallouts}
          {...props}
        />
        {children}
      </ReactFlow>
    </ReactFlowProvider>
  );
}

const setTransform = (x: number, y: number, zoom: number) =>
  act(() => store.setState({ transform: [x, y, zoom] }));
const card = (number = 1) => screen.getByRole('region', { name: `Callout ${number}` });
const cardPosition = () =>
  card()
    .style.transform.match(/-?[\d.]+/g)!
    .map(Number);
const queryCard = (number = 1) => screen.queryByRole('region', { name: `Callout ${number}` });
const power = (number = 1) => Number.parseFloat(within(card(number)).getByText(/x$/).textContent!);
const part = (name: 'header' | 'content', number = 1) =>
  within(card(number)).getByTestId(new RegExp(`${name}$`));
/** Returns false when the default action was prevented. happy-dom's wheel events have no pointer position. */
const wheel = (target: Element, deltaY: number) => {
  const event = createEvent.wheel(target, { deltaY });
  return fireEvent(target, Object.assign(event, { clientX: 40, clientY: 30 }));
};
/** What the nested React Flow of the card draws its content at. */
const contentTransform = (number = 1) =>
  card(number).querySelector<HTMLElement>('.react-flow__viewport')!.style.transform;

beforeEach(() => {
  // happy-dom lays nothing out, so React Flow would set the size of the canvas to its fallback.
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1600);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(900);
  Element.prototype.setPointerCapture = vi.fn();
});
afterEach(() => vi.restoreAllMocks());

describe('CanvasCallouts', () => {
  it('draws only the chosen nodes', () => {
    render(<Canvas nodes={[...NODES, node('next', 400)]} open={[CALLOUT]} />);
    const drawn = [...card().querySelectorAll<HTMLElement>('.react-flow__node')];
    expect(drawn.map(({ dataset }) => dataset.id)).toEqual(['a', 'b']);
  });

  it('draws nothing for a source without nodes', () => {
    render(<Canvas open={[{ id: 'one', nodeIds: ['missing'] }]} />);
    expect(queryCard()).not.toBeInTheDocument();
  });

  it('shows the live data of the canvas', () => {
    const { rerender } = render(<Canvas callouts={[CALLOUT]} />);
    rerender(<Canvas callouts={[CALLOUT]} nodes={[node('a', 0, 'Renamed'), NODES[1]!]} />);
    expect(within(card()).getByText('Renamed')).toBeInTheDocument();
  });

  it('follows the zoom of the canvas, hides when the diagram is large, and comes back', () => {
    render(<Canvas open={[CALLOUT]} />);
    expect(power()).toBe(2.5);

    setTransform(100, 100, 1.3);
    expect(queryCard()).not.toBeInTheDocument();

    setTransform(100, 100, 0.4);
    expect(power()).toBe(2.5);
  });

  it('keeps the text readable on a very small diagram', () => {
    render(<Canvas open={[CALLOUT]} />);
    setTransform(100, 100, 0.1);
    expect(power()).toBe(8);
  });

  it('keeps its place on the screen while the canvas pans', () => {
    render(<Canvas open={[CALLOUT]} />);
    const before = card().style.transform;
    setTransform(130, 90, 0.4);
    expect(card().style.transform).toBe(before);
  });

  it('zooms and pans only its own content', () => {
    render(<Canvas open={[CALLOUT, { id: 'two', nodeIds: ['far'] }]} />);
    const canvas = store.getState().transform;
    const other = contentTransform(2);
    const start = contentTransform();

    wheel(part('content'), -200);
    expect(power()).toBeGreaterThan(2.5);
    const zoomed = contentTransform();
    expect(zoomed).not.toBe(start);

    fireEvent.pointerDown(part('content'), { button: 0, clientX: 50, clientY: 50 });
    fireEvent.pointerMove(part('content'), { clientX: 30, clientY: 50 });
    fireEvent.pointerUp(part('content'));
    expect(contentTransform()).not.toBe(zoomed);

    // A move after the drag does nothing.
    const panned = contentTransform();
    fireEvent.pointerMove(part('content'), { clientX: 0, clientY: 0 });
    expect(contentTransform()).toBe(panned);

    // All the way out is back to the source.
    wheel(part('content'), 5000);
    expect(contentTransform()).toBe(start);

    expect(store.getState().transform).toBe(canvas);
    expect(contentTransform(2)).toBe(other);
  });

  it('stays open longer when the user zoomed its content', () => {
    render(<Canvas open={[CALLOUT]} />);
    wheel(part('content'), -400);
    setTransform(100, 100, 1.3);
    expect(card()).toBeInTheDocument();
  });

  it('keeps the wheel from the page and the canvas', () => {
    render(<Canvas open={[CALLOUT]} />);
    expect(wheel(part('content'), -10)).toBe(false);
  });

  it('moves with its header', () => {
    render(<Canvas open={[CALLOUT]} />);
    const [x, y] = cardPosition();

    fireEvent.pointerDown(part('header'), { button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(part('header'), { clientX: 40, clientY: 20 });
    fireEvent.pointerMove(part('header'), { clientX: 70, clientY: 50 });
    fireEvent.pointerUp(part('header'));

    expect(cardPosition()).toEqual([x! + 60, y! + 40]);
  });

  it('opens at the position that the host gives', () => {
    render(<Canvas callouts={[{ ...CALLOUT, position: { x: 800, y: 450 } }]} />);
    const { width, height } = card().style;
    const left = 800 - Number.parseFloat(width) / 2;
    const top = 450 - Number.parseFloat(height) / 2;
    expect(card().style.transform).toBe(`translate(${left}px, ${top}px)`);
  });

  it('closes', () => {
    render(<Canvas open={[CALLOUT]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close callout 1' }));
    expect(queryCard()).not.toBeInTheDocument();
  });

  it('looks for a better place after the canvas stops moving', async () => {
    render(<Canvas open={[CALLOUT]} />);
    const before = card().style.transform;
    // The source moves to where the card is.
    const [x, y] = cardPosition();
    setTransform(x!, y! - 80, 0.4);
    expect(card().style.transform).toBe(before);
    await waitFor(() => expect(card().style.transform).not.toBe(before));
  });

  it.each([
    'placed by itself',
    'moved by the user',
  ])('grows back after a zoom when it opened smaller to fit: a card %s', async (kind) => {
    // Two large nodes with a gap between them that only a smaller card fits into.
    const wall = (id: string, x: number): Node => ({
      ...node(id, x),
      position: { x, y: -250 },
      measured: { width: 1500, height: 2300 },
    });
    render(<Canvas nodes={[...NODES, wall('left', -250), wall('right', 1975)]} open={[CALLOUT]} />);
    expect(power()).toBe(1.7);
    if (kind === 'moved by the user') {
      fireEvent.pointerDown(part('header'), { button: 0, clientX: 10, clientY: 10 });
      fireEvent.pointerMove(part('header'), { clientX: 10, clientY: 30 });
      fireEvent.pointerUp(part('header'));
    }

    // The gap stays under the card, so the card keeps its place.
    setTransform(-650, 100, 1);
    await waitFor(() => expect(power()).toBe(1.4));
  });

  it('draws the overlay of the host inside the callout', () => {
    render(
      <Canvas
        open={[CALLOUT]}
        renderOverlay={() => (
          <ViewportPortal>
            <span>badge</span>
          </ViewportPortal>
        )}
      />
    );
    expect(within(card()).getByText('badge')).toBeInTheDocument();
  });

  it('keeps its content out of reach of the pointer and the keyboard', () => {
    render(<Canvas open={[CALLOUT]} />);
    expect(within(card()).getByText('a').closest('[inert]')).not.toBeNull();
    expect(within(card()).getByRole('button', { name: /Close/ }).closest('[inert]')).toBeNull();
  });

  it('repeats no element id', () => {
    render(
      <Canvas
        edges={[{ id: 'a-b', source: 'a', target: 'b' }]}
        open={[CALLOUT, { id: 'two', nodeIds: ['a'] }]}
      />
    );
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
    expect(ids).toEqual([...new Set(ids)]);
  });

  it('draws the edges at the handles that the canvas measured, without the measuring error', () => {
    const handle = (type: 'source' | 'target', x: number) => ({
      type,
      position: type === 'source' ? Position.Right : Position.Left,
      x,
      y: 30.00004,
      width: 0,
      height: 0,
    });
    const nodes = [
      { ...NODES[0]!, handles: [handle('source', 99.99996)] },
      { ...NODES[1]!, handles: [handle('target', 0)] },
    ];
    const edges = [{ id: 'a-b', source: 'a', target: 'b', type: 'straight' }];
    render(<Canvas nodes={nodes} edges={edges} open={[CALLOUT]} />);
    expect(card().querySelector('.react-flow__edge-path')).toHaveAttribute(
      'd',
      'M 100,230L 200,230'
    );
  });

  it('has no accessibility violations', async () => {
    render(<Canvas open={[CALLOUT]} />);
    expect(await axe(card())).toHaveNoViolations();
  });

  it('keeps the place of its cards when the host builds the same list again', () => {
    const list = (): CanvasCallout[] => [{ id: 'one', nodeIds: ['a', 'b'] }];
    const { rerender } = render(<Canvas callouts={list()} />);
    const before = cardPosition();
    rerender(<Canvas callouts={list()} />);
    expect(cardPosition()).toEqual(before);
  });
});
