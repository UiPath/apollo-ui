import { describe, expect, it } from 'vitest';
import { NodeTypeRegistry } from '../../core';
import type { NodeManifest } from '../../schema/node-definition';
import { nodeManifestSchema } from '../../schema/node-definition';
import { validateConnection } from '../../utils/constraint-validator';
import {
  caseFlowCategories,
  caseFlowManifest,
  caseManagementStageManifest,
  caseManagementTriggerManifest,
} from './case-flow.manifest';
import {
  caseStageChildManifests,
  caseStageEventManifest,
  caseStageTaskManifest,
} from './case-stage-children.manifest';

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

describe('caseStageChildManifests', () => {
  it.each(
    caseStageChildManifests.map((manifest) => [manifest.nodeType, manifest])
  )('parses the %s node manifest', (_nodeType, manifest) => {
    expect(() => nodeManifestSchema.parse(manifest)).not.toThrow();
  });

  it('keeps the children out of the add-node options', () => {
    const registry = new NodeTypeRegistry();
    registry.registerManifest(
      [...caseFlowManifest.nodes, ...caseStageChildManifests],
      caseFlowCategories
    );

    const offered = registry.getNodeOptions({ flattenAll: true }).map((item) => item.id);
    expect(offered).toContain(caseManagementStageManifest.nodeType);
    for (const manifest of caseStageChildManifests) {
      expect(offered).not.toContain(manifest.nodeType);
      expect(registry.getManifest(manifest.nodeType)).toBeDefined();
    }
  });
});

describe('caseStageTaskManifest', () => {
  it('is a square with an input and an output', () => {
    expect(caseStageTaskManifest.display.shape).toBe('square');
    expect(handle(caseStageTaskManifest, 'input').type).toBe('target');
    expect(handle(caseStageTaskManifest, 'output').type).toBe('source');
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

  it('leads only into a stage', () => {
    expect(connects(caseStageEventManifest, caseManagementStageManifest)).toBe(true);
    expect(connects(caseStageEventManifest, caseStageTaskManifest)).toBe(false);
  });
});
