import { act, render, screen } from '@testing-library/react';
import { Position } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it } from 'vitest';
import { EMPTY_WAYPOINTS } from './constants';
import { EdgeCrossingsProvider } from './crossings';
import { EdgeCopyProvider } from './EdgeCopyContext';
import { useEdgeGeometry } from './hooks';
import { EdgePath } from './primitives';

const EDGES = {
  horizontal: {
    sourceX: 0,
    sourceY: 50,
    sourcePosition: Position.Right,
    targetX: 200,
    targetY: 50,
    targetPosition: Position.Left,
  },
  vertical: {
    sourceX: 100,
    sourceY: -100,
    sourcePosition: Position.Bottom,
    targetX: 100,
    targetY: 200,
    targetPosition: Position.Top,
  },
} as const;

function TestEdge({ id }: { id: keyof typeof EDGES }) {
  const { edgePath } = useEdgeGeometry({
    routing: 'waypoint',
    edgeId: id,
    sourceNodeId: `${id}-source`,
    targetNodeId: `${id}-target`,
    waypoints: EMPTY_WAYPOINTS,
    enableSegments: false,
    enableLineJumps: true,
    ...EDGES[id],
  });
  return <EdgePath id={id} d={edgePath} color="red" />;
}

function Edges({ testId }: { testId: string }) {
  return (
    <svg data-testid={testId}>
      <TestEdge id="horizontal" />
      <TestEdge id="vertical" />
    </svg>
  );
}

function Canvas({ copy }: { copy: boolean }) {
  return (
    <EdgeCrossingsProvider>
      <Edges testId="canvas" />
      {copy && (
        <EdgeCopyProvider idPrefix="copy-1">
          <Edges testId="copy" />
        </EdgeCopyProvider>
      )}
    </EdgeCrossingsProvider>
  );
}

const pathsIn = (testId: string) =>
  [...screen.getByTestId(testId).querySelectorAll('.react-flow__edge-path')].map((path) => ({
    id: path.id,
    jumps: (path.getAttribute('d') ?? '').includes('A '),
  }));

// The crossings store publishes in a microtask.
const settle = () => act(async () => {});

describe('EdgeCopyProvider', () => {
  it('draws the line jumps in the copy as in the canvas', async () => {
    render(<Canvas copy />);
    await settle();

    expect(pathsIn('copy').map((path) => path.jumps)).toEqual([true, false]);
    expect(pathsIn('canvas').map((path) => path.jumps)).toEqual([true, false]);
  });

  it('keeps the line jumps of the canvas when the copy unmounts', async () => {
    const { rerender } = render(<Canvas copy />);
    await settle();

    rerender(<Canvas copy={false} />);
    await settle();

    expect(pathsIn('canvas').map((path) => path.jumps)).toEqual([true, false]);
  });

  it('gives the copy its own element ids', async () => {
    render(<Canvas copy />);
    await settle();

    expect(pathsIn('canvas').map((path) => path.id)).toEqual(['horizontal', 'vertical']);
    expect(pathsIn('copy').map((path) => path.id)).toEqual([
      'copy-1-horizontal',
      'copy-1-vertical',
    ]);
  });
});
