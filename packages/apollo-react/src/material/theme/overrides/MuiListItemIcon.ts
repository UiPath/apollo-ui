import type { ComponentsOverrides } from '@mui/material/styles';
import { compactOnly, iconSize, svgIconLimit } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiListItemIcon = (palette: Palette): ComponentsOverrides['MuiListItemIcon'] => ({
  root: {
    color: palette.semantic.colorIconDefault,
    // Old: a 24px icon + 8px. Compact: a 16px icon + 8px.
    minWidth: 'min(32px, calc(var(--apollo-icon-size, 24px) + 8px))',
    // A cap, not a font size: the icon rule of a caller must still win.
    ...compactOnly(svgIconLimit('icon-size')),

    '& .small': { fontSize: iconSize('1rem') },
  },
});
