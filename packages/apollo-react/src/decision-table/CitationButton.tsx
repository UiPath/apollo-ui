import { Button, cn } from '@uipath/apollo-wind';
import { FileText, Quote } from 'lucide-react';
import type React from 'react';
import { CITATION_LINE_CLASS, CITATION_LINES_CLASS, CITATION_TEXT_CLASS } from './sentenceStyles';
import type { OpenCitation, SentenceCitation } from './sentenceTypes';

/** What a citation is the source of: a rule by its 1-based position, a named decision, or the table's own decision. */
export type CitationOwner =
  | { kind: 'rule'; position: number }
  | { kind: 'decision'; name: string }
  | { kind: 'table' };

/** A citation's strings. */
export interface CitationLabels {
  /** A citation's action, e.g. "Open source 2 of rule 4, page 3", or "Open source of rule 4, UM policy, page 3" with a source; numbered only among its owner's citations on the same page. */
  openCitation: (
    owner: CitationOwner,
    page: number,
    index: number | null,
    source?: string
  ) => string;
  /** A shown citation's page, e.g. "Page 3". */
  citationPage: (page: number) => string;
  /** A citation's source and page, e.g. "UM policy, p. 6". */
  citationSourcePage: (source: string, page: number) => string;
  /** A citation's quote before its place, e.g. "\"Prior authorization applies\" · Page 3". */
  citationQuote: (quote: string, place: string) => string;
}

/** A citation's source name, or undefined when it has none or a blank one. */
const sourceNameOf = (citation: SentenceCitation): string | undefined =>
  citation.source?.name.trim() || undefined;

/** The text a citation shows: its quote and source, its source and page, its quote and page, else its page; a blank quote or source name counts as none. */
export const citationText = (
  citation: SentenceCitation,
  labels: Pick<CitationLabels, 'citationPage' | 'citationSourcePage' | 'citationQuote'>
): string => {
  const { page } = citation;
  const quote = citation.quote?.trim();
  const source = sourceNameOf(citation);
  const place = source ? labels.citationSourcePage(source, page) : labels.citationPage(page);
  return quote ? labels.citationQuote(quote, place) : place;
};

interface CitationLineProps {
  citation: SentenceCitation;
  owner: CitationOwner;
  /** Its 1-based place among its owner's citations on the same page, or null when it is the only one there. */
  index: number | null;
  /** Its 0-based place among all of its owner's citations. */
  position: number;
  onOpen: OpenCitation;
  /** -1 while a roving stop holds the tab order. */
  tabIndex: 0 | -1;
  labels: CitationLabels;
  dataTestId: string;
}

const indexOf = (citations: readonly SentenceCitation[], at: number): number | null => {
  const page = citations[at]?.page;
  const shared = citations.filter((citation) => citation.page === page).length;
  return shared > 1
    ? citations.slice(0, at + 1).filter((citation) => citation.page === page).length
    : null;
};

export interface CitationLinesProps
  extends Omit<CitationLineProps, 'citation' | 'index' | 'position' | 'dataTestId'>,
    Omit<React.ComponentProps<'ul'>, 'children' | 'onOpen' | 'tabIndex'> {
  citations: readonly SentenceCitation[];
  /** The first line's test id; the others add `-{position}`. */
  dataTestId: string;
}

/** A citation as a line of text that opens its source: its quote and source, else its source and page, else its page. */
const CitationLine: React.FC<CitationLineProps> = ({
  citation,
  owner,
  index,
  position,
  onOpen,
  tabIndex,
  labels,
  dataTestId,
}) => {
  const text = citationText(citation, labels);
  const Icon = citation.quote?.trim() ? Quote : FileText;
  return (
    <Button
      variant="ghost"
      size="3xs"
      tabIndex={tabIndex}
      title={text}
      // The visible text starts the name, so a voice user can say what they see.
      aria-label={`${text}, ${labels.openCitation(owner, citation.page, index, sourceNameOf(citation))}`}
      className={CITATION_LINE_CLASS}
      data-rule-action="citation"
      data-citation-index={position}
      data-testid={dataTestId}
      onClick={() => onOpen(citation)}
    >
      <Icon aria-hidden />
      <span aria-hidden className={CITATION_TEXT_CLASS}>
        {text}
      </span>
    </Button>
  );
};

/** One line for each citation, under a rule's sentence or a decision's header. */
export const CitationLines: React.FC<CitationLinesProps> = ({
  citations,
  owner,
  onOpen,
  tabIndex,
  labels,
  dataTestId,
  className,
  ...list
}) => (
  <ul className={cn(CITATION_LINES_CLASS, className)} {...list}>
    {citations.map((citation, position) => (
      <li key={`${citation.kind}-${citation.page}-${position}`} className="flex min-w-0">
        <CitationLine
          citation={citation}
          owner={owner}
          index={indexOf(citations, position)}
          position={position}
          onOpen={onOpen}
          tabIndex={tabIndex}
          labels={labels}
          dataTestId={position === 0 ? dataTestId : `${dataTestId}-${position}`}
        />
      </li>
    ))}
  </ul>
);
