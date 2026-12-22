import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { createContext, memo, useContext, useMemo } from 'react';
import { areNodePropsEqualIgnoringPosition } from '../../utils/nodePropsEqual';
import { StageNode } from '../StageNode/StageNode';
import type { StageNodeBaseProps, StageNodeHandleIds } from '../StageNode/StageNode.types';
import { CASE_STAGE_CONTAINER_HANDLE_IDS, caseManagementStageManifest } from './case-flow.manifest';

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

/** The stage manifest's entry and completed handle ids, so edges and connection rules name the same handles. */
export const CASE_STAGE_HANDLE_IDS: StageNodeHandleIds = {
  targetLeft: CASE_STAGE_CONTAINER_HANDLE_IDS.entry,
  sourceRight: CASE_STAGE_CONTAINER_HANDLE_IDS.completed,
};

const CaseStageNodeHostContext = createContext<CaseStageNodeHostProps | undefined>(undefined);

/**
 * Supplies one stage's host props. A host registers its own node component that works the props out
 * for its stage and renders `CaseStageNode` inside this provider, as `BaseNodeOverrideConfigProvider`
 * does for `BaseNode`.
 */
export const CaseStageNodeHostProvider = CaseStageNodeHostContext.Provider;

function CaseStageNodeComponent({
  id,
  data,
  selected,
  dragging,
  width,
}: NodeProps<Node<CaseStageNodeData>>) {
  const { stageDetails, ...hostProps } = useContext(CaseStageNodeHostContext) ?? {};
  const hostHandleIds = hostProps.handleIds;
  const handleIds = useMemo(
    () =>
      hostHandleIds
        ? {
            ...hostHandleIds,
            targetLeft: hostHandleIds.targetLeft ?? CASE_STAGE_HANDLE_IDS.targetLeft,
            sourceRight: hostHandleIds.sourceRight ?? CASE_STAGE_HANDLE_IDS.sourceRight,
          }
        : CASE_STAGE_HANDLE_IDS,
    [hostHandleIds]
  );

  return (
    <StageNode
      id={id}
      selected={selected}
      dragging={dragging}
      width={width}
      {...hostProps}
      handleIds={handleIds}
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

/**
 * Registers `CaseStageNode` for the stage manifest's node type, for a canvas's `nodeTypes`. With no
 * host props, stages draw their stored title and type with no tasks or interactions.
 */
export const caseStageNodeTypes = { [caseManagementStageManifest.nodeType]: CaseStageNode };
