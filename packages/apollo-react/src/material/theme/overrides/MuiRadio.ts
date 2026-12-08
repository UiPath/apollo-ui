import type { Components } from '@mui/material/styles';
import { controlHeight, toggleBoxPlacement } from '../densityVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiRadio = (palette: Palette): Components['MuiRadio'] => {
  const placement = toggleBoxPlacement();
  return {
    styleOverrides: {
      root: {
        ...placement.root,
        width: controlHeight('40px'),
        height: controlHeight('40px'),
        '&.Mui-focusVisible': {
          outline: `2px solid ${palette.semantic.colorFocusIndicator}`,
          boxShadow: `inset 0 0 0 1px ${palette.semantic.colorBackground}`,
          backgroundColor: palette.semantic.colorToggleOffFocus,
        },
        '&:hover': { backgroundColor: palette.semantic.colorToggleOffHover },
        '&:active': { backgroundColor: palette.semantic.colorToggleOffPressed },
        '&.Mui-checked': {
          '&:hover': { backgroundColor: palette.semantic.colorToggleOnHover },
          '&:active': {
            backgroundColor: palette.semantic.colorToggleOnPressed,
          },
          '&.Mui-focusVisible': {
            backgroundColor: palette.semantic.colorToggleOnFocus,
          },
        },
        '&.Mui-disabled': { color: palette.semantic.colorBackgroundGray },
      },
    },
    ...placement.extra,
  };
};
