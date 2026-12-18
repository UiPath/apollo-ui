import { describe, expect, it } from 'vitest';
import type { DecisionGraphDecisionNode, DecisionGraphNode } from '../decisionGraphTypes';
import { veryLargeGraph, type GraphBody } from './decisionGraph.fixtures';
import { graphOf, nodesOf } from './graphActionsHost';

interface Row {
  node: DecisionGraphNode;
  depth: number;
  parent: DecisionGraphDecisionNode | undefined;
  ancestors: readonly string[];
}

const rowsOf = (
  nodes: readonly DecisionGraphNode[],
  depth = 0,
  parent?: DecisionGraphDecisionNode,
  ancestors: readonly string[] = []
): Row[] =>
  nodes.flatMap((node) => [
    { node, depth, parent, ancestors },
    ...(node.kind === 'decision'
      ? rowsOf(node.children, depth + 1, node, [...ancestors, node.id])
      : []),
  ]);

const ruleCountOf = (body: GraphBody | undefined): number =>
  typeof body === 'object' ? body.rules.length : 0;

describe('veryLargeGraph', () => {
  const graph = veryLargeGraph();
  const rows = rowsOf(graph.nodes);
  const decisions = rows.flatMap(({ node }) => (node.kind === 'decision' ? [node] : []));
  const references = rows.flatMap(({ node }) => (node.kind === 'reference' ? [node] : []));
  const tables = decisions.filter((node) => node.logic.kind === 'table');

  it('has the rows of a large real file', () => {
    expect(rows).toHaveLength(295);
    expect(decisions).toHaveLength(209);
    expect(references).toHaveLength(86);
  });

  it('has one top-level decision and eight levels', () => {
    expect(graph.nodes).toHaveLength(1);
    expect(graph.nodes[0]?.kind).toBe('decision');
    const perDepth = Array.from(
      { length: 8 },
      (_, depth) => rows.filter((row) => row.depth === depth).length
    );
    expect(perDepth).toEqual([1, 18, 68, 126, 57, 14, 9, 2]);
    expect(Math.max(...rows.map((row) => row.depth))).toBe(7);
  });

  it('numbers decisions in reading order and labels them by path', () => {
    expect(decisions.map((node) => node.id)).toEqual(decisions.map((_, index) => `d${index + 1}`));
    expect(decisions[0]?.label).toBe('Decision 1');
    for (const { node, parent } of rows) {
      if (node.kind !== 'decision' || !parent) continue;
      const position = parent.children.indexOf(node) + 1;
      expect(node.label).toBe(`${parent.label}.${position}`);
    }
  });

  it('splits logic into 104 tables and 105 others', () => {
    expect(tables).toHaveLength(104);
    expect(decisions.filter((node) => node.logic.kind === 'other')).toHaveLength(105);
    for (const node of decisions) {
      if (node.logic.kind === 'other') {
        expect(graph.bodies[node.id]).toBe(`Literal expression of ${node.label}`);
      }
    }
  });

  it('has 380 rules, the largest table 26, and each ruleCount matches its body', () => {
    const counts = tables.map((node) => (node.logic.kind === 'table' ? node.logic.ruleCount : 0));
    expect(counts.reduce((sum, count) => sum + count, 0)).toBe(380);
    expect(Math.max(...counts)).toBe(26);
    expect(Math.min(...counts)).toBeGreaterThan(0);
    for (const node of tables) {
      const logic = node.logic;
      expect(logic.kind === 'table' && logic.hitPolicy).toBe('unique');
      expect(logic.kind === 'table' && logic.ruleCount).toBe(ruleCountOf(graph.bodies[node.id]));
    }
  });

  it('points each reference at an earlier decision that is not an ancestor', () => {
    const position = new Map(rows.map(({ node }, index) => [node.id, index]));
    const labels = new Map(decisions.map((node) => [node.id, node.label]));
    const referenceIds = new Set<string>();
    for (const { node, parent, ancestors } of rows) {
      if (node.kind !== 'reference') continue;
      expect(parent).toBeDefined();
      expect(referenceIds.has(node.id)).toBe(false);
      referenceIds.add(node.id);
      expect(node.label).toBe(labels.get(node.targetId));
      const targetPosition = position.get(node.targetId);
      expect(targetPosition).toBeDefined();
      expect(targetPosition ?? Number.POSITIVE_INFINITY).toBeLessThan(position.get(node.id) ?? 0);
      expect(ancestors).not.toContain(node.targetId);
    }
  });

  it('never repeats a decision among the children of one parent', () => {
    for (const node of decisions) {
      const targets = node.children.map((child) =>
        child.kind === 'reference' ? child.targetId : child.id
      );
      expect(new Set(targets).size).toBe(targets.length);
    }
  });

  it('round-trips through the fixture host', () => {
    const model = graphOf(graph.nodes);
    expect(nodesOf(model)).toHaveLength(1);
    expect(rowsOf(nodesOf(model))).toHaveLength(295);
  });
});
