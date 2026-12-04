import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { headerHeight, headerPaddingY } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiTab = (palette: Palette): ComponentsOverrides['MuiTab'] => ({
  root: {
    minWidth: '50px',
    // 0.875rem, 1.25, 48px and 12px are the MUI values. A selected tab was 44px tall (12 + 20 + 12).
    // Compact: 4 + 18 + 4, and the min height makes it 28px. `:where` adds no specificity.
    // The host variable, not `--font-m-line-height`: apollo-core always sets that one (20px), and 1.25 must stay the default.
    lineHeight: 'var(--apollo-host-font-m-line-height, 1.25)',
    '&:where(:not(.MuiTab-wrapped))': { fontSize: 'var(--font-m-size, 0.875rem)' },
    '&:where(:not(.MuiTab-labelIcon))': {
      minHeight: headerHeight('48px'),
      paddingTop: headerPaddingY('12px', '44px'),
      paddingBottom: headerPaddingY('12px', '44px'),
    },
    '&:not(.tiny):not(.secondary).Mui-selected': { paddingBottom: headerPaddingY('12px', '44px') },
    '&:hover:not(.Mui-selected):not(.default)': { borderRadius: '3px' },
    '&:focus': { backgroundColor: 'transparent' },
    '&:focus-visible': {
      outline: 'none',
      color: `${palette.semantic.colorPrimary} !important`,
      backgroundColor: palette.semantic.colorSecondaryFocused,
    },
    '&.default:focus-visible': { boxShadow: `inset 0 -4px 0 0 ${palette.semantic.colorPrimary}` },
    '&.tiny:focus-visible': { boxShadow: `inset 0 -2px 0 0 ${palette.semantic.colorPrimary}` },
    '&:hover': { backgroundColor: palette.semantic.colorHover },
    '&.default': { minHeight: headerHeight('40px') },
    '&.Mui-disabled': { color: palette.semantic.colorForegroundDisable },
    '&.tiny': {
      minHeight: '22px',
      minWidth: '50px',
      fontWeight: token.FontFamily.FontWeightSemibold,
      color: palette.semantic.colorForeground,
      padding: `0px ${token.Padding.PadM}`,
      '&.Mui-selected': {
        fontWeight: token.FontFamily.FontWeightSemibold,
        fontSize: fontVars.FontMSize,
        lineHeight: fontVars.FontMLineHeight,
        fontStyle: 'normal',
      },
    },
    '&.secondary': {
      minHeight: '0px',
      minWidth: '0px',
      borderRadius: '3px',
      padding: `${token.Padding.PadM} ${token.Padding.PadXxl}`,
      margin: token.Padding.PadXs,
      color: palette.semantic.colorForegroundDeEmp,
      '&:hover:not(.Mui-selected)': { color: palette.semantic.colorForeground },
      '&.Mui-selected': {
        backgroundColor: palette.semantic.colorHover,
        '&:focus': { backgroundColor: palette.semantic.colorSecondaryFocused },
      },
    },
  },
  textColorPrimary: {
    color: palette.semantic.colorForeground,
    fontWeight: token.FontFamily.FontWeightSemibold,
    textTransform: 'none',
    '&.Mui-selected': {
      color: palette.semantic.colorPrimary,
      fontSize: fontVars.FontMSize,
      lineHeight: fontVars.FontMLineHeight,
      fontStyle: 'normal',
    },
    '&.Mui-disabled': { color: palette.semantic.colorForegroundDisable },
  },
});
