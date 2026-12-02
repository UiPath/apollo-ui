import { useSyncExternalStore } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Whether the user asked for reduced motion. False where `matchMedia` is missing, as in jsdom.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches ?? false;
}

function subscribeToReducedMotion(onChange: () => void): () => void {
  const media =
    typeof window === 'undefined' ? undefined : window.matchMedia?.(REDUCED_MOTION_QUERY);
  if (!media) return () => {};
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/**
 * `prefersReducedMotion` as a hook: re-renders when the user changes the setting while the
 * component is mounted.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => false);
}

/**
 * Lays a caller's viewport options over the defaults, so a caller that sets only `padding` still
 * animates. Under reduced motion, any duration drops to 0.
 */
export function withViewportMotion<D extends object, O extends object>(
  defaults: D,
  options?: O & { duration?: number }
): D & O {
  const merged = { ...defaults, ...options } as D & O;
  return prefersReducedMotion() ? { ...merged, duration: 0 } : merged;
}
