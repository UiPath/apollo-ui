import { Button, cn } from '@uipath/apollo-wind';
import type React from 'react';
import type { ColumnFieldData } from './ColumnPopover';
import type { ColumnTypeOption } from './columnTypes';
import { PopoverHeader } from './PopoverHeader';
import { POPOVER_CLASS } from './sentenceStyles';
import type { SentenceBand } from './sentenceTypes';

/** The card's strings. */
export interface ColumnCardLabels {
  columnCardType: string;
  columnCardValues: string;
  columnCardValuesAny: string;
  columnCardReadBy: string;
  columnCardSetBy: string;
  columnCardRuleCount: (count: number) => string;
  columnCardEdit: string;
  columnCardRemoveInput: string;
  columnCardRemoveOutput: string;
}

export interface ColumnCardProps<Type> {
  column: SentenceBand['columns'][number];
  field: ColumnFieldData<Type>;
  types: readonly ColumnTypeOption<Type>[];
  /** How many rules read an input or set an output. */
  ruleCount: number;
  title: string;
  onRename: () => void;
  /** Without it the card offers no Remove. */
  onRemove: (() => void) | undefined;
  labels: ColumnCardLabels;
  /** Derived ids: `-rule-count`, `-rename`, `-remove`. */
  dataTestId: string;
}

const DEFINITION_ROW_CLASS = 'contents';
const TERM_CLASS = 'text-foreground-de-emp';
const DEFINITION_CLASS = 'min-w-0 break-words text-end text-foreground';
const ACTIONS_CLASS = '-mx-1 flex flex-col border-t border-border-de-emp pt-1.5';
const ACTION_CLASS = 'w-full justify-start px-1';
/** The ghost button greys its text under `future:`, so the red needs the `future:` variants too. */
const REMOVE_ACTION_CLASS =
  'text-error-text hover:text-error-text future:text-error-text future:hover:text-error-text';

/** What a click on a band chip opens first: the column's type, its values and how many rules read or set it, with Edit and Remove. */
export const ColumnCard = <Type,>({
  column,
  field,
  types,
  ruleCount,
  title,
  onRename,
  onRemove,
  labels,
  dataTestId,
}: ColumnCardProps<Type>): React.JSX.Element => {
  const typeLabel = types.find((option) => option.type === field.type)?.label ?? '-';
  const values = field.allowedValues?.trim() || labels.columnCardValuesAny;
  const input = field.kind === 'input';
  return (
    <div className={POPOVER_CLASS}>
      <PopoverHeader icon={column.icon} column={title} />
      <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-xs">
        <div className={DEFINITION_ROW_CLASS}>
          <dt className={TERM_CLASS}>{labels.columnCardType}</dt>
          <dd className={DEFINITION_CLASS}>{typeLabel}</dd>
        </div>
        <div className={DEFINITION_ROW_CLASS}>
          <dt className={TERM_CLASS}>{labels.columnCardValues}</dt>
          <dd className={DEFINITION_CLASS}>{values}</dd>
        </div>
        <div className={DEFINITION_ROW_CLASS}>
          <dt className={TERM_CLASS}>{input ? labels.columnCardReadBy : labels.columnCardSetBy}</dt>
          <dd className={DEFINITION_CLASS} data-testid={`${dataTestId}-rule-count`}>
            {labels.columnCardRuleCount(ruleCount)}
          </dd>
        </div>
      </dl>
      <div className={ACTIONS_CLASS}>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={ACTION_CLASS}
          autoFocus
          onClick={onRename}
          data-last-action={!onRemove || undefined}
          data-testid={`${dataTestId}-rename`}
        >
          {labels.columnCardEdit}
        </Button>
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(ACTION_CLASS, REMOVE_ACTION_CLASS)}
            onClick={onRemove}
            data-last-action
            data-testid={`${dataTestId}-remove`}
          >
            {input ? labels.columnCardRemoveInput : labels.columnCardRemoveOutput}
          </Button>
        )}
      </div>
    </div>
  );
};
