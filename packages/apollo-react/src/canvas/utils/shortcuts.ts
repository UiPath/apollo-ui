import { isMacOs } from '@uipath/apollo-react/canvas/xyflow/system';

export type ShortcutModifier = 'Mod' | 'Shift' | 'Alt';
/** Modifiers, then the key. `Mod` is Command on macOS and Control elsewhere. */
export type ShortcutKeys = readonly [...ShortcutModifier[], string];

/**
 * A shortcut as the platform writes it: `⌘⇧L` on macOS, `Ctrl+Shift+L` elsewhere, and `⌫` for
 * Delete on both. The platform check is React Flow's `isMacOs`, the one that decides which key
 * multi-selects, so a label names the key the canvas reacts to.
 */
export const formatShortcut = (keys: ShortcutKeys): string => {
  const mac = isMacOs();
  const symbol: Record<string, string> = mac
    ? { Mod: '⌘', Shift: '⇧', Alt: '⌥', Delete: '⌫' }
    : { Mod: 'Ctrl', Shift: 'Shift', Alt: 'Alt', Delete: '⌫' };
  return keys.map((key) => symbol[key] ?? key).join(mac ? '' : '+');
};
