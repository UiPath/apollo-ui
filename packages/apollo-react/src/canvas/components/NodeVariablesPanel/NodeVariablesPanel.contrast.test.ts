import {
  darkPalette,
  futureDarkPalette,
  futureLightPalette,
  lightPalette,
} from '@uipath/apollo-core/tokens';
import { describe, expect, it } from 'vitest';

// The token pairs the panel and its trees draw, resolved per theme, so a token
// change that drops them below WCAG 1.4.3 (text) or 1.4.11 (focus ring) fails here.

type Semantic = typeof lightPalette.semantic;
type Rgb = [number, number, number];

const THEMES = [
  { name: 'light', semantic: lightPalette.semantic, future: false },
  { name: 'dark', semantic: darkPalette.semantic, future: false },
  { name: 'future-light', semantic: futureLightPalette.semantic, future: true },
  { name: 'future-dark', semantic: futureDarkPalette.semantic, future: true },
] as const;

const rgbOf = (hex: string): Rgb => {
  const value = hex.replace('#', '').slice(0, 6);
  return [0, 2, 4].map((at) => Number.parseInt(value.slice(at, at + 2), 16) / 255) as Rgb;
};

const mix = (top: Rgb, alpha: number, bottom: Rgb): Rgb =>
  top.map((channel, index) => alpha * channel + (1 - alpha) * bottom[index]!) as Rgb;

const luminance = (color: Rgb) => {
  const linear = color.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
};

const contrast = (a: Rgb, b: Rgb) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
};

/** The surfaces the panel composes, as its classes do. */
function surfaces(semantic: Semantic, future: boolean) {
  // NodePropertyPanel: bg-surface, future:bg-surface-raised.
  const panel = rgbOf(future ? semantic.colorBackgroundRaised : semantic.colorBackground);
  // A section card: bg-surface-overlay/40 over the panel.
  const card = mix(rgbOf(semantic.colorBackgroundOverlay), 0.4, panel);
  // A hovered row: hover:bg-surface-overlay.
  const hoveredRow = rgbOf(semantic.colorBackgroundOverlay);
  return { card, hoveredRow };
}

describe('NodeVariablesPanel token contrast', () => {
  it.each(THEMES)('keeps muted text at 4.5:1 on cards and hovered rows ($name)', ({
    semantic,
    future,
  }) => {
    const { card, hoveredRow } = surfaces(semantic, future);
    const muted = rgbOf(semantic.colorForegroundDeEmp);

    expect(contrast(muted, card)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(muted, hoveredRow)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(THEMES)('keeps the focus ring at 3:1 on cards and hovered rows ($name)', ({
    semantic,
    future,
  }) => {
    const { card, hoveredRow } = surfaces(semantic, future);
    // --ring: primary in classic themes, focus-indicator in the future ones.
    const ring = rgbOf(future ? semantic.colorFocusIndicator : semantic.colorPrimary);

    expect(contrast(ring, card)).toBeGreaterThanOrEqual(3);
    expect(contrast(ring, hoveredRow)).toBeGreaterThanOrEqual(3);
  });
});
