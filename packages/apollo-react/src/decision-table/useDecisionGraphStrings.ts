import { useMemo } from 'react';
import { useSafeLingui } from '../i18n/useSafeLingui';
import type { CitationLabels } from './CitationButton';
import type { DecisionGraphActionLabels } from './decisionGraphActionTypes';
import type { DecisionGraphMinimapLabels } from './DecisionGraphMinimap';
import type { MarkBadgeLabels } from './MarkBadge';
import { useDecisionTextLabels } from './useDecisionTextStrings';

/** The words of dragging a decision card. */
export interface DecisionGraphDragLabels {
  /** The drag handle's name, e.g. "Drag to move Risk". */
  dragHandle: (name: string) => string;
  /** The chip over a card the dragged decision would become an input of. */
  dragWillUse: (target: string, dragged: string) => string;
  dragLoop: (dragged: string) => string;
  dragBefore: (dragged: string, target: string) => string;
  dragAfter: (dragged: string, target: string) => string;
  dragPickedUp: (name: string) => string;
  dragDropped: (name: string) => string;
  dragMovedNothing: string;
  dragInstructions: string;
}

/** The graph view's own strings, built in from the `decision-table` catalog. */
export interface DecisionGraphLabels
  extends DecisionGraphMinimapLabels,
    MarkBadgeLabels,
    CitationLabels,
    DecisionGraphActionLabels,
    DecisionGraphDragLabels {
  /** The view's name, e.g. "Decisions". */
  graph: string;
  empty: string;
  ruleCount: (count: number) => string;
  /** A reference's line, e.g. "See Credit score above"; its name is drawn as the link. */
  seeAbove: (name: string) => string;
  usedBy: (names: string) => string;
  /** A heading mark's action, e.g. "Error: Overlapping rules. Show it". */
  showProblem: (status: string) => string;
  /** The fold arrow's action, e.g. "Expand Risk" or "Collapse Risk". */
  foldDecision: (name: string, open: boolean) => string;
  minimapDecision: (name: string, count: number) => string;
  minimapReference: (name: string) => string;
}

/** The graph view's strings in the active locale. */
export const useDecisionGraphLabels = (): DecisionGraphLabels => {
  const { _ } = useSafeLingui();
  const { markStatus, openCitation, citationPage, citationSourcePage, citationQuote } =
    useDecisionTextLabels();
  return useMemo(
    (): DecisionGraphLabels => ({
      graph: _({ id: 'decision-graph.graph', message: 'Decisions' }),
      empty: _({ id: 'decision-graph.empty', message: 'No decisions yet' }),
      ruleCount: (count) =>
        _({
          id: 'decision-graph.rule_count',
          message: '{count, plural, one {# rule} other {# rules}}',
          values: { count },
        }),
      seeAbove: (name) =>
        _({ id: 'decision-graph.see_above', message: 'See {name} above', values: { name } }),
      usedBy: (names) =>
        _({ id: 'decision-graph.used_by', message: 'Used by {names}', values: { names } }),
      foldDecision: (name, open) =>
        open
          ? _({ id: 'decision-graph.collapse', message: 'Collapse {name}', values: { name } })
          : _({ id: 'decision-graph.expand', message: 'Expand {name}', values: { name } }),
      showProblem: (status) =>
        _({
          id: 'decision-graph.show_problem',
          message: '{status}. Show it',
          values: { status },
        }),
      markStatus,
      openCitation,
      citationPage,
      citationSourcePage,
      citationQuote,
      minimap: _({ id: 'decision-graph.minimap', message: 'Browse rules' }),
      minimapSearch: _({
        id: 'decision-graph.minimap_search',
        message: 'Search rules and decisions',
      }),
      minimapClearSearch: _({ id: 'decision-graph.minimap_clear', message: 'Clear search' }),
      minimapNoMatch: (query) =>
        _({
          id: 'decision-graph.minimap_no_match',
          message: 'No match for “{query}”.',
          values: { query },
        }),
      minimapResults: (count) =>
        _({
          id: 'decision-graph.minimap_results',
          message: '{count, plural, one {# result} other {# results}}',
          values: { count },
        }),
      minimapDecision: (name, count) =>
        _({
          id: 'decision-graph.minimap_decision',
          message: '{name}, {count, plural, one {# rule} other {# rules}}',
          values: { name, count },
        }),
      minimapReference: (name) =>
        _({
          id: 'decision-graph.minimap_reference',
          message: '{name}, listed in full elsewhere in this map',
          values: { name },
        }),
      decisionActions: (name) =>
        _({
          id: 'decision-graph.decision_actions',
          message: '{name} actions',
          values: { name },
        }),
      openDecision: _({ id: 'decision-graph.open_decision', message: 'Open decision' }),
      rename: _({ id: 'decision-graph.rename', message: 'Rename' }),
      nameField: (name) =>
        _({ id: 'decision-graph.name_field', message: 'Name of {name}', values: { name } }),
      changeLogicTo: (logic) =>
        _({
          id: 'decision-graph.change_logic_to',
          message: 'Change logic to {logic}',
          values: { logic },
        }),
      addDecision: _({ id: 'decision-graph.add_decision', message: 'Add decision' }),
      addDecisionBefore: _({
        id: 'decision-graph.add_decision_before',
        message: 'Add decision before',
      }),
      addDecisionAfter: _({
        id: 'decision-graph.add_decision_after',
        message: 'Add decision after',
      }),
      addRequiredDecision: _({
        id: 'decision-graph.add_required_decision',
        message: 'Add required decision',
      }),
      chooseInputs: _({ id: 'decision-graph.choose_inputs', message: 'Choose inputs' }),
      usedByMenu: _({ id: 'decision-graph.used_by_menu', message: 'Used by…' }),
      usedByNothing: _({ id: 'decision-graph.used_by_nothing', message: 'Nothing uses it yet' }),
      stopUsingIn: (name) =>
        _({
          id: 'decision-graph.stop_using_in',
          message: 'Stop using in {name}',
          values: { name },
        }),
      moveUp: _({ id: 'decision-graph.move_up', message: 'Move up' }),
      moveDown: _({ id: 'decision-graph.move_down', message: 'Move down' }),
      moveUnder: (name) =>
        _({ id: 'decision-graph.move_under', message: 'Move under {name}', values: { name } }),
      moveOutOf: (name) =>
        _({ id: 'decision-graph.move_out_of', message: 'Move out of {name}', values: { name } }),
      dragHandle: (name) =>
        _({ id: 'decision-graph.drag_handle', message: 'Drag to move {name}', values: { name } }),
      dragWillUse: (target, dragged) =>
        _({
          id: 'decision-graph.drag_will_use',
          message: '{target} will use {dragged}',
          values: { target, dragged },
        }),
      dragLoop: (dragged) =>
        _({
          id: 'decision-graph.drag_loop',
          message: "{dragged} can't go there: it would create a loop",
          values: { dragged },
        }),
      dragBefore: (dragged, target) =>
        _({
          id: 'decision-graph.drag_before',
          message: 'Move {dragged} before {target}',
          values: { dragged, target },
        }),
      dragAfter: (dragged, target) =>
        _({
          id: 'decision-graph.drag_after',
          message: 'Move {dragged} after {target}',
          values: { dragged, target },
        }),
      dragPickedUp: (name) =>
        _({ id: 'decision-graph.drag_picked_up', message: 'Picked up {name}', values: { name } }),
      dragDropped: (name) =>
        _({ id: 'decision-graph.drag_dropped', message: 'Dropped {name}', values: { name } }),
      dragMovedNothing: _({ id: 'decision-graph.drag_moved_nothing', message: 'Moved nothing' }),
      dragInstructions: _({
        id: 'decision-graph.drag_instructions',
        message:
          'Press Space to pick up a decision, arrow keys to move it, Space to drop it, Escape to cancel.',
      }),
      makeTopLevel: _({ id: 'decision-graph.make_top_level', message: 'Make top-level' }),
      deleteDecision: _({ id: 'decision-graph.delete_decision', message: 'Delete decision' }),
      delete: _({ id: 'decision-graph.delete', message: 'Delete' }),
      deleteTitle: (name) =>
        _({ id: 'decision-graph.delete_title', message: 'Delete {name}?', values: { name } }),
      deleteUsedBy: _({
        id: 'decision-graph.delete_used_by',
        message: 'These decisions use it:',
      }),
      deleteUnused: _({ id: 'decision-graph.delete_unused', message: 'No decision uses it.' }),
      cancel: _({ id: 'decision-graph.cancel', message: 'Cancel' }),
      save: _({ id: 'decision-graph.save', message: 'Save' }),
      inputsTitle: (name) =>
        _({ id: 'decision-graph.inputs_title', message: 'Inputs of {name}', values: { name } }),
      usersTitle: (name) =>
        _({
          id: 'decision-graph.users_title',
          message: 'Decisions that use {name}',
          values: { name },
        }),
      noOtherDecisions: _({
        id: 'decision-graph.no_other_decisions',
        message: 'No other decisions',
      }),
    }),
    [_, markStatus, openCitation, citationPage, citationSourcePage, citationQuote]
  );
};
