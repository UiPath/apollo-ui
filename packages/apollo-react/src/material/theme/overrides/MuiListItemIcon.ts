import type { ComponentsOverrides } from '@mui/material/styles';
import { compactOnly, iconSize, svgIconSizes } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiListItemIcon = (palette: Palette): ComponentsOverrides['MuiListItemIcon'] => ({
  root: {
    color: palette.semantic.colorIconDefault,
    // Old: a 24px icon + 8px. Compact: a 16px icon + 8px.
    minWidth: 'min(32px, calc(var(--apollo-icon-size, 24px) + 8px))',
    // The glyph size comes from the icon's own rule, so there is no old value to fall back to.
    ...compactOnly(svgIconSizes(iconSize)),

    '& .small': { fontSize: '1rem' },
  },
});
