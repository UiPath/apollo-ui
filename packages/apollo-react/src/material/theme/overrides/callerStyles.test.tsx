import { Chip, ListItem, ListItemButton, MenuItem, styled, Tab, Typography } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { ApBadge, BadgeSize } from '../../components/ap-badge';
import { apolloMaterialUiThemeLight } from '../index';

/**
 * The density values in the theme overrides must not change a default host (no host profile), also
 * when a caller sets its own value with `styled()` or `sx`. The expected values in this file are
 * the values from before the density work (the MUI values and the values of the callers).
 */

const renderRoot = (ui: ReactElement, selector: string): HTMLElement => {
  const { container } = render(
    <ThemeProvider theme={apolloMaterialUiThemeLight}>{ui}</ThemeProvider>
  );
  const element = container.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`no element for ${selector}`);
  return element;
};

/**
 * The value that wins for `property` among the rules of the emotion class of `element` that have
 * the specificity of one class: `.css-x` and `.css-x:where(...)`. Emotion writes a nested rule
 * after the flat declarations of the class, so a nested `:where` rule in a theme override wins
 * over a flat value from a caller. A browser applies the rules in this order.
 */
const winnerInEmotionClass = (element: HTMLElement, property: string): string => {
  const emotionClass = [...element.classList].find((name) => name.startsWith('css-'));
  if (!emotionClass) throw new Error('the element has no emotion class');
  // The text of the style elements, not `document.styleSheets`: the test DOM does not keep all
  // `:where` rules in its rule list.
  const css = [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n');
  const declaration = new RegExp(`(?:^|;)\\s*${property}:([^;]+)`, 'g');
  let winner = '';
  for (const [, rest, body] of css.matchAll(
    new RegExp(`\\.${emotionClass}([^{,]*)\\{([^}]*)\\}`, 'g')
  )) {
    if (rest !== '' && !/^:where\(.*\)$/.test(rest)) continue;
    // The last declaration in a rule wins.
    for (const [, value] of body.matchAll(declaration)) winner = value.trim();
  }
  return winner;
};

const StyledTab = styled(Tab)({ minHeight: 36 });
const StyledMenuItem = styled(MenuItem)({ paddingTop: 2 });

describe('theme overrides in a default host', () => {
  it('has no nested `:where` rule: such a rule wins over a flat value from a caller', () => {
    const nested: string[] = [];
    const walk = (value: unknown, path: string) => {
      if (!value || typeof value !== 'object') return;
      for (const [key, child] of Object.entries(value)) {
        if (key.includes(':where(')) nested.push(`${path}.${key}`);
        walk(child, `${path}.${key}`);
      }
    };
    walk(apolloMaterialUiThemeLight.components, 'components');
    expect(nested).toEqual([]);
  });

  it.each([
    [BadgeSize.SMALL, '16px'],
    [BadgeSize.LARGE, '24px'],
  ])('keeps the height of a %s ApBadge', (size, height) => {
    const badge = renderRoot(<ApBadge label="New" size={size} />, '.MuiChip-root');
    expect(getComputedStyle(badge).height).toBe(height);
    expect(winnerInEmotionClass(badge, 'height')).toBe(height);
  });

  it('keeps the MUI size of body2 text, and lets a caller size win', () => {
    const body2 = renderRoot(<Typography variant="body2">a</Typography>, '.MuiTypography-root');
    expect(winnerInEmotionClass(body2, 'font-size')).toBe(
      'var(--apollo-host-font-m-size, 0.875rem)'
    );
    const caller = renderRoot(
      <Typography variant="body2" sx={{ fontSize: 12 }}>
        a
      </Typography>,
      '.MuiTypography-root'
    );
    expect(winnerInEmotionClass(caller, 'font-size')).toBe('12px');
  });

  it('keeps the MUI heights of a chip', () => {
    expect(getComputedStyle(renderRoot(<Chip label="a" />, '.MuiChip-root')).height).toBe('32px');
    expect(
      getComputedStyle(renderRoot(<Chip label="a" size="small" />, '.MuiChip-root')).height
    ).toBe('24px');
  });

  it('keeps the MUI sizes of a tab', () => {
    const tab = getComputedStyle(renderRoot(<Tab label="a" />, '.MuiTab-root'));
    expect(tab.minHeight).toBe('min(48px, 48px)');
    expect(tab.paddingTop).toBe('12px');
    expect(tab.paddingBottom).toBe('12px');
    expect(tab.fontSize).toBe('14px');

    const wrapped = getComputedStyle(renderRoot(<Tab label="a" wrapped />, '.MuiTab-root'));
    expect(wrapped.fontSize).toBe('12px');

    const withIcon = getComputedStyle(
      renderRoot(<Tab label="a" icon={<span>i</span>} />, '.MuiTab-root')
    );
    expect(withIcon.minHeight).toBe('72px');
    expect(withIcon.paddingTop).toBe('9px');
    expect(withIcon.paddingBottom).toBe('9px');
  });

  it.each([
    ['sx', <Tab key="sx" label="a" sx={{ minHeight: 36 }} />],
    ['styled()', <StyledTab key="styled" label="a" />],
  ])('lets a min height from %s win on a tab', (_name, ui) => {
    const tab = renderRoot(ui, '.MuiTab-root');
    expect(getComputedStyle(tab).minHeight).toBe('36px');
    expect(winnerInEmotionClass(tab, 'min-height')).toBe('36px');
  });

  it('keeps the MUI paddings of menu and list rows', () => {
    const paddings = (ui: ReactElement, selector: string) => {
      const style = getComputedStyle(renderRoot(ui, selector));
      return [style.paddingTop, style.paddingBottom];
    };
    expect(paddings(<MenuItem>a</MenuItem>, '.MuiMenuItem-root')).toEqual(['6px', '6px']);
    expect(paddings(<MenuItem dense>a</MenuItem>, '.MuiMenuItem-root')).toEqual(['4px', '4px']);
    expect(paddings(<ListItem>a</ListItem>, '.MuiListItem-root')).toEqual(['8px', '8px']);
    expect(paddings(<ListItem dense>a</ListItem>, '.MuiListItem-root')).toEqual(['4px', '4px']);
    expect(paddings(<ListItem disablePadding>a</ListItem>, '.MuiListItem-root')).toEqual(['', '']);
    expect(paddings(<ListItemButton>a</ListItemButton>, '.MuiListItemButton-root')).toEqual([
      '8px',
      '8px',
    ]);
    expect(paddings(<ListItemButton dense>a</ListItemButton>, '.MuiListItemButton-root')).toEqual([
      '4px',
      '4px',
    ]);
  });

  it.each([
    [
      'sx',
      <MenuItem key="sx" sx={{ paddingTop: '2px' }}>
        a
      </MenuItem>,
      '.MuiMenuItem-root',
    ],
    ['styled()', <StyledMenuItem key="styled">a</StyledMenuItem>, '.MuiMenuItem-root'],
    [
      'sx',
      <ListItem key="li" sx={{ paddingTop: '2px' }}>
        a
      </ListItem>,
      '.MuiListItem-root',
    ],
    [
      'sx',
      <ListItemButton key="lib" sx={{ paddingTop: '2px' }}>
        a
      </ListItemButton>,
      '.MuiListItemButton-root',
    ],
  ])('lets a padding from %s win on a row', (_name, ui, selector) => {
    const row = renderRoot(ui, selector);
    expect(getComputedStyle(row).paddingTop).toBe('2px');
    expect(winnerInEmotionClass(row, 'padding-top')).toBe('2px');
  });
});
