import type { ComponentsOverrides } from '@mui/material/styles';
import { fontVars } from '../fontVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiTypography = (palette: Palette): ComponentsOverrides['MuiTypography'] => ({
  h1: {
    fontSize: fontVars.FontHeader1Size,
    lineHeight: fontVars.FontHeader1LineHeight,
    color: palette.semantic.colorForeground,
  },
  h2: {
    fontSize: fontVars.FontHeader2Size,
    lineHeight: fontVars.FontHeader2LineHeight,
    color: palette.semantic.colorForeground,
  },
  h3: {
    fontSize: fontVars.FontHeader3Size,
    lineHeight: fontVars.FontHeader3LineHeight,
    color: palette.semantic.colorForeground,
  },
  h4: {
    fontSize: fontVars.FontHeader4Size,
    lineHeight: fontVars.FontHeader4LineHeight,
    color: palette.semantic.colorForeground,
  },
  h5: {
    fontSize: fontVars.FontLSize,
    lineHeight: fontVars.FontLLineHeight,
    color: palette.semantic.colorForeground,
  },
  h6: {
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    color: palette.semantic.colorForeground,
  },
  body1: {
    fontSize: fontVars.FontMSize,
    lineHeight: fontVars.FontMLineHeight,
    color: palette.semantic.colorForegroundDeEmp,
  },
});
