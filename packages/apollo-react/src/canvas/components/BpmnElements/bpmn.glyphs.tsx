import type { ComponentType } from 'react';
import {
  BpmnGlyphEventCompensationCatch,
  BpmnGlyphEventCompensationThrow,
  BpmnGlyphEventConditional,
  BpmnGlyphEventErrorCatch,
  BpmnGlyphEventErrorThrow,
  BpmnGlyphEventEscalationCatch,
  BpmnGlyphEventEscalationThrow,
  BpmnGlyphEventLinkCatch,
  BpmnGlyphEventLinkThrow,
  BpmnGlyphEventMessageCatch,
  BpmnGlyphEventMessageThrow,
  BpmnGlyphEventSignalCatch,
  BpmnGlyphEventSignalThrow,
  BpmnGlyphEventTerminate,
  BpmnGlyphEventTimer,
  BpmnGlyphGatewayComplex,
  BpmnGlyphGatewayEventBased,
  BpmnGlyphGatewayExclusive,
  BpmnGlyphGatewayInclusive,
  BpmnGlyphGatewayParallel,
  BpmnGlyphMarkerParallel,
  BpmnGlyphMarkerSequential,
  BpmnGlyphTaskBusinessRule,
  BpmnGlyphTaskManual,
  BpmnGlyphTaskReceive,
  BpmnGlyphTaskScript,
  BpmnGlyphTaskSend,
  BpmnGlyphTaskService,
  BpmnGlyphTaskUser,
} from '../../../icons';
import { CanvasIcon } from '../../utils/icon-registry';
import type { BpmnEventDefinition } from './bpmn.model';

export type Glyph = ComponentType<{ size?: string | number }>;

// BPMN's own glyphs, from the apollo icon set. Events differ by catching (outlined) and
// throwing (filled) where the notation does.
export const EVENT_GLYPH: Record<BpmnEventDefinition, { catching: Glyph; throwing: Glyph }> = {
  message: { catching: BpmnGlyphEventMessageCatch, throwing: BpmnGlyphEventMessageThrow },
  timer: { catching: BpmnGlyphEventTimer, throwing: BpmnGlyphEventTimer },
  error: { catching: BpmnGlyphEventErrorCatch, throwing: BpmnGlyphEventErrorThrow },
  signal: { catching: BpmnGlyphEventSignalCatch, throwing: BpmnGlyphEventSignalThrow },
  escalation: { catching: BpmnGlyphEventEscalationCatch, throwing: BpmnGlyphEventEscalationThrow },
  compensation: {
    catching: BpmnGlyphEventCompensationCatch,
    throwing: BpmnGlyphEventCompensationThrow,
  },
  conditional: { catching: BpmnGlyphEventConditional, throwing: BpmnGlyphEventConditional },
  link: { catching: BpmnGlyphEventLinkCatch, throwing: BpmnGlyphEventLinkThrow },
  terminate: { catching: BpmnGlyphEventTerminate, throwing: BpmnGlyphEventTerminate },
};

export const GATEWAY_GLYPH: Record<string, Glyph> = {
  'bpmn:ExclusiveGateway': BpmnGlyphGatewayExclusive,
  'bpmn:ParallelGateway': BpmnGlyphGatewayParallel,
  'bpmn:InclusiveGateway': BpmnGlyphGatewayInclusive,
  'bpmn:ComplexGateway': BpmnGlyphGatewayComplex,
  'bpmn:EventBasedGateway': BpmnGlyphGatewayEventBased,
};

export const TASK_GLYPH: Record<string, Glyph> = {
  'bpmn:UserTask': BpmnGlyphTaskUser,
  'bpmn:ServiceTask': BpmnGlyphTaskService,
  'bpmn:ScriptTask': BpmnGlyphTaskScript,
  'bpmn:SendTask': BpmnGlyphTaskSend,
  'bpmn:ReceiveTask': BpmnGlyphTaskReceive,
  'bpmn:ManualTask': BpmnGlyphTaskManual,
  'bpmn:BusinessRuleTask': BpmnGlyphTaskBusinessRule,
};

const Loop: Glyph = ({ size }) => (
  <CanvasIcon icon="rotate-cw" size={size === undefined ? undefined : Number(size)} />
);
export const LOOP_GLYPH: Record<'loop' | 'parallel' | 'sequential', Glyph> = {
  loop: Loop,
  parallel: BpmnGlyphMarkerParallel,
  sequential: BpmnGlyphMarkerSequential,
};

export const BPMN_TASK_TYPES = ['bpmn:Task', ...Object.keys(TASK_GLYPH)];
export const BPMN_ACTIVITY_TYPES = [
  ...BPMN_TASK_TYPES,
  'bpmn:CallActivity',
  'bpmn:SubProcess',
  'bpmn:Transaction',
];
export const BPMN_GATEWAY_TYPES = Object.keys(GATEWAY_GLYPH);
