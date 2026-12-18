import type React from 'react';
import type { HitPolicyPick } from './hitPolicyMenu';

/** A column's name inside a sentence; `columnId` is the input's or output's id, and an input another decision produces names that decision. */
export type SentenceNameToken =
  | { kind: 'input'; columnId: string; text: string; producedBy?: string }
  | { kind: 'output'; columnId: string; text: string };

/** A cell's value inside a sentence, and its `index` among the cell's values, 0 for an outcome. */
export interface SentenceValueToken {
  kind: 'value';
  columnId: string;
  index: number;
  text: string;
}

/** A column name or a cell value inside a sentence. */
export type SentenceToken = SentenceNameToken | SentenceValueToken;

/** A translated sentence: text runs and tokens in reading order. */
export type SentencePart = string | SentenceToken;

/** One condition line of a row. */
export interface SentenceLine {
  columnId: string;
  parts: readonly SentencePart[];
}

/** One row of the table, worded. */
export interface SentenceRule {
  /** Unique among the rules, and the key of its row in `TableMarks.rows`. */
  rowId: string;
  /** The rule's name, shown as the card's title; a blank name shows none. */
  name?: string;
  /** The row's outputs, shown first. */
  heading: readonly SentencePart[];
  /** The sentence of the rule's conditions, e.g. "when age is between 25 and 60 and income is at least 40000" or "in every case". Hosts should word every condition here; `lines` stays for older hosts. */
  lead: readonly SentencePart[];
  /** One line per condition below the lead; empty when the lead words them all, as hosts should. Kept for older hosts. */
  lines: readonly SentenceLine[];
}

/** An input or output of a band, by its column's id and name, with the host's type of it. */
export interface SentenceBandColumn<Type> {
  id: string;
  name: string;
  type: Type;
  /** For an input another decision produces, that decision's name; the add-condition menu words it under the input. */
  outcomeOf?: string;
}

/** A band column as the view draws it, with its type's glyph. */
export interface BandColumnView extends Omit<SentenceBandColumn<unknown>, 'type'> {
  icon: React.ReactNode;
}

/** A labelled run of columns shown above the rules. */
export interface SentenceBand {
  id: string;
  label: string;
  columns: readonly BandColumnView[];
}

/** The decision table the view reads: its hit policy, its columns and its rules worded as sentences. */
export interface DecisionTextTable<Policy, Total, Type> {
  hitPolicy: HitPolicyPick<Policy, Total>;
  inputs: readonly SentenceBandColumn<Type>[];
  outputs: readonly SentenceBandColumn<Type>[];
  rules: readonly SentenceRule[];
}

/** A cell, addressed as the grid's marks address it. */
export interface SentenceCellId {
  rowId: string;
  columnId: string;
}

/** One value of a cell: the cell, and the value's `index` among the cell's values, 0 for an outcome. */
export interface SentenceValueId extends SentenceCellId {
  index: number;
}

/** A rule, or one of its cells. */
export type SentenceSelection =
  | { kind: 'rule'; rowId: string }
  | ({ kind: 'cell' } & SentenceCellId);

/** A box on a source page, in the extraction's page coordinates. */
export interface CitationBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The document a citation was read from. */
export interface SentenceCitationSource {
  id: string;
  /** Shown, e.g. "UM policy". */
  name: string;
}

/** What every citation may carry besides its place. */
export interface CitationDetails {
  source?: SentenceCitationSource;
  /** The cited text, shown in full on its line, clipped to a single line. */
  quote?: string;
}

/** Where a decision or rule was read from, as the extraction's `uipdm:sourceRef` names it: a page, a box on it, or a block and its box. */
export type SentenceCitation = CitationDetails &
  (
    | { kind: 'page'; page: number }
    | { kind: 'box'; page: number; box: CitationBox }
    | { kind: 'block'; page: number; blockId: number; box: CitationBox }
    /** Several boxes on one page, as a DMN `uipath:sourceRef` gives them. */
    | { kind: 'boxes'; page: number; boxes: readonly CitationBox[] }
  );

/** A host's hint on a rule, shown under its sentence: a hint for the next step, or information. */
export interface SentenceRuleHint {
  kind: 'hint' | 'info';
  text: string;
}

/** Opens a citation's source in the host's document viewer. */
export type OpenCitation = (citation: SentenceCitation) => void;

/** A table's citations: none, or the decision's and each rule's by row id, each a list, opened by the host. */
export type DecisionTextCitations =
  | { kind: 'none' }
  | {
      kind: 'cited';
      decision: readonly SentenceCitation[];
      rules: ReadonlyMap<string, readonly SentenceCitation[]>;
      onOpenCitation: OpenCitation;
    };
