import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { controlHeight, controlPaddingX, iconSize, trimmed } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiButton = (palette: Palette): ComponentsOverrides['MuiButton'] => ({
  root: {
    height: controlHeight('40px'),
    borderRadius: '3px',
    boxShadow: 'none',
    fontStyle: 'normal',
    fontWeight: token.FontFamily.FontWeightSemibold,
    fontSize: fontVars.FontMSize,
    // Compact: 2px + 18px line + 2px + 2px border = 24px.
    padding: `${trimmed('6px')} ${controlPaddingX('16px')}`,
    lineHeight: fontVars.FontMLineHeight,
    textTransform: 'none',

    '&:focus-visible': { outlineOffset: '1px' },

    '&.warning': {
      border: `1px solid ${palette.semantic.colorWarn}`,
      backgroundColor: `${palette.semantic.colorWarn}`,
      color: `${palette.semantic.colorForegroundInverse}`,
      '&.MuiButton-containedSecondary': { color: `${palette.semantic.colorForegroundInverse}` },
      '&&:hover': {
        backgroundColor: `${palette.semantic.colorWarnDarker}`,
        border: `1px solid ${palette.semantic.colorWarnDarker}`,
        color: `${palette.semantic.colorForegroundInverse}`,
        boxShadow: 'none',
      },
      '&&:focus': {
        boxShadow: 'none',
        border: `1px solid ${palette.semantic.colorWarnDarker}`,
        backgroundColor: `${palette.semantic.colorWarnDarker}`,
        color: `${palette.semantic.colorForegroundInverse}`,
      },
      '&&:disabled': {
        backgroundColor: `${palette.semantic.colorBackgroundDisabled}`,
        color: `${palette.semantic.colorForegroundDisable}`,
        border: `1px solid ${palette.semantic.colorBackgroundDisabled}`,
      },
    },
  },
  contained: {
    border: `1px solid ${palette.semantic.colorPrimary}`,
    backgroundColor: `${palette.semantic.colorPrimary}`,
    color: `${palette.semantic.colorForegroundOnAccent}`,
    '&.MuiButton-containedSecondary': { color: `${palette.semantic.colorForegroundOnAccent}` },
    '&&:hover': {
      backgroundColor: `${palette.semantic.colorPrimaryHover}`,
      border: `1px solid ${palette.semantic.colorPrimaryHover}`,
      color: `${palette.semantic.colorForegroundOnAccent}`,
      boxShadow: 'none',
    },
    '&&:focus': {
      boxShadow: 'none',
      border: `1px solid ${palette.semantic.colorPrimaryFocused}`,
      color: `${palette.semantic.colorForegroundOnAccent}`,
    },
    '&&:disabled': {
      backgroundColor: `${palette.semantic.colorBackgroundDisabled}`,
      color: `${palette.semantic.colorForegroundDisable}`,
      border: `1px solid ${palette.semantic.colorBackgroundDisabled}`,
    },
    '&&:focus-visible': { backgroundColor: palette.semantic.colorPrimaryFocused },
    '&&:active': { backgroundColor: palette.semantic.colorPrimaryPressed },
  },
  outlined: {
    border: `1px solid ${palette.semantic.colorBorderDeEmp}`,
    background: `${palette.semantic.colorBackground}`,
    color: `${palette.semantic.colorPrimary}`,
    '&&': { borderColor: palette.semantic.colorBorder },
    '&&:hover': { backgroundColor: palette.semantic.colorSecondaryFocused },
    '&&:focus': { backgroundColor: palette.semantic.colorSecondaryFocused },
    '&&:disabled': {
      backgroundColor: `${palette.semantic.colorBackgroundDisabled}`,
      color: `${palette.semantic.colorForegroundDisable}`,
    },
    '&&:focus-visible': {
      backgroundColor: palette.semantic.colorSecondaryFocused,
      outlineOffset: 0,
    },
    '&&:active': { backgroundColor: palette.semantic.colorSecondaryPressed },
  },
  text: {
    '& .MuiButton-label': {
      paddingLeft: token.Padding.PadL,
      paddingRight: token.Padding.PadL,
    },
    '&&:hover': { backgroundColor: palette.semantic.colorSecondaryFocused },
    '&&:focus': { backgroundColor: palette.semantic.colorSecondaryFocused },
    '&&:disabled': { color: `${palette.semantic.colorForegroundDisable}` },
    '&&:focus-visible': { backgroundColor: palette.semantic.colorSecondaryFocused },
    '&&:active': { backgroundColor: palette.semantic.colorSecondaryPressed },
  },
  sizeSmall: {
    height: controlHeight('32px'),
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
  },
  sizeLarge: {
    height: controlHeight('40px'),
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
  },
  startIcon: {
    fontSize: iconSize(token.Icon.IconXs),
    lineHeight: iconSize(token.Icon.IconXs),
    '& img': {
      width: iconSize(token.Icon.IconXs),
      height: iconSize(token.Icon.IconXs),
    },
    '& svg': { width: iconSize(token.Icon.IconXs) },
  },
  endIcon: {
    fontSize: iconSize(token.Icon.IconXs),
    lineHeight: iconSize(token.Icon.IconXs),
    '& img': {
      width: iconSize(token.Icon.IconXs),
      height: iconSize(token.Icon.IconXs),
    },
    '& svg': { width: iconSize(token.Icon.IconXs) },
  },
});
