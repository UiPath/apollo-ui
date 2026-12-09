import { InputAdornment, TextField, type TextFieldProps, Tooltip } from '@mui/material';
import token, { FontVariantToken } from '@uipath/apollo-core';
import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ApTypography } from '../ap-typography';
import type { ApTextFieldProps, InputType } from './ApTextField.types';
import { controlHeight, controlPaddingX } from '../../theme/densityVars';
import { fontVars } from '../../theme/fontVars';

// Error message component
const ErrorMessage: React.FC<{ message: string }> = ({ message }) => (
  <ApTypography variant={FontVariantToken.fontSizeS} style={{ color: 'var(--color-error-text)' }}>
    {message}
  </ApTypography>
);

/**
 * ApTextField is a text input component with Apollo design system styling.
 * It wraps MUI's TextField with support for various input types, validation, and adornments.
 */
export function ApTextField<T extends InputType = 'text'>(props: Readonly<ApTextFieldProps<T>>) {
  const {
    label,
    value,
    size = 'tall',
    placeholder,
    error,
    errorMessage,
    readOnly,
    readOnlyTooltip,
    helperText,
    required,
    disabled,
    type = 'text' as T,
    startAdornment,
    endAdornment,
    customStyle,
    onChange,
    className,
    min = -Infinity,
    max = Infinity,
    step = 1,
    dataTestid,
  } = props;

  const inputRef = useRef<HTMLInputElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [compositionValue, setCompositionValue] = useState(value || '');

  const isEllipsisActive = (element: HTMLElement) => {
    return element.offsetWidth < element.scrollWidth;
  };

  useEffect(() => {
    if (inputRef.current) {
      setIsOverflowing(isEllipsisActive(inputRef.current));
    }
    setCompositionValue(value || '');
  }, [value]);

  const handleOnInput = useCallback(
    (event: React.FormEvent<HTMLInputElement>) => {
      const value = event.currentTarget.value;
      setCompositionValue(value);
      onChange?.(value);
    },
    [onChange]
  );

  const cachedProps = useMemo<Partial<TextFieldProps>>(() => {
    let helperTextValue: React.ReactElement;

    if (errorMessage) {
      helperTextValue = <ErrorMessage message={errorMessage} />;
    } else if (error) {
      helperTextValue = <ErrorMessage message={helperText ?? ''} />;
    } else {
      helperTextValue = (
        <ApTypography variant={FontVariantToken.fontSizeS}>{helperText}</ApTypography>
      );
    }

    return {
      InputProps: {
        readOnly,
        startAdornment: startAdornment && (
          <InputAdornment
            disableTypography
            position="start"
            sx={{
              marginRight: '0px',
              width: 'unset',
              color: 'var(--color-foreground)',
              fontSize: fontVars.FontMSize,
            }}
          >
            {startAdornment}
          </InputAdornment>
        ),
        endAdornment: endAdornment && (
          <InputAdornment
            disableTypography
            position="end"
            sx={{
              marginLeft: '0px',
              width: 'unset',
              color: 'var(--color-foreground)',
              fontSize: fontVars.FontMSize,
            }}
          >
            {endAdornment}
          </InputAdornment>
        ),
      },
      sx: {
        '& .MuiInputBase-root': {
          height: controlHeight(
            size === 'tall' ? token.Spacing.SpacingXxl : token.Spacing.SpacingXl
          ),
          ...((startAdornment || endAdornment) && {
            paddingLeft: controlPaddingX(token.Padding.PadL),
            paddingRight: controlPaddingX(token.Padding.PadL),
          }),
        },
        '& .MuiInputBase-input': {
          ...(size === 'small' && { height: '0px' }),
          ...((startAdornment || endAdornment) && {
            paddingLeft: controlPaddingX(token.Padding.PadS),
            paddingRight: controlPaddingX(token.Padding.PadS),
          }),
        },
        ...customStyle,
      },
      helperText: helperTextValue,
    };
  }, [readOnly, size, helperText, error, errorMessage, startAdornment, endAdornment, customStyle]);

  const getTooltipContent = useCallback(() => {
    if (readOnly && readOnlyTooltip) {
      return readOnlyTooltip;
    }
    if (isOverflowing && value) {
      return value;
    }
    return '';
  }, [readOnly, readOnlyTooltip, isOverflowing, value]);

  const shouldShowTooltip = (readOnly && !!readOnlyTooltip) || (isOverflowing && !!value);

  const textField = (
    <TextField
      className={className}
      label={label}
      value={compositionValue}
      placeholder={placeholder}
      error={error || !!errorMessage}
      required={required}
      type={type}
      disabled={disabled}
      InputLabelProps={{
        shrink: label && placeholder ? true : undefined,
      }}
      inputProps={{
        'data-testid': dataTestid,
        min: type === 'number' ? min : undefined,
        max: type === 'number' ? max : undefined,
        step: type === 'number' ? step : undefined,
        onInput: handleOnInput,
      }}
      {...cachedProps}
      inputRef={inputRef}
    />
  );

  if (shouldShowTooltip) {
    return (
      <Tooltip title={getTooltipContent()} arrow>
        {textField}
      </Tooltip>
    );
  }

  return textField;
}
