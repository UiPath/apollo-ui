import type { ComponentsOverrides } from '@mui/material/styles';
import { headerHeight } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiTabs = (palette: Palette): ComponentsOverrides['MuiTabs'] => ({
  flexContainer: { height: '100%' },
  root: {
    minHeight: headerHeight('32px'),
    '&.tiny': {
      minHeight: headerHeight('22px'),
      '& .MuiTabs-indicator': { height: '2px' },
    },
    '&.default': {
      minHeight: headerHeight('40px'),
      '& .MuiTabs-indicator': { height: '4px' },
    },
    '&.secondary': { '& .MuiTabs-indicator': { display: 'none' } },
  },
  indicator: {
    backgroundColor: palette.semantic.colorPrimary,
    height: '4px',
  },
});
