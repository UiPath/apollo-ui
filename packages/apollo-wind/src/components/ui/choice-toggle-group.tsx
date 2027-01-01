import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib';

const ARROW_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

type ChoiceToggleGroupShape = 'segmented' | 'chips';

interface ChoiceToggleOption {
  label: React.ReactNode;
  value: string | number | boolean;
  disabled?: boolean;
  /** Short badge on the option, such as a recommendation marker. */
  tag?: React.ReactNode;
}

interface ChoiceToggleGroupCommonProps {
  shape: ChoiceToggleGroupShape;
  options: ChoiceToggleOption[];
  /** Most options a multiple group can hold; the rest disable until one is cleared. */
  maxSelected?: number;
  /** Id prefix of the items; each item is `${id}-${option.value}`. */
  id: string;
  disabled?: boolean;
  'aria-labelledby'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  'aria-errormessage'?: string;
  onBlur?: () => void;
}

type ChoiceToggleGroupProps = ChoiceToggleGroupCommonProps &
  (
    | { multiple?: false; value: string | undefined; onValueChange: (value: string) => void }
    | { multiple: true; value: string[]; onValueChange: (value: string[]) => void }
  );

/** Segmented or chip options. Single keeps radio semantics, multiple keeps toggle semantics. */
export function ChoiceToggleGroup(props: ChoiceToggleGroupProps) {
  const { shape, options, id, disabled, onBlur, maxSelected } = props;
  const arrowKeyRef = React.useRef(false);
  const selected = props.multiple ? props.value : [];
  // Stored values that no option shows have no chip to clear, so they never lock the group.
  const shown = selected.filter((value) => options.some((o) => String(o.value) === value));
  const atMax = props.multiple && maxSelected !== undefined && shown.length >= maxSelected;
  const aria = {
    'aria-labelledby': props['aria-labelledby'],
    'aria-invalid': props['aria-invalid'],
    'aria-describedby': props['aria-describedby'],
    'aria-errormessage': props['aria-errormessage'],
  };
  const isChips = shape === 'chips';
  const groupClassName = cn(
    'max-w-full',
    isChips ? 'flex-wrap gap-y-3 overflow-visible' : 'flex-nowrap overflow-x-auto',
    // Room for the chip tags, which sit on the top edge of the chip.
    isChips && options.some((option) => option.tag) && 'pt-3',
    'aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-error'
  );
  const itemClassName = cn(
    'relative gap-2',
    isChips &&
      'h-9 rounded-full border-border-subtle bg-surface px-4 text-sm font-normal text-foreground hover:border-primary hover:bg-surface hover:text-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground future:text-foreground future:hover:text-foreground future:data-[state=on]:text-primary-foreground'
  );
  const tagClassName = cn(
    'border-info/30',
    isChips && 'pointer-events-none absolute -top-3 right-2'
  );
  // Items carry their index as value: Radix reports deselection as '', which an option may also be.
  const keyOf = (value: string) => String(options.findIndex((o) => String(o.value) === value));
  const optionValueOf = (key: string) => String(options[Number(key)]?.value);
  const items = options.map((option, index) => (
    <ToggleGroupItem
      key={String(option.value)}
      id={`${id}-${option.value}`}
      value={String(index)}
      disabled={option.disabled || (atMax && !selected.includes(String(option.value)))}
      className={itemClassName}
      onBlur={onBlur}
      onFocus={() => {
        if (props.multiple || !arrowKeyRef.current) return;
        arrowKeyRef.current = false;
        props.onValueChange(String(option.value));
      }}
    >
      {option.label}
      {option.tag ? (
        <Badge variant="info" className={tagClassName}>
          {option.tag}
        </Badge>
      ) : null}
    </ToggleGroupItem>
  ));

  if (props.multiple) {
    return (
      <ToggleGroup
        type="multiple"
        variant="outline"
        spacing={isChips ? 2 : 0}
        value={props.value.map(keyOf)}
        onValueChange={(keys: string[]) => {
          // Stored values that no current option shows survive a click.
          const next = keys.filter((key) => key !== '-1').map(optionValueOf);
          const kept = props.value.filter((value) => keyOf(value) === '-1' || next.includes(value));
          const merged = [...kept, ...next.filter((value) => !props.value.includes(value))];
          // Over the limit, the hidden stored values go first.
          const overflow = maxSelected === undefined ? 0 : merged.length - maxSelected;
          const hidden = merged
            .filter((value) => keyOf(value) === '-1')
            .slice(0, Math.max(overflow, 0));
          props.onValueChange(merged.filter((value) => !hidden.includes(value)));
        }}
        disabled={disabled}
        className={groupClassName}
        {...aria}
      >
        {items}
      </ToggleGroup>
    );
  }

  const { value, onValueChange } = props;
  return (
    <ToggleGroup
      type="single"
      role="radiogroup"
      variant="outline"
      spacing={isChips ? 2 : 0}
      value={value === undefined ? '' : keyOf(value)}
      onValueChange={(key: string) => {
        if (key !== '') onValueChange(optionValueOf(key));
      }}
      disabled={disabled}
      className={groupClassName}
      onKeyDownCapture={(event: React.KeyboardEvent) => {
        arrowKeyRef.current = ARROW_KEYS.has(event.key);
      }}
      {...aria}
    >
      {items}
    </ToggleGroup>
  );
}

export type { ChoiceToggleGroupProps, ChoiceToggleOption };
