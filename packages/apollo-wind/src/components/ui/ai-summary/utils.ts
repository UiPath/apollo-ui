import * as React from 'react';

// `false`, `true`, '', `[]` and an empty fragment render nothing, so a conditional headline built
// from them must not count as content. A component that returns null cannot be detected.
export function hasContent(node: React.ReactNode): boolean {
  if (node == null || typeof node === 'boolean' || node === '') return false;
  if (Array.isArray(node)) return node.some(hasContent);
  if (React.isValidElement<{ children?: React.ReactNode }>(node) && node.type === React.Fragment) {
    return hasContent(node.props.children);
  }
  return true;
}
