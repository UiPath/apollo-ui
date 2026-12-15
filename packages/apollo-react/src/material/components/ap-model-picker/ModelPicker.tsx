import AddIcon from '@mui/icons-material/Add';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { Colors, FontFamily } from '@uipath/apollo-core';
import { type ByoEditTarget, ByoModelDialog, type ByoSavedModel } from '@uipath/apollo-wind';
import React from 'react';
import { useSafeLingui } from '../../../i18n';
import {
  controlPaddingX,
  iconSize,
  rowPaddingX,
  rowPaddingY,
  trimmed,
} from '../../theme/densityVars';
import { fontVars } from '../../theme/fontVars';
import type { ModelBadgeKind } from './badges';
import { createCommunityByoApi } from './communityByoApi';
import { communityDialogLabels, communitySavedMessage } from './communityByoLabels';
import { DELETE_CONFIRM } from './i18n';
import { FolderSwitcher, type FolderSwitcherFolder } from './primitives/FolderSwitcher';
import { defaultRowActions } from './primitives/ModelOptionRow';
import { GroupedOptionList, optionDomId, VirtualOptionList } from './primitives/OptionList';
import { PickerPopup, type PickerPopupProps } from './primitives/PickerPopup';
import { PickerSearchInput } from './primitives/PickerSearchInput';
import { PickerTrigger } from './primitives/PickerTrigger';
import type { DiscoveryModel, ModelTag } from './types';
import { useModelPickerState } from './useModelPickerState';
import {
  buildLlmConfigurationsUrl,
  type LlmConfigurationsLinkOptions,
  type PlatformRequestContext,
  platformNavigation,
  useByoConnectionNames,
  useCanManageByo,
  useDeleteByoConfiguration,
  usePlatformDiscoveryModels,
  useUserFolders,
} from './usePlatformAccess';
import type { DeriveModelTagsContext, GroupStrategy } from './utils';
import { resolveHomeGeography } from './utils';

const EMPTY_MODELS: DiscoveryModel[] = [];

export type ModelPickerVariant = 'searchable' | 'virtualized';

/** The kind of message the picker hands a host's `notify`. */
export type ModelPickerNoticeStatus = 'success' | 'error' | 'info' | 'warning';

/**
 * Selection callback. The picker calls `onChange(model)` with the full
 * Discovery DTO — read `model.modelId` for the id. Hosts migrating from
 * the legacy `(modelId, model)` signature can adapt at the call site:
 *
 *   <ModelPicker onChange={(m) => legacy(m.modelId, m)} ... />
 */
export type ModelPickerChangeHandler = (model: DiscoveryModel) => void;

/**
 * Context handed to footer-type slots (`listFooter`, `popupFooter`).
 * `close()` dismisses the popup — call it before navigating away so
 * the picker doesn't linger over the next screen.
 */
export interface ModelPickerSlotContext {
  selected: DiscoveryModel | null;
  close: () => void;
}

/**
 * Optional slots. Each slot receives the picker's current selected model
 * (or null) and the surrounding context. Use slots to add columns, footers,
 * custom headers without forking the component.
 */
export interface ModelPickerSlots {
  /**
   * Extra content rendered to the right of the model name in the trigger,
   * before the caret. Example: a small "effort" badge.
   */
  triggerExtra?: (model: DiscoveryModel | null) => React.ReactNode;
  /**
   * Rendered above the search input in the popup. Use for a sticky CTA
   * or a banner that spans the full width. Default: nothing.
   *
   * NOTE: for compact inline controls like a folder picker, prefer
   * `searchLeading` — it puts the control on the same row as the search
   * field, sharing chrome instead of stacking a separate banner.
   */
  popupHeader?: () => React.ReactNode;
  /**
   * Rendered to the left of the search field, inline with it. Use for a
   * folder scope picker, a "filter by tag" pill, or any control that
   * scopes the visible options.
   */
  searchLeading?: () => React.ReactNode;
  /**
   * Rendered directly under the option list, flush against the last row
   * but inside the popup's main scroll/content region — *above* any
   * `popupFooter`. Use for inline calls-to-action that should read as
   * part of the list rather than a separate footer band (e.g.,
   * `+ Add custom model` styled like a list row).
   */
  listFooter?: (ctx: ModelPickerSlotContext) => React.ReactNode;
  /**
   * Rendered below the option list in the popup, in its own banded
   * footer with a top border + secondary background. Use for an effort
   * picker, "Show all models" toggle, etc.
   *
   * When `canManageByo` is true and this slot is unset, the picker
   * renders the default "Use custom model" CTA wired to
   * `onUseCustomModel`. Pass a function here to replace the default
   * footer, or `null` to suppress it entirely.
   */
  popupFooter?: null | ((ctx: ModelPickerSlotContext) => React.ReactNode);
  /**
   * Per-row meta column (renders after the model name + chips, before
   * row actions). Use for cost bars, context window indicators, etc.
   */
  optionMeta?: (model: DiscoveryModel) => React.ReactNode;
  /**
   * Per-row right-aligned actions. The default renders an edit action
   * for BYO models (only when `canManageByo` resolves true and a
   * `requestContext` provides the navigation target). Pass null to
   * suppress.
   */
  optionActions?: (model: DiscoveryModel) => React.ReactNode;
}

export interface ModelPickerProps {
  /**
   * The catalog to render, typically from the LLM Gateway Discovery API.
   * Optional when a `requestContext` (with `userId`) is provided: the
   * picker then fetches Discovery itself — including refetching when the
   * folder selection changes and after a BYO delete — so products need no
   * catalog plumbing at all. Pass `models` to override with a host-owned
   * fetch.
   */
  models?: DiscoveryModel[];
  /** Selected `modelId`, or `null`/`undefined` for no selection. */
  value?: string | null;
  /**
   * Connection id of the selected BYO model. Two BYO configurations can
   * serve the same model name under different connections; `value` alone
   * matches the first, so the wrong row highlights. When provided,
   * selection also requires `byomDetails.integrationServiceConnectionId`
   * to match. Omit for non-BYO selections.
   */
  valueConnectionId?: string | null;
  /**
   * Selection callback — receives the picked `DiscoveryModel`. See
   * `ModelPickerChangeHandler` above for the migration note from the
   * legacy `(modelId, model)` shape.
   */
  onChange?: ModelPickerChangeHandler;
  /** Field label above the trigger. Defaults to a localized "Model". */
  label?: string;
  /** Marks the field required: `aria-required` + a visual asterisk. */
  required?: boolean;
  /**
   * Trigger text when nothing is selected. Defaults to a localized
   * "Select a model".
   */
  placeholder?: string;
  /** Disables the trigger. */
  disabled?: boolean;
  /** Paints the trigger border error-red and sets `aria-invalid`. */
  invalid?: boolean;
  /**
   * Error message under the trigger (`role="alert"`, associated to the
   * trigger via `aria-describedby`).
   */
  errorText?: string;
  /**
   * Which option-list renderer to use. Default: `searchable`, which
   * renders every row but automatically switches to the virtualized
   * renderer when more than 120 options are visible. Pass
   * `virtualized` to force virtualization regardless of count.
   */
  variant?: ModelPickerVariant;
  /**
   * Initial grouping strategy. The picker holds this as internal state
   * once mounted so the in-popup view toggle (see
   * `allowGroupingChange`) can update it without lifting state to the
   * host. Default: `subscription`.
   */
  groupBy?: GroupStrategy;
  /**
   * Show the in-popup grouping pill (Category ⇆ Provider) on the
   * toolbar. Default: `true`.
   */
  allowGroupingChange?: boolean;
  /**
   * User's home region — used to flag out-of-region models. Accepts a
   * Discovery geography code (`'EU'`) or the raw OMS organization region
   * exactly as PortalShell serves it (`'UnitedStates'`, `'Japan'`, …);
   * the picker owns the OMS→geography mapping so hosts don't each
   * maintain one. Unknown values disable out-of-region chips.
   */
  homeRegion?: string;
  /**
   * Test/storybook override for the Recommended signal. In production
   * the signal arrives ON the Discovery DTO (`model.isRecommended`) —
   * the backend merges `Model_hub/<product>.yaml` from
   * `gitops-centralized-cluster` into the response, so products do NOT
   * fetch Model_hub or pass this prop. When set (even as an empty
   * array), only listed ids count as Recommended.
   */
  recommendedModelIds?: readonly string[];
  /**
   * Test/storybook override for the Preview signal. Production sources
   * it from the DTO's `isPreview`.
   */
  previewModelIds?: readonly string[];
  /**
   * Per-product filter applied to the catalog *before* grouping and
   * search. The most common per-product control: an FPS team scopes
   * the picker to (e.g.) only models that match a given operation
   * code, or only the ones the current user has access to. Pass a
   * stable reference if `models` is large.
   */
  filter?: (model: DiscoveryModel) => boolean;
  /**
   * Stamp badges from the Apollo badge pool per model (e.g.
   * `['cost-premium']`). The pool (`MODEL_BADGES` in badges.ts) owns
   * labels, tooltips, variants, and localization so the same badge
   * reads identically in every product; new badges are added to the
   * pool by design-system PR, not invented per product. Pool badges
   * render after the built-in derived tags (Recommended, Preview,
   * Custom, Deprecating, Out-of-region, Substituted).
   */
  badgesFor?: (model: DiscoveryModel) => readonly ModelBadgeKind[];
  /**
   * Escape hatch: free-form chips appended after pool badges. Prefer
   * `badgesFor` — use this only for experiments or one-offs pending a
   * badge-pool addition.
   */
  customTagsFor?: (model: DiscoveryModel) => readonly ModelTag[];
  /**
   * Apollo MUI chip variant lookup for *new* tag kinds the host
   * introduces via `customTagsFor`. Built-in kinds keep their existing
   * variant. Pass to color custom tags without forking ModelTagChip,
   * e.g. `customTagVariants={{ multimodal: 'info-mini' }}`.
   */
  customTagVariants?: Record<string, string>;
  /**
   * Explicit override for BYO management affordances (edit row action
   * + "Use custom model" footer CTA).
   *
   * **Leave it unset** and pass `requestContext` instead: the picker
   * then checks whether the current user is an **organization
   * administrator** — the same signal the Experiences portal uses to
   * gate the AI Trust Layer admin pages these affordances navigate to.
   * Set `true`/`false` only when your product has its own
   * authorization model. With neither an override nor a
   * `requestContext`, affordances stay hidden.
   *
   * A product that wants different actions can still override via
   * `slots.optionActions`; a different footer can replace the default
   * via `slots.popupFooter` (or `null` to suppress it).
   */
  canManageByo?: boolean;
  /**
   * Override for the default "Use custom model" footer CTA action.
   * When unset and a `requestContext` is provided, activating the CTA
   * navigates to the AI Trust Layer LLM-configurations page — straight
   * to the add form (pre-populated with `requestingProduct` /
   * `requestingFeature`) when the tenant GUID and a concrete folder
   * are known, otherwise to the configurations list. The picker closes
   * itself before navigating/calling.
   */
  onUseCustomModel?: () => void;
  /**
   * Community experience: the "Use custom model" footer opens the
   * "Use your own model" dialog in place of the AI Trust Layer page, and a
   * BYO row's edit action opens the same dialog on that model. The dialog
   * creates or edits the provider's Integration Service connection inline,
   * lists its models, tests the chosen one and saves it as a BYO
   * configuration, all through `requestContext`; the picker then
   * refetches (or calls `onCustomModelSaved`) and selects the saved model.
   * An explicit `onUseCustomModel` still wins for the footer. Default: `false`.
   */
  isCommunity?: boolean;
  /**
   * Fired once the Community dialog added or edited a model. With a
   * host-owned `models` list, refetch it here and return a promise that
   * settles once `models` holds the refreshed list: the picker then selects
   * the saved model from it. Settling earlier lets the picker select the
   * entry the list held before an edit. In self-fetch mode the picker has
   * already refetched.
   */
  onCustomModelSaved?: (model: ByoSavedModel) => void | Promise<void>;
  /**
   * Wraps the Community dialog, mounted only while it is open. Hosts that
   * render the picker in a shadow root pass the component that gives a
   * modal its styles and portal container there.
   */
  communityDialogHost?: React.ComponentType<{ children: React.ReactNode }>;
  /**
   * Shows a short message through the host's own toasts. The picker raises one
   * when the Community dialog has added a model or saved changes to one, since
   * the dialog closes at that point. Without it, nothing is shown.
   */
  notify?: (message: string, status: ModelPickerNoticeStatus) => void;
  /**
   * Auth + routing context for the picker's built-in platform calls —
   * the folder list (`enableFolders`) and the org-admin check
   * (`canManageByo` unset) — and for the default add/edit navigation
   * into the AI Trust Layer LLM-configurations pages. Pass a **stable
   * (memoized) object** — the internal hooks refetch when its identity
   * changes.
   */
  requestContext?: PlatformRequestContext;
  /**
   * Turn on folder scoping. The picker fetches the current user's
   * Orchestrator folders itself (via `requestContext`) and renders the
   * toolbar folder switcher — the product only decides *whether*
   * folders apply to its surface. Wire `onFolderChange` and re-fetch
   * Discovery with the new `folderKey` when the selection changes.
   * Default: `false`.
   */
  enableFolders?: boolean;
  /**
   * Test/storybook override for the folder list. When set, the picker
   * skips its internal folder fetch and renders these instead.
   * Production hosts should prefer `enableFolders` + `requestContext`.
   * Include `numericId` when the default add/edit navigation should
   * deep-link into a folder's LLM-configurations pages.
   */
  folders?: readonly FolderSwitcherFolder[];
  /**
   * Selected folder id. `null` means the "All folders" sentinel (omit
   * `X-UiPath-FolderKey` on the Discovery request). Leave undefined to
   * let the picker own the selection (uncontrolled) — with the built-in
   * Discovery fetch this makes folder switching fully self-contained.
   */
  folder?: string | null;
  /** Folder change callback. Optional in uncontrolled/self-fetch mode. */
  onFolderChange?: (next: string | null) => void;
  /** Label for the "All folders" sentinel. Default: `'All folders'`. */
  allFoldersLabel?: string;
  /** Shows a spinner in the popup while the catalog loads. */
  loading?: boolean;
  /**
   * Catalog fetch error. Renders the message in the popup
   * (`role="alert"`) and paints the trigger invalid.
   */
  error?: Error | null;
  /**
   * Show section header rows (`CUSTOM MODELS (BYO)` / `RECOMMENDED` /
   * `PREVIEW` / `DEPRECATING SOON`) between groups. Default: `true`.
   *
   * Regardless of this setting, models stay ordered by group — BYO
   * first, then Recommended, Preview, More, Deprecating.
   */
  showGroupHeaders?: boolean;
  /**
   * Portal target for the dropdown popup. Hosts that mount the picker inside a
   * shadow root should pass their shadow-root element so the popup resolves the
   * styles + CSS variables scoped to that root. Ignored when `disablePortal`
   * is set. Defaults to `document.body`.
   */
  popupContainer?: PickerPopupProps['container'];
  /**
   * Render the popup in place instead of portaling it. Shadow-root hosts should
   * set this: a portal to `document.body` escapes the root's Emotion cache and
   * theme, which breaks icon sizing/positioning. Rendering in-tree keeps the
   * popup styled correctly. Defaults to `false`.
   */
  disablePortal?: boolean;
  /**
   * Opt out of picker-owned deletion and perform the DELETE yourself.
   *
   * Rarely needed: in self-fetch mode the picker already deletes the BYO
   * configuration through the platform route it has credentials for, so
   * hosts only need `onModelDeleted`. Pass this when a product must route
   * the call somewhere else — the picker then confirms, calls this, and
   * refetches, but issues no request of its own.
   *
   * With a host-owned `models` list there is no request context to delete
   * with, so this is the only way to surface a delete action at all.
   */
  onDeleteModel?: (model: DiscoveryModel) => void | Promise<void>;
  /**
   * Fired after a BYO model is successfully deleted, whether the picker or
   * `onDeleteModel` performed it. The catalog has already been refetched.
   *
   * Use it to reconcile host state the picker cannot know about — most
   * importantly, to pick a replacement when the deleted model was the
   * current selection (the picker does not choose one for you, since what
   * to fall back to is a product decision).
   */
  onModelDeleted?: (model: DiscoveryModel) => void | Promise<void>;
  /** Extensibility slots. See `ModelPickerSlots`. */
  slots?: ModelPickerSlots;
  /** Rendered as `data-testid` on the picker's root element. */
  testId?: string;
}

// Visual-only marker. The input is announced as required via
// `aria-required` (and `aria-invalid` when blank + invalid), so the
// asterisk is decorative — wrapped in `aria-hidden` below.
const REQUIRED_INDICATOR = '*';

// Above this many visible options the `searchable` variant hands the
// list to the virtualized renderer automatically. Protects hosts with
// big catalogs that never read the `variant` docs. Chosen so typical
// tenant catalogs (< 100 models) keep the simpler non-virtual DOM.
const AUTO_VIRTUALIZE_THRESHOLD = 120;

/**
 * The forwarded ref points at the trigger button, so hosts can focus
 * the picker programmatically (e.g. after a validation failure).
 */
export const ModelPicker = React.forwardRef<HTMLButtonElement, ModelPickerProps>(
  (
    {
      models,
      value,
      valueConnectionId,
      onChange,
      label,
      required,
      placeholder,
      disabled,
      invalid,
      errorText,
      variant = 'searchable',
      groupBy = 'subscription',
      allowGroupingChange = true,
      homeRegion,
      recommendedModelIds,
      previewModelIds,
      filter,
      badgesFor,
      customTagsFor,
      customTagVariants,
      canManageByo,
      onUseCustomModel,
      isCommunity = false,
      onCustomModelSaved,
      communityDialogHost: CommunityDialogHost,
      notify,
      requestContext,
      enableFolders = false,
      folders,
      folder: folderProp,
      onFolderChange,
      allFoldersLabel,
      loading,
      error,
      showGroupHeaders = true,
      popupContainer,
      disablePortal,
      onDeleteModel,
      onModelDeleted,
      slots,
      testId,
    },
    forwardedRef
  ) => {
    // useSafeLingui resolves against the host's I18nProvider when one is
    // mounted and falls back to the English defaults baked into each
    // descriptor otherwise — design-system components must not throw in
    // providerless hosts (see src/i18n/useSafeLingui.ts).
    const { _ } = useSafeLingui();
    const i18n = React.useMemo(() => ({ _ }), [_]);

    const resolvedLabel = label ?? _({ id: 'modelPicker.label.default', message: 'Model' });
    const resolvedPlaceholder =
      placeholder ??
      _({
        id: 'modelPicker.placeholder.selectAModel',
        message: 'Select a model',
      });

    // BYO sits at the top of both views and starts expanded — collapsing
    // it by default would hide the most-requested section. The header
    // still renders a chevron so users can collapse it manually if they
    // want to focus on the hosted catalog.
    const initiallyCollapsedGroups = React.useMemo<readonly string[]>(() => [], []);

    // Folder selection: controlled via `folder`/`onFolderChange`, or owned
    // by the picker when the prop is left undefined.
    const [internalFolder, setInternalFolder] = React.useState<string | null>(null);
    const folderIsControlled = folderProp !== undefined;
    const folder = folderIsControlled ? folderProp : internalFolder;
    const handleFolderChange = React.useCallback(
      (next: string | null) => {
        if (!folderIsControlled) setInternalFolder(next);
        onFolderChange?.(next);
      },
      [folderIsControlled, onFolderChange]
    );

    // Catalog: host-supplied `models`, or fetched from Discovery by the
    // picker itself when only a `requestContext` is provided.
    const selfFetchCtx = !models && requestContext ? requestContext : null;
    const {
      models: fetchedModels,
      loading: discoveryLoading,
      error: discoveryError,
      refetch: refetchDiscovery,
    } = usePlatformDiscoveryModels(selfFetchCtx, folder ?? null);
    const catalog = models ?? fetchedModels ?? EMPTY_MODELS;
    const effectiveLoading = (loading ?? false) || discoveryLoading;

    // Deleting a BYO configuration removes it for every consumer in the
    // tenant, so the picker always confirms first. In self-fetch mode it
    // then issues the DELETE itself — it already holds the credentials and
    // org/tenant path that route needs — and refetches. `onDeleteModel`
    // overrides that for hosts who must own the request.
    const { deleteConfiguration } = useDeleteByoConfiguration(selfFetchCtx);
    const [pendingDelete, setPendingDelete] = React.useState<DiscoveryModel | null>(null);
    const [deleteError, setDeleteError] = React.useState<Error | null>(null);
    const canSelfDelete = !onDeleteModel && !!selfFetchCtx;
    const handleDeleteModel = React.useMemo(() => {
      if (!onDeleteModel && !canSelfDelete) return undefined;
      return (m: DiscoveryModel) => {
        setDeleteError(null);
        setPendingDelete(m);
      };
    }, [onDeleteModel, canSelfDelete]);
    const confirmPendingDelete = React.useCallback(async () => {
      const model = pendingDelete;
      setPendingDelete(null);
      if (!model) return;
      try {
        if (onDeleteModel) {
          await onDeleteModel(model);
        } else {
          const configurationId = model.byomDetails?.byoConfigurationId;
          // Rows without a configuration id never render the action, so this
          // is unreachable in practice — but deleting "nothing" must not look
          // like success to the host.
          if (!configurationId)
            throw new Error('This custom model has no configuration to delete.');
          await deleteConfiguration(configurationId);
        }
      } catch (err) {
        setDeleteError(err instanceof Error ? err : new Error(String(err)));
        return;
      }
      try {
        // Awaited so the host reacts to a refreshed catalog, not the one that
        // still lists the model it just deleted.
        if (selfFetchCtx) await refetchDiscovery();
        await onModelDeleted?.(model);
      } catch (err) {
        // The delete itself succeeded, but this runs from an onClick whose
        // promise nobody holds — a throwing host callback would otherwise be
        // an unhandled rejection with no trace of why nothing happened.
        setDeleteError(err instanceof Error ? err : new Error(String(err)));
      }
    }, [
      pendingDelete,
      onDeleteModel,
      onModelDeleted,
      deleteConfiguration,
      selfFetchCtx,
      refetchDiscovery,
    ]);
    const effectiveError = error ?? deleteError ?? discoveryError;

    // BYO rows without a host-supplied `byoConnectionLabel` get their
    // Integration Service connection name resolved by the picker itself.
    // Policy-blocked models are never rendered (same as the platform BFFs).
    // Which modalities a product offers is the product's call — pass `filter`
    // (see `isTextGenerationModel` for the common chat-only case).
    const connectionNames = useByoConnectionNames(catalog, requestContext ?? null);
    const effectiveModels = React.useMemo(() => {
      const allowed = catalog.filter((m) => !m.isBlockedByPolicy);
      if (connectionNames.size === 0) return allowed;
      return allowed.map((m) => {
        if (m.byoConnectionLabel) return m;
        const id = m.byomDetails?.integrationServiceConnectionId;
        const name = id ? connectionNames.get(id) : undefined;
        return name ? { ...m, byoConnectionLabel: name } : m;
      });
    }, [catalog, connectionNames]);

    // A model the Community dialog saved, selected as soon as the picker offers it: a model
    // blocked by policy or left out by the host's `filter` is never selected. The user's own
    // pick cancels it, so a late catalog refresh cannot override that pick.
    // `staleCatalog` is the catalog shown when the model was saved, whose entry for an edited
    // model is the old one; the model is selected only from a catalog loaded since, so a
    // refresh that failed selects nothing.
    const [pendingSelection, setPendingSelection] = React.useState<{
      model: ByoSavedModel;
      staleCatalog: readonly DiscoveryModel[];
    } | null>(null);
    // Counts the user's own picks, so a save still refreshing when the user picks selects nothing.
    const userPicks = React.useRef(0);
    const handleUserChange = React.useCallback(
      (model: DiscoveryModel) => {
        userPicks.current += 1;
        setPendingSelection(null);
        onChange?.(model);
      },
      [onChange]
    );

    const state = useModelPickerState({
      models: effectiveModels,
      value,
      valueConnectionId,
      onChange: handleUserChange,
      groupBy,
      recommendedModelIds,
      previewModelIds,
      filter,
      initiallyCollapsedGroups,
      i18n,
    });
    const {
      open,
      setOpen,
      query,
      setQuery,
      groupBy: activeGroupBy,
      setGroupBy,
      filtered,
      groupCounts,
      collapsedGroups,
      toggleGroup,
      selected,
      unknownValue,
      activeIndex,
      setActiveIndex,
      onSearchKeyDown,
      choose,
      id,
      triggerRef,
      searchRef,
    } = state;

    const listboxId = `${id}-listbox`;
    // Auto-virtualize large filtered sets so hosts don't need to know
    // about the `variant` prop to stay smooth on big catalogs.
    const List =
      variant === 'virtualized' || filtered.length > AUTO_VIRTUALIZE_THRESHOLD
        ? VirtualOptionList
        : GroupedOptionList;

    // Expose the trigger element on the forwarded ref while keeping the
    // hook's internal ref (focus-return + popup anchoring) wired.
    const handleTriggerRef = React.useCallback(
      (node: HTMLButtonElement | null) => {
        (triggerRef as React.MutableRefObject<HTMLButtonElement | null>).current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef, triggerRef]
    );

    // Closing the popup also drops a failed-delete message. The failure
    // happens while the popup is shut (the confirm dialog closed it), so the
    // message waits for the next open — but it is a transient action failure,
    // not a state of the field, and must not outlive being read.
    const closePopup = React.useCallback(() => {
      setOpen(false);
      setDeleteError(null);
    }, [setOpen]);
    const slotCtx = React.useMemo<ModelPickerSlotContext>(
      () => ({ selected, close: closePopup }),
      [selected, closePopup]
    );

    // BYO management: an explicit `canManageByo` prop wins; otherwise
    // the picker checks whether the user is an organization admin via
    // `requestContext` (failing closed while loading / on error) — the
    // same gate the portal puts on the AI Trust Layer admin pages the
    // affordances navigate to.
    const { canManage: isOrgAdmin } = useCanManageByo(
      canManageByo === undefined && requestContext ? requestContext : null
    );
    const effectiveCanManageByo = canManageByo ?? isOrgAdmin ?? false;

    // Community: the footer opens the inline "Use your own model" dialog.
    const catalogRef = React.useRef(catalog);
    catalogRef.current = catalog;
    const communityApi = React.useMemo(
      () =>
        isCommunity && requestContext
          ? createCommunityByoApi(requestContext, {
              takenModelNames: () =>
                catalogRef.current
                  .filter((m) => m.modelSubscriptionType?.startsWith('BYOM'))
                  .map((m) => m.modelName),
            })
          : null,
      [isCommunity, requestContext]
    );
    const communityLabels = React.useMemo(() => communityDialogLabels(i18n), [i18n]);
    // `null` while closed; `editing` is set when the dialog edits a saved model.
    const [communityDialog, setCommunityDialog] = React.useState<{
      editing?: ByoEditTarget;
    } | null>(null);
    const closeCommunityDialog = React.useCallback((open: boolean) => {
      if (!open) setCommunityDialog(null);
    }, []);
    const handleCommunitySaved = React.useCallback(
      async (model: ByoSavedModel, edited: boolean) => {
        const picksBefore = userPicks.current;
        const catalogBefore = catalogRef.current;
        notify?.(communitySavedMessage(i18n, model.name, edited), 'success');
        // A model saved in another folder than the one shown would never appear, so the
        // picker shows its folder; the folder switch refetches the catalog itself.
        const showsOtherFolder =
          folder !== null && folder.toLowerCase() !== model.folderId.toLowerCase();
        if (showsOtherFolder) handleFolderChange(model.folderId);
        else if (selfFetchCtx) await refetchDiscovery();
        await onCustomModelSaved?.(model);
        if (userPicks.current === picksBefore) {
          setPendingSelection({ model, staleCatalog: catalogBefore });
        }
      },
      [notify, i18n, folder, handleFolderChange, selfFetchCtx, refetchDiscovery, onCustomModelSaved]
    );
    React.useEffect(() => {
      if (!pendingSelection || catalog === pendingSelection.staleCatalog) return;
      const { model } = pendingSelection;
      const added = effectiveModels.find(
        (m) =>
          m.modelName === model.name &&
          m.byomDetails?.integrationServiceConnectionId === model.connectionId &&
          (!filter || filter(m))
      );
      if (!added) return;
      setPendingSelection(null);
      onChange?.(added);
    }, [pendingSelection, catalog, effectiveModels, filter, onChange]);

    // Folder list: fetched internally when the product opts in via
    // `enableFolders`, unless a test/storybook override supplies the
    // list directly through `folders`.
    const { folders: fetchedFolders } = useUserFolders(
      enableFolders && !folders && requestContext ? requestContext : null
    );
    const effectiveFolders = folders ?? (enableFolders ? fetchedFolders : undefined);

    // Numeric folder id for the add/edit deep-links. Prefer the selected
    // folder; when none is selected (e.g. "All folders"), fall back to the
    // first available folder so the affordances still deep-link into a
    // concrete folder's add/edit page instead of dead-ending on the
    // configurations list. Only when there are no folders at all does the
    // URL fall back to the list.
    const selectedFolderNumericId = React.useMemo(
      () =>
        effectiveFolders?.find((f) => f.id === folder)?.numericId ??
        effectiveFolders?.find((f) => f.numericId != null)?.numericId,
      [effectiveFolders, folder]
    );
    const navigateToLlmConfigurations = React.useMemo(() => {
      if (!requestContext) return undefined;
      return (link: Omit<LlmConfigurationsLinkOptions, 'folderNumericId'>) => {
        const url = buildLlmConfigurationsUrl(requestContext, {
          ...link,
          folderNumericId: selectedFolderNumericId,
        });
        // Always a new tab: the picker is embedded in a product surface and
        // navigating it away to the AI Trust Layer admin pages would unload
        // the user's in-progress work.
        platformNavigation.openInNewTab(url);
      };
    }, [requestContext, selectedFolderNumericId]);

    // Dev-time guard: duplicate folder ids silently break the switcher's
    // selection highlight. Warn once per list change. `typeof process`
    // keeps this safe in browsers that don't shim Node globals (Vite
    // serves Storybook without one); the warning is a Node/dev-bundler
    // nicety, not a runtime feature.
    React.useEffect(() => {
      if (
        typeof process === 'undefined' ||
        process.env['NODE_ENV'] === 'production' ||
        !effectiveFolders
      ) {
        return;
      }
      const seen = new Set<string>();
      for (const f of effectiveFolders) {
        if (seen.has(f.id)) {
          console.warn(
            `[ModelPicker] Duplicate folder id "${f.id}" — folder selection will misbehave.`
          );
          return;
        }
        seen.add(f.id);
      }
    }, [effectiveFolders]);

    // Single tagContext value passed to both trigger + option rows so
    // chip derivation stays consistent. Carries the active i18n instance
    // so tag labels + tooltips render in the host's locale. `homeRegion`
    // is normalized here — hosts may pass a geography code or the raw
    // OMS region name.
    const homeGeography = resolveHomeGeography(homeRegion);
    const tagContext = React.useMemo<DeriveModelTagsContext>(
      () => ({
        i18n,
        homeRegion: homeGeography,
        recommendedModelIds,
        previewModelIds,
        badgesFor,
        customTagsFor,
      }),
      [i18n, homeGeography, recommendedModelIds, previewModelIds, badgesFor, customTagsFor]
    );

    // In Category view the section header *is* the Recommended/Preview
    // label — repeating it on every row inside the section is noise.
    // Hide both chips on rows when grouped by subscription; keep them in
    // Provider/flat views where the section header doesn't carry that
    // signal. Trigger chips are unaffected (they carry the selection's
    // status even when the popup is closed).
    const rowHideTagKinds = React.useMemo<readonly string[] | undefined>(
      () => (activeGroupBy === 'subscription' ? ['recommended', 'preview'] : undefined),
      [activeGroupBy]
    );

    // Row actions: respect the slot override, otherwise gate the
    // default edit action by the resolved BYO-management permission.
    // Community edits the row's model in the "Use your own model" dialog;
    // otherwise edit goes to the LLM-configurations page — the edit form
    // directly when the row carries its configuration id, the
    // configurations list otherwise.
    const renderRowActions = React.useMemo(() => {
      if (slots?.optionActions) return slots.optionActions;
      if (!effectiveCanManageByo) return () => null;

      // Edit needs the dialog or the navigation target; delete only needs the host handler.
      // Render whichever actions are available (both gated on BYO-management).
      const editInDialog = communityApi
        ? (model: DiscoveryModel) => {
            const configurationId = model.byomDetails?.byoConfigurationId;
            if (!configurationId) return;
            setCommunityDialog({ editing: { configurationId, name: model.modelName } });
            closePopup();
          }
        : undefined;
      const editInTrustLayer = navigateToLlmConfigurations
        ? (model: DiscoveryModel) =>
            navigateToLlmConfigurations({
              intent: 'edit',
              configurationId: model.byomDetails?.byoConfigurationId,
            })
        : undefined;
      if (!editInDialog && !editInTrustLayer && !handleDeleteModel) return () => null;

      return (m: DiscoveryModel) => {
        const hasConfigurationId = !!m.byomDetails?.byoConfigurationId;
        // The Community dialog opens a model by its configuration, so a row without one has
        // no edit action there.
        let onEdit = editInTrustLayer;
        if (editInDialog) onEdit = hasConfigurationId ? editInDialog : undefined;
        // When the picker owns the DELETE it needs a configuration id to
        // target, so rows lacking one get edit only. A host-supplied
        // handler may know another way, so it always gets the action.
        const deletable = handleDeleteModel && (onDeleteModel || hasConfigurationId);
        return defaultRowActions(m, {
          i18n,
          onEdit,
          onDelete: deletable ? handleDeleteModel : undefined,
        });
      };
    }, [
      slots?.optionActions,
      effectiveCanManageByo,
      communityApi,
      closePopup,
      navigateToLlmConfigurations,
      handleDeleteModel,
      onDeleteModel,
      i18n,
    ]);

    // Footer: explicit slot override (including `null`) wins; otherwise
    // the default "Use custom model" CTA appears when the user may
    // manage BYO. `onUseCustomModel` overrides the default navigation
    // to the LLM-configurations add page. Computed as a node (not a
    // render function) so the popup receives stable children.
    const footerNode = React.useMemo<React.ReactNode>(() => {
      if (slots && Object.hasOwn(slots, 'popupFooter')) {
        return slots.popupFooter ? slots.popupFooter(slotCtx) : null;
      }
      if (!effectiveCanManageByo) return null;
      const activate =
        onUseCustomModel ??
        (communityApi ? () => setCommunityDialog({}) : undefined) ??
        (navigateToLlmConfigurations
          ? () => navigateToLlmConfigurations({ intent: 'add' })
          : undefined);
      return (
        <UseCustomModelFooter
          onActivate={() => {
            // Navigate first, then close: opening the new tab must happen
            // synchronously within the click gesture or the browser blocks it
            // as a popup. Closing the popup first can sever that gesture chain.
            activate?.();
            closePopup();
          }}
          disabled={!activate}
        />
      );
    }, [
      slots,
      effectiveCanManageByo,
      onUseCustomModel,
      communityApi,
      navigateToLlmConfigurations,
      slotCtx,
      closePopup,
    ]);

    return (
      // Typography comes from Apollo's Noto Sans stack directly (not the
      // host's body font) so the picker renders identically in MUI apps,
      // Angular shells, and bare web-component hosts.
      <Box
        className="apollo-model-picker"
        data-testid={testId}
        sx={{ width: '100%', fontFamily: FontFamily.FontNormal }}
      >
        <Typography
          component="label"
          htmlFor={`${id}-trigger`}
          sx={{
            display: 'block',
            fontSize: 'min(13px, var(--apollo-host-font-m-size, 13px))',
            fontWeight: 600,
            color: `var(--color-foreground-de-emp, ${Colors.ColorGray550})`,
            mb: 0.875,
          }}
        >
          {resolvedLabel}
          {required && (
            <Box
              component="span"
              aria-hidden
              sx={{
                color: `var(--color-error-text, ${Colors.ColorRed700})`,
                ml: 0.25,
              }}
            >
              {REQUIRED_INDICATOR}
            </Box>
          )}
        </Typography>

        <PickerTrigger
          id={`${id}-trigger`}
          triggerRef={handleTriggerRef}
          selected={selected}
          unknownValue={unknownValue}
          placeholder={resolvedPlaceholder}
          disabled={disabled}
          invalid={!!invalid || !!effectiveError || !!unknownValue}
          required={required}
          open={open}
          controlsId={listboxId}
          describedById={(errorText ?? effectiveError) ? `${id}-error` : undefined}
          tagContext={tagContext}
          tagVariants={customTagVariants}
          extra={slots?.triggerExtra?.(selected)}
          onClick={() => setOpen(!open)}
        />

        {(errorText ?? effectiveError) && (
          <Typography
            id={`${id}-error`}
            variant="caption"
            role="alert"
            sx={{
              display: 'block',
              color: `var(--color-error-text, ${Colors.ColorRed700})`,
              mt: 0.5,
              fontSize: fontVars.FontSSize,
            }}
          >
            {errorText ?? effectiveError?.message}
          </Typography>
        )}

        <PickerPopup
          open={open}
          anchorEl={triggerRef.current}
          onClose={closePopup}
          container={popupContainer}
          disablePortal={disablePortal}
          header={
            <>
              {slots?.popupHeader?.()}
              <PickerSearchInput
                value={query}
                onChange={(next) => {
                  setQuery(next);
                  setActiveIndex(0);
                }}
                onKeyDown={onSearchKeyDown}
                inputRef={searchRef}
                listboxId={listboxId}
                activeDescendantId={
                  filtered[activeIndex]
                    ? optionDomId(listboxId, filtered[activeIndex].modelId)
                    : undefined
                }
                leading={
                  slots?.searchLeading?.() ??
                  (effectiveFolders &&
                  effectiveFolders.length > 0 &&
                  (onFolderChange || selfFetchCtx) ? (
                    <FolderSwitcher
                      folders={effectiveFolders}
                      value={folder ?? null}
                      onChange={handleFolderChange}
                      allFoldersLabel={allFoldersLabel}
                    />
                  ) : undefined)
                }
                trailing={
                  allowGroupingChange ? (
                    <GroupBySegmented value={activeGroupBy} onChange={setGroupBy} />
                  ) : undefined
                }
              />
            </>
          }
          footer={footerNode}
        >
          {effectiveLoading && (
            <Box
              role="status"
              aria-live="polite"
              aria-label={_({
                id: 'modelPicker.loading.label',
                message: 'Loading models',
              })}
              sx={{
                py: 3,
                display: 'flex',
                justifyContent: 'center',
                color: `var(--color-foreground-de-emp, ${Colors.ColorGray550})`,
              }}
            >
              <CircularProgress size={20} />
            </Box>
          )}
          {effectiveError && !effectiveLoading && (
            <Box
              role="alert"
              sx={{
                py: 2,
                px: 2,
                textAlign: 'center',
                color: `var(--color-error-text, ${Colors.ColorRed700})`,
                fontSize: 'min(13px, var(--apollo-host-font-m-size, 13px))',
              }}
            >
              {effectiveError.message}
            </Box>
          )}
          {!effectiveLoading && !effectiveError && filtered.length === 0 && (
            <Box
              role="status"
              aria-live="polite"
              sx={{
                py: 3,
                textAlign: 'center',
                color: `var(--color-foreground-de-emp, ${Colors.ColorGray550})`,
                fontSize: 'min(13px, var(--apollo-host-font-m-size, 13px))',
              }}
            >
              {query.trim()
                ? _({
                    id: 'modelPicker.empty.noMatch',
                    message: 'No models match "{query}".',
                    values: { query: query.trim() },
                  })
                : _({
                    id: 'modelPicker.empty.noModels',
                    message: 'No models available.',
                  })}
            </Box>
          )}
          {/*
          Offscreen result-count announcement. Updates whenever the
          filtered set changes so screen-reader users hear "5 models" /
          "1 model" / "no models" as they type, without us having to
          interrupt the rest of the popup. Visually hidden via the
          standard SR-only pattern (1×1 px, clipped, no margin).
        */}
          <Box
            aria-live="polite"
            aria-atomic="true"
            sx={{
              position: 'absolute',
              // String px values on purpose: numeric 1 means 100% in
              // MUI's system props, not 1px.
              width: '1px',
              height: '1px',
              margin: '-1px',
              padding: 0,
              overflow: 'hidden',
              clip: 'rect(0 0 0 0)',
              whiteSpace: 'nowrap',
              border: 0,
            }}
          >
            {!effectiveLoading && !effectiveError && filtered.length > 0
              ? filtered.length === 1
                ? _({
                    id: 'modelPicker.count.one',
                    message: '{n} model',
                    values: { n: filtered.length },
                  })
                : _({
                    id: 'modelPicker.count.many',
                    message: '{n} models',
                    values: { n: filtered.length },
                  })
              : ''}
          </Box>
          {!effectiveLoading && !effectiveError && filtered.length > 0 && (
            <>
              <List
                id={listboxId}
                options={filtered}
                activeIndex={activeIndex}
                setActiveIndex={setActiveIndex}
                selectedId={selected?.modelId ?? value ?? null}
                onSelect={choose}
                tagContext={tagContext}
                tagVariants={customTagVariants}
                groupCounts={groupCounts}
                collapsedGroups={collapsedGroups}
                onGroupToggle={toggleGroup}
                hideGroupHeaders={!showGroupHeaders || activeGroupBy === 'flat'}
                hideTagKinds={rowHideTagKinds}
                renderRowActions={renderRowActions}
                renderRowMeta={slots?.optionMeta}
              />
              {slots?.listFooter?.(slotCtx)}
            </>
          )}
        </PickerPopup>

        <Dialog
          open={pendingDelete !== null}
          onClose={() => setPendingDelete(null)}
          container={popupContainer}
          disablePortal={disablePortal}
          maxWidth="xs"
          // Destructive interrupt: announce as an alert dialog wired to its
          // own title and description. Visuals are deliberately left to the
          // host's MUI theme so the dialog matches the product's other
          // confirmation dialogs.
          role="alertdialog"
          aria-labelledby={`${id}-delete-title`}
          aria-describedby={`${id}-delete-description`}
          sx={{ zIndex: 1500 }}
          PaperProps={{ sx: { fontFamily: FontFamily.FontNormal } }}
        >
          <DialogTitle id={`${id}-delete-title`} sx={{ fontFamily: 'inherit' }}>
            {_(DELETE_CONFIRM.title)}
          </DialogTitle>
          <DialogContent>
            <DialogContentText id={`${id}-delete-description`} sx={{ fontFamily: 'inherit' }}>
              {_({
                ...DELETE_CONFIRM.message,
                values: {
                  name: pendingDelete ? (pendingDelete.displayName ?? pendingDelete.modelName) : '',
                },
              })}
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            {/* Focus lands on the safe action for a destructive confirm. */}
            <Button
              autoFocus
              color="secondary"
              disableElevation
              onClick={() => setPendingDelete(null)}
            >
              {_(DELETE_CONFIRM.cancel)}
            </Button>
            <Button
              color="error"
              variant="contained"
              disableElevation
              onClick={confirmPendingDelete}
            >
              {_(DELETE_CONFIRM.confirm)}
            </Button>
          </DialogActions>
        </Dialog>
        {communityApi && communityDialog && (
          <CommunityDialogFrame host={CommunityDialogHost}>
            <ByoModelDialog
              open
              onOpenChange={closeCommunityDialog}
              api={communityApi}
              editing={communityDialog.editing}
              onSaved={(model) => handleCommunitySaved(model, Boolean(communityDialog.editing))}
              labels={communityLabels}
            />
          </CommunityDialogFrame>
        )}
      </Box>
    );
  }
);

const CommunityDialogFrame: React.FC<{
  host?: React.ComponentType<{ children: React.ReactNode }>;
  children: React.ReactNode;
}> = ({ host: Host, children }) => (Host ? <Host>{children}</Host> : <>{children}</>);

ModelPicker.displayName = 'ModelPicker';

// ---------------------------------------------------------------------------
// Group-by segmented control (Category ⇆ Provider).
//
// Implemented as a pill segmented control on the toolbar — matches the
// design handoff's "Group by" pill, not the earlier icon-button approach.
// `subscription` maps to "Category" so end users see the friendlier word.
// ---------------------------------------------------------------------------

interface GroupBySegmentedProps {
  value: GroupStrategy;
  onChange: (next: GroupStrategy) => void;
}

const GroupBySegmented: React.FC<GroupBySegmentedProps> = ({ value, onChange }) => {
  const { _ } = useSafeLingui();
  const groupByOptions: Array<{ key: GroupStrategy; label: string }> = [
    {
      key: 'subscription',
      label: _({ id: 'modelPicker.groupBy.category', message: 'Category' }),
    },
    {
      key: 'vendor',
      label: _({ id: 'modelPicker.groupBy.provider', message: 'Provider' }),
    },
  ];
  return (
    <Box
      role="group"
      aria-label={_({
        id: 'modelPicker.groupBy.ariaLabel',
        message: 'Group models by',
      })}
      sx={{
        display: 'inline-flex',
        // Pill track sits on a soft gray fill; selected segment lifts
        // out with a white pill + shadow per the handoff.
        backgroundColor: `var(--color-background-secondary, ${Colors.ColorGray150})`,
        borderRadius: '8px',
        p: '3px',
        gap: '3px',
      }}
    >
      {groupByOptions.map((opt) => {
        const active = opt.key === value;
        return (
          <ButtonBase
            key={opt.key}
            onClick={() => onChange(opt.key)}
            aria-pressed={active}
            sx={{
              fontSize: 'min(12.5px, var(--apollo-host-font-m-size, 12.5px))',
              fontWeight: 600,
              lineHeight: 1.2,
              px: controlPaddingX('10px'),
              py: trimmed('5px'),
              borderRadius: '6px',
              color: active
                ? `var(--color-primary, ${Colors.ColorBlue500})`
                : `var(--color-foreground-de-emp, ${Colors.ColorGray550})`,
              backgroundColor: active
                ? `var(--color-background-raised, ${Colors.ColorWhite})`
                : 'transparent',
              boxShadow: active ? '0 1px 2px rgba(16, 24, 40, 0.14)' : 'none',
              transition: 'background-color 120ms, color 120ms, box-shadow 120ms',
              '&:hover': {
                backgroundColor: active
                  ? `var(--color-background-raised, ${Colors.ColorWhite})`
                  : `var(--color-background-hover, rgba(82, 96, 105, 0.078))`,
              },
            }}
          >
            {opt.label}
          </ButtonBase>
        );
      })}
    </Box>
  );
};

// ---------------------------------------------------------------------------
// Default "Use custom model" footer CTA.
//
// Visible when `canManageByo` is true and no `popupFooter` slot is
// supplied. Full-width tappable band with a small primary tile + title
// + subtitle — matches the design handoff exactly.
// ---------------------------------------------------------------------------

interface UseCustomModelFooterProps {
  onActivate: () => void;
  /**
   * Render the CTA as a static (non-tappable) hint when neither
   * `onUseCustomModel` nor a `requestContext` (for the default
   * LLM-configurations navigation) is wired. The CTA still shows so
   * the BYO affordance is visible — it just doesn't crash on click and
   * surfaces a tooltip explaining why.
   */
  disabled?: boolean;
}

const UseCustomModelFooter: React.FC<UseCustomModelFooterProps> = ({ onActivate, disabled }) => {
  const { _ } = useSafeLingui();
  return (
    <ButtonBase
      onClick={disabled ? undefined : onActivate}
      disabled={disabled}
      title={
        disabled
          ? _({
              id: 'modelPicker.useCustomModel.disabledHint',
              message:
                'Pass onUseCustomModel or a requestContext to the picker to wire this action.',
            })
          : undefined
      }
      sx={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        gap: 1.25,
        px: rowPaddingX('16px'),
        py: rowPaddingY('12px'),
        textAlign: 'left',
        color: `var(--color-primary, ${Colors.ColorBlue500})`,
        transition: 'background-color 120ms',
        '&:hover': {
          backgroundColor: disabled
            ? 'transparent'
            : `var(--color-primary-lighter, rgba(0, 103, 223, 0.06))`,
        },
        '&:focus-visible': {
          outline: 'none',
          boxShadow: `inset 0 0 0 2px var(--color-primary-focused, rgba(0, 103, 223, 0.2))`,
        },
        '&.Mui-disabled': {
          opacity: 0.55,
        },
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          width: 30,
          height: 30,
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: `var(--color-primary-lighter, rgba(0, 103, 223, 0.10))`,
          color: `var(--color-primary, ${Colors.ColorBlue500})`,
        }}
      >
        <AddIcon sx={{ fontSize: iconSize('18px') }} />
      </Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Box
          component="span"
          sx={{
            fontSize: 'min(13.5px, var(--apollo-host-font-m-size, 13.5px))',
            fontWeight: 600,
            lineHeight: 1.3,
          }}
        >
          {_({
            id: 'modelPicker.useCustomModel.title',
            message: 'Use custom model',
          })}
        </Box>
        <Box
          component="span"
          sx={{
            fontSize: fontVars.FontSSize,
            color: `var(--color-foreground-de-emp, ${Colors.ColorGray550})`,
            fontWeight: 400,
            lineHeight: 1.3,
          }}
        >
          {_({
            id: 'modelPicker.useCustomModel.subtitle',
            message: 'Bring a model from your own connection',
          })}
        </Box>
      </Box>
    </ButtonBase>
  );
};
