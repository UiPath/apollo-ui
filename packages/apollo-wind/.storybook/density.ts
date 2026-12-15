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

const STORED_DENSITY_KEY = 'apollo-storybook-density';

/** The density that the preview had when it loaded. */
let loadedDensity = 'default';

/**
 * The query parameter that keeps the density through a reload when the preview has no session
 * storage (for example a blocked storage).
 */
const DENSITY_QUERY_PARAM = 'apolloDensity';

const asDensity = (value: unknown): string | undefined =>
  value === 'compact' || value === 'default' ? value : undefined;

/**
 * Applies the density that `reloadOnDensityChange` kept: from the preview URL, else from session
 * storage. Call it before a module that reads the host when it loads: the apollo-react Material
 * theme reads `data-density` one time, when its module loads, as a Studio Desktop page sets the
 * mark before it loads its scripts.
 */
export function applyStoredDensity(): void {
  let stored: string | undefined;
  try {
    stored = asDensity(new URLSearchParams(window.location.search).get(DENSITY_QUERY_PARAM));
  } catch {
    // No URL: the value comes from storage.
  }
  if (!stored) {
    try {
      stored = asDensity(sessionStorage.getItem(STORED_DENSITY_KEY));
    } catch {
      // No session storage: the URL is the only source.
    }
  }
  loadedDensity = stored ?? 'default';
  if (typeof document !== 'undefined' && document.body) applyDensity(loadedDensity);
}

/**
 * Reloads the preview when the toolbar density is not the density of the loaded modules, so the
 * modules that read the host when they load get the new density. Returns true when it starts a
 * reload.
 */
export function reloadOnDensityChange(density: unknown): boolean {
  const next = density === 'compact' ? 'compact' : 'default';
  if (next === loadedDensity) return false;
  loadedDensity = next;
  const url = new URL(window.location.href);
  try {
    sessionStorage.setItem(STORED_DENSITY_KEY, next);
    // The URL value wins over storage, so it must follow the new density too.
    if (!url.searchParams.has(DENSITY_QUERY_PARAM)) {
      window.location.reload();
      return true;
    }
  } catch {
    // No session storage: the preview URL keeps the density through the reload.
  }
  url.searchParams.set(DENSITY_QUERY_PARAM, next);
  window.location.replace(url.toString());
  return true;
}
