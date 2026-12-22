import { describe, expect, it } from 'vitest';
import { NodeTypeRegistry } from '../../core';
import type { NodeManifest } from '../../schema/node-definition';
import { categoryManifestSchema, nodeManifestSchema } from '../../schema/node-definition';
import { validateConnection } from '../../utils/constraint-validator';
import {
  caseFlowCategories,
  caseFlowManifest,
  caseManagementStageManifest,
  caseManagementTriggerManifest,
  caseStageEventManifest,
  caseStageTaskManifest,
} from './case-flow.manifest';

const handle = (manifest: NodeManifest, id: string) => {
  const found = manifest.handleConfiguration
    .flatMap((group) => group.handles)
    .find((h) => h.id === id);
  if (!found) throw new Error(`${manifest.nodeType} has no handle ${id}`);
  return found;
};

const node = (manifest: NodeManifest) => ({ type: manifest.nodeType, category: manifest.category });

const connects = (source: NodeManifest, target: NodeManifest) =>
  validateConnection({
    sourceNode: node(source),
    sourceHandle: handle(source, 'output'),
    targetNode: node(target),
    targetHandle: handle(target, 'input'),
  }).valid;

describe('caseFlowManifest', () => {
  it.each(
    caseFlowManifest.nodes.map((manifest) => [manifest.nodeType, manifest])
  )('parses the %s node manifest', (_nodeType, manifest) => {
    expect(() => nodeManifestSchema.parse(manifest)).not.toThrow();
  });

  it.each(
    caseFlowCategories.map((category) => [category.id, category])
  )('parses the %s category manifest', (_id, category) => {
    expect(() => categoryManifestSchema.parse(category)).not.toThrow();
  });

  it('puts every node in a declared category', () => {
    const categoryIds = caseFlowCategories.map((category) => category.id);
    for (const manifest of caseFlowManifest.nodes) {
      expect(categoryIds).toContain(manifest.category);
    }
  });

  it('keeps the stage children out of the add-node options', () => {
    const registry = new NodeTypeRegistry();
    registry.registerManifest(caseFlowManifest.nodes, caseFlowCategories);

    const offered = registry.getNodeOptions({ flattenAll: true }).map((item) => item.id);
    expect(offered).toContain(caseManagementStageManifest.nodeType);
    for (const manifest of [caseStageTaskManifest, caseStageEventManifest]) {
      expect(offered).not.toContain(manifest.nodeType);
      expect(registry.getManifest(manifest.nodeType)).toBeDefined();
    }
  });
});

describe('caseManagementStageManifest', () => {
  it('declares the uipath.case.stage node type at 1.0.0', () => {
    expect(caseManagementStageManifest.nodeType).toBe('uipath.case.stage');
    expect(caseManagementStageManifest.version).toBe('1.0.0');
  });

  it('declares stageType as primary or secondary, defaulting to primary', () => {
    expect(caseManagementStageManifest.inputDefinition?.stageType).toEqual({
      type: 'string',
      enum: ['primary', 'secondary'],
      default: 'primary',
    });
  });

  it('declares the rest of the stage config the case JSON keeps under inputs', () => {
    expect(Object.keys(caseManagementStageManifest.inputDefinition ?? {})).toEqual([
      'stageType',
      'instanceIdPrefix',
      'tasks',
      'entryConditions',
      'exitConditions',
      'slaRules',
      'milestones',
    ]);
    expect(caseManagementStageManifest.inputDefinition?.tasks).toMatchObject({
      type: 'array',
      items: { type: 'array' },
    });
  });

  it('accepts a connection from a trigger', () => {
    expect(connects(caseManagementTriggerManifest, caseManagementStageManifest)).toBe(true);
  });

  it('accepts a connection from another stage', () => {
    expect(connects(caseManagementStageManifest, caseManagementStageManifest)).toBe(true);
  });

  const fromNode = (type: string, category: string) =>
    validateConnection({
      sourceNode: { type, category },
      sourceHandle: { id: 'output', handleType: 'output' },
      targetNode: node(caseManagementStageManifest),
      targetHandle: handle(caseManagementStageManifest, 'input'),
    }).valid;

  it.each([
    ['core.trigger.manual', 'trigger'],
    ['core.trigger.scheduled', 'trigger'],
    [
      'uipath.connector.trigger.uipath-salesforce-sfdc.record-created',
      'trigger.uipath-salesforce-sfdc',
    ],
  ])('accepts a connection from the flow trigger %s', (type, category) => {
    expect(fromNode(type, category)).toBe(true);
  });

  it.each([
    ['core.action.http', 'data-operations'],
    ['core.logic.decision', 'control-flow'],
    ['uipath.connector.uipath-salesforce-sfdc.create-record', 'connector.uipath-salesforce-sfdc'],
  ])('accepts a connection from the flow node %s', (type, category) => {
    expect(fromNode(type, category)).toBe(true);
  });

  const toNode = (type: string, category: string) =>
    validateConnection({
      sourceNode: node(caseManagementStageManifest),
      sourceHandle: handle(caseManagementStageManifest, 'output'),
      targetNode: { type, category },
      targetHandle: { id: 'input', handleType: 'input' },
    }).valid;

  it.each([
    ['core.action.http', 'data-operations'],
    ['core.logic.decision', 'control-flow'],
    ['core.control.end', 'control-flow'],
  ])('leads to the flow node %s', (type, category) => {
    expect(toNode(type, category)).toBe(true);
  });

  it.each([
    ['core.trigger.manual', 'trigger'],
    ['uipath.timer-trigger', 'trigger'],
    [
      'uipath.connector.trigger.uipath-salesforce-sfdc.record-created',
      'trigger.uipath-salesforce-sfdc',
    ],
  ])('never leads into the flow trigger %s', (type, category) => {
    expect(toNode(type, category)).toBe(false);
  });

  it('refuses a connection into a trigger', () => {
    expect(
      validateConnection({
        sourceNode: node(caseManagementStageManifest),
        sourceHandle: handle(caseManagementStageManifest, 'output'),
        targetNode: node(caseManagementTriggerManifest),
        targetHandle: { id: 'input', handleType: 'input' },
      }).valid
    ).toBe(false);
  });
});

describe('caseStageTaskManifest', () => {
  it('is a square with an input and an output', () => {
    expect(caseStageTaskManifest.display.shape).toBe('square');
    expect(handle(caseStageTaskManifest, 'input').type).toBe('target');
    expect(handle(caseStageTaskManifest, 'output').type).toBe('source');
  });

  it('takes a connection from a stage output', () => {
    expect(connects(caseManagementStageManifest, caseStageTaskManifest)).toBe(true);
  });

  it('leads to the next task and to a stage', () => {
    expect(connects(caseStageTaskManifest, caseStageTaskManifest)).toBe(true);
    expect(connects(caseStageTaskManifest, caseManagementStageManifest)).toBe(true);
  });

  it('takes connections only from a stage or a task', () => {
    const from = (type: string, category?: string) =>
      validateConnection({
        sourceNode: { type, category },
        sourceHandle: { id: 'output', handleType: 'output' },
        targetNode: node(caseStageTaskManifest),
        targetHandle: handle(caseStageTaskManifest, 'input'),
      }).valid;

    expect(from(caseManagementStageManifest.nodeType, 'case-stage')).toBe(true);
    expect(from(caseStageTaskManifest.nodeType)).toBe(true);
    expect(from(caseStageEventManifest.nodeType)).toBe(false);
    expect(from(caseManagementTriggerManifest.nodeType, 'case-management-trigger')).toBe(false);
    expect(from('core.action.http', 'data-operations')).toBe(false);
  });

  it('never leads into an event, a trigger or a flow node', () => {
    const into = (type: string, category?: string) =>
      validateConnection({
        sourceNode: node(caseStageTaskManifest),
        sourceHandle: handle(caseStageTaskManifest, 'output'),
        targetNode: { type, category },
        targetHandle: { id: 'input', handleType: 'input' },
      }).valid;

    expect(into(caseStageEventManifest.nodeType)).toBe(false);
    expect(into(caseManagementTriggerManifest.nodeType)).toBe(false);
    expect(into('core.trigger.manual', 'trigger')).toBe(false);
    expect(into('uipath.timer-activity', 'control-flow')).toBe(false);
  });
});

describe('caseStageEventManifest', () => {
  it('is a circle with an output only', () => {
    expect(caseStageEventManifest.display.shape).toBe('circle');
    expect(caseStageEventManifest.handleConfiguration.flatMap((group) => group.handles)).toEqual([
      expect.objectContaining({ id: 'output', type: 'source' }),
    ]);
  });

  it('leads only into a stage, and never into its entry input', () => {
    const into = (target: NodeManifest, handleId: string) =>
      validateConnection({
        sourceNode: node(caseStageEventManifest),
        sourceHandle: handle(caseStageEventManifest, 'output'),
        targetNode: node(target),
        targetHandle: { id: handleId, handleType: 'input' },
      }).valid;

    expect(into(caseManagementStageManifest, 'exit')).toBe(true);
    expect(into(caseManagementStageManifest, 'input')).toBe(false);
    expect(into(caseStageTaskManifest, 'input')).toBe(false);
  });
});
