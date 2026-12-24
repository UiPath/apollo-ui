import { describe, expect, it } from 'vitest';
import { NodeTypeRegistry } from '../../core';
import type { NodeManifest } from '../../schema/node-definition';
import { categoryManifestSchema, nodeManifestSchema } from '../../schema/node-definition';
import { validateConnection } from '../../utils/constraint-validator';
import {
  CASE_STAGE_CONTAINER_HANDLE_IDS,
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

const containerHandle = (id: string) => {
  const found = caseManagementStageManifest.handleConfiguration
    .flatMap((group) => group.handles)
    .find((h) => h.id === id);
  if (!found) throw new Error(`The expanded stage has no handle ${id}`);
  return found;
};

const IDS = CASE_STAGE_CONTAINER_HANDLE_IDS;
const stageNode = node(caseManagementStageManifest);

describe('caseManagementStageManifest handles', () => {
  it('is a case-stage container', () => {
    expect(caseManagementStageManifest.display.shape).toBe('container');
    expect(caseManagementStageManifest.display.container?.kind).toBe('case-stage');
  });

  it('defaults to the outer input and output when a stage is inserted on an edge', () => {
    const registry = new NodeTypeRegistry();
    registry.registerManifest(caseFlowManifest.nodes, caseFlowManifest.categories);
    expect(registry.getDefaultHandle(caseManagementStageManifest.nodeType, 'target')?.id).toBe(
      IDS.entry
    );
    expect(registry.getDefaultHandle(caseManagementStageManifest.nodeType, 'source')?.id).toBe(
      IDS.completed
    );
  });

  it('keeps the ids stage edges already use for entry and completion', () => {
    expect(IDS.entry).toBe('input');
    expect(IDS.completed).toBe('output');
  });

  it.each([
    [IDS.entry, 'target', 'outer', { icon: 'dot' }],
    [IDS.completed, 'source', 'outer', { icon: 'dot', color: 'success' }],
    [IDS.exited, 'source', 'outer', { icon: 'cross', color: 'error' }],
    [IDS.start, 'source', 'inner', undefined],
    [IDS.complete, 'target', 'inner', undefined],
    [IDS.exit, 'target', 'inner', undefined],
  ])('draws %s as an always-visible %s %s handle', (id, type, boundary, notch) => {
    const group = caseManagementStageManifest.handleConfiguration.find((g) =>
      g.handles.some((h) => h.id === id)
    );
    expect(group?.boundary ?? 'outer').toBe(boundary);
    expect(containerHandle(id)).toMatchObject({ type, handleVisibility: 'always' });
    expect(containerHandle(id).notch).toEqual(notch);
  });

  it('labels the inner handles Start, Complete and Exit', () => {
    expect([IDS.start, IDS.complete, IDS.exit].map((id) => containerHandle(id).label)).toEqual([
      'Start',
      'Complete',
      'Exit',
    ]);
  });

  // A host draws its own nodes (a flow node, say) as tasks, so the manifest allows any node type;
  // validateStageConnection keeps each connection inside its stage.
  it('leads from Start into a child node, never a stage, an event or a trigger', () => {
    const into = (target: { type: string; category?: string }) =>
      validateConnection({
        sourceNode: stageNode,
        sourceHandle: containerHandle(IDS.start),
        targetNode: target,
        targetHandle: { id: 'input', handleType: 'input' },
      }).valid;

    expect(into(node(caseStageTaskManifest))).toBe(true);
    expect(into({ type: 'core.action.http', category: 'data-operations' })).toBe(true);
    // A host node with no category.
    expect(into({ type: 'uipath.agent' })).toBe(true);
    expect(into(stageNode)).toBe(false);
    expect(into(node(caseStageEventManifest))).toBe(false);
    expect(into(node(caseManagementTriggerManifest))).toBe(false);
    expect(into({ type: 'uipath.first-run', category: 'trigger' })).toBe(false);
  });

  it.each([
    [IDS.complete, [true, true]],
    [IDS.exit, [true, true]],
  ])('takes into %s child nodes, never a stage or a trigger', (id, [fromTask, fromEvent]) => {
    const from = (source: { type: string; category?: string }) =>
      validateConnection({
        sourceNode: source,
        sourceHandle: { id: 'output', handleType: 'output' },
        targetNode: stageNode,
        targetHandle: containerHandle(id),
      }).valid;

    expect(from(node(caseStageTaskManifest))).toBe(fromTask);
    expect(from(node(caseStageEventManifest))).toBe(fromEvent);
    expect(from(node(caseManagementTriggerManifest))).toBe(false);
    expect(from({ type: 'core.trigger.manual', category: 'trigger' })).toBe(false);
    expect(from({ type: 'uipath.timer-trigger', category: 'trigger' })).toBe(false);
    expect(from({ type: 'uipath.first-run', category: 'trigger' })).toBe(false);
    expect(from({ type: 'uipath.trigger.webhook', category: 'trigger' })).toBe(false);
    expect(from(stageNode)).toBe(false);
    expect(from({ type: 'core.action.http', category: 'data-operations' })).toBe(true);
    // A host node with no category.
    expect(from({ type: 'uipath.agent' })).toBe(true);
  });

  it.each([IDS.completed, IDS.exited])('leads from %s to another stage, not a trigger', (id) => {
    const into = (target: NodeManifest) =>
      validateConnection({
        sourceNode: stageNode,
        sourceHandle: containerHandle(id),
        targetNode: node(target),
        targetHandle: handle(target, 'input'),
      }).valid;

    expect(into(caseManagementStageManifest)).toBe(true);
    expect(into(caseStageTaskManifest)).toBe(false);
  });
});

describe('caseStageTaskManifest', () => {
  const intoTask = (source: { type: string; category?: string }, handleId: string) =>
    validateConnection({
      sourceNode: source,
      sourceHandle: { id: handleId, handleType: 'output' },
      targetNode: node(caseStageTaskManifest),
      targetHandle: handle(caseStageTaskManifest, 'input'),
    }).valid;

  const fromTask = (target: { type: string; category?: string }, handleId: string) =>
    validateConnection({
      sourceNode: node(caseStageTaskManifest),
      sourceHandle: handle(caseStageTaskManifest, 'output'),
      targetNode: target,
      targetHandle: { id: handleId, handleType: 'input' },
    }).valid;

  it('is a square with an input and an output', () => {
    expect(caseStageTaskManifest.display.shape).toBe('square');
    expect(handle(caseStageTaskManifest, 'input').type).toBe('target');
    expect(handle(caseStageTaskManifest, 'output').type).toBe('source');
  });

  it("takes a connection from its stage's Start, the task before it or an event", () => {
    expect(intoTask(stageNode, IDS.start)).toBe(true);
    expect(intoTask(node(caseStageTaskManifest), 'output')).toBe(true);
    expect(intoTask(node(caseStageEventManifest), 'output')).toBe(true);
  });

  it('takes no connection from a stage output or a trigger', () => {
    expect(intoTask(stageNode, IDS.completed)).toBe(false);
    expect(intoTask(stageNode, IDS.exited)).toBe(false);
    expect(intoTask(node(caseManagementTriggerManifest), 'output')).toBe(false);
    expect(intoTask({ type: 'core.trigger.manual', category: 'trigger' }, 'output')).toBe(false);
    expect(intoTask({ type: 'uipath.timer-trigger', category: 'trigger' }, 'output')).toBe(false);
  });

  it('takes a connection from a host node drawn as a task', () => {
    expect(intoTask({ type: 'core.action.http', category: 'data-operations' }, 'output')).toBe(
      true
    );
  });

  it("leads to the next task, its stage's Complete or Exit, or another stage's entry", () => {
    expect(fromTask(node(caseStageTaskManifest), 'input')).toBe(true);
    expect(fromTask(stageNode, IDS.complete)).toBe(true);
    expect(fromTask(stageNode, IDS.exit)).toBe(true);
    expect(fromTask(stageNode, IDS.entry)).toBe(true);
  });

  it('leads into an event', () => {
    expect(fromTask(node(caseStageEventManifest), 'input')).toBe(true);
  });

  it("never leads into a stage's Start or a trigger", () => {
    expect(fromTask(stageNode, IDS.start)).toBe(false);
    expect(fromTask(node(caseManagementTriggerManifest), 'input')).toBe(false);
    expect(fromTask({ type: 'core.trigger.manual', category: 'trigger' }, 'input')).toBe(false);
  });

  it('leads into a host node drawn as a task', () => {
    expect(fromTask({ type: 'uipath.timer-activity', category: 'control-flow' }, 'input')).toBe(
      true
    );
  });
});

describe('caseStageEventManifest', () => {
  it('is a circle with an input and an output', () => {
    expect(caseStageEventManifest.display.shape).toBe('circle');
    expect(caseStageEventManifest.handleConfiguration.flatMap((group) => group.handles)).toEqual([
      expect.objectContaining({ id: 'input', type: 'target' }),
      expect.objectContaining({ id: 'output', type: 'source' }),
    ]);
  });

  it('takes a connection from a task, of any node type', () => {
    const from = (source: NodeManifest | { type: string; category?: string }, handleId: string) =>
      validateConnection({
        sourceNode: 'nodeType' in source ? node(source) : source,
        sourceHandle: { id: handleId, handleType: 'output' },
        targetNode: node(caseStageEventManifest),
        targetHandle: handle(caseStageEventManifest, 'input'),
      }).valid;

    expect(from(caseStageTaskManifest, 'output')).toBe(true);
    expect(from(caseStageEventManifest, 'output')).toBe(false);
    expect(from(caseManagementStageManifest, IDS.start)).toBe(false);
    expect(from({ type: 'core.action.http' }, 'output')).toBe(true);
    expect(from(caseManagementTriggerManifest, 'output')).toBe(false);
  });

  it("leads into a task or a stage's Complete or Exit", () => {
    const into = (target: NodeManifest, handleId: string) =>
      validateConnection({
        sourceNode: node(caseStageEventManifest),
        sourceHandle: handle(caseStageEventManifest, 'output'),
        targetNode: node(target),
        targetHandle: { id: handleId, handleType: 'input' },
      }).valid;

    expect(into(caseManagementStageManifest, IDS.exit)).toBe(true);
    expect(into(caseManagementStageManifest, IDS.complete)).toBe(true);
    expect(into(caseStageTaskManifest, 'input')).toBe(true);
    expect(into(caseManagementStageManifest, IDS.entry)).toBe(false);
    expect(into(caseManagementStageManifest, IDS.start)).toBe(false);
  });
});
