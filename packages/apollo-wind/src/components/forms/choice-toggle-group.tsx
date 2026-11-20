import * as React from 'react';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib';
import type { FieldOption } from './form-schema';

const ARROW_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);

type ChoiceToggleGroupShape = 'segmented' | 'chips';

interface ChoiceToggleGroupCommonProps {
  shape: ChoiceToggleGroupShape;
  options: FieldOption[];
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
  const atMax = props.multiple && maxSelected !== undefined && selected.length >= maxSelected;
  const aria = {
    'aria-labelledby': props['aria-labelledby'],
    'aria-invalid': props['aria-invalid'],
    'aria-describedby': props['aria-describedby'],
    'aria-errormessage': props['aria-errormessage'],
  };
  const isChips = shape === 'chips';
  const groupClassName = cn(
    'max-w-full',
    isChips ? 'flex-wrap gap-y-3 overflow-visible' : 'flex-nowrap',
    'aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-error'
  );
  const itemClassName = cn(
    'relative gap-2',
    isChips &&
      'h-9 rounded-full border-border-subtle bg-surface px-4 text-sm font-normal text-foreground hover:border-primary hover:bg-surface hover:text-foreground data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground'
  );
  const tagClassName = isChips
    ? 'pointer-events-none absolute -top-2.5 right-2 px-1.5 py-0 text-[10px] leading-4'
    : undefined;
  const items = options.map((option) => (
    <ToggleGroupItem
      key={String(option.value)}
      id={`${id}-${option.value}`}
      value={String(option.value)}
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
        <Badge variant={isChips ? 'default' : 'info'} className={tagClassName}>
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
        value={props.value}
        onValueChange={props.onValueChange}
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
      value={value ?? ''}
      onValueChange={(next: string) => {
        if (next !== '') onValueChange(next);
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

export type { ChoiceToggleGroupProps };
