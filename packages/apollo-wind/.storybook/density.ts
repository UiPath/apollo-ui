/**
 * The Density toolbar item. Both Storybooks use it.
 *
 * "Studio Desktop (compact)" makes the preview a Studio Desktop host: it adds the `studio-desktop`
 * class to <html> and <body>, and `data-density="compact"` to <body>. The `:root.studio-desktop`
 * blocks of the apollo-core `studio-desktop.css` and of the apollo-wind consumer CSS then set the
 * `--apollo-*` density variables. "Default" removes the class and the attribute, so each component
 * has its default size.
 */
export const DENSITY_GLOBAL_TYPE = {
  description: 'Host density (MST-15066)',
  toolbar: {
    title: 'Density',
    icon: 'component',
    items: [
      { value: 'default', title: 'Default' },
      { value: 'compact', title: 'Studio Desktop (compact)' },
    ],
    dynamicTitle: true,
  },
};

/** Adds the Studio Desktop host markers for `compact`. Removes them for each other value. */
export function applyDensity(density: unknown): void {
  const compact = density === 'compact';
  document.documentElement.classList.toggle('studio-desktop', compact);
  document.body.classList.toggle('studio-desktop', compact);
  if (compact) {
    document.body.setAttribute('data-density', 'compact');
  } else {
    document.body.removeAttribute('data-density');
  }
}
