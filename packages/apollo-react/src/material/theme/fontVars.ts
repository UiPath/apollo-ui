import token from '@uipath/apollo-core';

/**
 * Font sizes and line heights as CSS variables, with the token value as the
 * fallback. apollo-core declares these variables on `:root, :host`. A host profile such as
 * `.studio-desktop` gives them new values, and the MUI components then follow with no theme change.
 */
const cssVar = (name: string, fallback: string) => `var(--font-${name}, ${fallback})`;

export const fontVars = {
  FontHeader1Size: cssVar('header-1-size', token.FontFamily.FontHeader1Size),
  FontHeader1LineHeight: cssVar('header-1-line-height', token.FontFamily.FontHeader1LineHeight),
  FontHeader2Size: cssVar('header-2-size', token.FontFamily.FontHeader2Size),
  FontHeader2LineHeight: cssVar('header-2-line-height', token.FontFamily.FontHeader2LineHeight),
  FontHeader3Size: cssVar('header-3-size', token.FontFamily.FontHeader3Size),
  FontHeader3LineHeight: cssVar('header-3-line-height', token.FontFamily.FontHeader3LineHeight),
  FontHeader4Size: cssVar('header-4-size', token.FontFamily.FontHeader4Size),
  FontHeader4LineHeight: cssVar('header-4-line-height', token.FontFamily.FontHeader4LineHeight),
  FontLSize: cssVar('l-size', token.FontFamily.FontLSize),
  FontLLineHeight: cssVar('l-line-height', token.FontFamily.FontLLineHeight),
  FontMSize: cssVar('m-size', token.FontFamily.FontMSize),
  FontMLineHeight: cssVar('m-line-height', token.FontFamily.FontMLineHeight),
  FontSSize: cssVar('s-size', token.FontFamily.FontSSize),
  FontSLineHeight: cssVar('s-line-height', token.FontFamily.FontSLineHeight),
  FontXsSize: cssVar('xs-size', token.FontFamily.FontXsSize),
  FontXsLineHeight: cssVar('xs-line-height', token.FontFamily.FontXsLineHeight),
} as const;

const VARIANT_SIZE: ReadonlyArray<[RegExp, string]> = [
  [/^fontSizeH1/, 'header-1'],
  [/^fontSizeH2/, 'header-2'],
  [/^fontSizeH3/, 'header-3'],
  [/^fontSizeH4/, 'header-4'],
  [/^fontSizeL/, 'l'],
  [/^fontSizeM/, 'm'],
  [/^fontSizeS/, 's'],
  [/^fontSizeXs/, 'xs'],
];

/** The font size and line height of a typography variant as CSS variables with the token values as fallback. */
export function typographyVars(variantKey: string, fontSize: string, lineHeight: string) {
  // `fontSizeLink` starts with `fontSizeL` but is not the L size. It keeps its own values.
  if (/^fontSizeLink/.test(variantKey)) return { fontSize, lineHeight };
  const match = VARIANT_SIZE.find(([pattern]) => pattern.test(variantKey));
  if (!match) return { fontSize, lineHeight };
  return {
    fontSize: cssVar(`${match[1]}-size`, fontSize),
    lineHeight: cssVar(`${match[1]}-line-height`, lineHeight),
  };
}
