import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import {
  compactOnly,
  svgIconSizes,
  toolbarButtonSize,
  toolbarIconSize,
  trimmed,
} from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiIconButton = (palette: Palette): ComponentsOverrides['MuiIconButton'] => ({
  root: {
    padding: trimmed(token.Padding.PadL),
    // The glyph size comes from the icon's own rule, so there is no old value to fall back to.
    ...compactOnly(svgIconSizes(toolbarIconSize)),
    '&&:hover': { backgroundColor: palette.semantic.colorIconButtonHover },
    '&&:focus-visible': { boxShadow: `inset 0 0 0 1px ${palette.semantic.colorBackground}` },
    '&.MuiIconButton-colorPrimary:not(.Mui-disabled)': {
      color: palette.semantic.colorPrimary,
      '&&:hover': { backgroundColor: palette.semantic.colorIconButtonHover },
      '&&:focus-visible': {
        backgroundColor: palette.semantic.colorIconButtonHover,
        outline: `2px solid ${palette.semantic.colorFocusIndicator} !important`,
      },
      '&&:active': { backgroundColor: palette.semantic.colorIconButtonPressed },
    },
    '&.MuiIconButton-colorSecondary:not(.Mui-disabled)': {
      color: palette.semantic.colorIconDefault,
      '&&:hover': { backgroundColor: palette.semantic.colorIconButtonHover },
      '&&:focus-visible': {
        backgroundColor: palette.semantic.colorIconButtonHover,
        outline: `2px solid ${palette.semantic.colorFocusIndicator} !important`,
      },
      '&&:active': { backgroundColor: palette.semantic.colorIconButtonPressed },
    },
    '&.MuiIconButton-sizeSmall': {
      width: toolbarButtonSize(token.Spacing.SpacingL),
      height: toolbarButtonSize(token.Spacing.SpacingL),
    },
    '&.MuiIconButton-sizeMedium': {
      width: toolbarButtonSize(token.Spacing.SpacingXl),
      height: toolbarButtonSize(token.Spacing.SpacingXl),
    },
    '&.MuiIconButton-sizeLarge': {
      width: toolbarButtonSize(token.Spacing.SpacingXxl),
      height: toolbarButtonSize(token.Spacing.SpacingXxl),
    },
    // Icon buttons inside a field's adornments (autocomplete popup/clear
    // indicators, datepicker calendar) share the field's box; the fixed
    // per-size box misaligns them and shifts the field's edge, so they keep
    // MUI's natural, padding-driven geometry.
    '&.MuiAutocomplete-popupIndicator, &.MuiAutocomplete-clearIndicator, .MuiInputAdornment-root &':
      {
        width: 'auto',
        height: 'auto',
      },
    '&.Mui-disabled': { color: palette.semantic.colorForegroundDisable },
  },
});
