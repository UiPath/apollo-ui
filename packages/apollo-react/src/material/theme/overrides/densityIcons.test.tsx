import { IconButton, ListItemIcon, SvgIcon } from '@mui/material';
import { type Theme, ThemeProvider } from '@mui/material/styles';
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * In a compact host an icon gets a maximum box size from the host variables, and no font size.
 * So a smaller icon size from a caller still wins. The theme reads the host when the module
 * loads, so each test loads the theme again after it sets the host.
 */

const SIZE_CLASSES =
  '& .MuiSvgIcon-fontSizeSmall, & .MuiSvgIcon-fontSizeMedium, & .MuiSvgIcon-fontSizeLarge';

const loadTheme = async (compact: boolean): Promise<Theme> => {
  if (compact) document.body.setAttribute('data-density', 'compact');
  vi.resetModules();
  const { apolloMaterialUiThemeLight } = await import('../index');
  return apolloMaterialUiThemeLight;
};

const styleOverrides = (theme: Theme, name: string) =>
  (theme.components as Record<string, { styleOverrides?: Record<string, unknown> }>)[name]
    ?.styleOverrides as Record<string, Record<string, unknown>>;

const css = () =>
  [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n');

/** The last value of `property` in the flat rules of the emotion class of `element`. */
const winnerInEmotionClass = (element: Element, property: string): string => {
  const emotionClass = [...element.classList].find((name) => name.startsWith('css-'));
  if (!emotionClass) throw new Error('the element has no emotion class');
  let winner = '';
  for (const [, body] of css().matchAll(new RegExp(`\\.${emotionClass}\\{([^}]*)\\}`, 'g'))) {
    for (const [, value] of body.matchAll(new RegExp(`(?:^|;)\\s*${property}:([^;]+)`, 'g'))) {
      winner = value.trim();
    }
  }
  return winner;
};

const renderIcon = (theme: Theme, ui: ReactElement): Element => {
  const { container } = render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
  const icon = container.querySelector('.MuiSvgIcon-root');
  if (!icon) throw new Error('no icon');
  return icon;
};

const Glyph = (props: { fontSize?: 'small' | 'medium'; sx?: object }) => (
  <SvgIcon {...props}>
    <path d="M0 0h24v24H0z" />
  </SvgIcon>
);

describe('icon sizes in a compact host', () => {
  afterEach(() => {
    cleanup();
    document.body.removeAttribute('data-density');
  });

  it('has no icon rule without a compact host', async () => {
    const theme = await loadTheme(false);
    expect(styleOverrides(theme, 'MuiIconButton').root).not.toHaveProperty([SIZE_CLASSES]);
    expect(styleOverrides(theme, 'MuiListItemIcon').root).not.toHaveProperty([SIZE_CLASSES]);
    expect(styleOverrides(theme, 'MuiSvgIcon')).toEqual({});
  });

  it('gives the icon of an icon button and of a list item only a maximum box size', async () => {
    const theme = await loadTheme(true);
    expect(styleOverrides(theme, 'MuiIconButton').root[SIZE_CLASSES]).toEqual({
      maxWidth: 'var(--apollo-toolbar-icon-size, none)',
      maxHeight: 'var(--apollo-toolbar-icon-size, none)',
    });
    expect(styleOverrides(theme, 'MuiListItemIcon').root[SIZE_CLASSES]).toEqual({
      maxWidth: 'var(--apollo-icon-size, none)',
      maxHeight: 'var(--apollo-icon-size, none)',
    });
  });

  it('gives a small icon the host icon size as a maximum box size', async () => {
    const theme = await loadTheme(true);
    expect(styleOverrides(theme, 'MuiSvgIcon').fontSizeSmall).toEqual({
      maxWidth: 'var(--apollo-icon-size, none)',
      maxHeight: 'var(--apollo-icon-size, none)',
    });
    const small = renderIcon(theme, <Glyph fontSize="small" />);
    expect(winnerInEmotionClass(small, 'max-width')).toBe('var(--apollo-icon-size, none)');
    expect(winnerInEmotionClass(small, 'font-size')).toBe('1.25rem');
    const medium = renderIcon(theme, <Glyph />);
    expect(winnerInEmotionClass(medium, 'max-width')).toBe('');
  });

  it.each([
    ['an icon button', (icon: ReactElement) => <IconButton>{icon}</IconButton>],
    ['a list item icon', (icon: ReactElement) => <ListItemIcon>{icon}</ListItemIcon>],
  ])('lets a caller icon size win in %s', async (_name, wrap) => {
    const theme = await loadTheme(true);
    const icon = renderIcon(theme, wrap(<Glyph fontSize="small" sx={{ fontSize: 12 }} />));
    expect(winnerInEmotionClass(icon, 'font-size')).toBe('12px');
    // No theme rule sets the font size of the icon.
    expect(css()).not.toMatch(/\.MuiSvgIcon-fontSize(?:Small|Medium|Large)\{[^}]*font-size:min\(/);
  });
});
