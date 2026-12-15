import type { ComponentsOverrides, Theme } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';
import { headerHeight, headerPaddingY, trimmed } from '../densityVars';
import { fontVars } from '../fontVars';

export const MuiTab = (palette: Palette): ComponentsOverrides<Theme>['MuiTab'] => ({
  root: {
    minWidth: '50px',
    // 0.875rem, 1.25, 48px and 12px are the MUI values. A selected tab was 44px tall (12 + 20 + 12).
    // Compact: 4 + 18 + 4, and the min height makes it 28px.
    // These are flat declarations, not nested rules: emotion writes a nested rule after the flat
    // declarations of the class, so a nested rule wins over a flat value from a caller
    // (`styled()` or `sx`). The `labelIcon` and `wrapped` slots below put the MUI values back.
    // The host variable, not `--font-m-line-height`: apollo-core always sets that one (20px), and 1.25 must stay the default.
    lineHeight: 'var(--apollo-host-font-m-line-height, 1.25)',
    fontSize: 'var(--font-m-size, 0.875rem)',
    minHeight: headerHeight('48px'),
    paddingTop: headerPaddingY('12px', '44px'),
    paddingBottom: headerPaddingY('12px', '44px'),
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
      minHeight: headerHeight('22px'),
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
      padding: `${trimmed(token.Padding.PadM)} ${token.Padding.PadXxl}`,
      margin: token.Padding.PadXs,
      color: palette.semantic.colorForegroundDeEmp,
      '&:hover:not(.Mui-selected)': { color: palette.semantic.colorForeground },
      '&.Mui-selected': {
        backgroundColor: palette.semantic.colorHover,
        '&:focus': { backgroundColor: palette.semantic.colorSecondaryFocused },
      },
    },
  },
  // The MUI values of a tab with an icon and a label. The flat values in `root` come after the
  // MUI base styles, so this slot (which comes after `root`) puts them back. Compact density: the
  // min height is the host header height, and the padding loses half of what the 72px box must lose.
  // A stacked icon and label can be taller than the min height.
  labelIcon: {
    minHeight: headerHeight('72px'),
    paddingTop: headerPaddingY('9px', '72px'),
    paddingBottom: headerPaddingY('9px', '72px'),
  },
  // The MUI font size of a wrapped tab, for the same reason. The host variable, not `--font-s-size`:
  // apollo-core always sets that one (12px), and the MUI rem value must stay the default.
  wrapped: ({ theme }) => ({
    fontSize: `var(--apollo-host-font-s-size, ${theme.typography.pxToRem(12)})`,
  }),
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
