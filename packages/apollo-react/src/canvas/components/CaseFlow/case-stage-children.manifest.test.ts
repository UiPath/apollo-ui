import { describe, expect, it } from 'vitest';
import type { NodeManifest } from '../../schema/node-definition';
import { nodeManifestSchema } from '../../schema/node-definition';
import { validateConnection } from '../../utils/constraint-validator';
import { caseManagementStageManifest, caseManagementTriggerManifest } from './case-flow.manifest';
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

  it('has no category, so the children never show in the add-node panel', () => {
    for (const manifest of caseStageChildManifests) {
      expect(manifest.category).toBeUndefined();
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

  it('never leads into an event or a trigger', () => {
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
