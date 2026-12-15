import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { iconSize } from '../densityVars';

export const MuiInputAdornment = (): ComponentsOverrides['MuiInputAdornment'] => ({
  root: {
    '& img': { width: iconSize(token.Icon.IconM) },
    width: iconSize(token.Icon.IconM),
    minWidth: 'min-content', // For long text not to overflow
  },
});
