/* eslint-disable react-refresh/only-export-components -- Registry pattern intentionally exports both components and utility functions */
/**
 * Icon Registry
 *
 * Maps string identifiers to React icon components.
 * Supports both Lucide icons (via DynamicIcon) and UIPath custom icons.
 */

import { icons, type LucideIcon } from 'lucide-react';
import { type ComponentType, type CSSProperties, type JSX, memo, useMemo } from 'react';
import {
  AgentGlyph,
  APIWorkflowGlyph,
  ComponentBatch,
  ComponentBusinessRule,
  ComponentDecisionTable,
  ComponentDecisionTableRow,
  ComponentLiteralExpression,
  FunctionGlyph,
  Maestro,
  MaestroAutomateFlat,
  MaestroBpmnFlat,
  MaestroCaseFlat,
  MaestroFlowFlat,
  RpaGlyph,
  UiPathGlyph,
} from '../../icons';
import * as Icons from '../icons';

export type IconComponent = (props: {
  w?: number;
  h?: number;
  color?: string;
  fill?: string;
}) => JSX.Element;

type GeneratedIcon = ComponentType<{ size?: number; color?: string; style?: CSSProperties }>;

// Generated icons tie width and height to one `size`, so only a non-square request
// sets height inline; everything else stays an attribute that CSS can still size.
const sizedIcon =
  (Icon: GeneratedIcon): IconComponent =>
  ({ w, h, color }) => {
    const width = w ?? 24;
    const height = h ?? 24;
    return <Icon size={width} color={color} style={height === width ? undefined : { height }} />;
  };

/**
 * The DMN element icons, sized for a node's icon tile: lucide drawn at 86% of its box with a 1.5
 * stroke, so the glyph sits lighter inside the tile than a full-size, 2-weight icon would. The
 * viewBox is widened around the centre rather than the svg transformed, so the element's box stays
 * what is drawn. Toolbars and palettes, which set these beside full-size icons, should use the
 * plain lucide names instead.
 */
const DMN_TILE_ICON_SCALE = 15.5 / 18;
const DMN_TILE_VIEWBOX_SIZE = 24 / DMN_TILE_ICON_SCALE;
const DMN_TILE_VIEWBOX = [
  (24 - DMN_TILE_VIEWBOX_SIZE) / 2,
  (24 - DMN_TILE_VIEWBOX_SIZE) / 2,
  DMN_TILE_VIEWBOX_SIZE,
  DMN_TILE_VIEWBOX_SIZE,
]
  .map((value) => Number(value.toFixed(3)))
  .join(' ');
const dmnTileIcon =
  (Icon: LucideIcon): IconComponent =>
  ({ w, h, color }) => (
    <Icon
      width={w ?? 24}
      height={h ?? 24}
      color={color}
      viewBox={DMN_TILE_VIEWBOX}
      strokeWidth={1.5 / DMN_TILE_ICON_SCALE}
    />
  );

/**
 * Registry of available icons (UIPath icons only)
 * Lucide icons are handled dynamically via DynamicIcon
 */
const iconRegistry: Record<string, IconComponent> = {
  // UIPath icons
  'autonomous-agent': ({ w, h }) => <Icons.AutonomousAgentIcon w={w ?? 29} h={h ?? 28} />,
  'conversational-agent': ({ w, h }) => <Icons.ConversationalAgentIcon w={w ?? 29} h={h ?? 28} />,
  'coded-agent': ({ w, h }) => <Icons.CodedAgentIcon w={w ?? 29} h={h ?? 28} />,
  connector: ({ w, h }) => <Icons.ConnectorBuilderProject w={w ?? 29} h={h ?? 28} />,
  'data-tools': ({ w, h }) => <Icons.DataAndTools w={w ?? 29} h={h ?? 28} />,
  'control-flow': ({ w, h }) => <Icons.ControlFlowIcon w={w ?? 29} h={h ?? 28} />,
  'human-task': ({ w, h }) => <Icons.WebAppProject w={w ?? 29} h={h ?? 28} />,
  decision: ({ w, h }) => <Icons.DecisionIcon w={w ?? 24} h={h ?? 24} />,
  'layers-arrow-up-right': ({ w, h }) => <Icons.LayersArrowUpRightIcon w={w ?? 24} h={h ?? 24} />,
  switch: ({ w, h }) => <Icons.SwitchIcon w={w ?? 24} h={h ?? 24} />,
  uipath: ({ w, h }) => <Icons.UiPathIcon w={w ?? 24} h={h ?? 24} />,
  'agent-diagram': ({ w, h }) => <Icons.AgentDiagramIcon w={w ?? 24} h={h ?? 24} />,
  mcp: ({ w, h }) => <Icons.McpIcon w={w ?? 29} h={h ?? 28} />,
  a2a: ({ w, h }) => <Icons.A2aIcon w={w ?? 29} h={h ?? 28} />,
  context: ({ w, h }) => <Icons.ContextIcon w={w ?? 29} h={h ?? 28} />,
  'file-sparkles-corner': ({ w, h, color }) => (
    <Icons.FileSparklesCornerIcon w={w ?? 24} h={h ?? 24} color={color} />
  ),
  'business-rule': sizedIcon(ComponentBusinessRule),
  'decision-table': sizedIcon(ComponentDecisionTable),
  'decision-table-row': sizedIcon(ComponentDecisionTableRow),
  'literal-expression': sizedIcon(ComponentLiteralExpression),
  batch: sizedIcon(ComponentBatch),
  // Project types and products, drawn as in Studio Web's create-project menu.
  agent: sizedIcon(AgentGlyph),
  'agentic-process': sizedIcon(MaestroBpmnFlat),
  api: sizedIcon(APIWorkflowGlyph),
  'case-management': sizedIcon(MaestroCaseFlat),
  'flow-project': sizedIcon(MaestroFlowFlat),
  function: sizedIcon(FunctionGlyph),
  maestro: sizedIcon(Maestro),
  'maestro-automate': sizedIcon(MaestroAutomateFlat),
  'maestro-bpmn': sizedIcon(MaestroBpmnFlat),
  'maestro-case': sizedIcon(MaestroCaseFlat),
  'maestro-flow': sizedIcon(MaestroFlowFlat),
  rpa: sizedIcon(RpaGlyph),
  // The mark without its orange square, for lists where the brand colour would single it out.
  'uipath-glyph': sizedIcon(UiPathGlyph),
  // DMN decision requirements diagram elements, sized for a node's icon tile.
  'dmn-decision-table': dmnTileIcon(icons.Table2),
  'dmn-decision-expression': dmnTileIcon(icons.SquareFunction),
  'dmn-input-data': dmnTileIcon(icons.SquareArrowRightEnter),
  'dmn-knowledge-model': dmnTileIcon(icons.BookOpenText),
  'dmn-knowledge-source': dmnTileIcon(icons.FileText),
  'dmn-text-annotation': dmnTileIcon(icons.MessageSquare),
};

/**
 * Convert kebab-case to PascalCase
 * e.g., "arrow-right" -> "ArrowRight", "trash" -> "Trash"
 */
function kebabToPascal(str: string): string {
  return str
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

function isValidUrl(input: string): boolean {
  let url: URL | undefined;

  try {
    url = new URL(input);
  } catch (_) {
    return false;
  }

  return url.protocol === 'http:' || url.protocol === 'https:';
}

/**
 * Get an icon component by its identifier. Supports UIPath icons
 * (e.g. "uipath.agent") and Lucide kebab-case names (e.g. "arrow-right").
 * Falls back to the Box icon when `iconId` is missing or unrecognized.
 */
export function getIcon(iconId?: string): IconComponent {
  if (!iconId) {
    const BoxIcon = icons.Box;
    return ({ w, h, color }) => <BoxIcon width={w ?? 24} height={h ?? 24} color={color} />;
  }

  if (isValidUrl(iconId)) {
    return ({ w, h }) => (
      <img
        src={iconId}
        alt="icon"
        draggable={false}
        style={{
          width: w,
          height: h,
        }}
      />
    );
  }

  const icon = iconRegistry[iconId];
  if (icon) {
    return icon;
  }

  // Try to get lucide icon - convert kebab-case to PascalCase
  const pascalCaseId = kebabToPascal(iconId);
  const LucideIcon = (
    icons as Record<
      string,
      React.ComponentType<{ width?: number; height?: number; color?: string; fill?: string }>
    >
  )[pascalCaseId];
  if (LucideIcon) {
    return ({ w, h, color, fill }) => (
      <LucideIcon width={w ?? 24} height={h ?? 24} color={color} {...(fill?.length && { fill })} />
    );
  }

  // Fallback to box icon
  const BoxIcon = icons.Box;
  return ({ w, h, color }) => <BoxIcon width={w ?? 24} height={h ?? 24} color={color} />;
}

export interface CanvasIconProps {
  icon?: string;
  size?: number;
  color?: string;
  fill?: string;
}

/**
 * Memoized component for rendering icons from the registry.
 * Use this instead of getIcon() to avoid creating components during render.
 */
export const CanvasIcon = memo(function CanvasIcon({
  icon,
  size = 16,
  color,
  fill,
}: CanvasIconProps) {
  const Icon = useMemo(() => (icon ? getIcon(icon) : null), [icon]);
  if (!Icon) return null;
  return <Icon w={size} h={size} color={color} fill={fill} />;
});

/** @deprecated Use `CanvasIcon` instead. */
export const NodeIcon = CanvasIcon;
