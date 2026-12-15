import { Position, ReactFlowProvider } from '@uipath/apollo-react/canvas/xyflow/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, render } from '../../../../utils/testing';
import type { Waypoint } from '../types';
import { useEdgeGeometry } from './useEdgeGeometry';
import {
  type UseWaypointEditorArgs,
  useWaypointEditor,
  type WaypointEditor,
} from './useWaypointEditor';

vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

// A step from (0, 0) to (200, 40), its corners at x = 100.
const BENDS: Waypoint[] = [
  { id: 'w1', x: 100, y: 0 },
  { id: 'w2', x: 100, y: 40 },
];

let editor: WaypointEditor;
type Props = Pick<UseWaypointEditorArgs, 'onChange' | 'onCommit'> & { enabled?: boolean };
// Controlled, as a host is: each write comes back as the edge's waypoints.
function Edge({ onChange, onCommit, enabled = true }: Props) {
  const [waypoints, setWaypoints] = useState(BENDS);
  const geometry = useEdgeGeometry({
    routing: 'waypoint',
    edgeId: 'edge',
    sourceNodeId: 'a',
    targetNodeId: 'b',
    sourceHandleId: null,
    targetHandleId: null,
    sourceX: 0,
    sourceY: 0,
    sourcePosition: Position.Right,
    targetX: 200,
    targetY: 40,
    targetPosition: Position.Left,
    waypoints,
  });
  editor = useWaypointEditor({
    edgeId: 'edge',
    waypoints,
    pathPoints: geometry.pathPoints,
    enabled,
    onChange: (next) => {
      setWaypoints(next);
      onChange?.(next);
    },
    onCommit: onCommit
      ? (next, change) => {
          setWaypoints(next);
          onCommit(next, change);
        }
      : undefined,
    buildPath: geometry.buildPath,
  });
  return null;
}

const tree = (props: Props) => (
  <ReactFlowProvider>
    <Edge {...props} />
  </ReactFlowProvider>
);

const press = (x: number, y: number) =>
  act(() =>
    editor.waypointHandlers.onMouseDown(0, {
      clientX: x,
      clientY: y,
      stopPropagation: () => {},
      preventDefault: () => {},
    } as React.MouseEvent)
  );
const move = (x: number, y: number) =>
  act(async () => {
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: y }));
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
const release = () => act(() => window.dispatchEvent(new MouseEvent('mouseup')));

describe('useWaypointEditor', () => {
  it('writes a drag ending on its last frame once, through onChange alone', async () => {
    const onChange = vi.fn();
    render(tree({ onChange }));

    press(100, 0);
    await move(60, 0);
    release();

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('commits the end of a drag that ends on its last frame', async () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(tree({ onChange, onCommit }));

    press(100, 0);
    await move(60, 0);
    release();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0]![1]).toBe('drag');
  });

  it('commits a drag cut short by the editor turning off, and does not resume it', async () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const { rerender } = render(tree({ onChange, onCommit }));

    press(100, 0);
    await move(60, 0);
    rerender(tree({ onChange, onCommit, enabled: false }));
    expect(onCommit).toHaveBeenCalledTimes(1);

    rerender(tree({ onChange, onCommit }));
    await move(20, 0);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('tidies a drag cut short as it does one released', async () => {
    const onCommit = vi.fn();
    const { rerender } = render(tree({ onCommit }));

    // Straightens the step, so its second bend is redundant.
    press(100, 0);
    await move(200, 0);
    rerender(tree({ onCommit, enabled: false }));

    expect(onCommit.mock.calls[0]![0]).toEqual([{ id: 'w1', x: 208, y: 0 }]);
  });

  it('tidies a drag cut short through onChange when there is no commit', async () => {
    const onChange = vi.fn();
    const { rerender } = render(tree({ onChange }));

    press(100, 0);
    await move(200, 0);
    rerender(tree({ onChange, enabled: false }));

    expect(onChange.mock.lastCall![0]).toEqual([{ id: 'w1', x: 208, y: 0 }]);
  });

  it('ends a drag cut short on the pointer, though no frame ran for it', () => {
    const onCommit = vi.fn();
    const { rerender } = render(tree({ onCommit }));

    press(100, 0);
    act(() => window.dispatchEvent(new MouseEvent('mousemove', { clientX: 60, clientY: 0 })));
    rerender(tree({ onCommit, enabled: false }));

    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0]![0]).not.toEqual(BENDS);
  });

  it('commits a removed waypoint as an edit, not through onChange', () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(tree({ onChange, onCommit }));

    act(() => editor.waypointHandlers.onDoubleClick(0));

    expect(onChange).not.toHaveBeenCalled();
    expect(onCommit.mock.calls.map((call) => call[1])).toEqual(['edit']);
  });
});
