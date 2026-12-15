import { cn, Label } from '@uipath/apollo-wind';
import { memo, useCallback } from 'react';
import type { ConfigField } from '../NodePropertiesPanel.types';

interface CheckboxFieldProps {
  field: ConfigField;
  value: boolean;
  onChange: (value: boolean) => void;
  error?: string;
}

export const CheckboxField = memo(function CheckboxField({
  field,
  value,
  onChange,
  error,
}: CheckboxFieldProps) {
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange(e.target.checked);
    },
    [onChange]
  );

  return (
    <div className="flex flex-col gap-1">
      <div
        className={cn(
          // Compact density: host row padding and icon size.
          'py-[min(calc(var(--spacing)*2),var(--apollo-row-padding-y,calc(var(--spacing)*2)))] rounded transition',
          field.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-(--canvas-background-hover)'
        )}
      >
        <Label
          className={cn(
            'flex items-center select-none',
            field.disabled ? 'cursor-not-allowed' : 'cursor-pointer'
          )}
        >
          <input
            className="nodrag size-[min(18px,var(--apollo-icon-size,18px))] mr-2 cursor-pointer disabled:cursor-not-allowed accent-(--canvas-primary)"
            type="checkbox"
            checked={!!value}
            onChange={handleChange}
            disabled={field.disabled}
          />
          <span>{field.label}</span>
          {field.icon && <span className="ml-2">{field.icon}</span>}
        </Label>
      </div>
      {field.helpText && (
        <span className="text-[length:var(--font-s-size,12px)] text-(--canvas-foreground-de-emp) block ml-[calc(min(18px,var(--apollo-icon-size,18px))_+_8px)]">
          {field.helpText}
        </span>
      )}
      {error && (
        <span className="text-[length:var(--font-s-size,12px)] text-(--canvas-error-text) block ml-[calc(min(18px,var(--apollo-icon-size,18px))_+_8px)]">
          {error}
        </span>
      )}
    </div>
  );
});
