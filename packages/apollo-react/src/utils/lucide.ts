import * as lucide from 'lucide-react';

// Upper-case component exports that are not icons. `LucideProvider` exists from lucide 1.x.
const NOT_ICONS = new Set(['Icon', 'LucideProvider']);

const toPascalCase = (kebab: string) =>
  kebab
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

const isComponent = (value: unknown) =>
  typeof value === 'function' ||
  (typeof value === 'object' && value !== null && '$$typeof' in value);

/**
 * Resolves an icon name to a lucide export: kebab-case (`message-circle-plus`) or the PascalCase
 * export name (`MessageCirclePlus`). Reads the root exports because lucide's `icons` map leaves out
 * aliases, and icons become aliases when lucide renames them (`trash-2` in 1.x). Digit runs follow
 * lucide's own names, so `arrow-down-0-1` and `ArrowDown01` are the same icon.
 */
export function resolveLucideIconName(icon: string): string | undefined {
  const name = toPascalCase(icon);
  if (!/^[A-Z]/.test(name) || NOT_ICONS.has(name) || !Object.hasOwn(lucide, name)) {
    return undefined;
  }
  return isComponent((lucide as Record<string, unknown>)[name]) ? name : undefined;
}

/**
 * The lucide icon for a name, or `undefined` when lucide has none. This module reaches every lucide
 * icon, so import it lazily where the initial chunk matters.
 */
export function getLucideIcon(icon: string): lucide.LucideIcon | undefined {
  const name = resolveLucideIconName(icon);
  return name ? (lucide as unknown as Record<string, lucide.LucideIcon>)[name] : undefined;
}
