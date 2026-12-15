# ModelPicker

Apollo's shared LLM model picker, built on the UiPath LLM Gateway Discovery API. Ships in `@uipath/apollo-react` under the Material component set (`@uipath/apollo-react/material/components`).

It renders a labeled trigger that opens a popup with a built-in folder switcher, a search field, a Category ⇆ Provider grouping pill, grouped sections — Custom Models (BYO) always first — and a "Use custom model" footer for users who can manage BYO.

The picker owns its data: given a `requestContext` it fetches the Discovery catalog, the folder list, BYO connection names, and the org-admin check itself. Your code owns only the `value`. (Every fetch can be overridden by the matching prop — `models`, `folders`, `canManageByo` — for hosts with their own data layer.)

---

## Quick start

```tsx
import { ModelPicker } from '@uipath/apollo-react/material/components';

const requestContext = React.useMemo(() => ({
  token: () => getAccessToken(),    // getter → never goes stale
  baseUrl,                          // 'https://cloud.uipath.com/acme'
  tenantName,
  tenantId,                         // tenant GUID (admin-page deep links)
  userId,                           // token's `sub` claim (Discovery user scoping)
  requestingProduct: 'agents',
  requestingFeature: 'design-eval-deploy',
}), [baseUrl, tenantName, tenantId, userId]);

const [value, setValue] = React.useState<string | null>(null);

<ModelPicker
  value={value}
  onChange={(model) => setValue(model.modelId)}
  requestContext={requestContext}
  enableFolders
/>
```

That's the whole integration: the picker fetches Discovery (`{baseUrl}/{tenantName}/llmgateway_/api/discovery`), refetches when the user switches folders, resolves BYO connection names, gates the BYO affordances on the org-admin check, and renders its own loading/error states. The rest of this document covers the per-product customization surface.

---

## Per-product customization

The picker is one shared visual + behavioral contract. Everything below is a prop on `<ModelPicker>` — no forks, no wrappers, no design-system PRs.

### 1. Filter the visible catalog

When your product should only show a subset of what Discovery returns (specific modalities, operation codes, current-user permissions, region constraints), pass a `filter`:

```tsx
<ModelPicker
  models={models}
  filter={(m) =>
    m.byomDetails?.availableOperationCodes?.includes('agents-design-eval-deploy') ??
    m.modelSubscriptionType === 'UiPathOwned'
  }
  value={value}
  onChange={(m) => setValue(m.modelId)}
/>
```

**Notes:**

- `filter` runs **before** grouping and search. Empty groups disappear cleanly.
- A `value` whose id is filtered out still resolves — the trigger renders normally, no spurious "unknown model" error.
- Pass a **stable function reference** if `models` is large; the hook re-derives groups whenever `filter` changes identity.

**Modality is a product decision.** The picker renders whatever Discovery serves — it does not assume text generation. Products that only offer chat models opt in with the exported helper, which drops embeddings (by `apiFlavor`) and realtime (by `modelType`):

```tsx
import { isTextGenerationModel } from '@uipath/apollo-react/material/components';

<ModelPicker filter={isTextGenerationModel} … />
```

An indexing or context-grounding surface picks embeddings from the same catalog, so excluding them centrally would break it. The one thing the picker *does* drop unconditionally is `isBlockedByPolicy` — that's an org-wide governance verdict, not a product preference.

### 2. Friendly names

Display names travel on the Discovery DTO, like Recommended. Product teams author them centrally in their Model Hub configuration; the gateway merges them into the response as `displayName`, so every row shows the human label ("Claude Sonnet 4.6") over a monospace technical id, and the trigger matches — with no wiring:

```tsx
// The picker renders `model.displayName` when the DTO carries it.
<ModelPicker models={models} value={value} onChange={(m) => setValue(m.modelId)} />
```

**Products cannot rename models.** There is deliberately no name prop: the same model reads identically in every product surface, and a wrong or missing name is fixed once, centrally, not patched per product. Models without an authored name fall back to the raw `modelName`. Search matches display names as well as technical ids.

**BYO connection names.** BYO rows render a disambiguating caption from `byoConnectionLabel`. When the DTO doesn't carry one (Discovery serves only `byomDetails.integrationServiceConnectionId`), the picker resolves the connection's display name itself via `GET {baseUrl}/{tenantName}/connections_/api/v1/Connections/{id}` — one request per distinct connection, cached for the component's lifetime; a host-supplied `byoConnectionLabel` always wins and suppresses the lookup. If the user cannot read a connection, its row simply renders without a caption.

### 3. Badges from the Apollo pool

The picker derives lifecycle chips automatically (Recommended, Preview, Deprecating, Substituted, Custom, Out-of-region). For product badges beyond those, Apollo owns a shared **badge pool** (`MODEL_BADGES` in `badges.ts`): each pool entry defines the badge's label, tooltip, color variant, and localization once, so the same badge reads identically in every product. Products stamp pool badges per model with `badgesFor`:

```tsx
<ModelPicker
  models={models}
  badgesFor={(m) => (isExpensive(m) ? ['cost-premium'] : ['cost-basic'])}
  value={value}
  onChange={(m) => setValue(m.modelId)}
/>
```

The pool currently ships the cost tiers (`cost-basic`, `cost-standard`, `cost-premium`) and `uipath-model` ("By UiPath", see §5). **Adding a badge to the pool is a design-system PR**: one entry in `badges.ts` plus its `msg()` label in `i18n.ts` — not a per-product invention. That keeps naming, colors, and translations consistent everywhere.

**Defining a new pool badge** (using a hypothetical "Early access" badge as the example):

1. **Declare the label in `i18n.ts`** — add `msg()` descriptors to `BADGE_LABELS`, keyed under the `modelPicker.badge.*` id namespace:

   ```ts
   export const BADGE_LABELS = {
     // …existing cost-tier labels…
     earlyAccess: msg({
       id: 'modelPicker.badge.earlyAccess.label',
       message: 'Early access',
     }),
     earlyAccessTooltip: msg({
       id: 'modelPicker.badge.earlyAccess.tooltip',
       message: 'Available before general rollout',
     }),
   } as const;
   ```

2. **Register the kind in `badges.ts`** — extend the `ModelBadgeKind` union and add the matching `MODEL_BADGES` entry:

   ```ts
   export type ModelBadgeKind =
     | 'cost-basic'
     | 'cost-standard'
     | 'cost-premium'
     | 'early-access';

   export const MODEL_BADGES: Record<ModelBadgeKind, ModelBadgeDefinition> = {
     // …existing cost tiers…
     'early-access': {
       label: BADGE_LABELS.earlyAccess,
       tooltip: BADGE_LABELS.earlyAccessTooltip, // tooltip is optional
       variant: 'info-mini',
     },
   };
   ```

3. **Extract translations** — run `pnpm i18n:extract` from `packages/apollo-react` so the new keys land in `locales/en.json`; the Localization sync adds the translations (catalogs compile automatically before `build` and `test`).

That's the whole surface: because `ModelBadgeKind` is a union, every product's `badgesFor` callback can return `'early-access'` immediately, and TypeScript flags typos at compile time.

**Picking a `variant`:** default to neutral gray `mini` unless the semantic color genuinely applies (`info-mini`, `success-mini`, `warning-mini`, `error-mini`). The cost tiers deliberately stay neutral — warning/error coloring would read as "this model is risky", which a price tier is not.

Pool badges render after the built-in chips so the picker's canonical signals (Recommended / Preview / lifecycle) always read first.

**Escape hatch:** `customTagsFor` still accepts free-form `ModelTag`s (appended after pool badges) for experiments and one-offs pending a pool addition; color new kinds via `customTagVariants` (`mini`, `info-mini`, `success-mini`, `warning-mini`, `error-mini`; unknown kinds fall back to neutral gray `mini`). Anything worth shipping should graduate into the pool.

### 4. Recommended and Preview

Recommended and Preview travel on the Discovery DTO. Product teams author their Recommended list in their product's Model Hub configuration; the gateway merges it into the Discovery response, so every model arrives with `isRecommended` and `isPreview` set. The picker builds the corresponding groups and chips from those fields:

```tsx
// The Recommended group + chip come from `model.isRecommended`,
// Preview from `model.isPreview` — no wiring needed.
<ModelPicker models={models} value={value} onChange={(m) => setValue(m.modelId)} />
```

To promote or retire a model, edit your product's Model Hub configuration — no frontend change needed.

Resolution order: `recommendedModelIds` prop (test/storybook override) → DTO `isRecommended` → a local heuristic (`UiPathOwned && !preview && !deprecating`) for backends that don't send the field yet.

### 5. Cost badges

Cost badges are **on by default**: whenever the Discovery DTO carries cost data, each row gets its tier from the Apollo pool (`cost-basic` / `cost-standard` / `cost-premium`) via `defaultCostTier`, which bins `modelDetails.costDetails.flatCosts.inputTokenCost` (cents per million input tokens, the gateway's unit; the first tier is used for tiered pricing) at `$1`/M and `$5`/M. No wiring needed.

A host-supplied `badgesFor` takes over entirely — return your own pool kinds to reclassify, or `[]` to suppress badges:

```tsx
<ModelPicker badgesFor={(m) => (isExpensive(m) ? ['cost-premium'] : [])} … />
```

The **By UiPath** badge (`uipath-model`) is on by default too: `isUiPathModel` marks models UiPath builds itself (Discovery vendor `UiPathMls`, never BYO rows), and the Provider view labels that vendor "UiPath". A host that supplies its own `badgesFor` keeps the badge by returning it:

```tsx
import { isUiPathModel } from '@uipath/apollo-react/material/components';

<ModelPicker badgesFor={(m) => [...(isUiPathModel(m) ? ['uipath-model'] as const : []), ...myCostBadges(m)]} … />
```

### 6. BYO management

BYO management affordances — the edit row action and the "Use custom model" footer — appear only for **organization administrators**, the same gate the Automation Cloud portal puts on the AI Trust Layer admin pages these affordances navigate to. Pass a `requestContext` and the picker runs the check:

```tsx
const requestContext = React.useMemo(() => ({
  token,
  baseUrl,                          // origin + org prefix, e.g. 'https://cloud.uipath.com/acme'
  tenantName,                       // path segment for platform routes
  tenantId,                         // tenant GUID (admin-page deep links)
  requestingProduct: 'agents',      // pre-populates the add-configuration form
  requestingFeature: 'design-eval-deploy',
}), [token, baseUrl, tenantName, tenantId]);

<ModelPicker models={models} requestContext={requestContext} />
```

Under the hood: `GET {baseUrl}/portal_/api/organization/UserOrganizationInfo` — org admin means `accountRoleType` is `ACCOUNT_ADMIN` or `ACCOUNT_OWNER` (the portal's own `isOrgAdminSelector` rule). The check **fails closed**: affordances stay hidden while loading, on error, and while re-checking after the context changes. It is a client-side affordance gate only; the configurations pages and APIs enforce authorization server-side.

**Default navigation.** With a `requestContext` in place the affordances work with zero extra wiring — both lead to the AI Trust Layer LLM-configurations surface (`{baseUrl}/portal_/admin/ai-trust-layer/llm-configurations`):

- The **"Use custom model" footer** opens the *add configuration* form, deep-linked to `/{tenantId}/{folderId}/add` and pre-populated via `?product=&feature=` from `requestingProduct`/`requestingFeature`. The folder id is the switcher's current selection, or — when none is selected ("All folders") — the first available folder, matching the configurations page's own default. Only when no folders exist does it fall back to the configurations list.
- The **edit row action** (BYO rows only) opens the configuration's *edit* form when the model carries `byomDetails.byoConfigurationId` (served by Discovery on UiPath/Arima#2659); when absent it lands on the configurations list scoped to the tenant + folder.
- The **delete row action** (BYO rows only) is owned by the picker in self-fetch mode. It renders a delete icon next to edit on BYO rows that carry a `byoConfigurationId`, confirms first (a built-in dialog naming the configuration), then issues the platform call itself:

  ```
  DELETE {gateway}/api/byo/product/llm-configurations/{byoConfigurationId}
  ```

  It reuses the credentials and org/tenant path it already holds for Discovery, refetches the catalog, and reports failures in its own error surface (the gateway's message, verbatim). Products do **not** implement this request.

  Pass `onModelDeleted` to react afterwards. Its one real job is reconciling state the picker cannot see — above all, choosing a replacement when the deleted model was the current selection. The picker deliberately does not choose one for you:

  ```tsx
  <ModelPicker
    requestContext={ctx}
    value={selected}
    onChange={setSelected}
    onModelDeleted={(model) => {
      if (model.modelName === selected) setSelected(nextDefault());
    }}
  />
  ```

  `onDeleteModel` remains as an opt-out for hosts that must route the call elsewhere — the picker then confirms, calls it, and refetches, but issues no request of its own. With a host-owned `models` list there is no request context to delete with, so `onDeleteModel` is the only way to surface a delete action at all.

These navigations always open the AI Trust Layer pages in a new browser tab - the picker is embedded in a product surface, and navigating it away would unload the user's in-progress work. `onUseCustomModel` overrides the footer's default navigation (e.g. an in-app wizard), and `slots.optionActions` overrides the row actions. Products with their own authorization model can pass `canManageByo` (`true`/`false`); when set, no admin check request is made.

### 6a. Community: add and edit models inline

Set `isCommunity` and the "Use custom model" footer opens the **"Use your own model" dialog** instead of the AI Trust Layer page. As in AI Trust Layer, the user first picks the UiPath model it replaces or adds a custom alias, then a provider that can serve it, reuses a saved Integration Service connection or creates one there from the provider's credentials, picks one of the models the connection lists, and clicks **Test and add**. The API type is the first one AI Trust Layer would offer. The dialog offers what AI Trust Layer's own form offers and saves what that form saves, custom connectors aside. A BYO row's edit action opens the same dialog on that model: the steps start from the saved model, and **Test and save** saves the changes. A saved connection can be edited in place from either mode (**Edit connection**). Everything runs through `requestContext`:

- **Connection.** Each provider's form (auth types, fields, defaults, dropdown values) is declared in `COMMUNITY_BYO_PROVIDERS`, keyed by the connector's config keys. It is not read from IS: IS's form schema is what its own page understands, differs by connector and has no contract, so a connector change would break the form silently. A new provider, or a field IS adds, is a change here. Amazon Bedrock offers access keys only, and its connection is always for the Bedrock runtime (`default.service.name: bedrock-runtime`); an assumed role, or the UiPath-managed cross-account role that needs onboarding by support, is left to AI Trust Layer. A saved connection with an authentication type the dialog does not offer can still be picked, but **Edit connection** refuses it rather than show it as another type and switch it on Connect. A saved AWS connection set up for another service (Integration Service defaults to `ec2`) is checked when picked (`checkConnection`): the dialog says what switching it to the Bedrock runtime may break and lists its models only once the user agrees and switches it (`applyConnectionChange`, which sends its current settings back with only `default.service.name` changed), or the user creates a separate connection; **Edit connection** refuses it. A connection is kept only in a folder AI Trust Layer offers: never a personal workspace or a solution debug folder, and saved connections in one are not offered. **Connect** opens a provisioning session (`POST connections_/api/v1/Connections`), submits the credentials (`POST elements_/v1/elements/normalized-instances/authenticate`, which answers with the vendor's own error), waits for the session, and renames the connection.
- **Editing a connection** takes the same steps through the connection's own session (`POST connections_/api/v1/Connections/{id}/auth`). That session's form carries the connection's current settings, which fill the form, and its element instance, which the credentials are submitted to with `PUT …/authenticate` and `instanceID`. A secret left blank keeps its current value: IS returns it masked and keeps a masked value.
- **Providers.** OpenAI, Azure OpenAI, Amazon Bedrock (through the Amazon Web Services connector, `uipath-amazon-webservices`, as AI Trust Layer reaches it), Anthropic, Google Vertex and OpenAI V1 Compliant.
- **Model.** `POST {gateway}/api/byom/available-models`. Models that are not chat models (embeddings, audio, image) are listed as not supported. A provider that lists nothing gets a free-text field.
- **Model alias** (the first step). The feature's rules come from `GET {gateway}/api/byom/products`. One list, as in AI Trust Layer: the UiPath models the feature lets the model replace, which it then answers for under that model's name, and, for a feature that takes models of the user's own (`AnyModelWithOwnAdditions`), **Add custom alias**, which may not be a UiPath model name or one already in the list. The providers offered next are those with an API type that can serve the choice; choosing a model the picked provider cannot serve drops the provider. A UiPath model the feature already has a replacement for (`GET {gateway}/api/byo/product/llm-configurations`) is not offered again, models being retired come last, marked "Deprecated", with their retirement date under the field once picked. A feature whose models are configured together (`AllModels`) is refused: only AI Trust Layer configures it.
- **API type.** As AI Trust Layer lists them: the probes the gateway tests with (the UiPath model's own, else the feature's), narrowed for a replacement to what that model supports (`GET {gateway}/api/byom/vendors/llms/api-flavors`, plus Chat Completions), then to what the provider's connector carries, Chat Completions last. Chat Completions for a model no OpenAI connector serves would need a custom AI gateway connector and is not offered; without own additions, a replacement is served only by its own vendor's connectors (`GET {gateway}/api/byom/vendors/llms`). The dialog does not ask: it takes the first, as AI Trust Layer does, and an edited model keeps its own while it is still offered.
- **Test and add.** `POST {gateway}/api/byo/product/llm-configurations/validate`, retried for up to 90 s while a connection created in the dialog is not yet visible to the gateway, then `POST {gateway}/api/byo/product/llm-configurations` in the connection's folder, under the operation group `{requestingProduct}-{requestingFeature}`. The test sends `X-UiPath-LlmGateway-ByoConfigMode` as AI Trust Layer does: `replace` for a UiPath model name, `add` otherwise. The entry is saved as AI Trust Layer saves it: `configurationType: SelfServe`, the chosen `apiFlavor`, and `defaultModel` equal to its name.
- **Test and save** runs the same test, then reads the configuration (`GET {gateway}/api/byo/product/llm-configurations/{id}`), replaces the edited model's entry and writes it back with `PUT`. The configuration's other models are kept as they are. An entry saved under a UiPath model name opens as a replacement of that model, with its saved API type; one that keeps its name keeps its `defaultModel`, and every edited entry is saved as `SelfServe`.

The dialog closes as soon as the model is saved. The picker then hands `notify` a translated confirmation ("my-gpt added to your models", or "Changes to my-gpt saved" after an edit) for the host to show with its own toasts, switches to the saved model's folder if another one is shown, refetches (self-fetch mode) or calls `onCustomModelSaved` so a host that owns `models` can refetch, and selects the saved model as soon as it appears, unless the user has picked another model meanwhile. The footer and the edit action keep the org-admin gate of §6, and an explicit `onUseCustomModel` still wins for the footer. A row without a `byoConfigurationId` has no edit action in Community mode.

The dialog itself is `ByoModelDialog` from `@uipath/apollo-wind`, which takes the calls as an `api` prop; `createCommunityByoApi(requestContext, options)` builds them. Hosts that render the picker in a shadow root pass `communityDialogHost`, a component that gives the dialog its styles and portal container there (it is mounted only while the dialog is open).

```tsx
<ModelPicker
  models={models}
  requestContext={requestContext}
  isCommunity={isCommunityOrTrialPlan && flags.EnableByoModelInlineDialog}
  onCustomModelSaved={() => refetch()}
  notify={(message, status) => showToast(message, status)}
  communityDialogHost={ModalHost}
  value={value}
  onChange={setValue}
/>
```

### 7. Folder scoping

Set `enableFolders` and the picker fetches the current user's Orchestrator folders (via the same `requestContext`), renders the toolbar switcher, owns the selection, and refetches Discovery scoped to the picked folder (`X-UiPath-FolderKey`). Your product only decides whether folder scoping applies to its surface:

```tsx
<ModelPicker requestContext={requestContext} enableFolders />
```

Pass `folder` + `onFolderChange` to control the selection instead (e.g. when the host owns the catalog via `models` and refetches itself).

Under the hood: `GET {baseUrl}/{tenantName}/orchestrator_/api/FoldersNavigation/GetFoldersForCurrentUser` (the same call the Automation Cloud portal makes). Folder ids are Orchestrator folder **Keys** (GUIDs). Personal-workspace folders (`FolderType === 'Personal'`) are always excluded — a personal workspace is not a meaningful scope for shared model configurations; a host that really needs one can supply it via the `folders` prop.

The picker prepends an "All folders" sentinel automatically; picking it selects `null` — Discovery is refetched without a `folderKey`, returning the union of all folders the user can see.

For tests and Storybook, the `folders` prop overrides the internal fetch with a static list.

### 8. View toggle (Category ⇆ Provider)

Both views are built-in. Users switch via a pill segmented control on the toolbar. To control the initial view or hide the toggle entirely:

```tsx
<ModelPicker
  groupBy="vendor"               // initial view: by Provider
  allowGroupingChange={false}    // hide the Category|Provider pill
/>
```

In **Category** view, the section order is: Custom Models (BYO) → Recommended → Preview → More models → Deprecating soon → Other.

In **Provider** view, Custom Models (BYO) comes first, followed by one section per vendor (Anthropic, OpenAI, Google Vertex, AWS Bedrock, …). Within each vendor section, models are ordered by lifecycle: Recommended → Preview → the rest → Deprecating last.

In both views the BYO section is the only collapsible one — it starts expanded, and the header chevron folds it.

### 9. Escape hatches (slots)

Slots are the "I need to do something the picker doesn't natively support" surface. Most products won't need them; reach for a slot only when no prop fits:

```tsx
<ModelPicker
  models={models}
  slots={{
    // Replace the default "Use custom model" footer.
    popupFooter: ({ close }) => (
      <MyCustomFooter onClick={() => { close(); openMyWizard(); }} />
    ),
    // Per-row right-aligned actions (overrides the default edit action).
    optionActions: (m) => (m.byoConnectionLabel ? <MyActions model={m} /> : null),
    // Per-row meta column (between chips and actions).
    optionMeta: (m) => <ContextWindowBar tokens={m.modelDetails?.contextWindowTokens} />,
    // Custom content inside the trigger, next to the model name.
    triggerExtra: (m) => m && <EffortChip />,
    // Banner above the toolbar (e.g. a tenant-level notice).
    popupHeader: () => <TenantUpgradeBanner />,
    // Inline content to the left of the search field (overrides built-in folder switcher).
    searchLeading: () => <MyCustomFolderPicker />,
    // Content directly below the option list, above any popupFooter.
    listFooter: ({ close }) => <ShowAllModelsToggle />,
  }}
/>
```

**Rule of thumb:** if you find yourself reaching for a slot for something everyone wants, propose a new prop instead.

---

## API reference

### `<ModelPicker>` props

| Prop                  | Type                                                  | Description                                                                                                          |
| --------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `models`              | `DiscoveryModel[]`                                    | The catalog. Required.                                                                                               |
| `value`               | `string \| null`                                      | Selected `modelId`.                                                                                                  |
| `onChange`            | `(model: DiscoveryModel) => void`                     | Selection callback. Receives the full DTO.                                                                           |
| `label`               | `string`                                              | Label above the trigger. Defaults to a localized "Model".                                                            |
| `required`            | `boolean`                                             | Marks the field as required (`aria-required` + visual `*`).                                                          |
| `placeholder`         | `string`                                              | Placeholder when nothing's selected. Defaults to a localized "Select a model".                                       |
| `disabled`            | `boolean`                                             | Disables the trigger.                                                                                                |
| `invalid`             | `boolean`                                             | Renders the trigger border in error red (`aria-invalid`).                                                            |
| `errorText`           | `string`                                              | Error message rendered under the trigger (`role="alert"`, linked via `aria-describedby`).                            |
| `loading`             | `boolean`                                             | Shows a spinner in the popup.                                                                                        |
| `error`               | `Error \| null`                                       | Renders the error message in the popup body.                                                                         |
| `variant`             | `'searchable' \| 'virtualized'`                       | Default `'searchable'`; auto-switches to the virtualized renderer above 120 visible options. Pass `'virtualized'` to force it. |
| `groupBy`             | `'subscription' \| 'vendor' \| 'flat'`                 | Initial view. Default `'subscription'`.                                                                              |
| `allowGroupingChange` | `boolean`                                             | Show the Category ⇆ Provider toggle. Default `true`.                                                                  |
| `homeRegion`          | `string`                                              | User's home region — a geography code (`'EU'`) or the raw OMS organization region (`'UnitedStates'`, `'Japan'`, …); the picker owns the OMS→geography mapping. Triggers the Out-of-region chip when a model's `routingDetails.geography` differs. |
| `recommendedModelIds` | `readonly string[]`                                   | Test/storybook override for the Recommended set. Production reads `model.isRecommended` from the Discovery DTO.      |
| `previewModelIds`     | `readonly string[]`                                   | Same, for Preview (production: DTO `isPreview`).                                                                     |
| `filter`              | `(m) => boolean`                                      | Per-product filter applied before grouping and search.                                                               |
| `badgesFor`           | `(m) => readonly ModelBadgeKind[]`                    | Stamp badges from the Apollo badge pool (see §3; cost badges in §5).                                                 |
| `customTagsFor`       | `(m) => readonly ModelTag[]`                          | Escape hatch: free-form chips for one-offs pending a pool addition. Prefer `badgesFor`.                              |
| `customTagVariants`   | `Record<string, string>`                              | Apollo MUI chip variant lookup for new tag kinds.                                                                    |
| `requestContext`      | `PlatformRequestContext`                              | Auth/routing for the picker's built-in platform calls (org-admin check + folder fetch) and the default add/edit navigation. Pass a memoized object. |
| `canManageByo`        | `boolean`                                             | Explicit override for BYO management. When unset and `requestContext` is provided, the picker checks whether the user is an organization admin. |
| `onUseCustomModel`    | `() => void`                                          | Overrides the footer CTA's default navigation to the LLM-configurations add page. Picker closes itself first.        |
| `isCommunity`         | `boolean`                                             | The footer and the BYO rows' edit action open the inline "Use your own model" dialog (§6a) instead of the AI Trust Layer pages. Default `false`. |
| `onCustomModelSaved`  | `(model: ByoSavedModel) => void \| Promise<void>`    | Called after the dialog added or edited a model; refetch a host-owned `models` list here and return a promise that settles once `models` is refreshed. The picker then selects the model from that list; settling earlier can select the entry an edit replaced. |
| `notify`              | `(message: string, status: ModelPickerNoticeStatus) => void` | Shows the picker's messages with the host's own toasts; today the confirmation after the dialog saved a model. Without it, nothing is shown. |
| `communityDialogHost` | `ComponentType<{ children: ReactNode }>`             | Wraps the dialog while it is open, e.g. a shadow-root modal host that supplies its styles and portal container.      |
| `enableFolders`       | `boolean`                                             | Turn on folder scoping — the picker fetches the user's Orchestrator folders via `requestContext`. Default `false`.   |
| `folders`             | `readonly { id; label }[]`                            | Test/storybook override for the folder list (skips the internal fetch).                                              |
| `folder`              | `string \| null`                                      | Selected folder id (Orchestrator folder Key), or `null` for "All folders".                                           |
| `onFolderChange`      | `(next: string \| null) => void`                      | Folder change callback. Re-fetch your catalog with the new `folderKey`.                                              |
| `allFoldersLabel`     | `string`                                              | Override the "All folders" sentinel label.                                                                           |
| `showGroupHeaders`    | `boolean`                                             | Default `true`. Set `false` for a flat list (grouping is still applied to ordering).                                 |
| `slots`               | `ModelPickerSlots`                                    | Escape hatches. See above.                                                                                           |

---

## Data flow

With only a `requestContext`, the picker fetches Discovery itself over the platform route (`{baseUrl}/{tenantName}/llmgateway_/api/discovery`, headers `X-UiPath-LlmGateway-RequestingProduct`/`-RequestingFeature`/`-UserId`, plus `X-UiPath-FolderKey` when a folder is selected) — exposed as `usePlatformDiscoveryModels` for hosts that want the same fetch outside the picker.

Pass `models` to take over: the built-in fetch turns off and the picker renders exactly what you give it (SWR, React Query, Redux, or `useDiscoveryModels` — the direct-gateway flavor with internal account/tenant headers).

---

## Accessibility

The picker implements the WAI-ARIA listbox pattern with keyboard input:

- **Trigger** is `aria-haspopup="listbox"`, with `aria-controls` pointing at the popup, `aria-expanded`, `aria-invalid`, `aria-required`, and `aria-describedby` linking to the error message.
- **Chips** never squeeze the model name, in the field or in a row: the ones with no room collapse into a `+N` count, warnings kept first, and hovering the count names the chips it stands for. The count is `aria-hidden`; the collapsed chips are still announced.
- **Search input** is `aria-autocomplete="list"`, `aria-controls={listboxId}`, with `aria-activedescendant` updating to the highlighted option as the user navigates with `↑`/`↓` — DOM focus stays on the search.
- **Listbox** has an `aria-label` ("Models" by default, localized).
- **Each option** has a stable id (`{listboxId}-opt-{modelId}`), `role="option"`, and `aria-selected`.
- **Loading / error / empty / result-count** announce via `role="status"` + `aria-live="polite"` and `role="alert"` for errors.
- **Required asterisk** is `aria-hidden` (the input carries `aria-required`).

Keyboard:

- `↑` / `↓` — move the active row
- `Enter` — select the active row, close
- `Escape` — close, return focus to the trigger
- `Tab` — moves between trigger, search, and toolbar controls

---

## Theming and dark mode

The picker reads every color through Apollo's CSS custom properties (`--color-*`) with `Colors.*` constants from `@uipath/apollo-core` as fallbacks. It works **without** an Apollo MUI ThemeProvider — required for portal-shell web component hosts.

To swap themes, toggle the `--color-*` variable set at the document root (or any ancestor of the picker). Apollo's standard light/dark themes already provide all the variables the picker reads.

---

## Internationalization

Every user-visible string is keyed under the `modelPicker.*` namespace:

- Runtime strings resolve through `useSafeLingui()` — the host's `I18nProvider` (or `ApI18nProvider`) supplies translations when mounted, and every descriptor falls back to its English `message` otherwise. The picker never throws in providerless hosts.
- Data-driven labels (group names, tag labels) are defined once in `i18n.ts` as `msg()` descriptors and resolved via `i18n._(descriptor)` at render time.

The component has its own catalog entry in `packages/apollo-react/lingui.config.ts` (`ap-model-picker/locales/{locale}`). Extract keys with `pnpm i18n:extract` from `packages/apollo-react`; catalogs compile automatically before `build` and `test`.

### Loading the catalogs in a host

The picker's translations live in its own catalogs, so a host that already runs Lingui has to merge them into its instance. Use the exported loader:

```ts
import { loadModelPickerMessages } from '@uipath/apollo-react/material/components';

const pickerMessages = await loadModelPickerMessages(locale);
// Host keys last: an app key always wins a collision.
i18n.loadAndActivate({ locale, messages: { ...pickerMessages, ...appMessages } });
```

That is the whole integration. Notes:

- **Do not hand-roll the per-locale imports.** A template-literal dynamic import (`` import(`.../locales/${locale}`) ``) cannot be resolved by a consumer's bundler through the package `exports` map, so it fails at build or serves nothing at runtime — and the symptom is raw `modelPicker.*` keys on screen, which reads like a translation bug rather than a bundling one. The loader keeps the literal import map on this side.
- **Locale matching is forgiving**, because hosts source locales from very different places (PortalShell, `navigator.language`, a preferences API). Tags match case-insensitively across both separators (`pt_BR`, `pt-br`), and an unshipped regional variant falls back to its base language (`fr-CA` → `fr`). `MODEL_PICKER_LOCALES` lists what ships; `resolveModelPickerLocale` exposes the matching if a host needs to pre-check.
- **It never rejects.** An unknown locale or a failed chunk falls back to English, then to `{}` — a host's i18n bootstrap is the wrong place to throw. Missing messages degrade to the picker's English source strings via `useSafeLingui`.
- **A host with no Lingui at all needs none of this**: the picker renders its English source strings unaided.

> **Duplicate Lingui breaks translations.** `@lingui/react` is currently a regular *dependency* of `apollo-react`, not a peer. If your app resolves a copy outside apollo's range, you get two `@lingui/react` instances — two React contexts — and the picker cannot see your `I18nProvider`, so it renders raw keys no matter how correctly you load the catalogs. Until that is a peer dependency, hosts should dedupe it (e.g. a pnpm `overrides` entry pinning one version). The same applies to `@emotion/styled`, where a second copy forks `@mui/material` into two peer-variants and your ThemeProvider stops reaching the picker.

---

## Performance

- The picker uses `useMemo` for the catalog → annotated → filtered chain so re-renders without a `models` change skip the work.
- Option rows are memoized (`React.memo` + stable handlers): moving the keyboard highlight or hovering re-renders only the two rows whose `active` flag changed, not the whole list.
- The `searchable` variant auto-switches to the virtualized renderer above 120 visible options, so large catalogs stay smooth without configuration. Pass `variant="virtualized"` to force it.
- The forwarded `ref` points at the trigger button — call `ref.current?.focus()` after a failed form submit to move the user to the field.
- Pass **stable references** for `filter`, `badgesFor`, `customTagsFor` (wrap in `useCallback`) and for `requestContext` (wrap in `useMemo`). The picker re-derives chips / re-fetches when these change identity.

---

## Files

```
ap-model-picker/
├── README.md                    ← you are here
├── index.ts                     — public barrel
├── types.ts                     — Discovery DTO types, tag kinds
├── i18n.ts                      — central message descriptors
├── badges.ts                    — the Apollo badge pool (MODEL_BADGES)
├── utils.ts                     — deriveModelTags, groupModels, filterModels
├── useModelPickerState.ts       — state controller hook
├── useDiscoveryModels.ts        — optional Discovery API hook
├── usePlatformAccess.ts         — folder list + BYO entitlement hooks
├── communityByoApi.ts          — the Community dialog's IS and gateway calls
├── communityByoLabels.ts       — the Community dialog's message descriptors
├── ModelPicker.tsx              — the picker
├── ModelPicker.test.tsx         — unit tests
├── ModelPicker.stories.tsx      — Storybook stories
├── ModelTagChip.tsx             — semantic Chip wrapper
└── primitives/
    ├── PickerTrigger.tsx        — the button
    ├── PickerPopup.tsx          — Popper + Paper wrapper
    ├── PickerSearchInput.tsx    — search field with leading/trailing slots
    ├── FolderSwitcher.tsx       — toolbar folder pill
    ├── OptionList.tsx           — grouped + virtualized renderers
    ├── ModelOptionRow.tsx       — one row
    └── GroupHeader.tsx          — section header
```

---

## Storybook

Stories live in `ModelPicker.stories.tsx` and appear under **Apollo React/Material (Maintenance Only)/Components/ModelPicker**. Run `pnpm storybook:dev` from the repo root (port 6007). Key stories:

- **Default** — baseline picker
- **Virtualized (500+ models)** — performance variant
- **With per-product filter** — `filter` prop in action
- **With friendly names (Discovery displayName)** — DTO-authored labels, no product wiring
- **With custom badges (escape hatch)** — free-form `customTagsFor` + `customTagVariants`
- **Admin — can manage BYO** — `canManageByo` + `onUseCustomModel`
- **Viewer — read-only BYO** — default, no admin affordances
- **Folder-scoped Custom Models** — built-in folder switcher
- **Recommended from Discovery + cost badges (agents example)** — DTO `isRecommended` + cost chips via `customTagsFor`
- **Routing substitution** — gateway routes traffic; trigger surfaces the redirection
- **Unknown model — graceful fallback** — stored `value` not in catalog
- **Kitchen sink** — every capability turned on at once
- **Dark mode (CSS variables only)** — the picker re-skinned by flipping `--color-*` values on a wrapper, no ThemeProvider
