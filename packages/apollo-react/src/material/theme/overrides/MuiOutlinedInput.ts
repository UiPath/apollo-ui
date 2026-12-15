import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { controlPaddingX, controlPaddingY } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

// The box height comes from the paddings + the 16.625px input (20px for a select).
// Old: 40px, small 32px. Compact: 24px for both. The text inset is the host control padding.
export const MuiOutlinedInput = (palette: Palette): ComponentsOverrides['MuiOutlinedInput'] => ({
  inputSizeSmall: {
    paddingLeft: controlPaddingX(token.Padding.PadXxxl),
    paddingRight: controlPaddingX(token.Padding.PadXxxl),
    paddingTop: controlPaddingY('7.38px', '32px'),
    paddingBottom: controlPaddingY('8px', '32px'),
    '&.disabled': {
      paddingLeft: controlPaddingX(token.Padding.PadXxxl),
      paddingRight: controlPaddingX(token.Padding.PadXxxl),
      paddingTop: controlPaddingY('7.38px', '32px'),
      paddingBottom: controlPaddingY('8px', '32px'),
    },
  },
  root: {
    backgroundColor: palette.semantic.colorBackground,
    '&:hover:not(.Mui-focused)': {
      '& .MuiOutlinedInput-notchedOutline': { borderColor: palette.semantic.colorForeground },
    },
    '& .MuiOutlinedInput-notchedOutline': {
      top: 0,
      borderColor: palette.semantic.colorForegroundDeEmp,
      '& legend': { '& span': { display: 'none' } },
    },
    '&.Mui-disabled .MuiOutlinedInput-notchedOutline': {
      borderColor: palette.semantic.colorBorderDisabled,
    },
    '&.Mui-disabled:hover .MuiOutlinedInput-notchedOutline': {
      borderColor: palette.semantic.colorBorderDisabled,
    },
    '& svg': { display: 'block' },
  },
  input: {
    paddingLeft: controlPaddingX(token.Padding.PadXxxl),
    paddingRight: controlPaddingX(token.Padding.PadXxxl),
    paddingTop: controlPaddingY('11.38px', '40px'),
    paddingBottom: controlPaddingY('12px', '40px'),
    height: '16.625px',
    color: palette.semantic.colorForeground,
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    '&::placeholder': {
      opacity: 1,
      color: palette.semantic.colorForegroundLight,
    },
    '&.disabled': {
      paddingTop: controlPaddingY('11.38px', '40px'),
      paddingBottom: controlPaddingY('12px', '40px'),
      paddingLeft: controlPaddingX(token.Padding.PadXxxl),
      paddingRight: controlPaddingX(token.Padding.PadXxxl),
    },
    '&&.MuiAutocomplete-input': {
      paddingTop: controlPaddingY('9.5px', '40px'),
      paddingBottom: controlPaddingY('9.5px', '40px'),
      height: '16.625px',
    },
    '&&.MuiSelect-select': {
      paddingTop: controlPaddingY('10px', '40px'),
      paddingBottom: controlPaddingY('10px', '40px'),
      paddingLeft: controlPaddingX(token.Padding.PadXxxl),
      minHeight: '20px',
    },
  },
  multiline: {
    padding: `4px ${controlPaddingX('4px')}`,
    color: palette.semantic.colorForeground,
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    backgroundColor: palette.semantic.colorBackground,
  },
  adornedStart: {
    paddingLeft: controlPaddingX(token.Padding.PadL),
    color: palette.semantic.colorIconDefault,
  },
  inputAdornedStart: { paddingLeft: controlPaddingX(token.Padding.PadL) },
  adornedEnd: {
    color: palette.semantic.colorIconDefault,
    paddingRight: controlPaddingX(token.Padding.PadL),
  },
  inputAdornedEnd: { paddingRight: controlPaddingX(token.Padding.PadL) },
});
