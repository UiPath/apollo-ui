import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { compactOnly, controlPaddingY, ROW_MIN_HEIGHT, rowPaddingY } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiAutocomplete = (palette: Palette): ComponentsOverrides['MuiAutocomplete'] => ({
  root: {
    color: palette.semantic.colorForeground,
    '&.Mui-disabled': { color: palette.semantic.colorForegroundDisable },
    '& .MuiAutocomplete-inputRoot[class*="MuiOutlinedInput-root"]': {
      paddingTop: '2.38px',
      paddingBottom: '2px',
    },
    // A small autocomplete keeps the MUI input padding (2.5px): the box is 26px. Compact: 24px.
    '& .MuiOutlinedInput-root.MuiInputBase-sizeSmall .MuiAutocomplete-input': {
      paddingTop: controlPaddingY('2.5px', '26px'),
      paddingBottom: controlPaddingY('2.5px', '26px'),
    },
  },
  paper: {
    boxShadow: token.Shadow.ShadowDp8,
    background: palette.semantic.colorBackgroundRaised,
    fontSize: fontVars.FontMSize,
  },
  noOptions: {
    overflow: 'hidden',
    textWrap: 'nowrap',
    textOverflow: 'ellipsis',
  },
  option: {
    background: palette.semantic.colorBackgroundRaised,
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    // The MUI rule for an option (6px padding, 48px or `auto` min height by screen size) is more
    // specific than this slot, so a fallback cannot keep it. The rule exists only in a compact host.
    ...compactOnly({
      '&.MuiAutocomplete-option': {
        paddingTop: rowPaddingY('6px'),
        paddingBottom: rowPaddingY('6px'),
        minHeight: ROW_MIN_HEIGHT,
      },
    }),
    '&.MuiAutocomplete-option.Mui-focusVisible': {
      outline: `${token.Stroke.StrokeM} solid ${palette.semantic.colorPrimaryFocused}`,
      outlineOffset: '-2px',
    },
    '&:hover': {
      backgroundColor: palette.semantic.colorBackgroundHover,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&:focus': {
      backgroundColor: palette.semantic.colorBackgroundHover,
      color: palette.semantic.colorForegroundDeEmp,
      outline: `${token.Stroke.StrokeM} solid ${palette.semantic.colorPrimaryFocused}`,
      outlineOffset: '-2px',
    },
    '&.MuiAutocomplete-option.MuiAutocomplete-option[aria-selected="true"]': {
      boxShadow: `inset 4px 0px 0px ${palette.semantic.colorSelectionIndicator}`,
      backgroundColor: palette.semantic.colorBackgroundSelected,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&.MuiAutocomplete-option.MuiAutocomplete-option[aria-selected="true"]:hover': {
      boxShadow: `inset 4px 0px 0px ${palette.semantic.colorSelectionIndicator}`,
      backgroundColor: palette.semantic.colorBackgroundSelected,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&.MuiAutocomplete-option.MuiAutocomplete-option[aria-selected="true"].Mui-focused': {
      outline: `${token.Stroke.StrokeM} solid ${palette.semantic.colorPrimaryFocused}`,
      outlineOffset: '-2px',
    },
  },
  groupUl: {
    background: palette.semantic.colorBackgroundRaised,
    boxShadow: token.Shadow.ShadowDp8,
  },
});
