import { fittingCount } from './useBandFit';

describe('fittingCount', () => {
  it('fits every chip with no link when they end exactly at the row edge', () => {
    expect(fittingCount({ chips: [80, 80, 40], more: [], trailing: 0, gap: 6, row: 212 })).toBe(3);
  });

  it('reserves the link measured for each count of shown chips', () => {
    const more = [0, 80, 56];
    expect(fittingCount({ chips: [80, 80, 80], more, trailing: 0, gap: 6, row: 228 })).toBe(2);
    expect(fittingCount({ chips: [80, 80, 80], more, trailing: 0, gap: 6, row: 227 })).toBe(1);
  });

  it('counts the gaps and the trailing add button', () => {
    expect(
      fittingCount({ chips: [80, 80, 80], more: [0, 40, 40], trailing: 24, gap: 6, row: 220 })
    ).toBe(1);
  });

  it('keeps one chip in a row narrower than the link, leaving it to truncate', () => {
    expect(fittingCount({ chips: [80, 80], more: [0, 56], trailing: 0, gap: 6, row: 54 })).toBe(1);
  });

  it('keeps one chip when none fits', () => {
    expect(fittingCount({ chips: [500, 80], more: [0, 60], trailing: 0, gap: 0, row: 100 })).toBe(
      1
    );
  });
});
