import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';
import { controlHeight, controlPaddingX, toolbarIconSize } from '../densityVars';
import { fontVars } from '../fontVars';

export const MuiFab = (palette: Palette): ComponentsOverrides['MuiFab'] => ({
  root: {
    backgroundColor: palette.semantic.colorBackground,
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    fontWeight: token.FontFamily.FontWeightSemibold,
    textTransform: 'none',
    '&:focus-visible': { outlineOffset: '1px' },
    '& .MuiSvgIcon-root': {
      width: toolbarIconSize('14px'),
      height: toolbarIconSize('14px'),
    },
    '&:not(.MuiFab-primary):not(.MuiFab-secondary) .MuiSvgIcon-root': {
      color: palette.semantic.colorForegroundDeEmp,
    },
    '&.MuiFab-extended.MuiFab-sizeSmall': {
      height: controlHeight('40px'),
      padding: `0 ${controlPaddingX('15px')}`,
      borderRadius: '20px',
    },
    '&:hover': {
      backgroundColor: palette.semantic.colorInfoBackground,
      '& MuiFab-label': { color: palette.semantic.colorBackgroundGray },
    },
    '&:focus': {
      backgroundColor: palette.semantic.colorInfoBackground,
      '& MuiFab-label': { color: palette.semantic.colorBackgroundGray },
    },
    '&.Mui-disabled': {
      backgroundColor: palette.semantic.colorBackgroundDisabled,
      '& .MuiFab-label': { color: palette.semantic.colorForegroundDisable },
    },
  },
  primary: {
    backgroundColor: palette.semantic.colorBackground,
    '& .MuiFab-label': { color: palette.semantic.colorPrimary },
    '&:hover': {
      backgroundColor: palette.semantic.colorInfoBackground,
      '& MuiFab-label': { color: palette.semantic.colorBackgroundGray },
    },
    '&:focus': {
      backgroundColor: palette.semantic.colorInfoBackground,
      '& MuiFab-label': { color: palette.semantic.colorBackgroundGray },
    },
  },
  secondary: {
    backgroundColor: palette.semantic.colorPrimary,
    '& .MuiFab-label': { color: palette.semantic.colorForegroundOnAccent },
    '&:hover': {
      backgroundColor: palette.semantic.colorPrimaryHover,
      '& MuiFab-label': { color: palette.semantic.colorForegroundOnAccent },
    },
    '&:focus': {
      backgroundColor: palette.semantic.colorPrimaryHover,
      '& MuiFab-label': { color: palette.semantic.colorForegroundOnAccent },
    },
  },
});
