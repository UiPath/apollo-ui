import type { Node, NodeProps } from '@uipath/apollo-react/canvas/xyflow/react';
import { memo, useMemo } from 'react';
import { areNodePropsEqualIgnoringPosition } from '../../utils/nodePropsEqual';
import { ContainerNode } from '../ContainerNode/ContainerNode';
import type {
  ContainerNodeData,
  ContainerNodeDefaults,
} from '../ContainerNode/ContainerNode.types';
import { caseStageContainerHandleConfiguration } from './case-flow.manifest';

const CASE_STAGE_CONTAINER_DEFAULTS: ContainerNodeDefaults = {
  kind: 'case-stage',
  bodyFrame: 'none',
};

/**
 * An expanded `uipath.case.stage`: a `ContainerNode` with the stage's Start, Complete and Exit
 * handles. The host places the stage's tasks and events inside it as child nodes (`parentId`).
 * Title and icon come from the stage manifest and `data.display`, as on any container.
 */
function CaseStageContainerNodeComponent(props: NodeProps<Node<ContainerNodeData>>) {
  const { data } = props;
  const stageData = useMemo(
    () => ({ ...data, handleConfigurations: caseStageContainerHandleConfiguration }),
    [data]
  );

  return <ContainerNode {...props} data={stageData} defaults={CASE_STAGE_CONTAINER_DEFAULTS} />;
}

export const CaseStageContainerNode = memo(
  CaseStageContainerNodeComponent,
  areNodePropsEqualIgnoringPosition
);
