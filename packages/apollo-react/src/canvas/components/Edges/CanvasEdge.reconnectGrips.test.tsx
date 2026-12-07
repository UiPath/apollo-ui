import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, waitFor } from '@testing-library/react';
import {
  type Edge,
  type Node,
  Position,
  ReactFlow,
  ReactFlowProvider,
} from '@uipath/apollo-react/canvas/xyflow/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The grips are React Flow's own, so this needs the real flow, and the real stylesheet.
vi.unmock('@uipath/apollo-react/canvas/xyflow/react');

import { BaseCanvasModeProvider } from '../BaseCanvas/BaseCanvasModeProvider';
import { CanvasEdge } from './CanvasEdge';
import type { CanvasEdgeData } from './shared/types';

const css = readFileSync(resolve(process.cwd(), 'src/canvas/styles/reactflow-reset.css'), 'utf8');
const edgeTypes = { canvas: CanvasEdge };

// Sizes and handles are given, since jsdom can't measure them and an unmeasured edge isn't drawn.
const node = (id: string, y: number): Node => ({
  id,
  position: { x: 0, y },
  width: 100,
  height: 40,
  data: {},
  handles: [
    { type: 'source', position: Position.Bottom, x: 50, y: 40, width: 1, height: 1 },
    { type: 'target', position: Position.Top, x: 50, y: 0, width: 1, height: 1 },
  ],
});
const nodes = [node('a', 0), node('b', 200)];
const source = { x: 20, y: 48, position: Position.Bottom };
const target = { x: 80, y: 192, position: Position.Top };

/** Which reconnect grips can be seen and grabbed on an edge with this data. */
async function visibleGrips(data: CanvasEdgeData, edge: Partial<Edge> = {}, byDefault = true) {
  const { container } = render(
    <ReactFlowProvider>
      <BaseCanvasModeProvider mode="design">
        <ReactFlow
          nodes={nodes}
          edges={[{ id: 'e', type: 'canvas', source: 'a', target: 'b', data, ...edge }]}
          edgeTypes={edgeTypes}
          edgesReconnectable={byDefault}
          onReconnect={() => {}}
          width={500}
          height={500}
        />
      </BaseCanvasModeProvider>
    </ReactFlowProvider>
  );
  await waitFor(() => expect(container.querySelector('.react-flow__edge-path')).not.toBeNull());
  return ['source', 'target'].filter((end) => {
    const grip = container.querySelector(`.react-flow__edgeupdater-${end}`);
    return grip && getComputedStyle(grip).display !== 'none';
  });
}

describe('CanvasEdge reconnect grips', () => {
  const style = document.createElement('style');
  beforeEach(() => {
    style.textContent = css;
    document.head.append(style);
  });
  afterEach(() => style.remove());

  it('shows both grips on an edge drawn from its handles', async () => {
    expect(await visibleGrips({})).toEqual(['source', 'target']);
  });

  it('hides the grip of an end the router placed, and keeps the other', async () => {
    expect(await visibleGrips({ routedEndpoints: { source } })).toEqual(['target']);
    document.body.replaceChildren();
    expect(await visibleGrips({ routedEndpoints: { target } })).toEqual(['source']);
    document.body.replaceChildren();
    expect(await visibleGrips({ routedEndpoints: { source, target } })).toEqual([]);
  });

  it('shows both again once the edge has manual waypoints', async () => {
    const waypoints = [{ id: 'w', x: 50, y: 120 }];
    expect(await visibleGrips({ waypoints, routedEndpoints: { source, target } })).toEqual([
      'source',
      'target',
    ]);
  });

  it('follows the reconnect settings of the edge and of the flow', async () => {
    const data = { routedEndpoints: { source } };
    expect(await visibleGrips(data, { reconnectable: false })).toEqual([]);
    document.body.replaceChildren();
    expect(await visibleGrips(data, {}, false)).toEqual([]);
    document.body.replaceChildren();
    expect(await visibleGrips(data, { reconnectable: true }, false)).toEqual(['target']);
  });
});
