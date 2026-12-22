import type {
  DecisionGraphDecisionNode,
  DecisionGraphLogic,
  DecisionGraphNode,
} from '../decisionGraphTypes';
import type { Mark } from '../marks';
import { EDITABLE_TABLE, type EditableTable } from './editableSentences.fixtures';

/** A decision's body in a fixture graph: a table, or the text standing for logic that is not one. */
export type GraphBody = EditableTable | string;

export interface GraphFixture {
  nodes: readonly DecisionGraphNode[];
  bodies: Readonly<Record<string, GraphBody>>;
}

const UNIQUE_TABLE: DecisionGraphLogic = {
  kind: 'table',
  hitPolicy: 'unique',
  ruleCount: EDITABLE_TABLE.rules.length,
};

const decision = (
  id: string,
  label: string,
  children: readonly DecisionGraphNode[] = [],
  extra: Pick<Partial<DecisionGraphDecisionNode>, 'logic' | 'mark'> = {}
): DecisionGraphDecisionNode => ({
  kind: 'decision',
  id,
  label,
  logic: UNIQUE_TABLE,
  children,
  ...extra,
});

const reference = (id: string, label: string, targetId: string): DecisionGraphNode => ({
  kind: 'reference',
  id,
  label,
  targetId,
});

/** `count` rules cycling through the editable table's, each with its own id. */
export const tableOf = (count: number): EditableTable => ({
  ...EDITABLE_TABLE,
  rules: Array.from({ length: count }, (_, index) => index).flatMap((index) => {
    const rule = EDITABLE_TABLE.rules[index % EDITABLE_TABLE.rules.length];
    return rule ? [{ ...rule, rowId: `r${index + 1}` }] : [];
  }),
});

export const EMPTY_GRAPH: GraphFixture = { nodes: [], bodies: {} };

export const SINGLE_DECISION: GraphFixture = {
  nodes: [decision('risk', 'Risk')],
  bodies: { risk: EDITABLE_TABLE },
};

/** Eligibility and Pricing both require Risk: drawn under Eligibility, referenced under Pricing. */
export const SHARED_DEPENDENCY: GraphFixture = {
  nodes: [
    decision('eligibility', 'Eligibility', [
      decision('risk', 'Risk'),
      decision('net-income', 'Net income'),
    ]),
    decision('pricing', 'Pricing', [reference('pricing-risk', 'Risk', 'risk')]),
  ],
  bodies: {
    eligibility: EDITABLE_TABLE,
    risk: EDITABLE_TABLE,
    'net-income': EDITABLE_TABLE,
    pricing: EDITABLE_TABLE,
  },
};

/** Approval requires Limit, which requires Approval: the cycle ends in a reference. */
export const CYCLE: GraphFixture = {
  nodes: [
    decision('approval', 'Approval', [
      decision('limit', 'Limit', [reference('limit-approval', 'Approval', 'approval')]),
    ]),
  ],
  bodies: { approval: EDITABLE_TABLE, limit: EDITABLE_TABLE },
};

/** A decision whose logic is a literal expression, not a table. */
export const NOT_A_TABLE: GraphFixture = {
  nodes: [
    decision('offer', 'Offer', [
      decision('discount', 'Discount rate', [], { logic: { kind: 'other' } }),
    ]),
  ],
  bodies: {
    offer: EDITABLE_TABLE,
    discount: "This decision isn't a decision table. Open it on the diagram to edit it.",
  },
};

const ERROR_MARK: Mark = { tone: 'error', title: 'Rules 1 and 3 overlap', glyph: true };
const WARNING_MARK: Mark = { tone: 'warning', title: 'No rule covers age 60', glyph: true };

/** Headings marked with an error and a warning, each pointing at a rule. */
export const MARKED: GraphFixture = {
  nodes: [
    decision(
      'eligibility',
      'Eligibility',
      [decision('risk', 'Risk', [], { mark: { kind: 'rule', mark: WARNING_MARK, rowId: 'r20' } })],
      {
        mark: { kind: 'rule', mark: ERROR_MARK, rowId: 'r3' },
        logic: { kind: 'table', hitPolicy: 'unique', ruleCount: 30 },
      }
    ),
  ],
  bodies: { eligibility: tableOf(30), risk: { ...tableOf(30) } },
};

/** `decisions` decisions of `rulesEach` rules, nested in threes, every fifth one reusing the first. */
export const largeGraph = (decisions: number, rulesEach: number): GraphFixture => {
  const table = tableOf(rulesEach);
  const bodies: Record<string, GraphBody> = {};
  const node = (index: number): DecisionGraphDecisionNode => {
    const id = `d${index + 1}`;
    bodies[id] = table;
    const children: DecisionGraphNode[] = [];
    for (let child = index * 3 + 1; child <= index * 3 + 3 && child < decisions; child++) {
      children.push(node(child));
    }
    if (index > 0 && index % 5 === 0) children.push(reference(`${id}-uses-d1`, 'Decision 1', 'd1'));
    return decision(id, `Decision ${index + 1}`, children, {
      logic: { kind: 'table', hitPolicy: 'unique', ruleCount: rulesEach },
    });
  };
  return { nodes: [node(0)], bodies };
};

const VERY_LARGE_DECISIONS_PER_DEPTH = [1, 16, 52, 82, 36, 12, 8, 2] as const;
const VERY_LARGE_REFERENCES_PER_DEPTH = [0, 2, 16, 44, 21, 2, 1, 0] as const;
const VERY_LARGE_TABLES = 104;
const VERY_LARGE_LARGEST_TABLE = { index: 41, rules: 26 } as const;

interface GraphSlot {
  isReference: boolean;
  parent: number;
}

/**
 * A graph with the shape of a large real DMN file: 295 rows over 8 levels, 209 decisions (104
 * tables with 380 rules, the largest 26) and 86 references, each to an earlier decision that is
 * not an ancestor, so the drawing has no loop.
 */
export const veryLargeGraph = (): GraphFixture => {
  const levels: GraphSlot[][] = VERY_LARGE_DECISIONS_PER_DEPTH.map((decisions, depth) => {
    const references = VERY_LARGE_REFERENCES_PER_DEPTH[depth] ?? 0;
    const count = decisions + references;
    const parents = VERY_LARGE_DECISIONS_PER_DEPTH[depth - 1] ?? 1;
    return Array.from({ length: count }, (_, index) => ({
      isReference:
        Math.floor(((index + 1) * references) / count) > Math.floor((index * references) / count),
      parent: Math.floor((index * parents) / count),
    }));
  });
  const childSlots = (depth: number, parentIndex: number): GraphSlot[] =>
    (levels[depth] ?? []).filter((slot) => slot.parent === parentIndex);

  const bodies: Record<string, GraphBody> = {};
  const decisionsSeen: { id: string; label: string }[] = [];
  const nextIndexAtDepth: number[] = levels.map(() => 0);
  let referenceCount = 0;

  const build = (
    depth: number,
    label: string,
    ancestors: readonly string[]
  ): DecisionGraphDecisionNode => {
    const decisionIndex = decisionsSeen.length;
    const id = `d${decisionIndex + 1}`;
    decisionsSeen.push({ id, label });
    const isTable =
      Math.floor(((decisionIndex + 1) * VERY_LARGE_TABLES) / 209) >
      Math.floor((decisionIndex * VERY_LARGE_TABLES) / 209);
    const tableIndex = Math.floor((decisionIndex * VERY_LARGE_TABLES) / 209);
    const parentIndexAtDepth = nextIndexAtDepth[depth] ?? 0;
    nextIndexAtDepth[depth] = parentIndexAtDepth + 1;
    const children: DecisionGraphNode[] = [];
    const targeted = new Set<string>();
    const slots = childSlots(depth + 1, parentIndexAtDepth);
    const path = [...ancestors, id];
    slots.forEach((slot, slotIndex) => {
      if (slot.isReference) {
        const candidates = decisionsSeen.filter(
          (seen) => !path.includes(seen.id) && !targeted.has(seen.id)
        );
        const target = candidates[(referenceCount * 37) % candidates.length];
        if (!target) throw new Error(`No decision for a reference under ${id}`);
        referenceCount += 1;
        targeted.add(target.id);
        children.push(reference(`ref${referenceCount}`, target.label, target.id));
        return;
      }
      const child = build(depth + 1, `${label}.${slotIndex + 1}`, path);
      targeted.add(child.id);
      children.push(child);
    });
    if (!isTable) {
      bodies[id] = `Literal expression of ${label}`;
      return decision(id, label, children, { logic: { kind: 'other' } });
    }
    const ruleCount =
      tableIndex === VERY_LARGE_LARGEST_TABLE.index
        ? VERY_LARGE_LARGEST_TABLE.rules
        : 1 + (tableIndex % 6);
    bodies[id] = tableOf(ruleCount);
    return decision(id, label, children, {
      logic: { kind: 'table', hitPolicy: 'unique', ruleCount },
    });
  };
  return { nodes: [build(0, 'Decision 1', [])], bodies };
};
