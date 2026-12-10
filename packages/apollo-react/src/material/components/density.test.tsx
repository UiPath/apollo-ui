import { Fab, Tab } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { expectDensityValue, shorthandParts } from '../../test/density';
import { apolloMaterialUiThemeLight } from '../theme';
import { ApBadge, BadgeSize } from './ap-badge';
import { ApChip } from './ap-chip';
import { ApMenu } from './ap-menu';

/**
 * Compact density (MST-15066): each size reads the host variable with the old size as the fallback.
 * Without a host each value is the old value, and with the Studio Desktop host it is compact.
 */

const withTheme = (ui: ReactElement) =>
  render(<ThemeProvider theme={apolloMaterialUiThemeLight}>{ui}</ThemeProvider>);

const css = () =>
  [...document.querySelectorAll('style')].map((style) => style.textContent).join('\n');

/** Each value of `property` in the emotion style text, after the property name. */
const declared = (property: string): string[] =>
  [...css().matchAll(new RegExp(`(?:[;{])\\s*${property}:([^;}]+)`, 'g'))].map(([, value]) =>
    value.trim()
  );

describe('Material components in a compact host', () => {
  it('gives the ApBadge label the host control inset', () => {
    withTheme(<ApBadge label="New" size={BadgeSize.LARGE} />);
    const padding = declared('padding').find((value) =>
      value.includes('--apollo-control-padding-x')
    );
    expect(padding).toBeDefined();
    const [vertical, horizontal] = shorthandParts(padding ?? '');
    expectDensityValue(vertical, 4, 4);
    expectDensityValue(horizontal, 12, 8);
  });

  it('gives the ApChip the host control inset', () => {
    withTheme(<ApChip label="Chip" />);
    const left = declared('padding-left').find((value) => value.includes('--apollo-'));
    const right = declared('padding-right').find((value) => value.includes('--apollo-'));
    expectDensityValue(left ?? '', 12, 8);
    expectDensityValue(right ?? '', 12, 8);
  });

  it('makes a two-line sub-menu item at most two host rows high', async () => {
    withTheme(
      <ApMenu
        isOpen
        anchorEl={document.createElement('button')}
        onClose={vi.fn()}
        menuItems={[
          {
            variant: 'item',
            title: 'More',
            subItems: [{ variant: 'item', title: 'Two lines', subtitle: 'Second line' }],
          },
        ]}
      />
    );
    await userEvent.click(screen.getByText('More'));
    await screen.findByText('Second line');
    const minHeight = declared('min-height').find((value) => value.includes('64px'));
    expect(minHeight).toContain('!important');
    expectDensityValue(minHeight ?? '', 64, 48);
  });

  it('gives an extended small Fab the host control inset', () => {
    const fab = (
      apolloMaterialUiThemeLight.components?.MuiFab?.styleOverrides?.root as Record<
        string,
        Record<string, string>
      >
    )['&.MuiFab-extended.MuiFab-sizeSmall'];
    const [vertical, horizontal] = shorthandParts(fab.padding);
    expect(vertical).toBe('0');
    expectDensityValue(horizontal, 15, 8);
    withTheme(
      <Fab variant="extended" size="small">
        a
      </Fab>
    );
  });

  it('gives a tab with an icon and a label the host header height', () => {
    const labelIcon = apolloMaterialUiThemeLight.components?.MuiTab?.styleOverrides
      ?.labelIcon as Record<string, string>;
    expectDensityValue(labelIcon.minHeight, 72, 28);
    expectDensityValue(labelIcon.paddingTop, 9, 0);
    expectDensityValue(labelIcon.paddingBottom, 9, 0);
    withTheme(<Tab label="a" icon={<span>i</span>} />);
  });
});
