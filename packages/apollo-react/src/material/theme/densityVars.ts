/**
 * Control density as CSS variables. A host profile (Studio Desktop) sets the
 * `--apollo-*` variables below. Without a host profile no variable is set and each helper gives the
 * old value, so nothing changes. A size never grows: each helper is a clamp to the old value.
 */
const clamp = (name: string, old: string): string => `min(${old}, var(--apollo-${name}, ${old}))`;

/** Height of a button, input, select, combobox, picker trigger or toggle. Studio Desktop: 24px. */
export const controlHeight = (old: string): string => clamp('control-height', old);
/** Horizontal padding of those controls. Studio Desktop: 8px. */
export const controlPaddingX = (old: string): string => clamp('control-padding-x', old);
/** Horizontal text padding of a text button or an icon+text button. Studio Desktop: 8px. */
export const buttonPaddingX = (old: string): string => clamp('button-padding-x', old);
/** Horizontal padding of a menu, list, tree, table, grid or option row. Studio Desktop: 8px. */
export const rowPaddingX = (old: string): string => clamp('row-padding-x', old);
/** Height of a menu, list, tree, table, grid or option row. Studio Desktop: 24px. */
export const rowHeight = (old: string): string => clamp('row-height', old);
/** Vertical padding of a row whose height comes from padding + line. Studio Desktop: 2px. */
export const rowPaddingY = (old: string): string => clamp('row-padding-y', old);
/** Height of a panel, dialog or accordion header, or a tab bar. Studio Desktop: 28px. */
export const headerHeight = (old: string): string => clamp('header-height', old);
/** Size of a list or menu icon. Studio Desktop: 16px. */
export const iconSize = (old: string): string => clamp('icon-size', old);
/** Size of a toolbar or icon button. Studio Desktop: 24px. */
export const toolbarButtonSize = (old: string): string => clamp('toolbar-button-size', old);
/** Size of the icon in a toolbar button. Studio Desktop: 14px. */
export const toolbarIconSize = (old: string): string => clamp('toolbar-icon-size', old);
/** Padding of a dialog, modal or popover. Studio Desktop: 16px. */
export const dialogPadding = (old: string): string => clamp('dialog-padding', old);

/**
 * For a box whose height comes from two vertical paddings + content (no `height`). The padding
 * loses half of the pixels that the box must lose: `oldBoxHeight` minus the host height.
 * Without a host profile the result is `old`. It is never negative.
 */
const paddingForHeight = (name: string, old: string, oldBoxHeight: string): string =>
  `max(0px, calc(${old} - max(0px, ${oldBoxHeight} - var(--apollo-${name}, ${oldBoxHeight})) / 2))`;

/** Vertical padding of a control that was `oldBoxHeight` tall, so the box is the control height. */
export const controlPaddingY = (old: string, oldBoxHeight: string): string =>
  paddingForHeight('control-height', old, oldBoxHeight);
/** Vertical padding of a header that was `oldBoxHeight` tall, so the box is the header height. */
export const headerPaddingY = (old: string, oldBoxHeight: string): string =>
  paddingForHeight('header-height', old, oldBoxHeight);

/**
 * A row min height for a row that had none. `auto` is the CSS default, so nothing changes without
 * a host profile.
 */
export const ROW_MIN_HEIGHT = 'var(--apollo-row-height, auto)';

const TRIM = 'var(--apollo-control-trim, 0px)';

/**
 * `value` minus `times` trims (`--apollo-control-trim`, Studio Desktop: 4px). Use it only for a
 * padding. A height uses the helpers above.
 */
export const trimmed = (value: string, times = 1): string => `calc(${value} - ${times} * ${TRIM})`;

/**
 * True when the host page asks for compact controls with `data-density="compact"` on `<body>`.
 * Studio Desktop sets it. Use it for a component that must change a prop or a markup size, where a
 * CSS variable is not enough (for example the row height that a virtual list needs as a number).
 */
export const hostIsCompact = (): boolean =>
  typeof document !== 'undefined' && document.body?.getAttribute('data-density') === 'compact';

/**
 * Styles that exist only in a compact host. Use it when a rule cannot keep the old value as a
 * fallback (the old value comes from another rule that this rule would hide). The theme reads the
 * host once, when the module loads, so `<body data-density="compact">` must be in the page by then.
 */
export const compactOnly = <T extends object>(styles: T): T | Record<string, never> =>
  hostIsCompact() ? styles : {};

/**
 * A maximum box size for MUI `SvgIcon` children of each MUI size class. The rule sets no font size,
 * so a smaller size from a caller still wins. An icon with `fontSize="inherit"` keeps its size.
 * Use inside `compactOnly`.
 */
export const svgIconLimit = (name: 'icon-size' | 'toolbar-icon-size') => ({
  '& .MuiSvgIcon-fontSizeSmall, & .MuiSvgIcon-fontSizeMedium, & .MuiSvgIcon-fontSizeLarge': {
    maxWidth: `var(--apollo-${name}, none)`,
    maxHeight: `var(--apollo-${name}, none)`,
  },
});

/** Half of the width that a 40px toggle box (radio, checkbox) loses at the control height. */
const toggleBoxShift = `calc((40px - ${controlHeight('40px')}) / 2)`;

/**
 * Keeps a radio or a checkbox at its old place when its 40px box is the control height (24px in
 * Studio Desktop). A margin of half of the lost width on each side keeps the icon center and the
 * label at the same x as before: the `-11px` margin of `FormControlLabel` is for the 40px box.
 * An `edge` box keeps the `-12px` margin of MUI on its edge (MUI uses it for each size), plus the
 * shift. Only a compact host gets these styles. A caller `sx` still wins, because MUI applies it
 * after the theme variants.
 */
export const toggleBoxPlacement = () => ({
  root: compactOnly({
    marginLeft: toggleBoxShift,
    marginRight: toggleBoxShift,
  }),
  // Without a compact host there is no `variants` key, so a merge with another theme keeps its
  // variants.
  extra: compactOnly({
    variants: [
      {
        props: { edge: 'start' as const },
        style: { marginLeft: `calc(-12px + ${toggleBoxShift})` },
      },
      {
        props: { edge: 'end' as const },
        style: { marginRight: `calc(-12px + ${toggleBoxShift})` },
      },
    ],
  }),
});
