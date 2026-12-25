import { render } from '@testing-library/react';
import { Position, ReactFlowProvider } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';

// The global canvas test setup stubs React Flow out; these edges need the real store.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

import { BaseCanvasModeProvider } from '../BaseCanvas/BaseCanvasModeProvider';
import { CanvasEdge } from './CanvasEdge';
import type { CanvasEdgeData, CanvasEdgeProps } from './shared/types';

/**
 * Flow's edges, drawn through the real CanvasEdge pipeline (no mocks), pinned to the exact path and
 * arrow they drew before border attachment existed. Border attachment only changes an edge whose
 * data carries `routedEndpoints`; none of these do, so every drawing must stay byte for byte the
 * same. The snapshot was recorded on `main` before the change.
 */

type Case = {
  name: string;
  props: Partial<CanvasEdgeProps> & { data?: CanvasEdgeData };
};

const right = { sourcePosition: Position.Right, targetPosition: Position.Left };
const down = { sourcePosition: Position.Bottom, targetPosition: Position.Top };

const CASES: Case[] = [
  {
    name: 'straight, left to right',
    props: { ...right, sourceX: 0, sourceY: 0, targetX: 200, targetY: 0 },
  },
  {
    name: 'stepped, left to right',
    props: { ...right, sourceX: 0, sourceY: 0, targetX: 240, targetY: 96 },
  },
  {
    name: 'stepped, target behind the source',
    props: { ...right, sourceX: 240, sourceY: 0, targetX: 0, targetY: 160 },
  },
  {
    name: 'top to bottom',
    props: { ...down, sourceX: 0, sourceY: 0, targetX: 64, targetY: 192 },
  },
  {
    name: 'manual waypoints',
    props: {
      ...right,
      sourceX: 0,
      sourceY: 0,
      targetX: 320,
      targetY: 128,
      data: {
        waypoints: [
          { id: 'w1', x: 96, y: 0 },
          { id: 'w2', x: 96, y: 128 },
        ],
      },
    },
  },
  {
    name: 'routed waypoints (router output)',
    props: {
      ...right,
      sourceX: 0,
      sourceY: 0,
      targetX: 320,
      targetY: 128,
      data: {
        routing: 'waypoint',
        routedWaypoints: [
          { id: 'r1', x: 16, y: 0 },
          { id: 'r2', x: 16, y: 128 },
        ],
      },
    },
  },
  {
    name: 'dashed, no arrow, with a label',
    props: {
      ...right,
      sourceX: 0,
      sourceY: 0,
      targetX: 240,
      targetY: 64,
      data: { strokeStyle: 'dashed', hideArrowHead: true, label: 'Yes' },
    },
  },
  {
    name: 'handle routing',
    props: {
      ...right,
      sourceX: 0,
      sourceY: 0,
      targetX: 240,
      targetY: 96,
      data: { routing: 'handle' },
    },
  },
];

function draw({ props }: Case) {
  const { container } = render(
    <ReactFlowProvider>
      <BaseCanvasModeProvider mode="design">
        <svg>
          <title>edge</title>
          <CanvasEdge
            {...({
              id: 'e1',
              source: 'a',
              target: 'b',
              selected: false,
              ...props,
            } as CanvasEdgeProps)}
          />
        </svg>
      </BaseCanvasModeProvider>
    </ReactFlowProvider>
  );
  return {
    paths: Array.from(container.querySelectorAll('path')).map((p) => p.getAttribute('d')),
    arrows: Array.from(container.querySelectorAll('polygon')).map((p) => ({
      points: p.getAttribute('points'),
      transform: (p as SVGPolygonElement).style.transform,
    })),
  };
}

describe('CanvasEdge: Flow edges are unchanged by border attachment', () => {
  it.each(CASES)('$name', (c) => {
    expect(draw(c)).toMatchSnapshot();
  });
});
