import { alpha } from '@mui/material';
import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { ROW_MIN_HEIGHT, rowPaddingY } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiListItem = (palette: Palette): ComponentsOverrides['MuiListItem'] => ({
  root: {
    fontStyle: 'normal',
    fontWeight: 'normal',
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    color: palette.semantic.colorForegroundDeEmp,
    minHeight: ROW_MIN_HEIGHT,
    '&.header': {
      color: palette.semantic.colorForeground,
      fontWeight: token.FontFamily.FontWeightSemibold,
      padding: `${token.Padding.PadXl} ${token.Padding.PadXxxl} ${token.Padding.PadXl} ${token.Padding.PadXxxl}`,
      fontStyle: 'normal',
      fontFamily: token.FontFamily.FontNormal,
      fontSize: fontVars.FontMSize,
      lineHeight: fontVars.FontMLineHeight,
    },
    '&.notification-header': {
      padding: `${token.Padding.PadXxl} ${token.Padding.PadXxxl}`,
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
      padding: `${token.Padding.PadXl} ${token.Padding.PadXxxl}`,
      textAlign: 'center',
      justifyContent: 'center',
      '& a': {
        fontFamily: token.FontFamily.FontNormal,
        fontSize: fontVars.FontMSize,
        lineHeight: fontVars.FontMLineHeight,
      },
    },
  },
  // 8px and 4px (dense) are the MUI paddings of an item with padding. Flat declarations in the
  // `padding` slot, not nested rules in `root`: emotion writes a nested rule after the flat
  // declarations of the class, so a nested rule wins over a flat padding from a caller
  // (`styled()` or `sx`). MUI applies the `padding` slot after the `dense` slot, so one slot has
  // the two values.
  padding: ({ ownerState }) => ({
    paddingTop: rowPaddingY(ownerState.dense ? '4px' : '8px'),
    paddingBottom: rowPaddingY(ownerState.dense ? '4px' : '8px'),
  }),
  button: {
    '&:hover': {
      backgroundColor: palette.semantic.colorBackgroundHover,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&:focus': {
      backgroundColor: alpha(palette.semantic.colorPrimary, 0.1),
      color: palette.semantic.colorForegroundDeEmp,
      outline: `none`,
    },
    '&:focus-visible:after': {
      content: `''`,
      border: `${token.Stroke.StrokeM} solid ${palette.semantic.colorPrimaryFocused}`,
      position: 'absolute',
      inset: '0px',
    },
    '&.Mui-selected': {
      boxShadow: `inset 4px 0px 0px ${palette.semantic.colorSelectionIndicator}`,
      backgroundColor: palette.semantic.colorBackgroundSelected,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&.Mui-selected:hover': {
      boxShadow: `inset 4px 0px 0px ${palette.semantic.colorSelectionIndicator}`,
      backgroundColor: palette.semantic.colorBackgroundSelected,
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&.MuiListItem-divider': { borderColor: palette.semantic.colorBorderDeEmp },
  },
});
