import type { NodeTypes } from '@uipath/apollo-react/canvas/xyflow/react';
import { BpmnActivityNode } from './BpmnActivityNode';
import { BpmnDataNode } from './BpmnDataNode';
import { BpmnEventNode } from './BpmnEventNode';
import { BpmnGatewayNode } from './BpmnGatewayNode';
import { BpmnGroupNode } from './BpmnGroupNode';
import { BpmnSwimlaneNode } from './BpmnSwimlaneNode';
import { BpmnTextAnnotationNode } from './BpmnTextAnnotationNode';
import { GATEWAY_GLYPH, TASK_GLYPH } from './bpmn.glyphs';

const eventTypes = [
  'bpmn:StartEvent',
  'bpmn:IntermediateCatchEvent',
  'bpmn:IntermediateThrowEvent',
  'bpmn:BoundaryEvent',
  'bpmn:EndEvent',
];
const activityTypes = [
  'bpmn:Task',
  ...Object.keys(TASK_GLYPH),
  'bpmn:CallActivity',
  'bpmn:SubProcess',
];
const dataTypes = [
  'bpmn:DataObjectReference',
  'bpmn:DataStoreReference',
  'bpmn:DataInput',
  'bpmn:DataOutput',
];

const register = (types: string[], component: NodeTypes[string]) =>
  Object.fromEntries(types.map((type) => [type, component]));

/** Keyed by BPMN `$type`, as a host registers its node types. */
export const bpmnNodeTypes: NodeTypes = {
  ...register(eventTypes, BpmnEventNode),
  ...register(Object.keys(GATEWAY_GLYPH), BpmnGatewayNode),
  ...register(activityTypes, BpmnActivityNode),
  ...register(dataTypes, BpmnDataNode),
  ...register(['bpmn:Participant', 'bpmn:Lane'], BpmnSwimlaneNode),
  'bpmn:TextAnnotation': BpmnTextAnnotationNode,
  'bpmn:Group': BpmnGroupNode,
};
