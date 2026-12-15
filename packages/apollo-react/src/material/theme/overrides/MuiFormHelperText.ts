import type { ComponentsOverrides, ComponentsProps } from '@mui/material/styles';
import { fontVars } from '../fontVars';
import type { Palette } from '@uipath/apollo-core/tokens/jss/palette';

export const MuiFormHelperText = (palette: Palette) => ({
  styleOverrides: {
    sizeSmall: { fontSize: fontVars.FontXsSize },
    root: {
      fontSize: fontVars.FontSSize,
      lineHeight: 1.5,
      color: palette.semantic.colorForegroundDeEmp,
      marginLeft: 0,
      marginTop: '4px',
      '&.Mui-error': { color: palette.semantic.colorErrorText },
      '&.Mui-disabled': {
        display: 'none',
        color: palette.semantic.colorForegroundDisable,
      },
    },
  } as ComponentsOverrides['MuiFormHelperText'],
  defaultProps: {
    component: 'div',
  } as ComponentsProps['MuiFormHelperText'],
});
