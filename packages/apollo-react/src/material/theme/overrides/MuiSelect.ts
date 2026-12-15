import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { controlPaddingX, controlPaddingY } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiSelect = (palette: Palette): ComponentsOverrides['MuiSelect'] => ({
  root: {
    // Remove the focus border if the dropdown menu is open
    '&.ap-dropdown-open.Mui-focused .MuiOutlinedInput-notchedOutline': {
      borderColor: palette.semantic.colorForegroundDeEmp,
      borderWidth: token.Stroke.StrokeS,
    },
  },
  icon: {
    color: palette.semantic.colorIconDefault,
    right: token.Spacing.SpacingXs,
    '&.Mui-disabled': { color: `${palette.semantic.colorForegroundDisable} !important` },
  },
  select: {
    fontStyle: 'normal',
    fontWeight: 'normal',
    paddingTop: controlPaddingY(token.Padding.PadXl, '40px'),
    paddingBottom: controlPaddingY(token.Padding.PadXl, '40px'),
    paddingLeft: controlPaddingX(token.Padding.PadXxxl),
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    color: palette.semantic.colorForeground,
    '&:focus-visible': {
      outline: `2px solid ${palette.semantic.colorFocusIndicator}`,
      outlineOffset: '-2px',
    },
  },
  standard: { paddingRight: `${token.Spacing.SpacingXl} !important` },
});
