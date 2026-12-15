import { afterEach, describe, expect, it } from 'vitest';
import { expectArbitrary } from '../test/density';
import {
  BODY_ROW_HEIGHT_PX,
  COMPACT_BODY_ROW_HEIGHT_PX,
  defaultBodyRowHeightPx,
} from './constants';
import {
  GRAPH_ADD_DECISION_CLASS,
  GRAPH_HEADER_CLASS,
  GRAPH_NAME_CLASS,
  GRAPH_REFERENCE_CLASS,
  GRAPH_SCROLLER_CLASS,
  MINIMAP_TRIGGER_CLASS,
} from './decisionGraphStyles';
import { GROUP_CELL_CLASS, HEADER_CELL_CLASS, LIVE_NOTE_CLASS } from './gridStyles';
import {
  ADD_RULE_LINK_CLASS,
  ADD_VALUE_BUTTON_CLASS,
  ALLOWED_VALUE_CLASS,
  DECISION_TEXT_HEADER_CLASS,
  POPOVER_FIELD_CLASS,
  POPOVER_TITLE_CLASS,
  ROW_NUMBER_CLASS,
} from './sentenceStyles';

/**
 * Compact density (MST-15066): each size reads the host variable with the old size as the
 * fallback. Without a host each value is the old value. With the Studio Desktop host it is compact.
 */
const classes = (value: string) => value.split(/\s+/);

describe('decision table compact density', () => {
  afterEach(() => document.body.removeAttribute('data-density'));

  it('keeps the 40px body row without a host, and uses the 24px host row in a compact host', () => {
    expect(defaultBodyRowHeightPx()).toBe(BODY_ROW_HEIGHT_PX);
    expect(BODY_ROW_HEIGHT_PX).toBe(40);
    document.body.setAttribute('data-density', 'compact');
    expect(defaultBodyRowHeightPx()).toBe(COMPACT_BODY_ROW_HEIGHT_PX);
    expect(COMPACT_BODY_ROW_HEIGHT_PX).toBe(24);
  });

  it('writes the density twin next to each plain size', () => {
    expect(classes(GRAPH_HEADER_CLASS)).toEqual(expect.arrayContaining(['h-12', 'h-header-12']));
    expect(classes(GRAPH_REFERENCE_CLASS)).toEqual(expect.arrayContaining(['h-12', 'h-header-12']));
    expect(classes(MINIMAP_TRIGGER_CLASS)).toEqual(
      expect.arrayContaining(['h-8', 'h-control-8', 'px-3', 'px-button-3'])
    );
    expect(classes(POPOVER_FIELD_CLASS)).toEqual(expect.arrayContaining(['h-8', 'h-control-8']));
    expect(classes(ADD_VALUE_BUTTON_CLASS)).toEqual(expect.arrayContaining(['h-8', 'h-control-8']));
    expect(classes(ALLOWED_VALUE_CLASS)).toEqual(expect.arrayContaining(['h-7', 'h-row-7']));
    expect(classes(LIVE_NOTE_CLASS)).toEqual(expect.arrayContaining(['px-2.5', 'px-control-2.5']));
  });

  it.each([
    ['the graph scroller top inset', GRAPH_SCROLLER_CLASS, 'scroll-pt', 48, 28],
    ['the decision name line', GRAPH_NAME_CLASS, 'leading', 24, 20],
    ['the add decision link padding', GRAPH_ADD_DECISION_CLASS, 'py', 6, 2],
    ['the group row height', GROUP_CELL_CLASS, 'h', 33, 28],
    ['the label row top', HEADER_CELL_CLASS, 'top', 33, 28],
    ['the column header padding', HEADER_CELL_CLASS, 'py', 8, 4],
    ['the live note padding', LIVE_NOTE_CLASS, 'py', 6, 2],
    ['the sentence header padding', DECISION_TEXT_HEADER_CLASS, 'py', 8, 4],
    ['the rule number line', ROW_NUMBER_CLASS, 'leading', 20, 16],
    ['the popover title line', POPOVER_TITLE_CLASS, 'leading', 20, 18],
    ['the add rule link padding', ADD_RULE_LINK_CLASS, 'py', 6, 2],
  ])('gives %s the old value without a host', (_name, value, prefix, old, compact) => {
    expectArbitrary(value, prefix, old, compact);
  });
});
