import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { ROW_MIN_HEIGHT, rowPaddingX, rowPaddingY, trimmed } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiListItemButton = (palette: Palette): ComponentsOverrides['MuiListItemButton'] => ({
  root: {
    fontStyle: 'normal',
    fontWeight: 'normal',
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    color: palette.semantic.colorForegroundDeEmp,
    minHeight: ROW_MIN_HEIGHT,
    // 8px is the MUI padding (4px for a dense item, in the `dense` slot below). Flat declarations,
    // not nested rules: emotion writes a nested rule after the flat declarations of the class, so
    // a nested rule wins over a flat padding from a caller (`styled()` or `sx`).
    paddingTop: rowPaddingY('8px'),
    paddingBottom: rowPaddingY('8px'),
    '&.header': {
      color: palette.semantic.colorForeground,
      fontWeight: token.FontFamily.FontWeightSemibold,
      padding: `${rowPaddingY(token.Padding.PadXl)} ${token.Padding.PadXxxl} ${rowPaddingY(token.Padding.PadXl)} ${token.Padding.PadXxxl}`,
      fontStyle: 'normal',
      fontFamily: token.FontFamily.FontNormal,
      fontSize: fontVars.FontMSize,
      lineHeight: fontVars.FontMLineHeight,
    },
    '&.notification-header': {
      padding: `${trimmed(token.Padding.PadXxl, 2)} ${token.Padding.PadXxxl}`,
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      color: palette.semantic.colorForeground,
      fontFamily: token.FontFamily.FontNormal,
      fontSize: fontVars.FontLSize,
      lineHeight: fontVars.FontLLineHeight,
      fontWeight: token.FontFamily.FontWeightSemibold,
    },
    '& .notification-bubble': {
      width: '8px',
      height: '8px',
      background: palette.semantic.colorNotificationIndicator,
      borderRadius: '100%',
      marginLeft: '24px',
      marginBottom: '16px',
    },
    '&.notification-item': {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
    },
    '& .notification-title': {
      fontStyle: 'normal',
      fontFamily: token.FontFamily.FontNormal,
      fontWeight: 'normal',
      fontSize: fontVars.FontMSize,
      lineHeight: fontVars.FontMLineHeight,
      color: palette.semantic.colorForeground,
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      marginTop: '6px',
      marginBottom: '4px',
    },
    '& .notification-subtitle': {
      fontStyle: 'normal',
      fontFamily: token.FontFamily.FontNormal,
      fontWeight: 'normal',
      fontSize: fontVars.FontSSize,
      lineHeight: fontVars.FontSLineHeight,
      color: palette.semantic.colorForegroundDeEmp,
      marginBottom: '6px',
    },
    '& .notification-container': {
      fontFamily: token.FontFamily.FontNormal,
      marginRight: 'auto',
    },
    '&.footer': {
      padding: `${rowPaddingY(token.Padding.PadXl)} ${rowPaddingX(token.Padding.PadXxxl)}`,
      textAlign: 'center',
      justifyContent: 'center',
      '& a': {
        fontFamily: token.FontFamily.FontNormal,
        fontSize: fontVars.FontMSize,
        lineHeight: fontVars.FontMLineHeight,
      },
    },
    '&:hover': {
      backgroundColor: palette.semantic.colorBackgroundHover,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&:focus': {
      backgroundColor: palette.semantic.colorBackgroundHover,
      color: palette.semantic.colorForegroundDeEmp,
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
    '&.Mui-selected:hover': {
      boxShadow: `inset 4px 0px 0px ${palette.semantic.colorSelectionIndicator}`,
      backgroundColor: palette.semantic.colorBackgroundSelected,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&.Mui-selected:focus': {
      outline: `${token.Stroke.StrokeM} solid ${palette.semantic.colorPrimaryFocused}`,
    },
    '&.MuiListItemButton-divider': { borderColor: palette.semantic.colorBorderDeEmp },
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
