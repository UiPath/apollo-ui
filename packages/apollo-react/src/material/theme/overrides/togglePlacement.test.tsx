import { Checkbox, Radio } from '@mui/material';
import { type Theme, ThemeProvider } from '@mui/material/styles';
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * A radio or a checkbox in a `FormControlLabel` must stay at its old place when its 40px box is
 * the control height of a compact host. The theme reads the host when the module loads, so each
 * test loads the theme again after it sets the host.
 */

const SHIFT = 'calc((40px - min(40px, var(--apollo-control-height, 40px))) / 2)';

const loadTheme = async (compact: boolean): Promise<Theme> => {
  if (compact) document.body.setAttribute('data-density', 'compact');
  vi.resetModules();
  const { apolloMaterialUiThemeLight } = await import('../index');
  return apolloMaterialUiThemeLight;
};

/** The last value of `property` in the rules of the emotion class of the toggle root. */
const marginOf = (theme: Theme, ui: ReactElement, property: string): string => {
  const { container } = render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);
  const root = container.querySelector<HTMLElement>('.MuiButtonBase-root');
  const emotionClass = [...(root?.classList ?? [])].find((name) => name.startsWith('css-'));
  if (!emotionClass) throw new Error('the toggle has no emotion class');
  const css = [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n');
  let winner = '';
  for (const [, body] of css.matchAll(new RegExp(`\\.${emotionClass}\\{([^}]*)\\}`, 'g'))) {
    for (const [, value] of body.matchAll(new RegExp(`(?:^|;)\\s*${property}:([^;]+)`, 'g'))) {
      winner = value.trim();
    }
  }
  return winner;
};

describe.each([
  ['Radio', Radio],
  ['Checkbox', Checkbox],
])('%s placement', (name, Toggle) => {
  afterEach(() => {
    cleanup();
    document.body.removeAttribute('data-density');
  });

  it('has no margin rule and keeps the MUI edge margins without a compact host', async () => {
    const theme = await loadTheme(false);
    // No `variants` key: a merge with another theme keeps its variants.
    expect(theme.components).not.toHaveProperty([`Mui${name}`, 'variants']);
    expect(marginOf(theme, <Toggle />, 'margin-left')).toBe('');
    expect(marginOf(theme, <Toggle edge="start" />, 'margin-left')).toBe('-12px');
    expect(marginOf(theme, <Toggle edge="end" size="small" />, 'margin-right')).toBe('-12px');
  });

  it('moves the smaller box by half of the lost width on each side in a compact host', async () => {
    const theme = await loadTheme(true);
    expect(marginOf(theme, <Toggle />, 'margin-left')).toBe(SHIFT);
    expect(marginOf(theme, <Toggle />, 'margin-right')).toBe(SHIFT);
  });

  it('keeps the MUI edge margin plus the shift in a compact host', async () => {
    const theme = await loadTheme(true);
    expect(marginOf(theme, <Toggle edge="start" />, 'margin-left')).toBe(`calc(-12px + ${SHIFT})`);
    expect(marginOf(theme, <Toggle edge="start" size="small" />, 'margin-left')).toBe(
      `calc(-12px + ${SHIFT})`
    );
    expect(marginOf(theme, <Toggle edge="end" />, 'margin-right')).toBe(`calc(-12px + ${SHIFT})`);
    expect(marginOf(theme, <Toggle edge="start" />, 'margin-right')).toBe(SHIFT);
  });

  it('lets a caller sx win in a compact host', async () => {
    const theme = await loadTheme(true);
    expect(marginOf(theme, <Toggle sx={{ ml: 0 }} />, 'margin-left')).toBe('0px');
  });
});
