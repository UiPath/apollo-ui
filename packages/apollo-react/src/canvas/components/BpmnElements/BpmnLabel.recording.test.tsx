import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { domRect, renderNode } from '../../utils/__fixtures__/nodeLabelDom';
import { getRecordedNodeLabelOverflow } from '../../utils/nodeLabelBounds';
import { render } from '../../utils/testing';
import { type BpmnActions, BpmnActionsProvider } from '.';
import { BpmnLabel } from './BpmnLabel';
import { NodeShellContext } from './BpmnNodeOverlay';

const actions = new Proxy({}, { get: () => vi.fn() }) as BpmnActions;

let root: HTMLElement;
let node: HTMLElement;

beforeEach(() => {
  // A 36px event with its label hanging below; the node's own stub wins over the prototype.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() =>
    domRect({ left: -22, top: 40, width: 80, height: 32 })
  );
  ({ root, node } = renderNode({
    id: 'start',
    nodeWidth: 36,
    nodeRect: { left: 0, top: 0, width: 36, height: 36 },
  }));
  document.body.append(root);
});

afterEach(() => {
  vi.restoreAllMocks();
  root.remove();
});

describe('BpmnLabel overflow recording', () => {
  it('records a label drawn outside its node', () => {
    render(
      <BpmnActionsProvider value={actions}>
        <BpmnLabel nodeId="start" label="Order received" placement="below" />
      </BpmnActionsProvider>,
      { container: node }
    );

    expect(getRecordedNodeLabelOverflow(root, 'start', 36)).toEqual({
      top: 0,
      right: 22,
      bottom: 36,
      left: 22,
    });
  });

  it('records a label lifted into the node overlay from its copy in the node', () => {
    // With `BpmnOverlayProvider`, the label is drawn in the overlay and an unseen copy keeps its
    // place in the node; the copy is what records.
    const overlay = document.createElement('div');
    root.append(overlay);
    render(
      <BpmnActionsProvider value={actions}>
        <NodeShellContext.Provider value={{ overlayElement: overlay }}>
          <BpmnLabel nodeId="start" label="Order received" placement="below" />
        </NodeShellContext.Provider>
      </BpmnActionsProvider>,
      { container: node }
    );

    expect(overlay.querySelector('[data-bpmn-label-overlay="start"]')).not.toBeNull();
    expect(getRecordedNodeLabelOverflow(root, 'start', 36)).toEqual({
      top: 0,
      right: 22,
      bottom: 36,
      left: 22,
    });
  });
});
