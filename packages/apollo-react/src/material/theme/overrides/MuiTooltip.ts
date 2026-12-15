import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { fontVars } from '../fontVars';
import { controlPaddingX, iconSize, trimmed } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiTooltip = (palette: Palette): ComponentsOverrides['MuiTooltip'] => ({
  popper: {
    '.MuiTooltip-tooltip': {
      maxWidth: '288px',
      '&.MuiTooltip-tooltipPlacementBottom': {
        marginTop: `${token.Spacing.SpacingMicro} !important`,
      },
      '&.MuiTooltip-tooltipPlacementTop': {
        marginBottom: `${token.Spacing.SpacingMicro} !important`,
      },
      '&.MuiTooltip-tooltipPlacementLeft': {
        marginRight: `${token.Spacing.SpacingMicro} !important`,
      },
      '&.MuiTooltip-tooltipPlacementRight': {
        marginLeft: `${token.Spacing.SpacingMicro} !important`,
      },
    },
  },
  tooltip: {
    fontSize: fontVars.FontSSize,
    lineHeight: fontVars.FontSLineHeight,
    padding: `${trimmed(token.Padding.PadL)} ${controlPaddingX(token.Padding.PadXxl)}`,
    borderRadius: '3px',
    fontWeight: token.FontFamily.FontWeightSemibold,
    background: palette.semantic.colorBackgroundInverse,
    backgroundColor: palette.semantic.colorBackgroundInverse,
    color: palette.semantic.colorForegroundInverse,
    boxShadow: token.Shadow.ShadowTooltipElevation,

    '& .container': {
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      '&-column': {
        flexDirection: 'column',
        alignItems: 'flex-start',
      },
      '& .spacer': { marginLeft: '4px' },
      '& .icon': {
        marginLeft: '4px',
        fontSize: iconSize(token.FontFamily.FontLSize),
        lineHeight: fontVars.FontSLineHeight,
        fontWeight: 'normal',
        color: palette.semantic.colorBackgroundGray,
      },
      '& p, .text': {
        fontWeight: 'bold',
        margin: '0',
      },
      '& p, .body': {
        fontWeight: 'normal',
        margin: '0',
      },
      '& .header': { fontWeight: 'bold' },
    },
  },
});
