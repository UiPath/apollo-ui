import { isMacOs } from '@uipath/apollo-react/canvas/xyflow/system';

export type ShortcutModifier = 'Mod' | 'Shift' | 'Alt';
/** Modifiers, then the key. `Mod` is Command on macOS and Control elsewhere. */
export type ShortcutKeys = readonly [...ShortcutModifier[], string];

/**
 * A shortcut as the platform writes it: `⌘⇧L` on macOS and `Ctrl+Shift+L` elsewhere. Delete is `⌫`
 * on macOS, where the key carries that label, and `Del` elsewhere. The platform check is React
 * Flow's `isMacOs`, the one that decides which key multi-selects, so a label names the key the
 * canvas reacts to.
 */
export const formatShortcut = (keys: ShortcutKeys): string => {
  const mac = isMacOs();
  const symbol: Record<string, string> = mac
    ? { Mod: '⌘', Shift: '⇧', Alt: '⌥', Delete: '⌫' }
    : { Mod: 'Ctrl', Shift: 'Shift', Alt: 'Alt', Delete: 'Del' };
  return keys.map((key) => symbol[key] ?? key).join(mac ? '' : '+');
};
