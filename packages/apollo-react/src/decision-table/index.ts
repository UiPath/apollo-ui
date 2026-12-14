// The decision table's virtualized editing surface: banded sticky
// headers, column resize and group-bounded reorder, row drag, windowed rendering, rectangular
// clipboard. Deliberately domain-free — labels, menus and clipboard mappings are the consumer's
// (`GridLabels`). The drag and insert titles are the table's own, from its `decision-table`
// catalog (see `ApI18nProvider`).

export type { ColumnChange, ColumnEdit, ColumnFieldData } from './ColumnPopover';
export type { SizedColumn } from './columnSizing';
export type { ColumnTypeOption } from './columnTypes';
export { BODY_ROW_HEIGHT_PX, EMPTY_VALUE_DASH, ROW_NUMBER_WIDTH } from './constants';
export {
  type DecisionGraphBody,
  DecisionGraphText,
  type DecisionGraphTextProps,
} from './DecisionGraphText';
export { DecisionTable, type DecisionTableProps, type HeaderCellContext } from './DecisionTable';
export { DecisionText, type DecisionTextMode, type DecisionTextProps } from './DecisionText';
export { DocumentCitationsViewer } from './DocumentCitationsViewer';
export type {
  Citation,
  CitationAnchor,
  CitationDocument,
  CitationDocumentFormat,
  CitationRegion,
  CitationSource,
  DocumentCitationsViewerProps,
  DocumentCitationsViewerTheme,
} from './DocumentCitationsViewer.types';
export { DragIndicator, type DragIndicatorProps } from './DragIndicator';
export type {
  DecisionGraphAction,
  DecisionGraphEdit,
  DecisionGraphLogicOption,
  DecisionGraphMode,
  DecisionGraphMove,
  DecisionGraphPlace,
} from './decisionGraphActionTypes';
export type {
  DecisionGraphBodyContext,
  DecisionGraphCitations,
  DecisionGraphDecisionNode,
  DecisionGraphExpansion,
  DecisionGraphLogic,
  DecisionGraphMark,
  DecisionGraphNode,
  DecisionGraphReferenceNode,
  DecisionGraphRevealRequest,
  DecisionGraphTarget,
} from './decisionGraphTypes';
export type {
  DecisionTextDiff,
  DiffChange,
  DiffColumnChange,
  DiffRemovedColumn,
  DiffRemovedRule,
  DiffRuleChange,
  DiffValueChange,
} from './decisionTextDiff';
export type { DecisionTextEdit } from './decisionTextTypes';
export { DU_DOCUMENT_VIEWER_ELEMENT } from './duDocumentViewerElement';
export { EdgeInsertButton, type EdgeInsertButtonProps } from './EdgeInsertButton';
export { GridCell, type GridCellProps, renderRestingCellContent } from './GridCell';
export {
  GridContextMenu,
  type GridContextMenuProps,
  type GridContextMenuState,
  type GridMenuEntry,
  type GridMenuItem,
} from './GridMenu';
export {
  commitMoveFor,
  emptyAreaPressHandler,
  isFromTextField,
  isRedoKey,
  isUndoKey,
} from './gridEvents';
export {
  BAND_BOUNDARY_CLASS,
  BAND_LABEL_ROW_CLASS,
  BODY_CELL_CLASS,
  BREADCRUMB_POINT_STYLE,
  CELL_CHANGE_CLASS,
  CELL_NOTE_CLASS,
  CELL_SURFACE_CLASS,
  DELETE_ROW_BUTTON_CLASS,
  DELETE_ROW_CLASS,
  FOOTER_ACTION_CLASS,
  FROZEN_RIGHT_CELL_CLASS,
  FROZEN_RIGHT_GROUP_CELL_CLASS,
  FROZEN_RIGHT_HEADER_CELL_CLASS,
  GROUP_TONE_CLASS,
  HEADER_CELL_CLASS,
  HEADER_CHANGE_CLASS,
  HEADER_LABEL_ROW_CLASS,
  IN_RANGE_CLASS,
  LINKED_ROW_CLASS,
  LINKED_STICKY_CELL_CLASS,
  LIVE_NOTE_CLASS,
  LOCKABLE_ROW_ACTION_BUTTON_CLASS,
  MONO_CELL_TEXT_CLASS,
  OUTPUT_BAND_DOT_CLASS,
  OUTPUT_CELL_TINT_CLASS,
  OUTPUT_HUE_CLASS,
  PREVIOUS_CELL_TEXT_CLASS,
  PREVIOUS_HEADER_TEXT_CLASS,
  PREVIOUS_INLINE_CELL_TEXT_CLASS,
  ROW_GUTTER_CHANGE_CLASS,
  ROW_GUTTER_MARK_CLASS,
  ROW_MARK_OVERLAY_CLASS,
  ROW_NUMBER_CELL_CLASS,
  SEPARATOR_BODY_CELL_CLASS,
  TWO_LINE_CELL_SURFACE_CLASS,
} from './gridStyles';
export * from './gridTypes';
export type {
  HitPolicyCatalog,
  HitPolicyEntry,
  HitPolicyGroup,
  HitPolicyOffer,
  HitPolicyPick,
  HitPolicyTotal,
} from './hitPolicyMenu';
export type { RefusalContext } from './hostValues';
export { MarkGlyph } from './MarkGlyph';
export {
  type CellReview,
  type ColumnMark,
  type ColumnReview,
  EMPTY_MARKS,
  type Mark,
  type MarkChange,
  type MarkTone,
  type RowMark,
  type RowReview,
  type TableMarks,
} from './marks';
export type { PolicyOption } from './PolicyOptionItem';
export type { PolicyGroup, PolicyPickerProps } from './PolicyPicker';
export type { RenameRule } from './RuleName';
export {
  type GridColumnIds,
  selectSentenceInGrid,
  sentenceSelectionOf,
} from './sentenceGridSelection';
export type { GlyphTone } from './sentenceMarks';
export { liveSelection } from './sentenceSelection';
export type {
  CitationBox,
  CitationDetails,
  DecisionTextCitations,
  DecisionTextTable,
  OpenCitation,
  SentenceBandColumn,
  SentenceCellId,
  SentenceCitation,
  SentenceCitationSource,
  SentenceRuleHint,
  SentenceLine,
  SentenceNameToken,
  SentencePart,
  SentenceRule,
  SentenceSelection,
  SentenceToken,
  SentenceValueId,
  SentenceValueToken,
} from './sentenceTypes';
export type { DecisionTextContainerProps } from './useContainerHandlers';
export type { DecisionTextDecisionActions } from './useDecisionTextHeaderActions';
export { usePressDrag } from './useDragReorder';
export { useDragSelection } from './useDragSelection';
export {
  type AxisSelection,
  type CellSelectionRange,
  type CellSelectionState,
  type EditGesture,
  type GridNavigation,
  type GridNavigationOptions,
  type GridPosition,
  type GridRange,
  type GridSelectionHandle,
  type GridSelectionSource,
  normalizedRect,
  type SelectionGesture,
  type Updater,
  useGridNavigation,
} from './useGridNavigation';
export type { DecisionTextScroll } from './useRuleWindow';
export type { ValuePopoverProps } from './ValuePopover';
export type {
  ExpressionEditorHandle,
  ExpressionEditorProps,
  HeldValues,
  OperatorOffer,
  RangeEnds,
  ValueCommit,
  ValueFieldData,
  ValueShape,
} from './valueTypes';
export { KEEP_RULE_SELECTION_ATTRIBUTE } from './useOutsideDeselect';
