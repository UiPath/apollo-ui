import { cn } from '@uipath/apollo-wind';
import type React from 'react';
import type { TokenDiff } from './decisionTextDiff';
import type { Mark } from './marks';
import type { MarkFields } from './sentenceMarks';
import { tokenText } from './sentenceParts';
import {
  BAD_PART_CLASS,
  CHANGED_CHIP_CLASS,
  CHANGED_VALUE_CLASS,
  DECISION_LINK_CLASS,
  EDITABLE_VALUE_CLASS,
  EMPTY_OUTPUT_VALUE_CLASS,
  MARKED_CHIP_CLASS,
  OUTPUT_VALUE_CLASS,
  SELECTED_CHIP_CLASS,
  TOKEN_KIND_CLASS,
} from './sentenceStyles';
import type { SentenceToken } from './sentenceTypes';

/** The `Mark` fields a value chip paints; a field added to `Mark` fails to compile here until the chip decides on it. */
const chipMark = (mark: Mark | undefined) =>
  ({
    tone: mark?.tone,
    title: mark?.title,
    matched: mark?.matched,
    glyph: undefined,
    // The grid's review marks; the text view words a diff from its own `DiffRows` instead.
    review: undefined,
  }) satisfies MarkFields<Mark>;

/** A token's own look: an output's value in the link colour, or a dashed box when the cell is empty. */
const tokenClass = (token: SentenceToken, output: boolean): string => {
  if (token.kind !== 'value' || !output) return TOKEN_KIND_CLASS[token.kind];
  return token.text === '' ? EMPTY_OUTPUT_VALUE_CLASS : OUTPUT_VALUE_CLASS;
};

/** A cell's keyboard stop: its first value token, or its input without one, named by the hidden label `labelId`. */
export interface CellStop {
  token: SentenceToken;
  labelId: string;
  label: string;
  /** Whether Enter and Space start editing it, so it is a button; else it is a named group. */
  editable: boolean;
}

/** An input's link to the decision that produces it; the section resolves its click. */
export interface DecisionLink {
  decisionId: string;
  label: string;
  /** False when the input's cell stop opens it with Alt+Enter instead. */
  tabbable: boolean;
  editing: boolean;
}

const linkTabIndex = (link: DecisionLink, stop: CellStop | undefined, tabbable: boolean) => {
  if (stop) return tabbable ? 0 : -1;
  return link.tabbable ? 0 : -1;
};

export interface TokenChipProps {
  token: SentenceToken;
  mark: Mark | undefined;
  output: boolean;
  /** An empty output value's text. */
  emptyText: string;
  selected: boolean;
  /** In the selected rule, whose stops are all Tab stops. */
  inSelectedRule?: boolean;
  stop: CellStop | undefined;
  link: DecisionLink | undefined;
  /** The value's change in a diff. */
  change?: TokenDiff['change'];
  /** The value its rule's problem is about. */
  bad?: boolean;
}

const onLinkKeyDown = (event: React.KeyboardEvent<HTMLElement>, entersEdit: boolean) => {
  if (event.key !== ' ' && (event.key !== 'Enter' || entersEdit)) return;
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return;
  event.preventDefault();
  if (!event.repeat) event.currentTarget.click();
};

/** One token of a line, painted by its cell's mark. */
export const TokenChip: React.FC<TokenChipProps> = ({
  token,
  mark,
  output,
  emptyText,
  selected,
  inSelectedRule = false,
  stop,
  link,
  change,
  bad,
}) => {
  const isValue = token.kind === 'value';
  const { tone, title, matched } = chipMark(mark);
  if (link && !link.editing) {
    return (
      // biome-ignore lint/a11y/useSemanticElements: a button box cannot wrap across lines inside a sentence
      <span
        role="button"
        tabIndex={linkTabIndex(link, stop, selected || inSelectedRule)}
        onKeyDown={(event) => onLinkKeyDown(event, stop?.editable === true)}
        aria-label={link.label}
        aria-describedby={stop?.labelId}
        aria-current={(stop && selected) || undefined}
        data-stop={stop && ''}
        className={cn(
          tokenClass(token, output),
          DECISION_LINK_CLASS,
          stop && SELECTED_CHIP_CLASS,
          change && CHANGED_CHIP_CLASS
        )}
        data-selected={selected || undefined}
        data-change={change}
        data-rule-action="decision"
        data-decision-id={link.decisionId}
        data-kind={token.kind}
        data-column-id={token.columnId}
      >
        {output ? tokenText(token, emptyText) : tokenText(token)}
      </span>
    );
  }
  return (
    // biome-ignore lint/a11y/useAriaPropsSupportedByRole: a stop's span is a button or a group whenever it has a label
    <span
      className={cn(
        tokenClass(token, output),
        isValue && MARKED_CHIP_CLASS,
        (isValue || change) && CHANGED_CHIP_CLASS,
        isValue && !output && CHANGED_VALUE_CLASS,
        (isValue || stop) && SELECTED_CHIP_CLASS,
        isValue && !output && EDITABLE_VALUE_CLASS,
        isValue && BAD_PART_CLASS
      )}
      role={stop && (stop.editable ? 'button' : 'group')}
      tabIndex={stop && (selected || inSelectedRule ? 0 : -1)}
      aria-labelledby={stop?.labelId}
      aria-current={(stop && selected) || undefined}
      data-selected={selected || undefined}
      data-stop={stop && ''}
      data-kind={token.kind}
      data-column-id={token.columnId}
      data-decision-id={link?.decisionId}
      data-value-index={token.kind === 'value' ? token.index : undefined}
      data-tone={tone}
      data-change={change}
      data-bad={bad || undefined}
      data-mark-title={title}
      data-mark-matched={matched}
    >
      {output ? tokenText(token, emptyText) : tokenText(token)}
    </span>
  );
};
