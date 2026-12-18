import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '../../utils/testing';
import { StageNode } from '../StageNode/StageNode';
import type { StageNodeProps } from '../StageNode/StageNode.types';
import {
  CaseStageNode,
  type CaseStageNodeData,
  CaseStageNodeHostProvider,
  caseStageNodeTypes,
  type UseCaseStageNodeHostProps,
} from './CaseStageNode';

vi.mock('../StageNode/StageNode', () => ({ StageNode: vi.fn(() => null) }));

const renderedProps = () => vi.mocked(StageNode).mock.lastCall?.[0] as StageNodeProps;

const nodeProps = (data: CaseStageNodeData) =>
  ({
    id: 'stage-1',
    type: 'uipath.case.stage',
    data,
    selected: true,
    dragging: false,
    width: 336,
  }) as unknown as NodeProps<Node<CaseStageNodeData>>;

describe('CaseStageNode', () => {
  beforeEach(() => {
    vi.mocked(StageNode).mockClear();
  });

  it('is registered for the uipath.case.stage node type', () => {
    expect(caseStageNodeTypes).toEqual({ 'uipath.case.stage': CaseStageNode });
  });

  it('draws the stored title and the node props, with no tasks when no host is provided', () => {
    render(<CaseStageNode {...nodeProps({ display: { label: 'Intake' } })} />);

    expect(renderedProps()).toMatchObject({
      id: 'stage-1',
      selected: true,
      dragging: false,
      width: 336,
      stageDetails: { label: 'Intake', tasks: [], isException: false },
    });
  });

  it("falls back to the manifest's label when the stage has no title", () => {
    render(<CaseStageNode {...nodeProps({})} />);

    expect(renderedProps().stageDetails.label).toBe('Stage');
  });

  it('draws a secondary stage as an exception stage', () => {
    render(<CaseStageNode {...nodeProps({ inputs: { stageType: 'secondary' } })} />);

    expect(renderedProps().stageDetails.isException).toBe(true);
  });

  it("passes the host's content and handlers through, with the stored stage type winning", () => {
    const onStageClick = vi.fn();
    const tasks = [[{ id: 'task-1', label: 'Review' }]];
    const useHostProps: UseCaseStageNodeHostProps = ({ id }) => ({
      onStageClick,
      stageDetails: { tasks, selectedTaskId: `${id}-selected` },
    });

    render(
      <CaseStageNodeHostProvider value={useHostProps}>
        <CaseStageNode
          {...nodeProps({ display: { label: 'Intake' }, inputs: { stageType: 'primary' } })}
        />
      </CaseStageNodeHostProvider>
    );

    expect(renderedProps()).toMatchObject({
      onStageClick,
      stageDetails: {
        label: 'Intake',
        tasks,
        selectedTaskId: 'stage-1-selected',
        isException: false,
      },
    });
  });

  it("lets the host's label override the stored one", () => {
    const useHostProps: UseCaseStageNodeHostProps = () => ({
      stageDetails: { label: 'Renamed' },
    });

    render(
      <CaseStageNodeHostProvider value={useHostProps}>
        <CaseStageNode {...nodeProps({ display: { label: 'Intake' } })} />
      </CaseStageNodeHostProvider>
    );

    expect(renderedProps().stageDetails.label).toBe('Renamed');
  });

  it('lets the host hook keep state per stage', () => {
    const useHostProps: UseCaseStageNodeHostProps = ({ id }) => {
      const [label] = useState(`${id} from state`);
      return { stageDetails: { label } };
    };

    render(
      <CaseStageNodeHostProvider value={useHostProps}>
        <CaseStageNode {...nodeProps({})} />
      </CaseStageNodeHostProvider>
    );

    expect(renderedProps().stageDetails.label).toBe('stage-1 from state');
  });
});
