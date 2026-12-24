import { describe, expect, it } from 'vitest';
import {
  CASE_STAGE_EVENT_NODE_TYPE,
  caseManagementStageManifest,
  CASE_STAGE_CONTAINER_HANDLE_IDS as IDS,
} from './case-flow.manifest';
import { type StageConnectionNode, validateStageConnection } from './case-stage-connection';

const STAGE = caseManagementStageManifest.nodeType;
const NODES: StageConnectionNode[] = [
  { id: 'S1', type: STAGE },
  { id: 'S2', type: STAGE },
  // A real host node (any type) as a task of S1, beside a generic one.
  { id: 'agent', type: 'uipath.agent', parentId: 'S1' },
  { id: 'task', type: 'uipath.case.stage.task', parentId: 'S1' },
  { id: 'event', type: CASE_STAGE_EVENT_NODE_TYPE, parentId: 'S1' },
  { id: 'event2', type: CASE_STAGE_EVENT_NODE_TYPE, parentId: 'S1' },
  // A host event node: its own type, with the rule it stands for.
  { id: 'hostEvent', type: 'my.event', parentId: 'S1', data: { stageRule: { rule: 'api-event' } } },
  { id: 'other', type: 'uipath.agent', parentId: 'S2' },
  { id: 'free', type: 'uipath.agent' },
  { id: 'group', type: 'uipath.group' },
  { id: 'grouped', type: 'uipath.agent', parentId: 'group' },
  { id: 'nested', type: STAGE, parentId: 'S1' },
  { id: 'timer', type: 'uipath.timer-trigger', parentId: 'S1' },
  { id: 'schedule', type: 'uipath.schedule', category: 'trigger', parentId: 'S1' },
];
const getNode = (id: string) => NODES.find((n) => n.id === id);
const check = (source: string, sourceHandle: string, target: string, targetHandle: string) =>
  validateStageConnection({ source, sourceHandle, target, targetHandle }, getNode)?.valid;

describe('validateStageConnection', () => {
  it.each([
    ['Start to a task of its stage', 'S1', IDS.start, 'agent', 'input'],
    ['task to task in the same stage, any node type', 'agent', 'output', 'task', 'input'],
    ['task to its Complete', 'agent', 'output', 'S1', IDS.complete],
    ['task to its Exit', 'task', 'output', 'S1', IDS.exit],
    ['event to its Exit', 'event', 'output', 'S1', IDS.exit],
    ['event to its Complete', 'event', 'output', 'S1', IDS.complete],
    ['event to a task of its stage', 'event', 'output', 'task', 'input'],
    ['host event to its Complete', 'hostEvent', 'output', 'S1', IDS.complete],
    ['task to an event of its stage', 'agent', 'output', 'event', 'input'],
    ['task to another stage', 'agent', 'output', 'S2', IDS.entry],
  ])('allows %s', (_name, source, sourceHandle, target, targetHandle) => {
    expect(check(source, sourceHandle, target, targetHandle)).toBe(true);
  });

  it.each([
    ['Start to a task of another stage', 'S1', IDS.start, 'other', 'input'],
    ['Start to an event', 'S1', IDS.start, 'event', 'input'],
    ['task to a task of another stage', 'agent', 'output', 'other', 'input'],
    ['task to another stage Complete', 'agent', 'output', 'S2', IDS.complete],
    ['task to its own stage entry', 'agent', 'output', 'S1', IDS.entry],
    ['task to a node outside the stage', 'agent', 'output', 'free', 'input'],
    ['task to itself', 'agent', 'output', 'agent', 'input'],
    ['input to input between tasks', 'agent', 'input', 'task', 'input'],
    ['output to output between tasks', 'agent', 'output', 'task', 'output'],
    ['event to another stage', 'event', 'output', 'S2', IDS.entry],
    ['event to an event', 'event', 'output', 'event2', 'input'],
    ['Start to a host event', 'S1', IDS.start, 'hostEvent', 'input'],
    ['host event to another stage', 'hostEvent', 'output', 'S2', IDS.entry],
    ['outside node into an event', 'free', 'output', 'event', 'input'],
    ['event to a task of another stage', 'event', 'output', 'other', 'input'],
    ['event to another stage Exit', 'event', 'output', 'S2', IDS.exit],
    ['outside node into a task', 'free', 'output', 'agent', 'input'],
    ['another stage into a task', 'S2', IDS.completed, 'agent', 'input'],
    ['outside node into Exit', 'free', 'output', 'S1', IDS.exit],
    ['Start to a task output', 'S1', IDS.start, 'agent', 'output'],
    ['task input to its Complete', 'agent', 'input', 'S1', IDS.complete],
    ['event input to its Exit', 'event', 'input', 'S1', IDS.exit],
    ['task input to another stage', 'agent', 'input', 'S2', IDS.entry],
    ['Start to another handle of a task', 'S1', IDS.start, 'agent', 'out'],
    ['another handle of a task to its Exit', 'agent', 'in', 'S1', IDS.exit],
    ['Start to a stage inside the stage', 'S1', IDS.start, 'nested', 'input'],
    ['Start to a trigger inside the stage', 'S1', IDS.start, 'timer', 'input'],
    ['a trigger inside the stage to its Complete', 'timer', 'output', 'S1', IDS.complete],
    ['Start to a trigger-category node inside the stage', 'S1', IDS.start, 'schedule', 'input'],
    ['a task to a stage inside the stage', 'agent', 'output', 'nested', 'input'],
  ])('rejects %s', (_name, source, sourceHandle, target, targetHandle) => {
    const result = validateStageConnection({ source, sourceHandle, target, targetHandle }, getNode);
    expect(result?.valid).toBe(false);
    expect(result?.reason).toBeTruthy();
  });

  it.each([
    ['stage to stage', 'S1', IDS.completed, 'S2', IDS.entry],
    ['outside node into a stage entry', 'free', 'output', 'S1', IDS.entry],
    ['nodes in a non-stage parent', 'grouped', 'output', 'free', 'input'],
    ['an unknown node', 'missing', 'output', 'agent', 'input'],
  ])('leaves %s to the host', (_name, source, sourceHandle, target, targetHandle) => {
    expect(check(source, sourceHandle, target, targetHandle)).toBeUndefined();
  });

  it('rejects a stage child connection that names no handle', () => {
    for (const connection of [
      { source: 'agent', sourceHandle: null, target: 'S1', targetHandle: IDS.complete },
      { source: 'S1', sourceHandle: IDS.start, target: 'agent', targetHandle: null },
    ]) {
      expect(validateStageConnection(connection, getNode)?.valid).toBe(false);
    }
  });

  it('refuses a connection into a task that mixesRules flags, and only into a task', () => {
    const mixesRules = (c: { target: string }) => c.target === 'task';
    const into = { source: 'agent', sourceHandle: 'output', target: 'task', targetHandle: 'input' };
    expect(validateStageConnection(into, getNode, { mixesRules })).toEqual({
      valid: false,
      reason: 'A task runs in the sequence or on its own start rules, not both.',
    });
    const start = { source: 'S1', sourceHandle: IDS.start, target: 'task', targetHandle: 'input' };
    expect(validateStageConnection(start, getNode, { mixesRules })?.valid).toBe(false);
    const other = {
      source: 'task',
      sourceHandle: 'output',
      target: 'agent',
      targetHandle: 'input',
    };
    expect(validateStageConnection(other, getNode, { mixesRules })?.valid).toBe(true);
    const toEvent = {
      source: 'agent',
      sourceHandle: 'output',
      target: 'event',
      targetHandle: 'input',
    };
    expect(validateStageConnection(toEvent, getNode, { mixesRules: () => true })?.valid).toBe(true);
  });

  it('refuses a connection that closes a loop in the stage, given the edges', () => {
    const edges = [
      { source: 'S1', sourceHandle: IDS.start, target: 'agent', targetHandle: 'input' },
      { source: 'agent', sourceHandle: 'output', target: 'task', targetHandle: 'input' },
      { source: 'task', sourceHandle: 'output', target: 'event', targetHandle: 'input' },
      // Through the stage itself is no loop: Complete, then Start again.
      { source: 'event', sourceHandle: 'output', target: 'S1', targetHandle: IDS.complete },
      { source: 'task', sourceHandle: 'output', target: 'S1', targetHandle: IDS.exit },
      { source: 'S1', sourceHandle: IDS.start, target: 'task', targetHandle: 'input' },
    ];
    const loop = {
      source: 'event',
      sourceHandle: 'output',
      target: 'agent',
      targetHandle: 'input',
    };
    expect(validateStageConnection(loop, getNode, { edges })?.valid).toBe(true);
    const back = { source: 'task', sourceHandle: 'output', target: 'agent', targetHandle: 'input' };
    expect(validateStageConnection(back, getNode, { edges })?.valid).toBe(false);
    const forward = {
      source: 'agent',
      sourceHandle: 'output',
      target: 'event',
      targetHandle: 'input',
    };
    expect(validateStageConnection(forward, getNode, { edges })?.valid).toBe(true);
    // An event writes no order, so a loop through it is allowed.
    const viaEvent = {
      source: 'event',
      sourceHandle: 'output',
      target: 'task',
      targetHandle: 'input',
    };
    expect(validateStageConnection(viaEvent, getNode, { edges })?.valid).toBe(true);
    // task leads to Exit and Start leads to agent, but through the stage is no loop.
    const again = {
      source: 'agent',
      sourceHandle: 'output',
      target: 'task',
      targetHandle: 'input',
    };
    expect(validateStageConnection(again, getNode, { edges })?.valid).toBe(true);
  });

  it.each([
    'free',
    'nested',
    'timer',
    'schedule',
  ])('finds no loop in the stage through %s', (outside) => {
    const edges = [
      { source: 'agent', sourceHandle: 'output', target: outside, targetHandle: 'input' },
      { source: outside, sourceHandle: 'output', target: 'task', targetHandle: 'input' },
    ];
    const back = { source: 'task', sourceHandle: 'output', target: 'agent', targetHandle: 'input' };
    expect(validateStageConnection(back, getNode, { edges })?.valid).toBe(true);
  });

  it('takes the host stage check', () => {
    const nodes: StageConnectionNode[] = [
      { id: 'F', type: 'flow.stage' },
      { id: 't', type: 'uipath.agent', parentId: 'F' },
    ];
    const result = validateStageConnection(
      { source: 'F', sourceHandle: IDS.start, target: 't', targetHandle: 'input' },
      (id) => nodes.find((n) => n.id === id),
      { isStage: (n) => n.type === 'flow.stage' }
    );
    expect(result?.valid).toBe(true);
  });
});
