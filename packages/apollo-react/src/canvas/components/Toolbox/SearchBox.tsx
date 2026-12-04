import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Spinner,
} from '@uipath/apollo-wind';
import { memo, useEffect, useRef } from 'react';

import { CanvasIcon } from '../../utils/icon-registry';

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  clear: () => void;
  placeholder?: string;
  clearButtonAriaLabel?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onNavigationKeyDown?: (e: React.KeyboardEvent) => void;
  onBlur?: () => void;
  activeDescendantId?: string;
  /** Id of the listbox the field controls; omit while no listbox is mounted. */
  listboxId?: string;
  /**
   * A search request is in flight. Swaps the leading search icon for a
   * same-sized spinner so the busy signal lives in the field, not on the rows.
   */
  pending?: boolean;
  /** Accessible name for the pending spinner. */
  pendingLabel?: string;
}

// Compact density: the field follows the host control height, and its clear button stays inside it.
const SEARCH_GROUP_CLASS =
  'h-[min(calc(var(--spacing)*8),var(--apollo-control-height,calc(var(--spacing)*8)))] ' +
  'py-[min(calc(var(--spacing)*1),var(--apollo-row-padding-y,calc(var(--spacing)*1)))] ' +
  'future:h-[min(calc(var(--spacing)*9),var(--apollo-control-height,calc(var(--spacing)*9)))]';
const CLEAR_BUTTON_CLASS =
  'h-[min(calc(var(--spacing)*6),calc(var(--apollo-control-height,calc(var(--spacing)*7))_-_4px))]';

export const SearchBox = memo(function SearchBox({
  value,
  onChange,
  clear,
  placeholder = 'Search...',
  clearButtonAriaLabel = 'Clear search',
  inputRef: externalInputRef,
  onNavigationKeyDown,
  onBlur,
  activeDescendantId,
  listboxId,
  pending = false,
  pendingLabel = 'Searching',
}: SearchBoxProps) {
  const internalRef = useRef<HTMLInputElement>(null);
  const inputRef = externalInputRef ?? internalRef;

  useEffect(() => {
    inputRef.current?.focus();
  }, [inputRef]);

  return (
    // The form wrapper only swallows Enter, so a Toolbox embedded in a
    // consumer's form can't submit it from the search field.
    <form
      autoComplete="off"
      className="w-full"
      onSubmit={(e) => e.preventDefault()}
      data-testid="toolbox-search"
    >
      {/* One step below Wind's stock field height in both theme families: the
          picker stacks quick actions, a title and the field above the list, so
          the roomier default costs list rows the panel can't spare. */}
      <InputGroup className={SEARCH_GROUP_CLASS}>
        <InputGroupAddon align="inline-start">
          {pending ? (
            // Same 16px footprint as the search icon, so toggling it never
            // shifts the input or the clear button.
            <Spinner size="sm" label={pendingLabel} data-testid="toolbox-search-pending" />
          ) : (
            <CanvasIcon icon="search" size={16} />
          )}
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          autoComplete="off"
          type="text"
          role="combobox"
          aria-controls={listboxId}
          aria-expanded={!!listboxId}
          aria-activedescendant={activeDescendantId}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onNavigationKeyDown}
          onBlur={onBlur}
        />
        {value && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              icon
              size="3xs"
              className={CLEAR_BUTTON_CLASS}
              aria-label={clearButtonAriaLabel}
              onClick={clear}
            >
              <CanvasIcon icon="x" size={16} />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
    </form>
  );
});
