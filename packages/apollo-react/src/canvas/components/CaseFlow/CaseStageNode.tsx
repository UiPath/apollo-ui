import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { createContext, memo, useContext } from 'react';
import { areNodePropsEqualIgnoringPosition } from '../../utils/nodePropsEqual';
import { StageNode } from '../StageNode/StageNode';
import type { StageNodeBaseProps } from '../StageNode/StageNode.types';
import { caseManagementStageManifest } from './case-flow.manifest';

/** A `uipath.case.stage` node's data as a host stores it: the fields its manifest declares. */
export interface CaseStageNodeData extends Record<string, unknown> {
  display?: { label?: string };
  inputs?: { stageType?: 'primary' | 'secondary' } & Record<string, unknown>;
}

/**
 * What the host renders on top of the stored data: tasks, rules, SLA, run state and the handlers.
 * `stageDetails.label` overrides `display.label`, for a host that edits the title before saving it.
 */
export type CaseStageNodeHostProps = Omit<StageNodeBaseProps, 'stageDetails'> & {
  stageDetails?: Partial<Omit<StageNodeBaseProps['stageDetails'], 'isException'>>;
};

/**
 * Returns the host props for one stage. `CaseStageNode` calls it on every render, so it may call
 * hooks: provide one function for the life of the canvas, defined outside any component.
 */
export type UseCaseStageNodeHostProps = (stage: {
  id: string;
  data: CaseStageNodeData;
}) => CaseStageNodeHostProps | undefined;

const useNoHostProps: UseCaseStageNodeHostProps = () => undefined;

const CaseStageNodeHostContext = createContext<UseCaseStageNodeHostProps>(useNoHostProps);

/** Supplies the hook `CaseStageNode` uses to read a stage's host props. */
export const CaseStageNodeHostProvider = CaseStageNodeHostContext.Provider;

function CaseStageNodeComponent({
  id,
  data,
  selected,
  dragging,
  width,
}: NodeProps<Node<CaseStageNodeData>>) {
  const useHostProps = useContext(CaseStageNodeHostContext);
  const { stageDetails, ...hostProps } = useHostProps({ id, data }) ?? {};

  return (
    <StageNode
      id={id}
      selected={selected}
      dragging={dragging}
      width={width}
      {...hostProps}
      stageDetails={{
        ...stageDetails,
        tasks: stageDetails?.tasks ?? [],
        label:
          stageDetails?.label ?? data.display?.label ?? caseManagementStageManifest.display.label,
        isException: data.inputs?.stageType === 'secondary',
      }}
    />
  );
}

/**
 * Canvas node for `uipath.case.stage`. Draws the stored stage with `StageNode`: the title from
 * `display.label`, the exception look from `inputs.stageType`, and everything else from the host
 * props that `CaseStageNodeHostProvider` supplies.
 */
export const CaseStageNode = memo(CaseStageNodeComponent, areNodePropsEqualIgnoringPosition);

/** Registers `CaseStageNode` for the stage manifest's node type, for a canvas's `nodeTypes`. */
export const caseStageNodeTypes = { [caseManagementStageManifest.nodeType]: CaseStageNode };
