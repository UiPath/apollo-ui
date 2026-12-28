import { describe, expect, it } from 'vitest';
import {
  AgentGlyph,
  APIWorkflowGlyph,
  FunctionGlyph,
  Maestro,
  MaestroAutomateFlat,
  MaestroBpmnFlat,
  MaestroCaseFlat,
  MaestroFlowFlat,
  RpaGlyph,
  UiPathGlyph,
} from '../../icons';
// Path matches the existing convention used by adjacent tests in this folder.
import { getIcon } from './icon-registry';
import { render } from './testing';

describe('getIcon', () => {
  // Manifest schemas now allow `display.icon` to be omitted; the registry must
  // tolerate `undefined`/empty input and return a renderable fallback so
  // callers don't have to special-case the missing path.
  it('returns a renderable fallback IconComponent for undefined input', () => {
    const Icon = getIcon(undefined);
    const { container } = render(<Icon w={24} h={24} />);
    // Fallback is a Box icon (lucide). Just assert *something* renders.
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('returns a renderable fallback IconComponent for empty-string input', () => {
    const Icon = getIcon('');
    const { container } = render(<Icon w={24} h={24} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('returns a registered Lucide icon by kebab-case name', () => {
    const Icon = getIcon('star');
    const { container } = render(<Icon w={24} h={24} />);
    // Lucide tags its rendered SVGs with a `lucide-<name>` class.
    expect(container.querySelector('svg')).toHaveClass('lucide-star');
  });

  it.each(['circle-alert', 'triangle-alert', 'trash-2'])('returns the Lucide icon for %s', (id) => {
    const Icon = getIcon(id);
    const { container } = render(<Icon w={24} h={24} />);
    expect(container.querySelector('svg')).toHaveClass(`lucide-${id}`);
  });

  it('resolves a Lucide alias that its icons map leaves out', () => {
    const Icon = getIcon('alert-triangle');
    const { container } = render(<Icon w={24} h={24} />);
    expect(container.querySelector('svg')).toHaveClass('lucide-triangle-alert');
  });

  it.each([
    'not-a-lucide-icon',
    'Icon',
    'icons',
    'LucideProvider',
  ])('falls back to Box for %s', (id) => {
    const Icon = getIcon(id);
    const { container } = render(<Icon w={24} h={24} />);
    expect(container.querySelector('svg')).toHaveClass('lucide-box');
  });

  it('returns an <img> renderer for valid http(s) URLs', () => {
    const Icon = getIcon('https://example.com/icon.svg');
    const { container } = render(<Icon w={24} h={24} />);
    const img = container.querySelector('img');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('src', 'https://example.com/icon.svg');
    expect(img).toHaveAttribute('draggable', 'false');
  });

  it('returns the FileSparklesCornerIcon for the registered file-sparkles-corner id', () => {
    const Icon = getIcon('file-sparkles-corner');
    const { container } = render(<Icon w={24} h={24} />);
    // There is no Lucide `FileSparklesCorner`, so a registry miss would degrade to Box.
    const svg = container.querySelector('svg.file-sparkles-corner-icon');
    expect(svg).toBeInTheDocument();
    // Truncated outline plus the fold, the scaled star, and the cross's two arms.
    expect(svg?.querySelectorAll('path')).toHaveLength(5);
    expect(svg?.querySelector('circle')).toBeInTheDocument();
  });

  it.each([
    ['business-rule', 5],
    ['decision-table', 3],
    ['decision-table-row', 2],
    ['literal-expression', 2],
    ['batch', 2],
  ])('returns the business rule %s icon instead of a Lucide fallback', (id, shapeCount) => {
    const Icon = getIcon(id);
    const { container } = render(<Icon w={20} h={20} color="rgb(1, 2, 3)" />);
    const svg = container.querySelector('svg');
    expect(svg).not.toHaveClass('lucide');
    expect(svg).toHaveAttribute('width', '20');
    expect(svg).toHaveAttribute('color', 'rgb(1, 2, 3)');
    expect(svg?.querySelectorAll('path, rect')).toHaveLength(shapeCount);
  });

  it.each([
    // BaseNode renders registry icons without a size; an inline height would beat its --icon-size CSS.
    ['dimensionless', {}, '24', '24', ''],
    ['square', { w: 20, h: 20 }, '20', '20', ''],
    ['non-square', { w: 32, h: 16 }, '32', '32', '16px'],
    ['width-only', { w: 32 }, '32', '32', '24px'],
    ['height-only', { h: 16 }, '24', '24', '16px'],
  ])('keeps a %s request for every business rule icon', (_, size, width, heightAttr, styleHeight) => {
    for (const id of [
      'business-rule',
      'decision-table',
      'decision-table-row',
      'literal-expression',
      'batch',
    ]) {
      const Icon = getIcon(id);
      const { container, unmount } = render(<Icon {...size} />);
      const svg = container.querySelector('svg');
      expect(svg).toHaveAttribute('width', width);
      expect(svg).toHaveAttribute('height', heightAttr);
      expect(svg?.style.height).toBe(styleHeight);
      unmount();
    }
  });

  it.each([
    ['agent', AgentGlyph],
    ['agentic-process', MaestroBpmnFlat],
    ['api', APIWorkflowGlyph],
    ['case-management', MaestroCaseFlat],
    ['flow-project', MaestroFlowFlat],
    ['function', FunctionGlyph],
    ['maestro', Maestro],
    ['maestro-automate', MaestroAutomateFlat],
    ['maestro-bpmn', MaestroBpmnFlat],
    ['maestro-case', MaestroCaseFlat],
    ['maestro-flow', MaestroFlowFlat],
    ['rpa', RpaGlyph],
    ['uipath-glyph', UiPathGlyph],
  ])('resolves %s to its product icon', (id, Expected) => {
    const Icon = getIcon(id);
    const { container } = render(<Icon w={20} h={20} />);
    const { container: expected } = render(<Expected size={20} />);
    expect(container.innerHTML).toBe(expected.innerHTML);
  });

  it('applies the color prop to the file-sparkles-corner stroke', () => {
    const Icon = getIcon('file-sparkles-corner');
    const { container } = render(<Icon w={24} h={24} color="rgb(1, 2, 3)" />);
    expect(container.querySelector('svg')).toHaveAttribute('stroke', 'rgb(1, 2, 3)');
  });

  it('draws the uipath-glyph mark in the color prop without the brand square', () => {
    const Icon = getIcon('uipath-glyph');
    const { container } = render(<Icon w={20} h={20} color="rgb(1, 2, 3)" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('color', 'rgb(1, 2, 3)');
    expect(svg?.querySelector('rect')).not.toBeInTheDocument();
    const paths = svg?.querySelectorAll('path') ?? [];
    expect(paths).toHaveLength(4);
    for (const path of paths) {
      expect(path).toHaveAttribute('fill', 'currentColor');
    }
  });

  it('keeps the uipath icon on its brand square', () => {
    const Icon = getIcon('uipath');
    const { container } = render(<Icon />);
    expect(container.querySelector('rect')).toHaveAttribute('fill', 'var(--color-brand-primary)');
  });
});
