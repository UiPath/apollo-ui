import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatShortcut, type ShortcutKeys } from './shortcuts';

describe('formatShortcut', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['Macintosh', ['Mod', 'B'], '⌘B'],
    ['Macintosh', ['Mod', 'Shift', 'X'], '⌘⇧X'],
    ['Macintosh', ['Mod', 'Alt', 'L'], '⌘⌥L'],
    ['Macintosh', ['Delete'], '⌫'],
    ['Windows', ['Mod', 'B'], 'Ctrl+B'],
    ['Windows', ['Mod', 'Shift', 'X'], 'Ctrl+Shift+X'],
    ['Windows', ['Mod', 'Alt', 'L'], 'Ctrl+Alt+L'],
    ['Windows', ['Delete'], 'Del'],
  ] as [string, ShortcutKeys, string][])('on %s formats %j as %s', (platform, keys, expected) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(platform);
    expect(formatShortcut(keys)).toBe(expected);
  });
});
