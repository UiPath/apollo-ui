/**
 * Handle Configuration Schemas
 *
 * Zod schemas for node handle (input/output port) configurations.
 */

import { z } from 'zod';
import { connectionConstraintSchema } from './constraints';

/**
 * Position enum for handle placement
 * Uses XYFlow Position enum values
 */
export const handlePositionSchema = z.enum(['left', 'top', 'right', 'bottom']);
export const handleBoundarySchema = z.enum(['outer', 'inner']);

/**
 * Handle type (source or target)
 */
export const handleTypeSchema = z.enum(['source', 'target']);

/**
 * Handle display type (artifact, input, or output)
 */
export const handleTypeDisplaySchema = z.enum(['artifact', 'input', 'output']);

/**
 * When a handle's label is shown.
 * - `always` (default): label is always visible.
 * - `hover`: label is shown only while the node is hovered or selected; it
 *   fades in/out and does not shift position when the add button appears.
 */
export const handleLabelVisibilitySchema = z.enum(['always', 'hover']);

/**
 * When a handle and its notch are shown. Same values as `labelVisibility`.
 * - `hover` (default): only while the node is hovered or selected, or once connected.
 * - `always`: also at rest. The add button still shows only on hover or selection.
 */
export const handleVisibilitySchema = z.enum(['always', 'hover']);

/** Icon inside a handle notch's ring: a dot or a cross. */
export const handleNotchIconSchema = z.enum(['dot', 'cross']);

/** Colour of a handle notch, from the semantic status tokens. Matches container `accent`. */
export const handleNotchColorSchema = z.enum(['default', 'info', 'warning', 'error', 'success']);

/**
 * A styled notch, drawn in place of the default one, for a handle that stands for something (a rule,
 * an exit) rather than a plain port. It describes only the look: the meaning and the text stay
 * with the caller, in the handle's `label`. Ids, constraints and edges are unchanged.
 */
export const handleNotchStyleSchema = z.object({
  icon: handleNotchIconSchema,
  /** Defaults to `default` (the muted foreground colour). */
  color: handleNotchColorSchema.optional(),
});

export const handleConfigurationSpecificPositionSchema = z.object({
  /** The height of the area where the handles will be located in the node. Has no effect if no top or bottom is set. */
  height: z.number().optional(),

  /** The width of the area where the handles will be located in the node. Has no effect if no left or right is set. */
  width: z.number().optional(),

  /** The top offset of where the node handles should be placed */
  top: z.number().optional(),

  /** The bottom offset of where the node handles should be placed */
  bottom: z.number().optional(),

  /** The left offset of where the node handles should be placed */
  left: z.number().optional(),

  /** The right offset of where the node handles should be placed */
  right: z.number().optional(),
});

/**
 * Individual handle configuration
 */
export const handleManifestSchema = z.object({
  /** Unique identifier for this handle */
  id: z.string().min(1),

  /** Type of handle */
  type: handleTypeSchema,

  /** Category of handle */
  handleType: handleTypeDisplaySchema,

  /**
   * Label template (supports expressions)
   * Examples:
   * - Literal: "True"
   * - Dynamic: "{parameters.trueLabel || 'True'}"
   * - Concatenation: "Case {index + 1}: {name}"
   */
  label: z.string().optional(),

  /**
   * Visibility expression (supports expressions)
   * Examples:
   * - Literal: true
   * - Dynamic: "{inputs.hasDefault}"
   * Defaults to true if not specified
   */
  visible: z.union([z.boolean(), z.string()]).optional(),

  /**
   * Repeat expression - generates multiple handles from an array
   * The expression should evaluate to an array in the node data.
   * Each array item generates one handle instance.
   * Examples:
   * - "inputs.cases" - iterates over the cases array
   *
   * Within id/label templates, use:
   * - {index} - current array index (0-based)
   * - {item} - current array item
   * - {item.propertyName} - access item properties
   */
  repeat: z.string().optional(),

  /**
   * Custom variable name for the current item in repeat expressions
   * Defaults to "item" if not specified
   */
  itemVar: z.string().optional(),

  /**
   * Custom variable name for the current index in repeat expressions
   * Defaults to "index" if not specified
   */
  indexVar: z.string().optional(),

  /** Whether to show action button */
  showButton: z.boolean().optional(),

  /**
   * Show the add button on a `target` handle, which otherwise never has one. Clicking it fires
   * the same handle action as a source handle's "+", with `type: 'target'`, for a host that adds
   * a node feeding this one: the new node is the edge's source and this handle its target.
   * Applies to `ButtonHandles`, not smart handles. Ignored on a `source` handle. The label then
   * sits under the "+" on one line, as on a source handle, so `labelWrap` no longer applies.
   * `showButton: false` turns it off, and the label is drawn as a plain target label again.
   */
  incomingAddButton: z.boolean().optional(),

  /**
   * Let a connection dropped anywhere on the node connect to this handle: a `target` handle takes
   * lines dragged from a source handle, a `source` handle lines dragged from a target handle, and
   * both take a line end moved onto the node. The connection carries this handle's id, so
   * `isValidConnection` can refuse it and `onConnect` / `onConnectEnd` see it as a drop on the
   * handle. A refused drop on the node can still report `isValid: null` in `onConnectEnd` (no
   * handle near the pointer), so treat anything but `isValid === true` as refused. Not while the
   * handle is hidden, its group is hidden (it then only anchors its edges), it can't end a
   * connection, or the node isn't connectable. On a container's outer handle, a line dragged from a
   * node inside the container doesn't count, so a drop on empty space inside isn't connected to the
   * container itself; inner handles still take it. The handle's dot is not drawn, even with
   * `handleVisibility: 'always'`; its add button and label are. Set it on one handle of each type
   * per node at most: during a drag the node is covered, so its other handles only take a drop on
   * the part of them outside the node. Applies to `ButtonHandles`, not smart handles.
   *
   * Click-to-connect (React Flow's `connectOnClick`, on by default) has no drag for the node to
   * catch: the dot comes back while a click-connection started on another node waits for its end,
   * so there is something to click. Starting one has no such cue: a click on the add button adds a
   * node (only a drag from it starts a line), and at most the label of a handle without one takes
   * the click. So a host whose users start connections by clicking a handle should leave this off
   * the handles they start from.
   */
  connectAnywhere: z.boolean().optional(),

  /** When this handle's label is shown. Defaults to `always`. */
  labelVisibility: handleLabelVisibilitySchema.optional(),

  /**
   * Draw the label one word per line (split at every space, not wrapped to fit), centred on the
   * handle, for handles set closer together than their labels are wide. Applies to a label drawn beside the handle, not
   * one under an add button.
   */
  labelWrap: z.boolean().optional(),

  /** Notch style, in place of the default notch; outward handles only. See `handleNotchStyleSchema`. */
  notch: handleNotchStyleSchema.optional(),

  /** When the handle and its notch show. See `handleVisibilitySchema`. */
  handleVisibility: handleVisibilitySchema.optional(),

  /** Connection constraints for this handle */
  constraints: connectionConstraintSchema.optional(),

  /** Whether this handle is the default for its type. Helps determine how to connect when node is newly added. */
  isDefaultForType: z.boolean().optional(),
});

/**
 * Group of handles at a specific position
 */
export const handleGroupManifestSchema = z.object({
  /** Position on the node */
  position: handlePositionSchema,

  /**
   * Optional boundary for container-style nodes.
   * `outer` renders on the node shell; `inner` renders on an inner frame/wall.
   * Defaults to `outer` when omitted.
   */
  boundary: handleBoundarySchema.optional(),

  customPositionAndOffsets: handleConfigurationSpecificPositionSchema.optional(),

  /** Array of handles at this position */
  handles: z.array(handleManifestSchema),

  /** Whether the handle group is visible */
  visible: z.boolean().optional(),
});

/**
 * Instance-level handle group replacement
 * Allows individual nodes to completely replace a handle group
 */
export const handleGroupOverrideSchema = z.object({
  /** Position identifier (matches manifest group) */
  position: handlePositionSchema,

  /** Replacement handles for this position */
  handles: z.array(handleManifestSchema),

  /** Whether the handle group is visible */
  visible: z.boolean().optional(),
});

// Export inferred types
export type HandlePosition = z.infer<typeof handlePositionSchema>;
export type HandleBoundary = z.infer<typeof handleBoundarySchema>;
export type HandleType = z.infer<typeof handleTypeSchema>;
export type HandleCategory = z.infer<typeof handleTypeDisplaySchema>;
export type HandleLabelVisibility = z.infer<typeof handleLabelVisibilitySchema>;
export type HandleVisibility = z.infer<typeof handleVisibilitySchema>;
export type HandleNotchStyle = z.infer<typeof handleNotchStyleSchema>;
export type HandleNotchColor = z.infer<typeof handleNotchColorSchema>;
export type HandleNotchIcon = z.infer<typeof handleNotchIconSchema>;
export type HandleManifest = z.infer<typeof handleManifestSchema>;
export type HandleGroupManifest = z.infer<typeof handleGroupManifestSchema>;
export type HandleGroupOverride = z.infer<typeof handleGroupOverrideSchema>;
export type HandleConfigurationSpecificPosition = z.infer<
  typeof handleConfigurationSpecificPositionSchema
>;
