/**
 * Decision requirements diagrams for the track router's tests and stories, laid out the way the
 * DRD lays them out: one level per row, read bottom up (inputs on the base row, knowledge above
 * them, decisions on top), every node 64px tall at its element's width, rows 112px apart and
 * nodes 32px apart, all on the 16px grid.
 */

import type { NodeShape } from '../../../../../schema';

export type DrdKind = 'decision' | 'inputData' | 'knowledgeModel' | 'knowledgeSource';
export type DrdRequirement = 'information' | 'knowledge' | 'authority';

export type DrdNode = {
  id: string;
  kind: DrdKind;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type DrdEdge = {
  id: string;
  source: string;
  target: string;
  kind: DrdRequirement;
};

export type DrdGraph = { nodes: DrdNode[]; edges: DrdEdge[] };

const DRD_NODE_HEIGHT = 64;
export const DRD_WIDTH: Record<DrdKind, number> = {
  decision: 288,
  inputData: 240,
  knowledgeModel: 224,
  knowledgeSource: 224,
};
/** The outline each element is drawn with (`dmn-flow.manifest.ts`). */
export const DRD_SHAPE = {
  decision: 'rectangle',
  inputData: 'pill',
  knowledgeModel: 'clipped',
  knowledgeSource: 'document',
} as const satisfies Record<DrdKind, NodeShape>;
const GAP_X = 32;
const GAP_Y = 112;
const GRID = 16;

type Element = { id: string; kind: DrdKind; label: string };

/** Lays rows out top to bottom, each centred on the nearest grid line. */
function layRows(rows: Element[][]): DrdNode[] {
  const nodes: DrdNode[] = [];
  rows.forEach((row, r) => {
    const width = row.reduce((sum, e) => sum + DRD_WIDTH[e.kind], 0) + GAP_X * (row.length - 1);
    let x = Math.round(-width / 2 / GRID) * GRID;
    for (const e of row) {
      nodes.push({
        ...e,
        x,
        y: r * (DRD_NODE_HEIGHT + GAP_Y),
        width: DRD_WIDTH[e.kind],
        height: DRD_NODE_HEIGHT,
      });
      x += DRD_WIDTH[e.kind] + GAP_X;
    }
  });
  // Shift everything to positive coordinates.
  const minX = Math.min(...nodes.map((n) => n.x));
  return nodes.map((n) => ({ ...n, x: n.x - minX }));
}

const req = (source: string, target: string, kind: DrdRequirement = 'information'): DrdEdge => ({
  id: `${source}->${target}`,
  source,
  target,
  kind,
});

/**
 * The PACT review case (MST-19545): two inputs, each feeding both decisions. With one handle per
 * side the four lines leave from two points and merge.
 */
export const PACT_DRD: DrdGraph = {
  nodes: layRows([
    [
      { id: 'decision', kind: 'decision', label: 'Decision' },
      { id: 'decision3', kind: 'decision', label: 'Decision 3' },
    ],
    [
      { id: 'dezastru', kind: 'inputData', label: 'dezastru' },
      { id: 'valoare', kind: 'inputData', label: 'valoare' },
    ],
  ]),
  edges: [
    req('dezastru', 'decision'),
    req('dezastru', 'decision3'),
    req('valoare', 'decision'),
    req('valoare', 'decision3'),
  ],
};

/**
 * A 20-element claims DRD (the design's test graph): eight decisions on three levels, three
 * knowledge models, two knowledge sources and seven inputs, with lines that skip levels.
 */
export const CLAIMS_DRD: DrdGraph = {
  nodes: layRows([
    [{ id: 'root', kind: 'decision', label: 'Claim assessment' }],
    [
      { id: 'atype', kind: 'decision', label: 'Assessor type' },
      { id: 'universal', kind: 'decision', label: 'Universal rules' },
      { id: 'precheck', kind: 'decision', label: 'Pre-check rules' },
      { id: 'areq', kind: 'decision', label: 'Assessor required' },
    ],
    [
      { id: 'vuln', kind: 'decision', label: 'Customer vulnerability check' },
      { id: 'fraud', kind: 'decision', label: 'Fraud risk screening' },
      { id: 'complexity', kind: 'decision', label: 'Claim complexity' },
    ],
    [
      { id: 'guide', kind: 'knowledgeSource', label: 'Claims handling guide' },
      { id: 'arbitration', kind: 'knowledgeModel', label: 'Arbitration' },
      { id: 'fraudModel', kind: 'knowledgeModel', label: 'Fraud scoring model' },
      { id: 'bands', kind: 'knowledgeModel', label: 'Estimate bands' },
      { id: 'vulnCode', kind: 'knowledgeSource', label: 'Vulnerable customer code' },
    ],
    [
      { id: 'repair', kind: 'inputData', label: 'Repair flags' },
      { id: 'profile', kind: 'inputData', label: 'Customer profile' },
      { id: 'history', kind: 'inputData', label: 'Claim history' },
      { id: 'loss', kind: 'inputData', label: 'Loss cause' },
      { id: 'policy', kind: 'inputData', label: 'Policy cover' },
      { id: 'damage', kind: 'inputData', label: 'Damage signals' },
      { id: 'estimate', kind: 'inputData', label: 'Total estimate' },
    ],
  ]),
  edges: [
    req('universal', 'root'),
    req('precheck', 'root'),
    req('areq', 'root'),
    req('atype', 'root'),
    req('fraud', 'universal'),
    req('repair', 'universal'),
    req('loss', 'universal'),
    req('loss', 'precheck'),
    req('damage', 'precheck'),
    req('arbitration', 'precheck', 'knowledge'),
    req('damage', 'areq'),
    req('estimate', 'areq'),
    req('complexity', 'areq'),
    req('arbitration', 'areq', 'knowledge'),
    req('loss', 'atype'),
    req('damage', 'atype'),
    req('vuln', 'atype'),
    req('arbitration', 'atype', 'knowledge'),
    req('guide', 'atype', 'authority'),
    req('history', 'fraud'),
    req('policy', 'fraud'),
    req('fraudModel', 'fraud', 'knowledge'),
    req('estimate', 'complexity'),
    req('damage', 'complexity'),
    req('bands', 'complexity', 'knowledge'),
    req('profile', 'vuln'),
    req('vulnCode', 'vuln', 'authority'),
    req('guide', 'arbitration', 'authority'),
  ],
};
