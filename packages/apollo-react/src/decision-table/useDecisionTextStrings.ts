import { useMemo } from 'react';
import { useSafeLingui } from '../i18n/useSafeLingui';
import type { DiffChange } from './decisionTextDiff';
import type { DecisionTextEditLabels, DecisionTextLabels } from './decisionTextTypes';
import type { GlyphTone } from './sentenceMarks';
import type { SentenceRuleHint } from './sentenceTypes';

/** The view's own strings in the active locale. */
export const useDecisionTextLabels = (): DecisionTextLabels => {
  const { _ } = useSafeLingui();
  return useMemo((): DecisionTextLabels => {
    const tones = {
      error: _({ id: 'decision-text.mark_error', message: 'Error' }),
      warning: _({ id: 'decision-text.mark_warning', message: 'Warning' }),
    } satisfies Record<GlyphTone, string>;
    const hintKinds = {
      hint: _({ id: 'decision-text.hint_kind_hint', message: 'Hint' }),
      info: _({ id: 'decision-text.hint_kind_info', message: 'Note' }),
    } satisfies Record<SentenceRuleHint['kind'], string>;
    const matched = _({ id: 'decision-text.condition_matched', message: 'Matched' });
    const notMatched = _({ id: 'decision-text.condition_not_matched', message: 'Not matched' });
    const changes = {
      add: _({ id: 'decision-text.change_add', message: 'Added' }),
      update: _({ id: 'decision-text.change_update', message: 'Changed' }),
      delete: _({ id: 'decision-text.change_delete', message: 'Removed' }),
    } satisfies Record<DiffChange, string>;
    return {
      emptyRules: _({ id: 'decision-text.empty_rules', message: 'No rules yet.' }),
      addFirstRule: _({ id: 'decision-text.add_first_rule', message: 'Add the first rule' }),
      policyName: (policy) =>
        _({
          id: 'decision-text.hit_policy_name',
          message: 'Hit policy: {policy}',
          values: { policy },
        }),
      ruleMoved: (from, to) =>
        _({
          id: 'decision-text.rule_moved',
          message: 'Rule moved from position {from} to {to}',
          values: { from, to },
        }),
      addRule: _({ id: 'decision-text.add_rule', message: 'Add rule' }),
      bandAddInput: _({ id: 'decision-text.band_add_input', message: 'Add input' }),
      bandAddOutput: _({ id: 'decision-text.band_add_output', message: 'Add output' }),
      searchSuggestedInputs: _({
        id: 'decision-text.band_add_input_search',
        message: 'Search inputs',
      }),
      newInput: _({ id: 'decision-text.band_add_input_new', message: 'New input…' }),
      inputs: _({ id: 'decision-text.band_inputs', message: 'Inputs' }),
      outputs: _({ id: 'decision-text.band_outputs', message: 'Outputs' }),
      hintStatus: (kind, text) =>
        text
          ? _({
              id: 'decision-text.hint_status',
              message: '{kind}: {text}',
              values: { kind: hintKinds[kind], text },
            })
          : hintKinds[kind],
      markStatus: (tone, message) =>
        message
          ? _({
              id: 'decision-text.mark_status',
              message: '{status}: {message}',
              values: { status: tones[tone], message },
            })
          : tones[tone],
      moreValues: (count) =>
        _({
          id: 'decision-text.more_values',
          message: '{count, plural, other {+# more}}',
          values: { count },
        }),
      searchInputs: (count) =>
        _({
          id: 'decision-text.search_inputs',
          message: '{count, plural, one {Search # input} other {Search # inputs}}',
          values: { count },
        }),
      searchOutputs: (count) =>
        _({
          id: 'decision-text.search_outputs',
          message: '{count, plural, one {Search # output} other {Search # outputs}}',
          values: { count },
        }),
      clearBandSearch: _({ id: 'decision-text.clear_band_search', message: 'Clear search' }),
      moreWithErrors: (count) =>
        _({
          id: 'decision-text.more_with_errors',
          message: '{count, plural, other {+# more, with errors}}',
          values: { count },
        }),
      noMatchingInputs: _({
        id: 'decision-text.no_matching_inputs',
        message: 'No matching inputs',
      }),
      noMatchingOutputs: _({
        id: 'decision-text.no_matching_outputs',
        message: 'No matching outputs',
      }),
      conditionVerdict: (isMatched) => (isMatched ? matched : notMatched),
      cell: (column, values, position) =>
        _({
          id: 'decision-text.cell',
          message: '{cell}, rule {position}',
          values: { cell: [column, values].filter(Boolean).join(' '), position },
        }),
      emptyValue: _({ id: 'decision-text.empty_value', message: 'empty' }),
      unsetOutput: _({ id: 'decision-text.unset_output', message: 'Set a value' }),
      pressEnterForSources: _({
        id: 'decision-text.press_enter_for_sources',
        message: "Press Enter to reach the rules' sources",
      }),
      openDecision: (input) =>
        _({
          id: 'decision-text.open_decision',
          message: "Open {input}'s decision",
          values: { input },
        }),
      openCitation: (owner, page, index, source) => {
        const numbered = index === null ? 'no' : 'yes';
        if (owner.kind === 'rule') {
          return source === undefined
            ? _({
                id: 'decision-text.open_rule_citation',
                message:
                  'Open source{numbered, select, yes { {index}} other {}} of rule {position}, page {page}',
                values: { numbered, index: index ?? 0, position: owner.position, page },
              })
            : _({
                id: 'decision-text.open_rule_citation_source',
                message:
                  'Open source{numbered, select, yes { {index}} other {}} of rule {position}, {source}, page {page}',
                values: { numbered, index: index ?? 0, position: owner.position, source, page },
              });
        }
        if (owner.kind === 'decision') {
          return source === undefined
            ? _({
                id: 'decision-text.open_decision_citation',
                message:
                  'Open source{numbered, select, yes { {index}} other {}} of {decision}, page {page}',
                values: { numbered, index: index ?? 0, decision: owner.name, page },
              })
            : _({
                id: 'decision-text.open_decision_citation_source',
                message:
                  'Open source{numbered, select, yes { {index}} other {}} of {decision}, {source}, page {page}',
                values: { numbered, index: index ?? 0, decision: owner.name, source, page },
              });
        }
        return source === undefined
          ? _({
              id: 'decision-text.open_table_citation',
              message:
                'Open source{numbered, select, yes { {index}} other {}} of this decision, page {page}',
              values: { numbered, index: index ?? 0, page },
            })
          : _({
              id: 'decision-text.open_table_citation_source',
              message:
                'Open source{numbered, select, yes { {index}} other {}} of this decision, {source}, page {page}',
              values: { numbered, index: index ?? 0, source, page },
            });
      },
      citationPage: (page) =>
        _({ id: 'decision-text.citation_page', message: 'Page {page}', values: { page } }),
      citationSourcePage: (source, page) =>
        _({
          id: 'decision-text.citation_source_page',
          message: '{source}, p. {page}',
          values: { source, page },
        }),
      citationQuote: (quote, place) =>
        _({
          id: 'decision-text.citation_quote',
          message: '"{quote}" · {place}',
          values: { quote, place },
        }),
      undoChanges: _({ id: 'decision-text.undo_changes', message: 'Undo changes' }),
      undoChangesOf: (name) =>
        _({
          id: 'decision-text.undo_changes_of',
          message: 'Undo changes to {name}',
          values: { name },
        }),
      changesUndone: (name) =>
        _({
          id: 'decision-text.changes_undone',
          message: 'Changes to {name} undone',
          values: { name },
        }),
      changeStatus: (change) => changes[change],
      movedFrom: (number) =>
        _({
          id: 'decision-text.moved_from',
          message: 'Moved from rule {number}',
          values: { number },
        }),
      previousValue: _({ id: 'decision-text.previous_value', message: 'was' }),
      currentValue: _({ id: 'decision-text.current_value', message: 'now' }),
      unchangedRules: (count) =>
        _({
          id: 'decision-text.unchanged_rules',
          message: '{count, plural, one {# unchanged rule} other {# unchanged rules}}',
          values: { count },
        }),
      showRules: (from, to) =>
        _({
          id: 'decision-text.show_rules',
          message: 'Show rules {from}–{to}',
          values: { from, to },
        }),
    };
  }, [_]);
};

/** The editing strings in the active locale, with the host's rule name label when it gives one. */
export const useDecisionTextEditLabels = (ruleNameLabel?: string): DecisionTextEditLabels => {
  const { _ } = useSafeLingui();
  return useMemo(
    (): DecisionTextEditLabels => ({
      addCondition: (position) =>
        _({
          id: 'decision-text.add_condition',
          message: 'Add condition to rule {position}',
          values: { position },
        }),
      conditionButton: _({ id: 'decision-text.condition_button', message: 'Condition' }),
      removeCondition: (column, position) =>
        _({
          id: 'decision-text.remove_condition',
          message: 'Remove {column} from rule {position}',
          values: { column, position },
        }),
      ruleActions: (position) =>
        _({
          id: 'decision-text.rule_actions',
          message: 'Rule {position} actions',
          values: { position },
        }),
      deleteRule: (position) =>
        _({
          id: 'decision-text.delete_rule',
          message: 'Delete rule {position}',
          values: { position },
        }),
      insertRuleAbove: _({ id: 'decision-text.insert_rule_above', message: 'Insert rule above' }),
      insertRuleBelow: _({ id: 'decision-text.insert_rule_below', message: 'Insert rule below' }),
      duplicateRule: _({ id: 'decision-text.duplicate_rule', message: 'Duplicate rule' }),
      clearRule: _({ id: 'decision-text.clear_rule', message: 'Clear rule' }),
      ruleNameLabel: ruleNameLabel ?? _({ id: 'decision-text.rule_name', message: 'Rule name' }),
      ruleNamePlaceholder: _({
        id: 'decision-text.rule_name_placeholder',
        message: 'Name this rule…',
      }),
      moveRuleUp: _({ id: 'decision-text.move_rule_up', message: 'Move up' }),
      moveRuleDown: _({ id: 'decision-text.move_rule_down', message: 'Move down' }),
      addInput: _({ id: 'decision-text.add_input', message: 'Add input column' }),
      addConditionOn: _({ id: 'decision-text.add_condition_on', message: 'Add a condition on' }),
      everyInputRead: _({
        id: 'decision-text.every_input_read',
        message: 'Every input is already read',
      }),
      outcomeOf: (decision) =>
        _({
          id: 'decision-text.condition_outcome_of',
          message: 'The outcome of {decision}',
          values: { decision },
        }),
      newCondition: (column, position) =>
        _({
          id: 'decision-text.new_condition',
          message: 'New {column} condition, rule {position}',
          values: { column, position },
        }),
      operatorNotOffered: (column) =>
        _({
          id: 'decision-text.operator_not_offered',
          message: '{column} does not offer this operator',
          values: { column },
        }),
      setValue: _({ id: 'decision-text.set_value', message: 'Set a value' }),
      allowedValuesExample: (example) =>
        _({
          id: 'decision-text.allowed_values_example',
          message: 'e.g. {example}',
          values: { example },
        }),
      notAllowed: _({ id: 'decision-text.not_allowed', message: 'Not one of the allowed values' }),
      editExpression: _({ id: 'decision-text.edit_expression', message: 'Edit expression' }),
      clear: _({ id: 'decision-text.clear', message: 'Clear' }),
      rangeLow: _({ id: 'decision-text.range_low', message: 'From' }),
      rangeHigh: _({ id: 'decision-text.range_high', message: 'To' }),
      included: _({ id: 'decision-text.included', message: 'Included' }),
      addValue: _({ id: 'decision-text.add_value', message: 'Add value' }),
      missingValue: _({ id: 'decision-text.missing_value', message: 'Enter a value' }),
      missingEnd: _({ id: 'decision-text.missing_end', message: 'Enter both ends' }),
      noValueChecked: _({ id: 'decision-text.no_value_checked', message: 'Check a value' }),
      cancel: _({ id: 'decision-text.cancel', message: 'Cancel' }),
      apply: _({ id: 'decision-text.apply', message: 'Apply' }),
      inputColumn: (name) =>
        _({ id: 'decision-text.input_column', message: 'Input · {name}', values: { name } }),
      outputColumn: (name) =>
        _({ id: 'decision-text.output_column', message: 'Output · {name}', values: { name } }),
      columnLabel: _({ id: 'decision-text.column_label', message: 'Label' }),
      missingLabel: _({ id: 'decision-text.missing_label', message: 'Enter a label' }),
      inputExpression: _({ id: 'decision-text.input_expression', message: 'Input expression' }),
      outputName: _({ id: 'decision-text.output_name', message: 'Output name' }),
      missingInputExpression: _({
        id: 'decision-text.missing_input_expression',
        message: 'This input column has no expression',
      }),
      missingOutputName: _({
        id: 'decision-text.missing_output_name',
        message:
          'This output column has no name — every output in a multi-output table must be named',
      }),
      dataType: _({ id: 'decision-text.data_type', message: 'Data type' }),
      allowedValues: _({ id: 'decision-text.allowed_values', message: 'Allowed values' }),
      allowedValuesHint: _({
        id: 'decision-text.allowed_values_hint',
        message: 'Separate values with commas, and write each one as the example shows.',
      }),
      changeInputTo: _({ id: 'decision-text.change_input_to', message: 'Change to' }),
      removeThisCondition: _({
        id: 'decision-text.remove_this_condition',
        message: 'Remove this condition',
      }),
      conditionInput: (name) =>
        _({ id: 'decision-text.condition_input', message: '{name}, input', values: { name } }),
      operatorIs: (label) =>
        _({ id: 'decision-text.operator_is', message: 'Operator: {label}', values: { label } }),
      conditionValue: _({ id: 'decision-text.condition_value', message: 'Value' }),
      rangeAnd: _({ id: 'decision-text.range_and', message: 'and' }),
      moreProperties: _({ id: 'decision-text.more_properties', message: 'More properties' }),
      columnCardType: _({ id: 'decision-text.column_card_type', message: 'Type' }),
      columnCardValues: _({ id: 'decision-text.column_card_values', message: 'Values' }),
      columnCardValuesAny: _({ id: 'decision-text.column_card_values_any', message: 'Any' }),
      columnCardReadBy: _({ id: 'decision-text.column_card_read_by', message: 'Read by' }),
      columnCardSetBy: _({ id: 'decision-text.column_card_set_by', message: 'Set by' }),
      columnCardRuleCount: (count) =>
        _({
          id: 'decision-text.column_card_rule_count',
          message: '{count, plural, =0 {No rules} one {# rule} other {# rules}}',
          values: { count },
        }),
      columnCardEdit: _({ id: 'decision-text.column_card_edit', message: 'Edit' }),
      columnCardRemoveInput: _({
        id: 'decision-text.column_card_remove_input',
        message: 'Remove input',
      }),
      columnCardRemoveOutput: _({
        id: 'decision-text.column_card_remove_output',
        message: 'Remove output',
      }),
    }),
    [_, ruleNameLabel]
  );
};
