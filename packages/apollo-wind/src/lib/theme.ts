import { useSyncExternalStore } from 'react';

// Internal: outside the package's exported paths.

/** Selectors matching every light / dark Apollo theme class. */
export const THEMES = {
  light: ':is(.light, .light-hc, .future-light)',
  dark: ':is(.dark, .dark-hc, .future-dark, .wireframe, .vertex, .canvas)',
} as const;

/** Apollo themes are classes on <html> or <body>. */
export const themeRoots = () => [document.documentElement, document.body].filter(Boolean);

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  for (const el of themeRoots()) {
    observer.observe(el, { attributes: true, attributeFilter: ['class'] });
  }
  return () => observer.disconnect();
}

/** `read()` of the page's theme classes, re-read when they change. `read` must return a stable value. */
export function useThemeClass<T>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(subscribe, read, () => serverValue);
}
