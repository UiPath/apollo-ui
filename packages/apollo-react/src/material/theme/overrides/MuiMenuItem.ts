import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { rowHeight, rowPaddingX, rowPaddingY } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiMenuItem = (palette: Palette): ComponentsOverrides['MuiMenuItem'] => ({
  root: {
    fontStyle: 'normal',
    fontWeight: 'normal',
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    color: palette.semantic.colorForegroundDeEmp,
    '&&': { minHeight: rowHeight('40px') },
    // 6px is the MUI padding (4px for a dense item, in the `dense` slot below). Flat declarations,
    // not nested rules: emotion writes a nested rule after the flat declarations of the class, so
    // a nested rule wins over a flat padding from a caller (`styled()` or `sx`).
    paddingTop: rowPaddingY('6px'),
    paddingBottom: rowPaddingY('6px'),
    '&.header': {
      color: palette.semantic.colorForeground,
      padding: `${rowPaddingY(token.Padding.PadXl)} ${token.Padding.PadXxxl} ${rowPaddingY(token.Padding.PadXl)} ${token.Padding.PadXxxl}`,
      fontStyle: 'normal',
      fontSize: fontVars.FontLSize,
      lineHeight: fontVars.FontLLineHeight,
      fontWeight: token.FontFamily.FontWeightSemibold,
    },
    '&:hover': {
      backgroundColor: palette.semantic.colorBackgroundHover,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&:focus': {
      backgroundColor: palette.semantic.colorBackgroundHover,
      color: palette.semantic.colorForegroundDeEmp,
      outline: `none`,
    },
    '&:focus-visible:after': {
      content: `''`,
      border: `${token.Stroke.StrokeM} solid ${palette.semantic.colorFocusIndicator}`,
      borderRadius: 'inherit',
      position: 'absolute',
      inset: '0px',
    },
    '&:active': {
      backgroundColor: palette.semantic.colorBackgroundPressed,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&.Mui-selected.Mui-selected.Mui-selected': {
      boxShadow: `inset 4px 0px 0px ${palette.semantic.colorSelectionIndicator}`,
      backgroundColor: palette.semantic.colorBackgroundSelected,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&.Mui-selected.Mui-selected.Mui-selected:hover': {
      boxShadow: `inset 4px 0px 0px ${palette.semantic.colorSelectionIndicator}`,
      backgroundColor: palette.semantic.colorBackgroundSelected,
      color: palette.semantic.colorForegroundDeEmp,
    },
  },
  dense: {
    paddingTop: rowPaddingY('4px'),
    paddingBottom: rowPaddingY('4px'),
  },
  // 16px is the MUI gutter. MUI applies this slot only when the gutters are on.
  gutters: {
    paddingLeft: rowPaddingX('16px'),
    paddingRight: rowPaddingX('16px'),
  },
});
