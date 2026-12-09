import { type ClassValue, clsx } from 'clsx';
import type * as React from 'react';
import { extendTailwindMerge, validators } from 'tailwind-merge';

// The density utilities of tailwind.consumer.css. A component writes the plain class and its
// density twin together (`h-10 h-control-10`). The twin is `h-10` that a compact host can make
// smaller, and the plain class is the fallback for a style sheet that does not have the twin.
// - The twins have their own groups, so `cn()` keeps the two classes of a pair.
// - A later plain class of the same kind (`h-8`) removes the pair, as it removes `h-10`.
const density = (...names: string[]) => names.map((name) => ({ [name]: [validators.isNumber] }));
type DensityGroup =
  | 'density-h'
  | 'density-min-h'
  | 'density-w'
  | 'density-min-w'
  | 'density-size'
  | 'density-px'
  | 'density-py'
  | 'density-pl'
  | 'density-pr'
  | 'density-pt'
  | 'density-p'
  | 'density-font-size'
  | 'density-floor';
const twMerge = extendTailwindMerge<DensityGroup>({
  extend: {
    classGroups: {
      'density-h': density('h-control', 'h-row', 'h-header', 'h-toolbar'),
      'density-min-h': density('min-h-control', 'min-h-row'),
      'density-w': density('w-control'),
      'density-min-w': density('min-w-control'),
      'density-size': density('size-list-icon', 'size-toolbar', 'size-toolbar-icon'),
      'density-px': density('px-control', 'px-button', 'px-row'),
      'density-py': density('py-row'),
      'density-pl': density('pl-control', 'pl-row'),
      'density-pr': density('pr-control', 'pr-row'),
      'density-pt': density('pt-row'),
      'density-p': density('p-dialog'),
      'density-font-size': ['text-control-base', 'text-title-lg', 'text-table-sm'],
      // These have no plain twin. They are a floor that only a host profile gives.
      h: ['row-cell'],
      'density-floor': ['row-min', 'header-min'],
    },
    conflictingClassGroups: {
      // A caller height removes the floor too, so a smaller caller height wins in a host profile.
      h: ['density-h', 'density-floor'],
      'min-h': ['density-min-h', 'density-floor'],
      'density-floor': ['min-h'],
      w: ['density-w'],
      'min-w': ['density-min-w'],
      size: ['density-size', 'density-h', 'density-w', 'density-floor'],
      'density-size': ['density-h', 'density-w'],
      px: ['density-px', 'density-pl', 'density-pr'],
      'density-px': ['density-pl', 'density-pr'],
      py: ['density-py', 'density-pt'],
      'density-py': ['density-pt'],
      pl: ['density-pl'],
      pr: ['density-pr'],
      pt: ['density-pt'],
      p: ['density-p', 'density-px', 'density-py', 'density-pl', 'density-pr', 'density-pt'],
      'density-p': ['density-px', 'density-py', 'density-pl', 'density-pr', 'density-pt'],
      'font-size': ['density-font-size'],
    },
  },
});

/**
 * Utility function to merge Tailwind CSS classes with proper precedence
 * Uses clsx for conditional classes and tailwind-merge for deduplication
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Safely get a nested value from an object using dot notation
 */
export function get(obj: unknown, path: string, defaultValue?: unknown): unknown {
  const keys = path.split('.');
  let result: unknown = obj;

  for (const key of keys) {
    if (result == null) {
      return defaultValue;
    }
    result = (result as Record<string, unknown>)[key];
  }

  return result !== undefined ? result : defaultValue;
}

/**
 * Deep equality check for objects and primitives
 */
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a == null || b == null) return false;
  if (typeof a !== 'object' || typeof b !== 'object') return false;

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;

  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);

  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (!keysB.includes(key)) return false;
    if (!deepEqual(objA[key], objB[key])) return false;
  }

  return true;
}

type AnyRef<T> = React.Ref<T> | React.Ref<unknown> | undefined;

/** Sets `ref` to `node`, returning the cleanup a React 19 callback ref may give. */
function setRef<T>(ref: AnyRef<T>, node: T | null): unknown {
  if (typeof ref === 'function') return ref(node);
  if (ref) (ref as React.MutableRefObject<T | null>).current = node;
  return undefined;
}

/**
 * One callback ref that sets every given ref. When any of them returns a cleanup, so does this
 * one, which runs those cleanups and resets the refs that returned none, as React would.
 */
export function composeRefs<T>(...refs: AnyRef<T>[]): React.RefCallback<T> {
  return (node) => {
    const cleanups = refs.map((ref) => setRef(ref, node));
    if (!cleanups.some((cleanup) => typeof cleanup === 'function')) return;
    return () => {
      refs.forEach((ref, index) => {
        const cleanup = cleanups[index];
        if (typeof cleanup === 'function') cleanup();
        else setRef(ref, null);
      });
    };
  };
}
