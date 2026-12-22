import { render } from '@testing-library/react';
import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { describe, expect, it, vi } from 'vitest';
import type { ContainerNodeData } from '../ContainerNode/ContainerNode.types';
import { CaseStageContainerNode } from './CaseStageContainerNode';
import { caseStageContainerHandleConfiguration } from './case-flow.manifest';

const { mockContainerNode } = vi.hoisted(() => ({ mockContainerNode: vi.fn(() => null) }));

vi.mock('../ContainerNode/ContainerNode', () => ({ ContainerNode: mockContainerNode }));

const props = {
  id: 'review',
  type: 'uipath.case.stage',
  data: { display: { label: 'Review' } },
} as unknown as NodeProps<Node<ContainerNodeData>>;

describe('CaseStageContainerNode', () => {
  it('draws a ContainerNode with the expanded stage handles and keeps the stage data', () => {
    render(<CaseStageContainerNode {...props} />);

    expect(mockContainerNode).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'review',
        data: {
          display: { label: 'Review' },
          handleConfigurations: caseStageContainerHandleConfiguration,
        },
        defaults: { kind: 'case-stage', bodyFrame: 'none' },
      }),
      undefined
    );
  });
});
