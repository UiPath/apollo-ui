import token from '@uipath/apollo-core';
import { describe, expect, it } from 'vitest';

import { fontVars, typographyVars } from './fontVars';

describe('typographyVars', () => {
  it.each([
    ['fontSizeH1', 'header-1'],
    ['fontSizeH1Bold', 'header-1'],
    ['fontSizeH2', 'header-2'],
    ['fontSizeH3Bold', 'header-3'],
    ['fontSizeH4', 'header-4'],
    ['fontSizeL', 'l'],
    ['fontSizeLBold', 'l'],
    ['fontSizeM', 'm'],
    ['fontSizeMBold', 'm'],
    ['fontSizeS', 's'],
    ['fontSizeSBold', 's'],
    ['fontSizeXs', 'xs'],
    ['fontSizeXsBold', 'xs'],
  ])('maps %s to the %s variables with the old values as fallback', (variant, name) => {
    expect(typographyVars(variant, '1px', '2px')).toEqual({
      fontSize: `var(--font-${name}-size, 1px)`,
      lineHeight: `var(--font-${name}-line-height, 2px)`,
    });
  });

  it('keeps fontSizeLink as it is: it is not the L size', () => {
    expect(typographyVars('fontSizeLink', '14px', '20px')).toEqual({
      fontSize: '14px',
      lineHeight: '20px',
    });
  });

  it.each([
    'fontSizeHero',
    'fontSizeHeroBold',
    'fontBrandL',
    'fontMonoM',
    'fontMonoXS',
  ])('keeps %s as it is: no variable exists for it', (variant) => {
    expect(typographyVars(variant, '1px', '2px')).toEqual({ fontSize: '1px', lineHeight: '2px' });
  });

  it('gives every apollo-core variant a size that is its own value without a host profile', () => {
    for (const [variant, style] of Object.entries(token.Typography)) {
      const { fontSize, lineHeight } = style as { fontSize?: string; lineHeight?: string };
      if (typeof fontSize !== 'string' || typeof lineHeight !== 'string') continue;
      const result = typographyVars(variant, fontSize, lineHeight);
      // Either the old value, or a variable with the old value as the fallback.
      expect([
        fontSize,
        expect.stringMatching(/^var\(--font-[a-z0-9-]+-size, .+\)$/),
      ]).toContainEqual(result.fontSize);
      if (result.fontSize !== fontSize)
        expect(result.fontSize.endsWith(`, ${fontSize})`)).toBe(true);
      if (result.lineHeight !== lineHeight)
        expect(result.lineHeight.endsWith(`, ${lineHeight})`)).toBe(true);
    }
  });
});

describe('fontVars', () => {
  it('uses the token value as the fallback', () => {
    expect(fontVars.FontMSize).toBe(`var(--font-m-size, ${token.FontFamily.FontMSize})`);
    expect(fontVars.FontSLineHeight).toBe(
      `var(--font-s-line-height, ${token.FontFamily.FontSLineHeight})`
    );
  });
});
