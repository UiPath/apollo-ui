import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { controlPaddingX, trimmed } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiFormControl = (palette: Palette): ComponentsOverrides['MuiFormControl'] => {
  const placeholderOverride = {
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    color: palette.semantic.colorForegroundLight,
  };

  return {
    root: {
      '& .MuiInputLabel-formControl': {
        position: 'unset',
        transform: 'none',
      },
      '& textarea': {
        borderColor: palette.semantic.colorForegroundDeEmp,
        borderRadius: '3px',
        padding: `${trimmed(token.Padding.PadM)} ${controlPaddingX(token.Padding.PadL)}`,
        fontSize: fontVars.FontMSize,
        fontFamily: token.FontFamily.FontNormal,
        lineHeight: fontVars.FontMLineHeight,
        color: palette.semantic.colorForeground,
        backgroundColor: palette.semantic.colorBackground,
      },
      '& textarea:hover': { borderColor: palette.semantic.colorForeground },
      '& textarea:focus': { outline: 'none' },
      '& textarea:placeholder': placeholderOverride,
      '& textarea::-webkit-input-placeholder': placeholderOverride,
      '& textarea:-moz-placeholder': placeholderOverride,
      '& textarea::-moz-placeholder': placeholderOverride,
      '& textarea:-ms-input-placeholder': placeholderOverride,
    },
  };
};
