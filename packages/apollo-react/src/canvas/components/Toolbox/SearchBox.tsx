import {
  cn,
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  Spinner,
} from '@uipath/apollo-wind';
import { Loader2 } from 'lucide-react';
import { memo, useEffect, useRef } from 'react';

import { CanvasIcon } from '../../utils/icon-registry';
import { CanvasTooltip } from '../CanvasTooltip';

/**
 * The category the search is scoped to, shown in place of the search icon with
 * a way back out of it.
 */
export interface SearchBoxScope {
  /** The current category's name, shown on the chip. */
  label: string;
  /** Full path to the category, shown in the chip's tooltip. */
  path: string;
  /** Accessible name and tooltip of the back button, such as "Back to Connectors". */
  backLabel: string;
  onBack: () => void;
}

interface SearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  clear: () => void;
  placeholder?: string;
  /** Accessible name when the placeholder alone doesn't say what is searched. */
  ariaLabel?: string;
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
  /** Replaces the leading search icon with a back button and a category chip. */
  scope?: SearchBoxScope;
  /** Shown but inactive, as over a details view: it keeps the back button, and takes neither input nor focus. */
  readOnly?: boolean;
}

// Compact density: the field follows the host control height, and its clear button stays inside it.
// The clear icon has the toolbar icon size.
const SEARCH_GROUP_CLASS =
  'h-[min(calc(var(--spacing)*8),var(--apollo-control-height,calc(var(--spacing)*8)))] ' +
  'py-[max(0px,calc(var(--spacing)*1_-_max(0px,32px_-_var(--apollo-control-height,32px))/2))] ' +
  'future:h-[min(calc(var(--spacing)*9),var(--apollo-control-height,calc(var(--spacing)*9)))]';
const CLEAR_BUTTON_CLASS =
  'h-[min(calc(var(--spacing)*6),calc(var(--apollo-control-height,calc(var(--spacing)*7))_-_4px))] ' +
  '[&_svg]:size-[min(calc(var(--spacing)*4),var(--apollo-toolbar-icon-size,calc(var(--spacing)*4)))]';

export const SearchBox = memo(function SearchBox({
  value,
  onChange,
  clear,
  placeholder = 'Search...',
  ariaLabel,
  clearButtonAriaLabel = 'Clear search',
  inputRef: externalInputRef,
  onNavigationKeyDown,
  onBlur,
  activeDescendantId,
  listboxId,
  pending = false,
  pendingLabel = 'Searching',
  scope,
  readOnly = false,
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
      {/* Read-only takes the group's disabled look (wind's Input has no read-only look of its own),
          but a scope's back button still works, so with a scope only the input dims. */}
      <InputGroup className={cn(SEARCH_GROUP_CLASS, readOnly && !scope && 'opacity-50')}>
        <InputGroupAddon align="inline-start" focusControlOnClick={!readOnly}>
          {scope ? (
            <>
              {/* A pending search shows as a spinner in the back button, where the
                  search icon's spinner sits at the top level. Hovering or focusing
                  the button shows the chevron. It stays one button, so focus on it
                  survives the search ending. Escape on an open tooltip only closes
                  it, rather than also clearing the search or going back. */}
              <CanvasTooltip content={scope.backLabel} stopEscapePropagation>
                <InputGroupButton
                  icon
                  size="3xs"
                  aria-label={scope.backLabel}
                  // Keeps focus in the field, which drives the list.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={scope.onBack}
                  className="group/back"
                  data-testid="toolbox-search-back"
                >
                  {pending && (
                    <span
                      className="flex group-hover/back:hidden group-focus-visible/back:hidden"
                      data-testid="toolbox-search-pending"
                    >
                      <Loader2
                        aria-hidden="true"
                        className="size-4 size-list-icon-4 animate-spin text-muted-foreground"
                      />
                    </span>
                  )}
                  <span
                    className={
                      pending
                        ? 'hidden group-hover/back:flex group-focus-visible/back:flex'
                        : 'flex'
                    }
                  >
                    <CanvasIcon icon="chevron-left" size={16} />
                  </span>
                </InputGroupButton>
              </CanvasTooltip>
              {/* The button's label is "Back to …", so the busy state is announced here. */}
              <output className="sr-only">{pending ? pendingLabel : ''}</output>
              <CanvasTooltip content={scope.path} stopEscapePropagation>
                {/* The field's own label names the category, so the chip is not read twice. */}
                <span
                  aria-hidden="true"
                  className="max-w-26 truncate rounded border border-border px-1.5 text-xs leading-[min(20px,var(--apollo-host-font-s-line-height,20px))] text-foreground"
                  data-testid="toolbox-search-scope"
                >
                  {scope.label}
                </span>
              </CanvasTooltip>
            </>
          ) : pending ? (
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
          aria-label={ariaLabel}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onNavigationKeyDown}
          onBlur={onBlur}
          readOnly={readOnly}
          // Out of Tab's and the pointer's reach too. Not by preventing the press, which a host may
          // stop before React sees it; a click on the box skips an aria-disabled control.
          aria-disabled={readOnly || undefined}
          tabIndex={readOnly ? -1 : undefined}
          className={cn(readOnly && 'pointer-events-none', readOnly && scope && 'opacity-50')}
        />
        {value && !readOnly && (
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
