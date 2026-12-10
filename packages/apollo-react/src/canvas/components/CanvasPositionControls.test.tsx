import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DefaultCanvasTranslations } from '../types';
import { CanvasPositionControls } from './CanvasPositionControls';

const zoomIn = vi.fn();
const zoomOut = vi.fn();
const fitView = vi.fn();
const fitViewWithLabels = vi.fn(() => Promise.resolve(true));

vi.mock('@uipath/apollo-react/canvas/xyflow/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useReactFlow: () => ({ zoomIn, zoomOut, fitView }),
}));
vi.mock('../hooks/useFitViewWithLabels', () => ({
  useFitViewWithLabels: () => fitViewWithLabels,
}));

let reducedMotion = false;

beforeEach(() => {
  reducedMotion = false;
  vi.clearAllMocks();
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
});

afterEach(() => vi.unstubAllGlobals());

const click = (label: string) => fireEvent.click(screen.getByLabelText(label));

describe('CanvasPositionControls', () => {
  it('animates zoom and fit view like CanvasZoomControls', () => {
    render(
      <CanvasPositionControls
        translations={DefaultCanvasTranslations}
        zoomOutOptions={{ duration: 50 }}
      />
    );

    click(DefaultCanvasTranslations.zoomIn);
    click(DefaultCanvasTranslations.zoomOut);
    click(DefaultCanvasTranslations.zoomToFit);

    expect(zoomIn).toHaveBeenCalledWith({ duration: 200 });
    expect(zoomOut).toHaveBeenCalledWith({ duration: 50 });
    expect(fitViewWithLabels).toHaveBeenCalledWith({ padding: 0.1, duration: 300 });
  });

  it('drops every duration to 0 under reduced motion', () => {
    reducedMotion = true;
    render(<CanvasPositionControls translations={DefaultCanvasTranslations} />);

    click(DefaultCanvasTranslations.zoomIn);
    click(DefaultCanvasTranslations.zoomToFit);

    expect(zoomIn).toHaveBeenCalledWith({ duration: 0 });
    expect(fitViewWithLabels).toHaveBeenCalledWith({ padding: 0.1, duration: 0 });
  });

  it('fits with node labels rather than React Flow fitView, which leaves them out', () => {
    render(<CanvasPositionControls translations={DefaultCanvasTranslations} />);

    click(DefaultCanvasTranslations.zoomToFit);

    expect(fitViewWithLabels).toHaveBeenCalledTimes(1);
    expect(fitView).not.toHaveBeenCalled();
  });

  it('sizes the icons with the host toolbar icon size and not with the Button default', () => {
    render(<CanvasPositionControls translations={DefaultCanvasTranslations} />);

    for (const label of [DefaultCanvasTranslations.zoomIn, DefaultCanvasTranslations.zoomToFit]) {
      const classes = screen.getByLabelText(label).classList;
      expect(classes).toContain(
        '[&_svg]:size-[min(calc(var(--spacing)*4),var(--apollo-toolbar-icon-size,calc(var(--spacing)*4)))]'
      );
      expect(classes).not.toContain('[&_svg]:size-4');
    }
  });
});
