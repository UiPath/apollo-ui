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
  // MUI gives `body2` 0.875rem and the theme had no override for it. Not `--font-m-size`: apollo-core sets
  // it to 14px on each page, and 0.875rem follows the root font size. Only a host profile sets the
  // variable below, so the size is the same as before on any other page.
  // The line height follows the same host variable. 1.43 is the MUI `body2` line height.
  body2: {
    fontSize: 'var(--apollo-host-font-m-size, 0.875rem)',
    lineHeight: 'var(--apollo-host-font-m-line-height, 1.43)',
  },
});
