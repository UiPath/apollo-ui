import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '../../utils/testing';
import { StageNode } from '../StageNode/StageNode';
import type { StageNodeProps } from '../StageNode/StageNode.types';
import {
  CASE_STAGE_HANDLE_IDS,
  CaseStageNode,
  type CaseStageNodeData,
  type CaseStageNodeHostProps,
  CaseStageNodeHostProvider,
  caseStageNodeTypes,
} from './CaseStageNode';
import { caseManagementStageManifest } from './case-flow.manifest';

vi.mock('../StageNode/StageNode', () => ({ StageNode: vi.fn(() => null) }));

const renderedProps = () => vi.mocked(StageNode).mock.lastCall?.[0] as StageNodeProps;

const nodeProps = (data: CaseStageNodeData, id = 'stage-1') =>
  ({
    id,
    type: 'uipath.case.stage',
    data,
    selected: true,
    dragging: false,
    width: 336,
  }) as unknown as NodeProps<Node<CaseStageNodeData>>;

const renderWithHost = (hostProps: CaseStageNodeHostProps, data: CaseStageNodeData = {}) =>
  render(
    <CaseStageNodeHostProvider value={hostProps}>
      <CaseStageNode {...nodeProps(data)} />
    </CaseStageNodeHostProvider>
  );

describe('CaseStageNode', () => {
  beforeEach(() => {
    vi.mocked(StageNode).mockClear();
  });

  it('is registered for the uipath.case.stage node type', () => {
    expect(caseStageNodeTypes).toEqual({ 'uipath.case.stage': CaseStageNode });
  });

  it('draws the stored title and the node props, with no tasks when no host props are provided', () => {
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

    renderWithHost(
      { onStageClick, stageDetails: { tasks, selectedTaskId: 'task-1' } },
      { display: { label: 'Intake' }, inputs: { stageType: 'primary' } }
    );

    expect(renderedProps()).toMatchObject({
      onStageClick,
      stageDetails: { label: 'Intake', tasks, selectedTaskId: 'task-1', isException: false },
    });
  });

  it("lets the host's label override the stored one", () => {
    renderWithHost({ stageDetails: { label: 'Renamed' } }, { display: { label: 'Intake' } });

    expect(renderedProps().stageDetails.label).toBe('Renamed');
  });

  it('keeps an empty task list when the host has no tasks yet', () => {
    renderWithHost({ stageDetails: { tasks: undefined } });

    expect(renderedProps().stageDetails.tasks).toEqual([]);
  });

  it('redraws each stage from its own host wrapper when that wrapper updates', () => {
    // A host registers a wrapper like this one: it works out its stage's props and provides them.
    const HostStage = (props: NodeProps<Node<CaseStageNodeData>>) => {
      const [label, setLabel] = useState(`${props.id} from state`);
      return (
        <CaseStageNodeHostProvider
          value={{
            stageDetails: { label },
            onStageClick: () => setLabel(`${props.id} renamed`),
          }}
        >
          <CaseStageNode {...props} />
        </CaseStageNodeHostProvider>
      );
    };
    const propsFor = (id: string) =>
      vi
        .mocked(StageNode)
        .mock.calls.filter(([props]) => props.id === id)
        .at(-1)?.[0] as StageNodeProps;

    render(
      <>
        <HostStage {...nodeProps({})} />
        <HostStage {...nodeProps({}, 'stage-2')} />
      </>
    );

    expect(propsFor('stage-1').stageDetails.label).toBe('stage-1 from state');
    expect(propsFor('stage-2').stageDetails.label).toBe('stage-2 from state');

    act(() => propsFor('stage-1').onStageClick?.());

    expect(propsFor('stage-1').stageDetails.label).toBe('stage-1 renamed');
    expect(propsFor('stage-2').stageDetails.label).toBe('stage-2 from state');

    act(() => propsFor('stage-2').onStageClick?.());

    expect(propsFor('stage-2').stageDetails.label).toBe('stage-2 renamed');
  });

  it("names its handles with the stage manifest's handle ids", () => {
    render(<CaseStageNode {...nodeProps({})} />);
    const outerIds = caseManagementStageManifest.handleConfiguration
      .filter((group) => group.boundary !== 'inner')
      .map((group) => group.handles[0]?.id);
    expect(outerIds).toEqual([CASE_STAGE_HANDLE_IDS.targetLeft, CASE_STAGE_HANDLE_IDS.sourceRight]);
    expect(renderedProps().handleIds).toBe(CASE_STAGE_HANDLE_IDS);
  });

  it("lets the host's handle ids override the manifest's", () => {
    renderWithHost({ handleIds: { targetLeft: 'in', sourceRight: 'out' } });
    expect(renderedProps().handleIds).toEqual({ targetLeft: 'in', sourceRight: 'out' });
  });

  it("keeps the manifest's id for a handle the host does not override", () => {
    renderWithHost({ handleIds: { targetLeft: 'in' } });
    expect(renderedProps().handleIds).toEqual({ targetLeft: 'in', sourceRight: 'output' });
  });

  it("keeps the manifest's id when the host passes undefined for a handle", () => {
    renderWithHost({ handleIds: { targetLeft: undefined, sourceRight: 'out' } });
    expect(renderedProps().handleIds).toEqual({ targetLeft: 'input', sourceRight: 'out' });
  });
});
