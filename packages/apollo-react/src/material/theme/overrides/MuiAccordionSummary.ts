import type { ComponentsOverrides } from '@mui/material/styles';
import token from '@uipath/apollo-core';
import { headerHeight, headerPaddingY } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiAccordionSummary = (
  _palette: Palette
): ComponentsOverrides['MuiAccordionSummary'] => ({
  root: {
    ':hover, :focus': { backgroundColor: 'transparent' },
    // Old: 10 + 20 + 10 = 40px. Compact: 4 + 18 + 4, and the min height makes it 28px.
    padding: `${headerPaddingY(token.Padding.PadXl, '40px')} ${token.Padding.PadXxxl}`,
    minHeight: headerHeight('40px'),
    '&.Mui-expanded': { minHeight: headerHeight('40px') },
  },
  content: {
    margin: '0px',
    '&.Mui-expanded': { margin: '0px' },
  },
});
