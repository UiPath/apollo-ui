import type { ComponentsOverrides } from '@mui/material/styles';
import { compactOnly } from '../densityVars';

// A small icon (20px) follows the host icon size. The rule is a cap, not a font size, so a
// smaller size from a caller still wins.
export const MuiSvgIcon = (): ComponentsOverrides['MuiSvgIcon'] =>
  compactOnly({
    fontSizeSmall: {
      maxWidth: 'var(--apollo-icon-size, none)',
      maxHeight: 'var(--apollo-icon-size, none)',
    },
  });
