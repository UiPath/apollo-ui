import type React from 'react';

/**
 * Sets a native `title` on hover only when the element's text is actually clipped, and removes it
 * otherwise. One measurement per hover, nothing at rest, no React state — a real tooltip web
 * component per cell would undo the row memoization that keeps large tables smooth.
 *
 * Removed rather than emptied: the browser shows the title of the nearest element that has one, and
 * an empty `title` counts, so it would hide an enclosing cell's own hover message.
 */
export const showTitleIfClipped: React.MouseEventHandler<HTMLElement> = (event) => {
  const element = event.currentTarget;
  if (element.scrollWidth > element.clientWidth) {
    element.title = element.textContent ?? '';
  } else {
    element.removeAttribute('title');
  }
};
