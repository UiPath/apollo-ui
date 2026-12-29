# Guardrails components

Shared UI for the UiPath Guardrails experience, consumed by Flow (flow-workbench) and, in a
later stage, Agents (`frontend-sw`). Lives in apollo-react next to canvas — MUI-free, built
entirely on `@uipath/apollo-wind` primitives and its `forms/` engine, strings on lingui —
and is exported through the narrow `@uipath/apollo-react/canvas/guardrails` subpath (also
re-exported from `./canvas`). Members: the definitions layer (wire types, parser, canonical
copy and `useGuardrailDefinitions`), `GuardrailList` (the applied-guardrails section),
`GuardrailPalette` (the add-guardrail picker), `GuardrailRemoveDialog` (the removal
confirmation), `GuardrailBuilder` (the whole Add/Edit screen), `CustomGuardrailBuilder` (its
sibling for custom guardrails), `GuardrailFormLayout` (the
screen shell), `GuardrailValidatorForm` (the validator parameter section, also rendered
inside the builder), `GuardrailActionSection` + `EscalateActionFields` (the builder's action
and escalation half), `GuardrailRulesSection` + `GuardrailFilterFieldSelector` (a custom
guardrail's rules and its filter action's fields), and `CentralizedGuardrailsSection` +
`CentralizedGuardrailDetails` (the
read-only governance guardrails a policy enforces), plus the leaves the sections compose:
`GuardrailStatusChip`, `GuardrailStatusBanner`, `GuardrailFileSupportIndicator` and
`MixedScopesBanner`.
`GuardrailScopeSelector`, the builder's scope and tool targeting field, is exported on its own
too. The classifier guardrail adds `useClassifierQuestions`, two editors and
`useClassifierGuardrailParameters`.

## Hover and focus, family-wide

Hover is never a prop. No wind primitive takes one, and neither does anything here: a component
derives it from the interaction it offers, so a host that wires up callbacks gets the right
affordances without styling anything. What differs between members is the element's role, and
that decides the treatment:

- **The element is itself a control** (the palette item, the centralized row, the guardrail
  list's activatable row body): gate the hover on being enabled, and pair it with `cursor-pointer`
  and an explicit `focus-visible` ring, the way wind's `Button` and `DropdownMenuItem` do.
- **The element is a row that contains controls** (the guardrail list row, with its drag handle
  and its actions): highlight unconditionally, the way wind's `TableRow` does, with no cursor
  change. Focus belongs to the controls inside it.

Use `accent` for the hover surface. Apollo maps `--accent` to `--surface-hover`, while `--muted`
is `--surface-overlay`, the raised panel these sections usually sit on: hovering with `muted`
paints a row the colour of its own background and barely reads.

## Definitions layer

Turns the `GET /api/execution/guardrails/definitions` payload into the
`GuardrailDefinition`s the builder renders. Three pure steps and one hook over them:

```
unknown payload → parseGuardrailDefinitions → enrichGuardrailDefinitions → GuardrailBuilder
                       (zod, private)          (canonical copy on lingui)
                                    useGuardrailDefinitions composes all three
```

```tsx
import { useGuardrailDefinitions } from '@uipath/apollo-react/canvas/guardrails';

const { definitions, invalid, loading, error, refetch } = useGuardrailDefinitions({
  baseUrl: `/${orgName}/${tenantName}/agents_`, // omit for same-origin
  tenantId,
});
```

Three host shapes, all supported:

| Host | Call |
| --- | --- |
| Owns no transport | `useGuardrailDefinitions({ baseUrl, tenantId })` |
| Already has SWR or React Query | `useGuardrailDefinitions(null, { definitions: data })` |
| Never fetches (Flow's vsix, over postMessage) | `useGuardrailDefinitions(null, { definitions: fromMessage })` |

Keep the context `null` in the last two rows. A host that passes a live context *and* an
asynchronous `definitions` has a window where its own payload is still `undefined`, which the
hook would otherwise read as its cue to fetch; `enabled: !isLoading` closes that window when
the context has to stay live.

`options.definitions` wins over the context: when it is present no request is made at all, and
the value is parsed and enriched instead. That is the seam that lets a product keep its own
cache rather than adopting a second one, and it is why the hook stays a `useState` plus
`fetch` plus `AbortController` (the `useDiscoveryModels` idiom) instead of a query library.

### Contract

- **The parser never throws.** `parseGuardrailDefinitions(unknown)` returns
  `{ definitions, invalid, inputError? }`. A payload that is not an array sets `inputError`;
  an individual definition that fails validation is dropped whole and listed in `invalid`,
  which is what both products already do entry by entry. Unknown keys are stripped. Surface
  `invalid` as a status banner, never as an error page: the other definitions are fine.
- **Transport errors and data errors are different channels.** `error` is a failed request.
  A malformed payload arrives through `invalid` / `inputError` with `error` still `null`.
- **zod does not cross the boundary.** The schema is private to `definitions-parse.ts`;
  `GuardrailDefinitionWire` is hand-written, and the two are pinned to each other by a
  compile-time assignability check in `toWireDefinition` plus two tests (a key-set assertion
  and a source-level import guard), so the emitted `.d.ts` for this folder carries no schema
  types and consumers take no zod dependency.
- **Enrichment is pure and exported.** `enrichGuardrailDefinitions(wire, { copy, hiddenValidators })`
  is React-free, so non-React and bridge callers use it directly.
  `EnrichedGuardrailDefinition extends GuardrailDefinition`, so its output feeds
  `GuardrailBuilder` with no mapping.
- **Context and `hiddenValidators` are compared by content, not identity**, so a host can
  build them inline. (`useDiscoveryModels` compares the context by identity; an inline object
  there refetches on every render and never settles.) `options.definitions` is the exception,
  compared by identity because hashing a whole payload every render would cost more than it
  saves: pass a stable reference (an SWR or react-query result already is).
- **`loading` starts `true` when the hook is about to fetch**, so a host rendering
  `loading ? <Spinner/> : <Empty/>` does not flash the empty state on first paint. It starts
  `false` when the hook is disabled (`null` context, or `options.definitions` supplied), and
  `refetch()` is a no-op in that state.
- **A failed request keeps the previous results.** `error` is set and `definitions` still hold
  the last good payload, so a transient 503 on a `refetch` does not empty a list the user is
  looking at. Render on `error` first if you want it to replace the data. Disabling the hook
  does clear the fetched state.
- **`hiddenValidators` hides nothing by default** and never hides a BYO definition. Which
  validators a product exposes is an entitlement decision, so it stays with the caller: Flow
  passes `['prompt_injection']`, Agents passes nothing.
- **`disabledReason` is an open string.** A `Disabled` built-in validator carries
  `disabledReason: 'Policy'` when the AI Trust Layer policy switched it off, and runs skip it
  rather than fail. The parser keeps any string, so a reason added later still parses, and
  the builder and the list act on `'Policy'` alone. A disabled BYO configuration carries none.
- **BYO folder placement stays host-side.** Resolving it needs each product's connections API
  (Agents pages `fetchResources`, Flow calls `getConnectionById`), so the hook does not reach
  for it. Stamp the result on afterwards:

  ```ts
  const withFolders = withGuardrailFolderMetadata(definitions, (id) => connections.get(id));
  ```

### Canonical copy

The display copy for the built-in validators lives here, as lingui messages in the shared
canvas catalog, rather than in each product's own table. Both products get the same wording,
and the strings enter the real localization pipeline instead of a host-side constant.

**English only, like every other string in this package.** The other thirteen catalogs get
these ids from `chore(l10n): sync from Localization`, which appends new keys every week or
two. Until it runs, `useSafeLingui` renders the English default, so nothing is missing on
screen. Do not hand-write translations here.

This narrows, deliberately, the rule the family shipped with in #1138: that domain copy never
ships in this package. The rule still holds for copy this package cannot know, which is why
wire copy wins at parameter level and a BYO definition takes no curated copy at all. What
moved is the six validators both products had already transcribed by hand, where keeping two
copies in sync is what produced `finNationalId` in one product and `fiNationalId` in the
other. The components are unchanged: they still resolve nothing and render what they are
handed, so a host that would rather keep its own table simply does not call
`enrichGuardrailDefinitions`. A validator only one product ships (sentiment and the
classifier, Agents only so far) takes that product's wording verbatim, so its own screens and
these read the same.

Message ids use the raw wire values, never a transcribed slug:

```
guardrails.definitions.<validator>.display-name | .description | .usage-note
guardrails.definitions.<validator>.param.<paramId>.label | .tooltip
guardrails.definitions.<validator>.option.<paramId>.<RawWireValue>
guardrails.definitions.<validator>.category.<RawGroupId>
```

The last form is `categoryLabels`: headings for the groups a validator's own catalog arrives in,
which no parameter carries, so enrichment leaves them alone. Only the classifier has one, for
the categories its question catalog is grouped in (see [Classifier guardrail](#classifier-guardrail)).

Transcribing is exactly how the two products ended up keying the same Finland entity as
`finNationalId` and `fiNationalId`; `USSocialSecurityNumber` is the value we persist, so it is
also the id.

Copy precedence, unchanged from what both products already do:

| level | non-BYO | BYO |
| --- | --- | --- |
| display name | curated, wire, `validator` | wire, `validator` |
| description | curated, wire, `''` | wire, `''` |
| usage note | curated only | none |
| parameter label | **wire**, curated, humanized id | wire, humanized id |
| parameter tooltip | **wire**, curated | wire |
| option labels | curated merged under wire | wire only |

Curated wins at definition level because that table is what product and localization review;
wire wins at parameter level because a BYO manifest and a newly shipped backend parameter
describe themselves. A BYO definition takes no curated copy at any level, even when its
validator id collides with a UiPath one.

Where the two products' English differed, the choice is declared with a reason in
`definitions-parity.test.ts` (17 entries) and asserted against both products' transcribed
copy in `__fixtures__/host-copy-baselines.ts`. That suite fails on an undeclared difference,
a stale declaration, or a third wording we invented, so the table cannot quietly drift from
the products it is meant to replace.

`GUARDRAIL_COPY_EN` is the English table the pure layer defaults to;
`GUARDRAIL_COPY_EN_MESSAGES` is the same copy flattened to id-to-English, exported so hosts
can diff their remaining local tables against it in CI while they migrate off them.

> `src/canvas` uses no lingui macros, so `lingui extract` does not feed this catalog: its
> English entries are hand-authored. Two tests do what extraction would: every message reaches
> `src/canvas/locales/en.json` with the same English, and no catalog keeps a
> `guardrails.definitions.*` id the source has dropped. The second scans all fourteen files,
> so a rename cannot leave the sync's translations behind as dead entries.

## GuardrailList

The guardrails applied to an agent or a tool: an ordered list of rows with add, edit, remove
and reorder affordances, the two bring-your-own configuration notices, and optional status
chips. A row highlights on hover, the way the legacy entries and the centralized section's rows
do, whether or not clicking it opens the editor: it is the target for the drag handle and the
row actions either way.

```tsx
import { GuardrailList } from '@uipath/apollo-react/canvas/guardrails';

<GuardrailList
  guardrails={visibleGuardrails}   // already filtered by the host
  definitions={definitions}        // already filtered by the host
  disabled={isReadOnly}
  onAdd={openPalette}
  onEdit={openBuilder}
  onRemove={confirmRemoval}
  onReorder={(reordered, move) => persist(spliceBack(reordered, move))}
/>;
```

### Contract

- **The host filters, the list renders.** Feature flags, entitlements and scope filtering
  never cross this boundary: both products decide what a user may see, then pass the
  survivors as `guardrails` and `definitions`. The list renders every row it is given, even
  one whose definition never arrived.
- **Callbacks are intents.** `onRemove` reports the request; the confirmation dialog, the
  scoped-removal unwind and the write stay host-side, because the two products confirm with
  different copy and unwind tool-scoped guardrails differently. Same for `onAdd` and
  `onEdit`. No telemetry ships in the package: hosts wrap their own callbacks.
- **`onReorder` reports the visible array plus the move** (`{ from, to, id }`), so a host
  rendering a filtered view (Flow's per-tool view over an agent-level list) can splice the
  result back without this component knowing a fuller list exists.
- **`definitions` is read for three things only**: the provider line, the two BYO notices and
  the status chip. Rows resolve by validator id, and a BYO row by its validator name alone,
  which is the rule both products already ship (the name is unique per tenant, so an admin
  rebinding a configuration to another connection still resolves).
  `resolveGuardrailListItemState` is exported for hosts needing the same answer outside a row.
  The type is the minimum the list reads, so `useGuardrailDefinitions`' output feeds it
  unchanged, and so does a product's own definition type.
- **The BYO notices keep the "definitions have loaded" guard.** While the array is empty no
  row claims its configuration is gone, which is what both products already do; without it
  every BYO row flashes the notice for as long as the catalog takes to load.
- **Every addition is opt-in**, so adopting the list behind a flag renders what the host
  renders today and the new UI arrives deliberately:

  | prop | default | why |
  | --- | --- | --- |
  | `statusChips` | `false` | Neither product chips definition status or administration today. The two BYO notices are *not* gated: both products already show those, and a guardrail that cannot run is not an opt-in detail. |
  | `previewChip` | `false` | Product lifecycle, not a package concern. Both hosts pass it today. Which rows it marks is the backend's call: a definition with `isPreview: false` (from the `PreviewGuardrailTypes` flag) drops it, so a validator reaches GA without a release here or in either host. Absent reads as preview, as every built-in validator was before the backend sent it. |
  | `byoChip` | `false` | Whether a bring-your-own row is badged as such. Agents shows it, Flow does not, so it cannot be inferred from `state.isByo`. Rendered before `previewChip`, since a BYO row is also a built-in validator: provenance first, then lifecycle. |
  | `reorderDisabled` | `disabled` | Agents stops reordering in a read-only list and Flow does not, so one flag could not express both. Flow passes `false`. |
  | `unstyled` | `false` | Agents renders inside its own section accordion, where the card border and padding are extra chrome. |
  | `hideHeader` | `false` | Agents owns the section title and its add affordance. |
  | `footer` | none | Agents' add affordance sits *below* the rows and swaps itself for an entitlement line, which the header-only `addSlot` cannot express. |
  | `emptyState` | the default line | Agents renders nothing when empty: pass `null`. An explicit `null` is honoured, so the check is for an absent prop, not a falsy value. |
  | `rowActivatesEdit` | `false` | Agents opens the editor by clicking the row body. The body becomes a `role="button"`, whose children ARIA treats as presentational, so the status and administration chips, the BYO and policy notices and the description are named in its `aria-describedby`, in that reading order. The chips are state that changes what activating the row does. The lifecycle `Preview` chip, the provider line, the action badge and the scopes stay presentational: a host that needs those announced should render them outside the activatable body. |
  | `renderItemActions` | inline buttons | Agents' actions are an overflow menu. The slot receives `defaultActions`, so it can add to them instead of replacing them. |
  | `renderRowTooltip` | none | Agents hovers a combined description, provider and scopes tooltip over the row body. A tooltipped body that is not activatable gets `tabIndex={0}`, so the content opens on focus as well as hover. On an activatable row the body's own `aria-describedby` wins over the open tooltip's, because Radix `Slot` lets the child's non-handler props override the slot's; that is the intended precedence, since the tooltip only repeats row metadata the row already announces. |
  | `formatScopes` / `formatAction` | raw values | Scope and action wording is product copy; return `null` to hide either line. |
  | `getItemId` | `id ?? name` | Flow keys rows by `id`, Agents by `name`. |
  | `getItemAdministration` | `'local'` | Governance-managed guardrails come from a different endpoint, so nothing on the record identifies them. |
  | `onSelect` | none | Read-only details rows. The whole body, ending in a chevron, opens the host's details view, the way `CentralizedGuardrailsSection` rows do. `disabled` leaves it on, since viewing is not editing, and it takes the body over from `rowActivatesEdit` while an `onEdit` button stays beside it. Unlike `rowActivatesEdit` the body is named by its own text after a screen-reader-only "View details for {name}" (`viewDetailsRow`, the centralized rows' string), so the host's chips, summary and note are announced with it. |
  | `renderNameChips` | none | Host chips after the name and the built-in chips, e.g. where the guardrail is set. |
  | `formatSummary` | none | One summary line instead of the action badge and scopes, its parts joined by the centralized rows' `\|` separator. Return `null` for a row to keep the badge and scopes. |
  | `renderRowNote` | none | An extra line under the summary, e.g. why a guardrail does not apply where the list is shown. On an activatable row it is named in `aria-describedby`. |
  | `isItemMuted` | none | Fades a row (`opacity-60`), e.g. one that does not apply where the list is shown. |

  So Flow passes `previewChip` and `reorderDisabled={false}`; Agents passes `previewChip`,
  `byoChip`, `unstyled`, `hideHeader`, `emptyState={null}`, `footer`, `rowActivatesEdit`,
  `formatAction={() => null}`, `formatScopes`, `renderItemActions` and `renderRowTooltip`.
  For a list it only shows, such as the guardrails that also run in a subagent, a host passes
  `disabled`, `onSelect` and whichever of `renderNameChips`, `formatSummary`, `renderRowNote`
  and `isItemMuted` it needs (the `Read Only Details Rows` story).

- **Reorder is real dnd-kit, and keyboard operable.** Pointer and keyboard sensors, vertical
  and parent-bound modifiers, and a drag handle that is a real button: Agents' handle today is
  an `aria-hidden` icon carrying the listeners, so it cannot be reached from the keyboard.
  That is a fix, not a regression. With reorder off, or with a single row, no drag machinery
  is mounted at all: the sensors are hooks, so they live in a `SortableRows` component
  alongside the `DndContext` rather than in `GuardrailList`, where they would run for every
  non-reorderable list.
- `renderRowTooltip` brings its own `TooltipProvider`, because a row renders where none is
  guaranteed. The body it anchors to is focusable either way (`role="button"` when the row
  activates edit, `tabIndex={0}` when it does not), so the tooltip is reachable by keyboard
  and not pointer-only.
- **Every row action names its row.** The Edit and Remove buttons are the same two icons on
  every row, so a generic "Edit guardrail" leaves a screen-reader user tabbing the actions
  column unable to tell which row they are on. Both take a `{{name}}` template (`editRow`,
  `removeRow`), and the generic labels (`editItem`, `removeItem`) stay as the fallback for a
  row with no name, where the template would announce "Edit ".
- **Error text is `text-error`, not `text-destructive`.** The two resolve differently in
  several `tailwind.consumer.css` theme blocks and wind's `FormFieldError` settled on
  `text-error`. The BYO notices keep `role="alert"` rather than the family banner's
  `role="status"`: Flow announces them on mount today and the shared row keeps that parity.
- **The policy notice is a warning.** A built-in validator row whose definition is `Disabled`
  with `disabledReason: 'Policy'` shows `policyDisabledNotice` in `text-warning`, with no
  live-region role: the run goes ahead without the guardrail, and nothing on the row changes that.
  With `policyName` it names the policy instead (`policyDisabledNamedNotice`, the name in `<em>`
  as in the centralized caption). The hosts already load that name for
  `CentralizedGuardrailsSection`; a blank one falls back to the generic notice.

### Chips and notices

`GuardrailStatusChip` is a `<span>` carrying wind's exported `badgeVariants` plus the chip
family's pill geometry. Composed from the variants rather than the `Badge` component because
`Badge` renders a `<div>`, and the palette entry places these chips inside its `<button>`,
where flow content is invalid. It is deliberately **not** `GuardrailChip`, which wraps a Radix
`Toggle`: these are read-only labels, and rendering them as toggles would put fake buttons in
the tab order and misreport them to screen readers.

`getGuardrailListChips` is the mapping, exported and pure. An `Available`, locally
administered row chips nothing, which is the common case and keeps the list quiet.
`FeatureDisabled` and `Unauthorised` chip as warnings; `Disabled` and the synthetic
`Unavailable` (a BYO row whose definition stopped resolving) chip as errors.

The administration axis is deliberately **not** called "origin": both products already use
that word for BYO versus UiPath-managed validators (`GuardrailOriginChip`,
`CentralizedGuardrailOriginBadge`), which is a different axis and travels on
`byoValidatorName`. Governance-managed guardrails still render in each product's separate
centralized section; this ships the chip and the seam, so either layout stays possible.

`GuardrailStatusBanner` and `MixedScopesBanner` are exported for hosts composing their own
chrome. The list itself takes one `statusBanner` slot above the rows (a definitions load
failure, say) rather than a typed banner prop: the mixed-scopes banner ends in a "Save as
new" hint, which is builder copy, and both products render it inside a builder rather than
over a list.

### Localization

Chrome strings resolve through `useGuardrailListLabels` (lingui, `guardrails.list.*` ids in
the shared canvas catalog); `labels` overrides any of them and wins over the catalog. Twelve
of the seventeen take their English from Flow's canvas catalog, so the wording is what the
product already ships; the other five have no host equivalent and are newly written here:
`edit-row`, `status-feature-disabled`, `status-disabled`, `status-unavailable`,
`administration-governance`.

**English only**, like the canonical copy above: the other thirteen catalogs get these ids
from `chore(l10n): sync from Localization`, and until it runs `useSafeLingui` renders the
English default, so nothing is missing on screen. The five newly written ids are the ones that
need a real loc pass rather than a lookup.

## GuardrailPalette

The add-guardrail picker: the definitions a user may add, grouped, with an optional
create-custom entry.

```tsx
import { GuardrailPalette } from '@uipath/apollo-react/canvas/guardrails';

const { definitions, loading, error } = useGuardrailDefinitions({ baseUrl, tenantId });

<GuardrailPalette
  ootbDefinitions={addable}          // already filtered by the host
  isLoading={loading}
  error={error}
  previewChip
  onSelectOotb={openBuilderFor}
  onCreateCustom={scope === 'Tool' ? openCustomBuilder : undefined}
/>;
```

### Contract

- **The host filters, the palette offers.** Feature flags, entitlements, `FeatureDisabled` /
  `Disabled` removal and Tool-scope filtering never cross this boundary: both products
  already filter before rendering, and both do it differently (Agents gates five per-validator
  flags, Flow one `canvas.guardrails` flag plus a hidden-validator list). The palette offers
  every definition it is given.
- **Both callbacks are intents.** `onSelectOotb` reports the choice; the builder that opens
  next, the unique default name it starts with and the telemetry stay host-side. No telemetry
  ships in the package: the two products' event taxonomies do not overlap
  (`guardrails.create_ootb_clicked` versus `GUARDRAILS_CREATE_OUT_OF_THE_BOX_CLICKED`) and
  wrapping the callbacks is what both adapters do anyway.
- **`onCreateCustom` is opt-in by presence, not by a boolean.** Flow offers custom guardrails
  only for `scope === 'Tool'`, so it passes the prop conditionally. Agents keeps the affordance
  in its own palette header, so it omits the prop and the picker renders no second one.
- **Grouping is the rule both products already ship** (`groupGuardrailsForPalette`, exported
  and pure): with no bring-your-own definitions, one unheaded group in payload order;
  otherwise one group per BYO `folderPath ?? byoConnectorName`, sorted by that key, then a
  trailing UiPath group, with display-name sorting inside every group (a caller renders other
  names by passing `getName`, as the palette does under `byoDisplay`). One deliberate
  difference: an empty catalog produces **no** groups rather than one empty group, which is
  what makes the empty line reachable. Flow's own empty state is guarded on
  `groups.length === 0` and its implementation can never return that.
- **Entry identity is `validator`, or `byoValidatorName:byoGuardrailConnectionId`**
  (`getGuardrailPaletteItemId`). A BYO validator name is unique per *connection*, so two
  connections can expose the same name; Flow keys BYO entries by name alone today and collides
  in exactly that case. This is not the same question as `matchesGuardrailListDefinition`,
  which resolves a *saved* guardrail and matches BYO on the name alone on purpose.
- **`Unauthorised` is offered, chipped and not choosable.** It is the only non-`Available`
  status that reaches a correctly filtered palette, and it is how a tenant discovers a
  validator it is not entitled to. The entry is `aria-disabled`, not `disabled`, so it keeps
  its place in the roving focus order and a keyboard user reaches the chip that says why. Agents
  today lets that entry through to the builder, which then refuses to save; Flow disables it in
  the select, and that is the behaviour this ships.
- **The palette is one tab stop, and Arrow/Home/End move inside it.** Roving `tabIndex`: exactly
  one entry is tabbable, Tab enters the palette and Tab leaves it, ArrowDown / ArrowUp step
  between entries across group boundaries, Home and End jump to the first and last, and the tab
  stop follows focus so leaving and re-entering comes back where the user was. Movement is
  clamped at the ends rather than wrapped. The create-custom entry is the first in that order,
  and `aria-disabled` entries are *included*: reaching the `Unauthorised` chip is the point.
  This is also why the picker is a list of real `<button>`s rather than wind's `Command`, whose
  cmdk navigation skips `aria-disabled` items by construction, and why it is not a `Select`:
  palette entries are one-shot actions, not a selection.
- **`previewChip` defaults to `false`**, the same call as the list: product lifecycle is not a
  package concern. Both hosts pass the prop, and an entry whose definition has
  `isPreview: false` goes without the chip, so the backend flag decides GA per validator.
- **`byoDisplay` presents a BYO entry the way both products' legacy palettes do**: named by
  its configuration (`byoValidatorName`) and sorted by it, a "BYO" chip in place of the
  connector-name chip, and an italic "Provider: {connector}" caption. Off by default, which
  keeps the display name and the connector chip. Group headings are unchanged either way.
- **`searchable` and `sourceFilter` are on by default**, unlike the product-lifecycle chips:
  finding an entry is the picker's own job, and both hosts want them. Pass `false` to leave
  either out. `searchable` renders a search field above the entries. An entry matches when
  every word of the query appears in what it shows: its rendered name (the configuration name
  under `byoDisplay`), description, connector and folder. Case and accents are ignored.
  `sourceFilter` renders an All / UiPath / BYO dropdown (wind `Select`) beside the search field,
  labelled "UiPath" rather than "OOTB" to match the group heading. It shows only while the
  catalog holds both kinds, because otherwise there is nothing to split. Each option in its
  menu counts what the search left on its side; the trigger shows the bare label, so its width
  holds while the user types. Its menu portals, so a host rendering the palette in a shadow
  root wraps it in wind's `PortalContainerProvider` pointed inside that root, as Agents does
  for the centralized section. Filtering
  runs after grouping (`filterGuardrailPaletteGroups`, exported and pure), so groups keep their
  order and headings while a user types, and a group left empty drops out. The create-custom
  entry is an action rather than a match, so it stays in place, and "No matching guardrails"
  shows beside it when nothing else is left. That line sits in an `<output>` mounted with the
  controls and empty until then, because a live region announces a change of its content, not
  its arrival. Neither control renders while loading or for an empty catalog.
- **The entries scroll in their own region**, so the controls stay in place above them. That
  only happens when the host bounds the palette's height: pass `className="flex-1"` inside a
  flex column, or a `max-h-*`, and drop the host's own `overflow`. A host that keeps its own
  scroll wrapper gets today's behaviour, where everything scrolls together.
- **Every group heading folds its group.** The heading is a button with `aria-expanded`, a
  count of what the group holds and a chevron; the group keeps its name (the heading's text
  alone, without the count), so a host finding a group by name still does. A folded group's
  entries leave the roving order. Starting a search unfolds every group, so no match stays
  hidden; a user can still fold one mid-search. Groups start unfolded, and an unheaded group
  (a catalog with no BYO) has nothing to fold.
- **ArrowDown leaves the search field for the first guardrail**, past any heading, the way a
  search hands over to its first result, and ArrowUp from the top of the list goes back to the
  field. Headings and entries share one roving order. Radix hands focus back to the source
  trigger when its menu closes, and in a browser that focus counts as focus-visible, so after a
  pointer pick the trigger's ring is held back (`data-pointer-focus`) until the next key press or
  until focus leaves. The source filter keeps ArrowDown to open its menu, and an IME composing a query keeps it for its candidates (`isComposing`, or
  keyCode 229). Narrowing the list moves the tab stop back to the top.
- **`isLoading` renders a polite loading line and `error` a `GuardrailStatusBanner`.** The
  loading line is an `<output>`, for its implicit `role="status"`: a polite live region, and the
  one native element that carries it without bringing styling of its own. Any definitions that
  did arrive stay pickable under the banner, which is what a host with a stale cache and a
  failed revalidation wants. `error` is shaped like `useGuardrailDefinitions`' own `error`, so
  the hook's result destructures straight in.
- **Definitions are generic.** `GuardrailPaletteDefinition` is the eight fields the palette
  reads; `EnrichedGuardrailDefinition` satisfies it, and so does a product's own definition
  type. The component is generic over it, so `onSelectOotb` hands back the object the host
  passed in, `parameters` and all, and there is nothing to look up again.

- **Entry styling is the family-wide control treatment** (see "Hover and focus,
  family-wide"), not this family's chip idiom: wind's interactive-item classes with the
  leading icon on `text-muted-foreground`, like the rest of the family.

### What the palette is not

Only the picker ships. The shell is host orchestration, because the two products disagree and
both are right for their surface: Flow opens a 500px dialog, or an inline properties-panel
overlay that renders the chosen builder underneath the picker; Agents takes over the whole
sidebar with a back button and its own create affordance. Both are a handful of lines around
this component (see the `InADialog` and `InAHostSidebar` stories), and a wrapper modelling
both would be a worse contract than no wrapper. `existingGuardrails` is likewise not a palette
concern: it exists so the *builder* can propose a unique default name.

### Localization

Chrome strings resolve through `useGuardrailPaletteLabels` (lingui, `guardrails.palette.*` ids
in the shared canvas catalog); `labels` overrides any of them and wins over the catalog.
Definition copy is not localized here: display names, descriptions and connector or folder
names arrive resolved on the definitions, from the canonical copy table or the wire.

All nine strings are harvested from the two products' own catalogs (eight from Flow's
`addGuardrailPalette_*` i18next keys, `list-aria-label` from Agents' `guardrails.palette.*`
lingui id), so the English is the wording both products already ship rather than something
this package invented. The six search and source-filter strings (`search`, `clear-search`,
`no-matches`, `source-filter`, `source-all`, `source-uipath`) are new, because neither
product had a search here. The BYO option reuses `guardrails.list.byo`.

**English only**, like the canonical copy above: the other thirteen catalogs get these ids
from `chore(l10n): sync from Localization`, and until it runs `useSafeLingui` renders the
English default, so nothing is missing on screen. One item for that loc pass comes with the
harvest: the two products translate the word itself differently in German, "Leitplanke" in
Flow against "Leitlinien" in Agents.

## GuardrailRemoveDialog

The confirmation step before a guardrail is removed, with the impact of the removal spelled
out.

```tsx
import { GuardrailRemoveDialog } from '@uipath/apollo-react/canvas/guardrails';

<GuardrailRemoveDialog
  open={pending !== null}
  guardrailName={pending?.name ?? ''}
  toolName={currentToolName}          // the tool the removal was requested from
  remainingToolNames={remainingTools} // what survives a scoped removal
  remainingScopes={remainingScopes}
  formatScope={scopeLabel}            // 'Llm' -> 'LLM calls'
  onConfirm={applyRemoval}
  onCancel={() => setPending(null)}
/>;
```

### Contract

- **The impact is structured props, not a slot.** There are exactly two situations and both
  products already describe both: `affectedToolNames` / `affectedScopes` are what a **full**
  removal also takes the guardrail off ("This guardrail is also applicable to:"), and
  `remainingToolNames` / `remainingScopes` are what survives a **tool-scoped** removal ("It
  will still be applicable to:"). Flow computes them from one guardrail plus an
  `isToolOnAgent` flag; that branch converges here by filling one pair or the other. Pass
  neither pair and the dialog is the question on its own. All four default to empty.
- **Deciding which removal is happening stays host-side**, along with the unwind. The two
  products disagree about it in ways that are theirs to keep: Agents strips the tool from
  `matchNames`, then drops the `Tool` scope, then deletes; Flow calls
  `removeToolFromGuardrail`. The component only renders the description of the outcome.
- **`toolName` names the tool in the scoped-removal line**, and only alongside something
  remaining: with nothing left the guardrail is gone everywhere, and naming one tool would
  misdescribe it. Both products already behave that way.
- **`onConfirm` and `onCancel` are intents.** Neither closes the dialog: `open` is controlled,
  so the write, the telemetry event and the close all stay with the host. `onCancel` covers the
  Cancel button, Escape and the corner close button when it is on, and fires **once** per
  dismissal. Confirming
  never also reports a cancel, which is why the confirm button is a plain wind `Button` and not a
  `DialogClose`: a close would drive `onOpenChange(false)` on top of the click. Flow's dialog
  reports both today, because it uses `AlertDialogAction`.
- **Built on wind's `Dialog`, not `AlertDialog`.** `AlertDialog` carries `role="alertdialog"` and
  focuses its cancel control for free, but it has no corner close button and no way to add
  backdrop dismissal: Radix prevents outside interaction *after* spreading consumer props, so
  neither is reachable, so offering a close button at all would have meant a hand-rolled one
  against the grain of the primitive. `GuardrailFormLayout` is already a wind `Dialog` with one.
  What the switch costs is made back explicitly: `onOpenAutoFocus` puts initial focus on Cancel,
  and the description still carries the whole impact through `aria-describedby`.
- **`showCloseButton` is opt-in**, and renders the corner close button wired through the same
  `onCancel` path as Escape. Off by default so adopting the dialog never adds a control a product
  did not have: Agents asks for it, Flow leaves it off. Wind's own built-in one is always
  suppressed, because its accessible name is a hardcoded English "Close" and every other string
  here is localized. Ours is last in the DOM, so a keyboard user reaches the decision before the
  escape hatch.
- **`closeOnBackdropClick` defaults to `false`.** A confirmation is a decision and a stray click
  should not discard it; Escape and Cancel always dismiss. Wind's prop of the same name only
  applies to `variant="takeover"`, so the guard here is `onPointerDownOutside`.
- **The confirm button takes the default accent variant, not `destructive`.** Both products
  colour this action with the accent today and both read a red Remove as a regression when
  they tested the shared dialog; the dialog carries the weight of the action through its title
  and impact lines instead. A test pins the variant.
- **Scopes arrive raw and localize through `formatScope`**, the same idiom as
  `GuardrailList`'s `formatScopes`. Scope vocabulary is product-owned; both products already
  hold the mapping, and an adapter that omits the callback renders `Llm` instead of
  `LLM calls`. Pass only the scopes worth listing: both products drop `Tool` when the
  remaining tools are listed by name.
- **The whole impact is the accessible description**, not just the first sentence, so the dialog
  announces what the removal costs rather than only its question. Focus opens on Cancel, the least
  destructive control, and Tab is trapped inside.
- **`container` picks the portal target**: omit it to inherit the nearest wind
  `PortalContainerProvider`, pass an element to portal into it, or `'body'` to force
  `document.body` even under a provider. Agents' dialog deliberately escapes its shadow root
  today, which is what `'body'` preserves; Flow's stays in place.

### Localization

Chrome strings resolve through `useGuardrailRemoveDialogLabels` (lingui,
`guardrails.remove-dialog.*` ids in the shared canvas catalog); `labels` overrides any of them
and wins over the catalog. Domain values are not localized here: the guardrail and tool names
are user data, and scopes go through `formatScope`.

Seven of the eight strings are harvested from the two products' own catalogs, where the English
already matched in both, so nothing here is wording this package invented. The eighth, `close`,
comes from Agents' `common.close`; its own dialog labels that button with a hardcoded `"close"`.

**English only**, like the rest of the family: the other thirteen catalogs get these ids from
`chore(l10n): sync from Localization`, and until it runs `useSafeLingui` renders the English
default, so nothing is missing on screen.

## CentralizedGuardrailsSection

The read-only list of guardrails an organization's AI Trust Layer governance policy enforces
on an agent or a GenAI activity, and `CentralizedGuardrailDetails`, the content behind a row.

```tsx
import {
  CentralizedGuardrailDetails,
  CentralizedGuardrailsSection,
  getApplicableCentralizedGuardrails,
} from '@uipath/apollo-react/canvas/guardrails';

<CentralizedGuardrailsSection
  guardrails={getApplicableCentralizedGuardrails(policy.centralizedGuardrails, {
    isConversational,
  })}
  policyName={policy.policyName}
  definitions={definitions}        // undefined while the catalog is loading
  docsHref={CENTRALIZED_GUARDRAILS_DOCS}
  onSelect={openDetails}           // the host opens its own dialog or panel
/>;
```

Contract highlights:

- **Governance guardrails are their own record.** `CentralizedGuardrail` mirrors both
  products' policy schemas: no `id`, `scopes` at the top level rather than under a
  `selector`, and `action` as a bare discriminator rather than an object. It is deliberately
  not a variant of `GuardrailBuilderValue`. `executionStage` stays `string` because both
  products parse it as one; `action` is the closed four-value union both close it to, and a
  TypeScript string enum member assigns to its literal, so Agents' `ActionType` fits.
- **Props, never contexts.** Both products hold the policy and the definitions in a context of
  their own (`useGovernance`, `GuardrailDefinitionsContext`, `useAiTrustLayerGovernancePolicy`);
  passing them in is what lets one component serve both.
- **The host filters, the component renders.** `getApplicableCentralizedGuardrails` is the
  predicate, exported so no host rewrites it. `{ isConversational }` keeps the guardrails for
  the agent kind being edited; `{ target: 'genai' }` keeps the ones for GenAI Activities
  (LLM Gateway's `uipath-ai-rdk`, which Flow's LLM Call node runs under), and drops any whose
  policy response predates `appliesToGenAiActivities`. An empty `guardrails` renders nothing;
  `emptyState` overrides that, and an explicit `null` is honoured.
- **`definitions` is optional, and `undefined` means "not loaded yet".** That is what keeps a
  row from claiming a configuration was deleted while the catalog is still in flight. An
  empty array means it loaded and the configuration really is gone.
- **Scopes, actions and execution stages default to the family's own labels**, with
  `formatScope` / `formatAction` to override. Every one of those strings already existed in
  the canvas catalog, so defaulting removes a prop an adapter can forget for a visible
  regression (`Llm` instead of "LLM calls").
- **The row's summary line reads as the hosts' own guardrail rows do**:
  `Scope: LLM calls | Detection: Files | Execution stage: Pre-execution`, with the bars
  `aria-hidden`. Detection is what the guardrail reads (`getCentralizedGuardrailDetection`):
  the policy's `detectionScope`, or Text when it stored none, as the gateway reads it; `Both`
  reads "Text, Files". It shows only on a built-in whose definition still offers the
  parameter. Hosts strip it from their definitions where file support is off, and Agents then
  reads no file for any guardrail, so the row leaves Detection out rather than claim it. A BYO
  row, a validator without the parameter, and a row whose definitions are still loading show
  none.
- **A broken BYO configuration gets a chip and a sentence.** The chip is `GuardrailList`'s
  own (`Unavailable` / `Disabled`, same ids) and makes the row findable in a long policy; the
  sentence under it, which both products already show, says what to do about it.
- **The row's accessible name is its own text.** Both products put an `aria-label` on it,
  which overrides the content and hides the description, the provider and the
  broken-configuration message from screen readers entirely.
- **Layout knobs for both hosts**: `unstyled` drops the card border and padding, `hideHeader`
  drops the heading, info popover and policy caption. Agents nests the section in its own
  `SectionAccordion` and uses both.
- **`docsHref` is opt-in.** Product documentation URLs never ship in this package.

### CentralizedGuardrailDetails

The details **content**, not a shell: Agents opens a dialog and Flow pushes a panel overlay,
each with its own header, breadcrumb and dismissal, so the surrounding chrome stays host
orchestration. The `Details in a dialog` and `Details in a panel overlay` stories show both.

```tsx
<CentralizedGuardrailDetails
  guardrail={selected}
  policyName={policy.policyName}
  definitions={definitions}
/>;
```

- **One configuration renderer for both origins.** A BYO guardrail states its configuration
  as connector parameters and a built-in as `entities` / `entityThresholds`, plus
  `parameters` for whatever those cannot hold (sentiment's languages).
  `resolveCentralizedGuardrailParameters` lifts the built-in fields onto the parameter shape,
  followed by the built-in's own parameters, so one resolver covers both, and a threshold map
  absorbs its `keySource` list into its key column. A threshold the validator ignores shows a
  dash, as an unset one does: sentiment matches `Mixed` on the label alone, since Azure gives
  it no confidence score.
- **Labels and entity names come from the matching definition**, so a centralized guardrail
  names its entities the way the guardrail editor names them ("US Social Security Number
  (SSN)", not `USSocialSecurityNumber`) and each validator names its own configuration
  ("Severity thresholds" for harmful content, "Detection thresholds" for PII). With no
  definition matched it falls back to generic labels and raw values, which is what both
  products render today. When the definition doesn't declare one of a built-in's own
  parameters, the row takes the validator's curated copy ("Rule prompt", "Languages"). The
  detection scope, which Agents adds to every centralized PII, prompt-attack, harmful-content
  and judge guardrail even when the file-support flags hide it from the definitions, falls
  back to the details' own "Detection scope" / "Files only" labels, so the dialog reads as the
  per-agent builder does.
- **A read-only value is text, not a disabled input.** The family's parameter editors are the
  MetadataForm stack and have no read-only mode, and these values arrive as untyped wire data
  rather than `GuardrailValidatorParameter`s. A disabled input, which is how Flow renders this
  today, is also worse than text: it cannot be focused, so its content is not selectable, not
  copyable and skipped by a screen reader.

#### `GuardrailDetails` and its wrappers

`CentralizedGuardrailDetails` is a thin wrapper over `GuardrailDetails`, the same content for a
guardrail whoever enforces it. The base adds no notice, chip or policy of its own; each wrapper
fills them in for its case (the `Guardrail Details` stories):

| component | notice | chip | fields after the type |
| --- | --- | --- | --- |
| `GuardrailDetails` | `notice` / `noticeAction`, none by default | `originChip`, none by default | `fields` |
| `CentralizedGuardrailDetails` | the AI Trust Layer `managedMessage` | BYO / UiPath managed | the policy (`policyName`) |
| `SubagentGuardrailDetails` | where it is set and whether it applies, plus an edit link | Tool guardrail / Main agent (`SubagentGuardrailOriginChip`) | why it applies to the subagent, or why not |

`GuardrailDetails` takes a `GuardrailDetailsGuardrail`, which `CentralizedGuardrail` satisfies:
the fields the details read, with `executionStage` optional because only a policy always
records one. The stage is not shown without one. `typeName` and `description` override the
resolved names, for a guardrail with no definition such as a custom rule.

`SubagentGuardrailDetails` takes where the guardrail is set (`source`), whether it runs in the
subagent (`applies`), the tools that decide it (`toolNames`) and where its editor opens
(`editTarget`, `onEdit`). Its strings are `SubagentGuardrailDetailsLabels`, resolved by
`useSubagentGuardrailDetailsLabels`; the shared field names stay in
`CentralizedGuardrailsLabels`.

Both components resolve a built-in validator's name and description from the canonical copy
table (see *Definitions layer*), never from the definitions array: a policy can enforce a
validator this tenant is not entitled to and therefore has no definition for. A BYO
guardrail's description comes from its connector definition and never from the curated table,
since a connector may expose a validator id a built-in also uses.

## GuardrailBuilder

The complete Add/Edit screen for an OOTB guardrail validator: status banners, usage note,
type display (edit mode), name, description, validator parameters, scope selector, action
(log / block / escalate, mask with `showMask`, fail & retry with `showFailAndRetry` and user
confirmation with `showUserConfirmation`; filter is `CustomGuardrailBuilder`'s),
evaluations toggle, mixed-scopes banner, and the Save / Cancel / Save-as-new footer.

```tsx
import { GuardrailBuilder } from '@uipath/apollo-react/canvas/guardrails';

<GuardrailBuilder
  open
  inline
  definition={definition}          // GuardrailDefinition (display-ready; see Definitions layer)
  scope="Agent"                    // scope selector renders only for 'Agent'
  guardrail={existing}             // edit mode; omit to create
  defaultName={uniqueName}
  existingNames={otherNames}
  availableToolNames={toolNames}
  onSave={persist}
  onCancel={close}
/>;
```

Contract highlights:

- **Owns form state.** Initialized from `definition`/`guardrail`/`defaultName` at mount —
  remount with a new `key` to reset (all known hosts already remount per session).
- **A new guardrail's id is a v4 UUID, and so is the copy `onSaveAsNew` hands over; an edited
  one keeps its id verbatim.** Agents parses a tool guardrail policy id as a GUID.
- **Saves a host-rendered threshold map as the host left it.** Every `map-enum` is pruned to
  its `keySource` selection; one the builder renders also gets its missing keys filled, so it
  matches `MapEnumField`'s rows. A map in `overrideParameterIds` is not filled: the classifier
  leaves untuned questions unset, and filling them with `min` would save 0.
- **Owns validation and gates its own Save.** Messages localize through lingui
  (overridable per string via `labels`); a host that validates externally (e.g. zod) passes
  `errors` — host messages display immediately, win per field, and gate Save. The pure
  predicates (`getGuardrailActionErrorFields`, `getGuardrailSelectorErrorFields`,
  `getRequiredEmptyParameterIds`) are exported.
- **Escalation is slot-driven.** `renderRecipientSearch` (user/group directory autosuggest)
  and `renderAppPicker` (escalation app) are host capabilities; `escalateHelp` renders under
  the escalation grid (e.g. a marketplace link — product URLs never ship in this package).
  Without slots the form falls back to a plain input / an "unavailable" note.
- **Layout knobs for both hosts**: `inline`/`hideHeader`/`dialogMaxWidth`, `title` accepts a
  ReactNode (chips, links), `evalsTogglePlacement: 'form' | 'footer' | 'none'`.
- **Validator-only mode.** `hideAction` drops the action section and its validation, and
  `evalsTogglePlacement="none"` drops the evaluations toggle, for a host that configures only the
  name and parameters (pass `scope="Llm"` to hide the scope selector too). The saved value keeps
  its full shape: the default or stored action and `enabledForEvals` come back unchanged.
- **Mask is opt-in and never targets LLM calls.** `showMask` offers the mask action
  (`{ $actionType: 'mask' }`: PII is replaced with placeholders before the call and restored in
  the output), for a host whose backend supports it; it is never offered with `scope="Llm"`,
  and `allowedActionTypes` still applies. LLM calls can be masked through the AI Trust Layer
  policy, not agent-level guardrails, so picking mask drops `Llm` from the selector in the same
  update, and opening a saved mask guardrail drops it too. While mask is selected the LLM calls
  chip is disabled, with `scopeLlmMaskDisabledHint` under the chips; another action re-enables
  the chip, unticked. A guardrail left with no scope fails the usual scopes check. Masking reads
  text only, so while mask is selected a detection scope other than Text blocks Save with
  `maskDetectionScopeTextOnlyError` under that field (the backend rejects it); the field stays
  editable, since the validator form cannot disable a single parameter.
- **Fail & retry is opt-in and targets tools only.** `showFailAndRetry` offers
  `{ $actionType: 'failAndRetry', maxFailedAttempts }`, for a host whose runtime supports it, and
  only where a tool can be targeted. While it is selected `Agent` and `Llm` are left out of the
  saved selector and their chips disabled; when the edited guardrail covered them, a banner warns
  that saving removes their protection. Another action brings them back. `isGuardrailScopeSupported`
  says which scopes an action supports.
- **User confirmation is opt-in and targets tools only.** `showUserConfirmation` offers
  `{ $actionType: 'userConfirmation' }`, for an agent that chats with a user, under the same scope
  rules as fail & retry. It is never offered for harmful content, prompt injection or user prompt
  attacks, whatever the prop says, nor for a classifier with a predefined question about them. Such
  a question ticked later blocks Save with `userConfirmationQuestionsError` under the questions.
- **Bring-your-own display is opt-in**, because the two products' legacy builders differ.
  `byoDisplay` names a BYO definition by its configuration (`byoValidatorName`) in the computed
  title, as both do; `providerField` adds a read-only Provider field above the name holding
  `definition.byoConnectorName`, as Flow's does. A host composing its own `title` (Agents)
  places its own BYO chip there.
- **One status banner, from the definition.** A disabled BYO configuration is an error
  (`byoDisabledMessage`). A built-in validator the AI Trust Layer policy switched off
  (`status: 'Disabled'`, `disabledReason: 'Policy'`) is a warning (`policyDisabledMessage`),
  since the run skips it and goes ahead; `Unauthorised` and `FeatureDisabled` are warnings too.
  Pass `policyName` and that banner names the policy (`policyDisabledNamedMessage`), as
  `GuardrailList` does. Save stays disabled for every status but `Available`.
- Requires an ancestor `TooltipProvider`.

`GuardrailFormLayout` is exported standalone for hosts composing their own screen: three
modes (inline+hideHeader / inline with back-button header / modal Dialog), `secondaryAction`,
`saveDisabled`, and a `footerStart` region. On close the modal returns focus to the element
that had it when it opened, looking through open shadow roots (Agents' host is one). Radix
returns focus only to a `DialogTrigger`, which no host uses, so without this focus was lost in
light DOM too.

## Classifier guardrail

The `classifier` validator (Agents#6449) asks predefined questions, picked across categories,
and the author's own. Its definition uses ordinary `$parameterType`s, which the generic form
renders as a raw list of question names, so the family ships its editors. The wire, unchanged:

| parameter | holds |
| --- | --- |
| `selectedQuestions` (`enum-list`) | predefined question names |
| `questionThresholds` (`map-enum`) | 0..1 per tuned question; absent runs at the backend's 0.5. A score question stores `level / (levels - 1)` |
| `questions` (`text-list`) | the author's own yes/no questions |
| `questionCriteriaTrue.{i}` / `questionCriteriaFalse.{i}` / `questionThreshold.{i}` | sidecars of `questions[i]`, rewritten on every edit |
| `model` (`enum`, no options) + `modelVendor` (`text`, required) | the host's model picker writes both |

`useClassifierQuestions` loads `GET /api/execution/guardrails/classifier-questions` with the
same context, host shapes and request behaviour as `useGuardrailDefinitions`; the question text
stays the backend's, and only the category headings are curated copy (`categoryLabels`).
`ClassifierQuestionPicker` and `ClassifierCustomQuestionsEditor` are the two editors, and
`readClassifierCustomQuestions` / `writeClassifierCustomQuestions` / `hasClassifierQuestions`
the pure helpers. `useClassifierGuardrailParameters` is the seam both hosts compose:

```tsx
const { categories } = useClassifierQuestions(ctx, { enabled: isClassifier });
const classifier = useClassifierGuardrailParameters({ definition, categories });

<GuardrailBuilder
  renderParameter={(c) => classifier.renderParameter(c) ?? renderModelPicker(c)}
  overrideParameterIds={[...classifier.overrideParameterIds, 'model']}
  onSave={(value) => classifier.validateParameters(value.validatorParameters) && persist(value)}
/>;
```

It renders the picker for `selectedQuestions` (writing both lists at once), the editor for
`questions`, and a message under `modelVendor` when a model was saved without one; `model` falls
through to the host. `validateParameters` is the rule the builder cannot know: at least one
question across both lists. Declare the ids as above, which also keeps an untuned threshold unset
(see GuardrailBuilder). The editors mount through `renderParameter`, the registered
`guardrail-render-parameter` component, not a renderer beside `MetadataForm`; they are not built
into the builder because the catalog and the model picker are the host's.

## CustomGuardrailBuilder

The complete Add/Edit screen for a custom guardrail, `GuardrailBuilder`'s sibling for guardrails
built from rules rather than a validator: help line, name, description, `GuardrailRulesSection`,
`GuardrailActionSection` with the filter action's `GuardrailFilterFieldSelector`, evaluations
toggle, mixed-scopes banner, and the Save / Cancel / Save-as-new footer. Both screens are built
from the same parts, so they look and behave the same.

```tsx
import { CustomGuardrailBuilder } from '@uipath/apollo-react/canvas/guardrails';

<CustomGuardrailBuilder
  open
  inline
  guardrail={existing}               // edit mode; omit to create
  defaultName={uniqueName}
  existingNames={otherNames}
  toolName={tool.name}               // targeted when creating
  fields={{ word, number, boolean }} // per rule type; omit without a schema
  filterFields={allFields}           // { input, output }, any type; omit without a schema
  docsHref={GUARDRAILS_DOCS}
  onSave={persist}
  onCancel={close}
/>;
```

### Contract

- **`GuardrailBuilder`'s contract wherever the concept exists**, under the same prop names: form
  state seeded at mount (remount with a new `key` to reset), internal validation shown after the
  first failed Save, `errors` displayed at once and winning per field, `saveDisabled`, the four
  escalation slots, `onSaveAsNew`, `otherAppliedScopes`, and the layout knobs (`inline`,
  `hideHeader`, `dialogMaxWidth`, `title`, `evalsTogglePlacement`).
- **No scope selector and no definition.** Custom guardrails target tools in both products, so
  the selector is carried as it is: a new guardrail targets `Tool` and `[toolName]`, an edited one
  keeps what it had, other scopes and tools included. `onSaveAsNew` hands it over the same way;
  narrow it host-side for a copy scoped to one tool.
- **`dialogMaxWidth` defaults to 800**, not the layout's 700. A rule lays its four fields out two
  by two below 48rem of width and in one row above it: 800 keeps the modal two by two, and a host
  at 900 gets one row.
- **The value is the persisted custom guardrail.** `CustomGuardrailBuilderValue` mirrors both
  products' shape. Its action is `CustomGuardrailAction`, which is `GuardrailAction` with the
  filter arm's `fields` typed as `GuardrailFieldReference[]`, since this screen edits them, and
  without the mask arm, which is the built-in PII validator's; that is what lets a host's own
  custom type assign back without a cast. `onSave` receives the rules
  exactly as the rules section holds them, and the section renders every rule it holds, so nothing
  hidden is ever saved and nothing hidden can block Save.
- **Validation** covers the name (required, case-insensitive duplicate), the rules
  (`getGuardrailRulesErrorFields` for the section, `getGuardrailRuleErrorFields` per rule) and the
  action (`getGuardrailActionErrorFields`). `getCustomGuardrailErrorFields(value, existingNames)`
  returns all of it for a host that validates elsewhere. `CustomGuardrailBuilderErrors` is `name`,
  the five action messages, `rules` and `perRule`; a host's `perRule` entry wins field by field
  over the builder's own.
- **The always-enforce confirmation is `confirmAlwaysEnforce`.** The rules live in the builder, so
  a host cannot apply the section's `onRequestAlwaysEnforce(next)` itself. The builder asks
  `confirmAlwaysEnforce()` instead, only when switching would drop a rule the user edited, and
  switches once it returns or resolves `true`. Without it the switch applies at once.
- **The filter's `filterFields` message renders in the selector**, tied to its trigger, once.
- **`showFailAndRetry` offers fail & retry**, as in `GuardrailBuilder`: it saves the `Tool` scope
  alone, with the same warning when the edited guardrail covered others.
- **`showUserConfirmation` offers user confirmation**, with the same scope rules. The user is asked
  before the tool runs, so a rule that reads the output blocks Save with `rulesInputOnlyError`: an
  always rule not set to `input`, a field rule on all fields, or one on an output field.
- **The help line's second sentence needs `docsHref`**; without it only the first renders.
  `onDocsLinkClick` reports the link being followed, which is where a host records telemetry.
  Product URLs never ship in this package.
- `fields`, `filterFields`, `renderFieldSelector` and `selectionChips` pass straight through; see
  `GuardrailRulesSection`.
- Requires an ancestor `TooltipProvider`.

### Localization

Chrome strings resolve through `useCustomGuardrailBuilderLabels`: ten
`guardrails.custom-builder.*` ids (the titles, the help line, the rules messages) plus
`GuardrailBuilder`'s own ids for the chrome the two screens share
(`CUSTOM_GUARDRAIL_BUILDER_REUSED_LABEL_KEYS`), so neither can word a shared string differently.
The sections it composes resolve their own strings. English only, like the rest of the family.
Where the products' English differed, `custom-builder-parity.test.ts` declares the choice and why.

### Host adoption

Both hosts adopt it behind the flags they already have:

- **Agents** routes custom guardrails, which have no definition and so always open
  `ToolGuardrailPolicyBuilderLegacy` today, to an Apollo route beside
  `ApolloToolGuardrailPolicyBuilder`, with the same shadow root and portal container. It passes
  `toolName` from the selected tool, `fields` from `getToolFieldGroup(tool, type)` per rule type,
  `filterFields` from `getToolFieldGroup(tool, 'any')`, `confirmAlwaysEnforce` over `useConfirm`,
  `dialogMaxWidth={900}`, `evalsTogglePlacement="footer"`, its title node, the escalation slots
  from `useApolloEscalationSlots`, `docsHref`, and `onSaveAsNew` where it shows Save as new today.
  A guardrail escalating to a recipient of type 7 or above stays on the legacy dialog, as a
  built-in one does: `GuardrailEscalateRecipient` does not model those types.
- **Flow** makes `DeterministicGuardrailsBuilder` a flag switch over a `*Legacy` twin, passing the
  props it already takes (`open`, `inline`, `hideHeader`, `toolName`, `guardrail`, `defaultName`,
  `existingNames`, `onSave`, `onCancel`, `onSaveAsNew`), `otherAppliedScopes` from
  `getOtherAppliedScopes` where it passed `hasMixedScopes`, `fields` as `{ word, number, boolean }`
  from `useToolFields` (omitted with no schema) and `filterFields` as its `any` group, its
  escalation slots, `docsHref={GUARDRAILS_DOCS}`, and `onDocsLinkClick` for
  `guardrails.help_clicked`. Its `scope` prop has no counterpart: the Agent-scope branch it served
  is unreachable.

## GuardrailFileSupportIndicator

Says whether a validator reads the files attached to a run, and which kinds.

```tsx
import { GuardrailFileSupportIndicator } from '@uipath/apollo-react/canvas/guardrails';

<GuardrailFileSupportIndicator fileSupport={definition.fileSupport} />;
```

**Nothing in it branches on a validator, and nothing may.** The host computes `fileSupport` —
from the same feature flags that switch file support on in the backend, and from its deployment
(Automation Suite forwards no attachments) — and stamps it onto `GuardrailDefinition` before
handing it over. The indicator renders that and nothing else, so the card and the run cannot
disagree about whether files are read, and a validator that gains coverage is a flag flip rather
than a change here.

| `fileSupport` | renders |
| --- | --- |
| absent | nothing |
| `{ supported: true, formats }` | the kinds it reads |
| `{ supported: false, unavailableReason }` | why it reads none |

Absent is *unknown*, not "reads none": a host that has not adopted the field, and every BYO
definition (a customer's validator declares nothing about files), say nothing, and the card stays
quiet rather than claiming either way.

`formats` are coarse kinds (`Text`, `Pdf`, `Image`, `Office`, `Html`), not MIME types, and render
in a fixed display order whatever order the host listed them in.

Two optional fields add a warning below the line: a second caption line in the same format, with
an info icon, as an `<output>` (implicit `role="status"`) with
`data-slot="guardrail-file-support-warning"`. No box, border or tone colour:

| field | warning sentence |
| --- | --- |
| `uninspectedFormats` | "Not inspected yet: {kinds}. Files of these kinds attached to a run pass this guardrail without being checked." |
| `visionModelFormats` | "Read only when the selected model supports images: {kinds}." |

Both are host-supplied and opt-in: the indicator never derives them from `formats`, so a host that
sends neither gets exactly the line above. Both are ignored when `supported` is false. Labels
`uninspectedFormats` and `visionModelFormats` override the two sentences.

```tsx
<GuardrailFileSupportIndicator
  fileSupport={{
    supported: true,
    formats: ['Text', 'Pdf', 'Image'],
    uninspectedFormats: ['Office', 'Html'],
    visionModelFormats: ['Pdf', 'Image'],
  }}
/>
```

### In GuardrailBuilder

Where it renders depends on `fileSupport` and on the definition's `detectionScope` parameter:

| `fileSupport` | `detectionScope` parameter | renders |
| --- | --- | --- |
| absent | any | nothing |
| `supported: true` | present | under the Detection scope field, only while it selects Files or Both |
| `supported: true` | absent | above the parameters, always |
| `supported: false` | any | above the parameters, always |

What Detection scope selects is `getGuardrailDetectionScope(definitions, parameters)`: the
stored value, trimmed and case-insensitive, when non-empty, otherwise the definition's
`defaultValue`, which is Text for every validator. Any other value, Flow's legacy `Prompts`
included, is Text. The backend reads a stored value the same way, and an absent one as Text
whatever the definition says (UiPath/Agents#6740). The builder recomputes it on every edit, so
the lines follow the select as it changes.

## GuardrailActionSection

The action half of a guardrail: an action-type select plus the field that type needs. `log`
takes a severity level, `block` a reason, `failAndRetry` a number of attempts, `filter` a
host-supplied field picker, `mask` and `userConfirmation` nothing, and `escalate` expands into the
escalation layout that `EscalateActionFields` owns (recipient type, recipient, action app).

`GuardrailBuilder` renders it. Both are also exported for hosts that build their own editor,
where the section needs two props:

```tsx
import { GuardrailActionSection } from '@uipath/apollo-react/canvas/guardrails';

const [action, setAction] = useState<GuardrailAction>({
  $actionType: 'log',
  severityLevel: 'Info',
});

<GuardrailActionSection action={action} onActionChange={setAction} />;
```

### Contract

- **`onActionChange` carries the whole next action.** Switching the type emits a fresh default
  payload for it (`createDefaultGuardrailAction`), so no half-migrated action exists. The
  component stores nothing else: no draft state, no validation of its own.
- **Errors are host-owned.** `GuardrailActionErrors` is the action slice of
  `GuardrailBuilderErrors` (`blockReason`, `maxFailedAttempts`, `filterFields`, `recipient`,
  `actionApp`);
  `EscalateActionFields` takes the two it can show as `GuardrailEscalateActionErrors`. Each
  renders as soon as it is present, so a host that surfaces errors only after a save attempt
  withholds the prop until then.
- **A slot that receives an `error` owns rendering it**, so `<Input error={ctx.error} />` in a
  slot shows the message once. The built-in fallbacks pass it to `Input`, which also wires
  `aria-describedby` / `aria-errormessage` / `aria-invalid`. The exception is the
  no-app-picker note, which carries its own `FormFieldError` because Save is still gated on
  `actionApp`.
- **`labels` is optional and partial**, resolved from the canvas lingui catalog through
  `useGuardrailActionLabels`. `GuardrailActionLabels` is a `Pick` over the builder's keys and
  reads the same `guardrails.builder.*` ids, so a full `GuardrailBuilderLabels` is accepted
  here and neither path can word a string differently.
- **`filter` stays product territory.** The option appears only with `showFilter` (custom
  guardrails) and its field picker is `filterContent`: field references are product-shaped and
  this package never edits them.
- **`mask` is opt-in.** The option appears only with `showMask`, last in the list; a stored mask
  action stays listed without it, so the select never blanks. `GuardrailBuilder` forwards it and
  owns what mask means for the scopes.
- **`failAndRetry` is opt-in** through `showFailAndRetry`, and stays listed when stored, like
  `mask`. `maxFailedAttempts` is a whole number within `GUARDRAIL_MAX_FAILED_ATTEMPTS`; an emptied
  field emits `NaN`, which `getGuardrailActionErrorFields` flags.
- **`userConfirmation` is opt-in** through `showUserConfirmation`, and stays listed when stored.
- **`allowedActionTypes` narrows the offered types** (log and block only, for a host with no
  escalation), `filter`, `mask`, `failAndRetry` and `userConfirmation` still gated on their own
  props. The current type stays listed, so a stored action outside the list never blanks the select.
  Both builders forward it, and start a new guardrail on the first allowed type when log is not
  among them.
  `GuardrailBuilder`'s takes no `filter`, which it has no field picker for, and
  `CustomGuardrailBuilder`'s no `mask`.
- **`hideLogSeverity` drops the severity select** for a host whose log action has no severity
  (Flow's Guardrail node, where log is relabelled Fail). The type select keeps its column, so
  it does not move when the user switches to block. `severityLevel` is left as it is: a new
  guardrail saves `'Info'`, an edited one its stored value, and the host overwrites it on save
  if it needs another. `GuardrailBuilder` forwards it.
- **Asset recipients round-trip.** Types 4 and 6 display as their static siblings (3 and 5) in
  the type select, so a value written by a host asset editor never blanks the selection.
- **Recipient types outside 1-6 pass through.** Agents' argument (7, 8) and
  assignment-criteria (9-11) recipients are not in `GuardrailEscalateRecipient`, so a host
  passes them in with a cast. The type select shows them as Agents does (7 as Email address,
  8 as Group name, 9-11 as Group), and the recipient is saved as stored until the user edits
  it: 7 and 8 offer an empty static field whose first edit replaces the recipient, 9-11 offer
  no field, and changing the type replaces any of them. None is flagged as empty; validating
  them stays with the host.
- **`recipientTypeDisabled` locks the recipient type** at its current value, leaving the
  recipient editable: Agents' rule for a tenant with group assignment off. `GuardrailBuilder`
  and `CustomGuardrailBuilder` forward it.

### Escalation slots

The escalation target is a host capability in both products, so every part of it is a slot
with a fallback:

| Slot | Replaces | Fallback without it |
| --- | --- | --- |
| `renderRecipientSearch(ctx)` | the User/Group directory autosuggest | an input on `value` + `displayName` |
| `renderStaticRecipient(ctx)` | the email / group-name editor (types 3/4/5/6); return `undefined` to fall through, `null` to render nothing | an input on `value`, or `assetName` for an asset recipient |
| `renderAppPicker(ctx)` | the escalation action app picker | a localized "picker unavailable" note |
| `escalateHelp` | content under the escalation grid | nothing |

`escalateHelp` is a node rather than a string because it is where a marketplace link goes, and
product URLs never ship in this package. `ctx.onChange` on `renderStaticRecipient` replaces the
recipient wholesale, which is how a host swaps the static and asset variants of one kind.

The field's `<label>` points at the built-in input, so a slot must name its own control with
`aria-labelledby={ctx.labelId}`. A control with no `error` prop of its own has to render
`ctx.error` beside it, inside what the slot returns; nothing else renders it.

### Three layouts

`EscalateActionFields` is separately exported because its layout is what hosts compose
differently:

| Props | Renders |
| --- | --- |
| `actionTypeSelect` (what the section passes) | the whole escalate grid: leading cell, three fields, `escalateHelp` |
| `asGridItems` | the three cells as a fragment, for a grid the host owns and where it places `escalateHelp` |
| neither | the three fields stacked, `escalateHelp` under them |

`className` merges onto whichever root it renders, and has no effect under `asGridItems`, which
renders no element of its own.

## GuardrailRulesSection

The rules of a custom guardrail. Either the guardrail is always enforced at a chosen stage
(before the tool, after it, or both), or its action runs only when every rule matches. A rule
has a type (`word` for strings, `number`, `boolean`), the tool fields it checks, an operator
filtered by the type, and a value, which `isEmpty` / `isNotEmpty` do without.

`CustomGuardrailBuilder` renders it inside the whole custom-guardrail screen. On its own the
section needs two props, and the fields the tool offers:

```tsx
import { GuardrailRulesSection, type GuardrailRule } from '@uipath/apollo-react/canvas/guardrails';

const [rules, setRules] = useState<GuardrailRule[]>([
  { $ruleType: 'always', applyTo: 'inputAndOutput' },
]);

<GuardrailRulesSection
  rules={rules}
  onRulesChange={setRules}
  fields={{ word: stringFields, number: numberFields, boolean: booleanFields }}
  onRequestAlwaysEnforce={openConfirmDialog} // optional
/>;
```

### Contract

- **Controlled, in the wire's own shape.** `rules` is the `rules` array both products persist,
  and `onRulesChange` carries the whole next list. Rules carry no ids, so rows are positional.
  The only local state is a number input's raw text while it has focus.
- **Always enforce is a rule, not a flag.** The switch is on while the list holds an `always`
  rule. Switching on leaves exactly one (an existing one keeps its stage); switching off keeps
  the field rules, or starts one fresh rule of the first type the fields serve. A stored list
  that mixes an `always` rule with field rules renders both, so it can be fixed, and
  `getGuardrailRulesErrorFields` reports it as `alwaysCombined`, as it does a second `always`
  rule (the stage select edits the first; switching off and on again leaves one).
- **The confirmation is an intent.** When switching on would drop a rule the user edited (one
  that differs from `createGuardrailRule` of its type), the section calls
  `onRequestAlwaysEnforce(next)` instead of `onRulesChange`: confirm in the host's own dialog,
  then apply `next`. Without the callback the switch applies at once, and with nothing to lose
  it applies at once either way.
- **Fields are data.** `fields` maps each rule type to the `{ input, output }` fields it may
  target. A type with no fields is not offered, and with none at all the guardrail can only be
  always enforced: the switch is locked on a lone `always` rule (any other stored list stays
  switchable, so it can be reduced to one). Omit `fields` when the tool has no schema: every type
  is then offered, targeting all fields. Pass `{ word, number, boolean }` explicitly rather than
  a `Record<string, …>` of groups, which TypeScript accepts without checking its values.
- **The built-in picker** offers All fields and the fields grouped by source, and its trigger
  summarizes the selection (All fields, the one field's name, or "N fields selected"); fields are
  picked and unpicked in the list. Picking one makes the selection specific, and unpicking the
  last returns it to all fields rather than leaving a selection that matches nothing. A picked
  field the schema no longer lists stays in the list, so it can still be unpicked. It stores
  `{ path, source, title? }` and nothing else from an option, and names a field by the offered
  title, then the stored one, then its path (shown on hover when it differs).
- **`selectionChips`** (off by default, on both components) also lists the picked fields under
  the trigger as removable chips, the way Flow shows them today.
- **`renderFieldSelector(ctx)` replaces the picker** of each rule; return `undefined` to fall
  through. The section still renders the label: name the host control with
  `aria-labelledby={ctx.labelId}`. `ctx.onChange` replaces the selector wholesale, and a slot
  that receives `ctx.error` owns rendering it.
- **A type change starts the rule over** (`changeGuardrailRuleType`): the field selection
  belonged to the old type's fields.
- **Errors are host-owned.** `GuardrailRulesErrors` is `{ rules?, perRule? }`: one section
  message and one `{ fields?, value? }` per rule, aligned with `rules` by index. Each renders as
  soon as it is present, so withhold the prop until a save attempt if that is when the host
  validates.
- **A rule's four fields follow the section's width**: stacked, two by two from 24rem, one row
  from 48rem. The section is its own container, so what counts is the width the host gives it.
- Requires an ancestor `TooltipProvider`.

### Save-time companions

The messages are the host's; which fields fail is not:

```ts
import {
  getGuardrailRuleErrorFields,
  getGuardrailRulesErrorFields,
} from '@uipath/apollo-react/canvas/guardrails';

const perRule = rules.map((rule) => {
  const failing = getGuardrailRuleErrorFields(rule); // 'fields' | 'value'
  return {
    fields: failing.includes('fields') ? fieldsRequiredMessage : undefined,
    value: failing.includes('value') ? valueRequiredMessage : undefined,
  };
});
const [section] = getGuardrailRulesErrorFields(rules); // 'required' | 'alwaysCombined' | 'invalidRules'
```

A word value that is only whitespace counts as empty. `createGuardrailRule(type)`,
`guardrailOperatorTakesValue(operator)` and `GUARDRAIL_RULE_OPERATORS` are exported for hosts
that build rules themselves.

### GuardrailFilterFieldSelector

The same picker for a filter action: which fields the guardrail removes. It is made for
`GuardrailActionSection`'s `filterContent`:

```tsx
<GuardrailActionSection
  action={action}
  onActionChange={setAction}
  showFilter
  errors={{ ...actionErrors, filterFields: undefined }}
  filterContent={
    <GuardrailFilterFieldSelector
      fields={allFields}           // { input, output }, any type; omit without a schema
      value={action.$actionType === 'filter' ? (action.fields as GuardrailFieldReference[]) : []}
      onChange={(fields) => setAction({ $actionType: 'filter', fields })}
      error={actionErrors.filterFields}
    />
  }
/>;
```

`GuardrailAction` keeps `filter.fields` as `unknown[]`, so the host narrows it. Pass the
`filterFields` message to the selector, which ties it to the trigger, and leave it off the
section's `errors`, or it renders twice. Without `fields` the selector says the tool has no
schema.

### Localization

Chrome strings resolve from `guardrails.rules.*` in the canvas catalog, plus the validator
form's `guardrails.form.more-information` for the info tooltip. `labels` is optional and partial
on both components; `GuardrailFilterFieldSelectorLabels` is a `Pick` of `GuardrailRulesLabels`,
so one object can serve both. Field names are data and arrive as titles on `fields`.

## GuardrailValidatorForm

Renders one editor per `GuardrailParameterDefinition`, covering the seven wire parameter
types:

| type | editor |
| --- | --- |
| `number` | numeric input with `min`/`max`/`step` |
| `text` | multiline textarea (`maxLength`) |
| `boolean` | switch |
| `enum` | single select (a stored value missing from `options` is kept as a synthetic option) |
| `enum-list` | toggleable chips inline for ≤8 options, otherwise the wind `MultiSelect` |
| `text-list` | repeated textarea rows with Add/Remove (`maxItems`, `maxLength`) |
| `map-enum` | one numeric input per key selected in the sibling `keySource` enum-list, with `min`/`max`/`step`. Unstated ones fall back to `0`/`1`/`0.1` for the input's arrows only, as both legacy editors did: the definition stays unbounded, so `getOutOfRangeParameterIds` never rejects a typed value outside them |

```tsx
import {
  GuardrailValidatorForm,
  getRequiredEmptyParameterIds,
  seedGuardrailParameters,
} from '@uipath/apollo-react/canvas/guardrails';

const [parameters, setParameters] = useState(() =>
  seedGuardrailParameters(definition.parameters, existingGuardrail?.validatorParameters)
);

<GuardrailValidatorForm
  parameterDefinitions={definition.parameters}
  parameters={parameters}
  onChange={setParameters}
  errors={errors}                 // Record<paramId, message> — host-owned validation
  onClearError={clearParamError}
/>;
```

Requires an ancestor `TooltipProvider` (for the per-parameter info tooltips).

The controlled contract above is this family's, not `MetadataForm`'s: the form owns its own
state and exposes a plugin seam, so the translation lives in one named place,
`useMetadataFormBridge`. Nothing else in the family reaches into `context.form`.

### Contract

- **Fully controlled values; validation is shared.** The host owns values (`parameters` +
  `onChange`). Validation runs on both sides, and the split is deliberate:
  - *The form* declares `required`/`min`/`max` from the parameter definitions and its resolver
    evaluates them, with messages from the label catalog so they translate. A field can
    therefore show an error with no `errors` entry at all. **When** it reports is `validateLive`:
    on by default, since a host mounting `GuardrailValidatorForm` standalone has no save of its
    own and nothing else would validate. `GuardrailBuilder` passes its own post-save-attempt
    flag instead, so inside the dialog parameters stay quiet until the first failed Save and
    then go live — the same gate the name, scope and action fields have always used.
  - *The host* owns anything the form cannot know — domain rules, and the save-time gate.
    Compute required-field errors with `getRequiredEmptyParameterIds(definitions, parameters)`
    and out-of-range values with `getOutOfRangeParameterIds(definitions, parameters)`, gate
    Save on both, and map the returned ids to your own localized messages. The component
    renders `errors[id]` under the matching editor and calls `onClearError(id)` before
    `onChange` when that parameter is edited.

  **The host's verdict wins where they disagree** — a `text-list` of whitespace-only rows
  passes the array's `.min(1)` but counts as empty for `getRequiredEmptyParameterIds`. That
  precedence is pinned by a test rather than left to whichever ran last. Gate Save on the host
  predicates: they are authoritative, and the resolver is there for live feedback while typing.
  They are also what fills the dialog on a failed Save, since the resolver is still held back at
  that instant — so keep computing them even though the resolver covers `required`/`min`/`max`.
- **Definitions arrive pre-resolved.** `label`, `tooltip` and `optionLabels` are display
  strings; this form resolves nothing and renders what it is handed. Two things can produce
  them: the host's own table, or the package's own [definitions layer](#definitions-layer),
  whose `enrichGuardrailDefinitions` resolves the built-in validators from the shared
  canvas catalog. Domain copy for a validator this package has not learned (a BYO manifest, a
  newly shipped backend parameter) still belongs to whoever ships it, and reaches the form the
  same way.
- **Preview options.** An enum's or enum-list's `previewOptions` (raw values, from the wire)
  read "(Preview)" after their label in the select, the multiselect list and the chip editor
  (`previewOptionLabel`), and an enum-list's carry a `Preview` chip on their row in a map-enum
  keyed by it (`previewOption`). `CentralizedGuardrailDetails` reads them the same way for a
  policy's values. Agents uses it for the PII entities behind `EnablePreviewPiiEntities` and for
  the Detection scope options that read files.
- **No product types cross the boundary.** `GuardrailValidatorParameter` structurally mirrors
  the wire shape both products persist, so host unions assign cleanly in both directions.
- **Per-parameter override.** `renderParameter(ctx)` replaces the editor for any parameter
  (return `undefined` to fall through). `ctx.onValueChange` upserts the parameter;
  `ctx.onParametersChange` replaces the whole array for overrides that persist sidecar
  parameters (e.g. a model picker storing connection metadata).
- **Per-parameter footer.** `parameterFooters` maps a parameter id to a node rendered directly
  below that parameter's editor, overridden or not (`GuardrailBuilder` puts file support under
  `detectionScope` this way). A nullish or `false` entry renders nothing and takes no space, so a
  footer can come and go with a value; ids with no definition are ignored.

### Save-time companions

The editors never prune or drop values while typing; reconcile at save time:

```ts
import { dropEmptyOptionalParameters, syncMapEnumParameters } from '@uipath/apollo-react/canvas/guardrails';

const cleaned = dropEmptyOptionalParameters(
  syncMapEnumParameters(parameters, definition.parameters),
  definition.parameters
);
```

- `syncMapEnumParameters` rebuilds every `map-enum` value so its keys exactly match the
  current `keySource` selection (preserving user edits, then per-key defaults, then `min`).
  It mirrors the map-enum editor's key resolution — keeping the two in one package is the
  point: they must never drift.
- `dropEmptyOptionalParameters` removes optional parameters left `''`/`[]`, which runtimes
  reject at publish time.
- `seedGuardrailParameters` builds the initial value array from definitions (editing passes
  the stored values through verbatim), coercing `null` defaults to the union's value types.

### Localization

The component's own chrome strings (placeholders, Add, aria labels) localize through the
package's standard lingui setup: `useSafeLingui` with explicit `guardrails.*` ids and English
defaults, translations in the shared canvas catalog (`src/canvas/locales/*.json`, delivered by
the l10n sync; `ru` falls back to English per key). Without a lingui provider the components
render the English defaults — mount `ApI18nProvider component="canvas"` (from
`@uipath/apollo-react/i18n`) for translations. `labels` overrides individual strings and wins
over the catalog. The resolver's own messages (`requiredError`, `minError`, `maxError`) are
part of that catalog: the schema declares those constraints, so the messages ship with the
component rather than arriving through `errors`. Domain messages still belong to hosts and
come in via `errors`.

Localized template strings that cross into plain-string APIs (dialog titles, the text-list
remove label consumed by wind's `formatTemplate`) are ICU messages formatted with sentinel
values, so they come back carrying the `{{token}}` convention — see `TEMPLATE_TOKENS` in
`i18n.ts`.

### Consuming from a shadow-DOM host (Agents stage 2)

Radix overlays (the enum select, the enum-list popover, tooltips) portal to `document.body`
by default and escape shadow roots; wrap the form's subtree with `PortalContainerProvider`
and inject the compiled canvas stylesheet
(`@uipath/apollo-react/canvas/styles/tailwind.canvas.css?inline` — its Tailwind build scans
this directory) into the shadow root (see `AgentCanvasEditor` in `frontend-sw` for the
`?inline` injection precedent). `@uipath/apollo-wind` must resolve to a single copy alongside
apollo-react's own pin, or Radix contexts and CSS duplicate.

## GuardrailScopeSelector

Where a guardrail applies: a chip group over the three scopes (Agent, LLM calls, Tools) and,
once Tools is on, a second group for the tools it targets. The value is a `GuardrailSelector`,
`{ scopes, matchNames? }`.

`GuardrailBuilder` renders it for agent-level guardrails (`scope="Agent"`). It is also
exported for hosts that build their own editor, where it needs two props:

```tsx
import { GuardrailScopeSelector } from '@uipath/apollo-react/canvas/guardrails';

const [selector, setSelector] = useState<GuardrailSelector>({ scopes: ['Agent'] });

<GuardrailScopeSelector
  selector={selector}
  onChange={setSelector}
  availableToolNames={toolNames}   // omit it and the Tools scope is not offered
  allowedScopes={definition.allowedScopes}
/>;
```

### Contract

- **`onChange` carries the whole next selector**, and `matchNames` only while Tools is
  selected: turning Tools on targets every name in `availableToolNames`, turning it off drops
  the list. The component stores nothing and validates nothing.
- **Tools needs tools.** With `availableToolNames` empty or omitted the Tools chip is not
  offered, and a selector that already includes Tools has it stripped through `onChange` as
  soon as it renders, so no invalid state survives that the user cannot see or fix. A host
  whose tool list loads asynchronously should mount the selector once the list is known.
- **`allowedScopes` narrows what is offered**, typically to a definition's `allowedScopes`. It
  filters the chips only: a scope already in the value stays there.
- **`lockSingleScope` locks a lone allowed scope** once the value is exactly that scope, as
  Agents' legacy builder does; without it the chip toggles off and nothing is left to save.
  While the value also holds a scope the definition no longer allows, the chip stays clickable
  and a click replaces the value with the allowed scope, which then locks; untouched, the stale
  value is saved as stored, as in legacy. `GuardrailBuilder` forwards it.
- **`disabledScopes` disables single chips**, where `lockSingleScope` disables them all. A
  disabled scope still in the value stays clickable, so it can be deselected. `disabledScopesHint`
  renders under the chips, linked through the group's `aria-describedby`, while one of the
  disabled scopes is offered: a disabled button gets no hover, so a tooltip on the chip would
  never show. `GuardrailBuilder` passes both for a mask action (LLM calls), and for fail & retry and
  user confirmation (Agent and LLM calls).
- **Only known tools render.** A `matchNames` entry missing from `availableToolNames` stays in
  the value, unseen; pruning renamed or deleted tools is the host's sync, not this component's.
- **Errors are host-owned.** `GuardrailScopeSelectorErrors` is the selector slice of
  `GuardrailBuilderErrors` (`scopes`, `toolNames`), and each message renders as soon as it is
  present, so a host that shows errors only after a save attempt withholds the prop until
  then. `getGuardrailSelectorErrorFields(selector)` says which of the two fail; the builder's
  own wording is `scopesRequiredError` / `toolsRequiredError` on `useGuardrailBuilderLabels()`.
- **`labels` is optional and partial**, resolved from the canvas lingui catalog through
  `useGuardrailScopeSelectorLabels`. `GuardrailScopeSelectorLabels` is a `Pick` over the
  builder's keys and reads the same `guardrails.builder.*` ids, so a full
  `GuardrailBuilderLabels` is accepted here and neither path can word a string differently.
- **Each chip group is a named `role="group"`** (its label, via `aria-labelledby`) with its
  error linked through `aria-describedby`; the chips are toggle buttons. Nothing portals, so no
  `TooltipProvider` or portal container is needed.
- `className` merges onto the root, `data-slot="guardrail-scope-selector"`.

## Built on the forms/ MetadataForm stack

`GuardrailValidatorForm` is not a form renderer of its own: internally it is
`buildGuardrailFormSchema(definitions, labels)` + the package's `MetadataForm`
(`components/forms/`: `FormSchema` → `MetadataForm` → `field-renderer`), mounted with
`container="div"`. The public contract above is the adapter boundary — hosts never see the
schema.

`MetadataForm` owns its own state; it has no controlled-host props. An earlier revision of
#1107 added some (`values`, `onValuesChange`, `errors`, `disableValidation`) and they were
removed in review, because they existed to route around features the schema contract already
declared. The translation from this family's controlled contract onto the primitive therefore
lives in one named place, `useMetadataFormBridge`, which is a `FormPlugin` that:

- registers the guardrail-owned custom components from the first paint (`FormPlugin.components`);
- pushes host `parameters` in with `context.form.setValue`, structurally compared so an echo of
  the form's own emission performs no write and focus/cursor survive;
- pushes host `errors` in as `type: 'external'`, cleared only when the prop drops them;
- reports user edits out through `onValueChange`, suppressed while the hook is itself writing.

Validation is live rather than disabled: `buildGuardrailFormSchema` declares `required`/`min`/
`max` with messages from the label catalog (so they translate), and the host's own predicates
(`getRequiredEmptyParameterIds`, `getOutOfRangeParameterIds`) run alongside, reaching the form
as external errors. Where the two disagree — a `text-list` of whitespace-only rows passes the
array's `.min(1)` but counts as empty for the host — the host verdict is what the user sees;
`guardrail-validator-form.test.tsx` pins that.

How each parameter type maps:

| parameter type | rendering |
| --- | --- |
| `number` | field type `number` |
| `text` | field type `textarea` (`minRows`, `maxLength`) |
| `boolean` | field type `switch` |
| `enum` | field type `select` (synthetic option appended for a stale stored value) |
| `enum-list` > 8 options | field type `multiselect` |
| `enum-list` ≤ 8 options | custom component `guardrail-enum-list-chips` (`GuardrailChip` toggles in a `FieldShell`) |
| `text-list` | field type `string-list` (added to forms/ for this convergence — generic) |
| `map-enum` | custom component `guardrail-map-enum` (reads the `keySource` sibling via the form context) |
| any id claimed by `renderParameter` | custom component `guardrail-render-parameter` (the bridge that mounts the host's node and exposes `onValueChange`/`onParametersChange`) |
| any id with a `parameterFooters` entry | an extra display-only row after it, custom component `guardrail-parameter-footer`, named `guardrail-footer:<id>` so it never reaches the host |

Why the four custom components stay guardrail-owned: the chip-toggle UX is a product
decision (small option sets read better as chips than a dropdown), `map-enum` derives its
rows from a sibling field's live selection, and `renderParameter` and `parameterFooters` are
host seams — all four are exactly what `type: 'custom'` + component registration exists for.

Adapter invariants (guarded by the `controlled contract` tests in
`guardrail-validator-form.test.tsx`):

- Emissions upsert only the edited parameter into the host's current array — untouched
  defaults never leak in, and parameters without a matching definition (sidecars written via
  `onParametersChange`, e.g. `byomConnectionId`) never enter the form and round-trip
  untouched.
- A synchronous host echo of the emitted array is a no-op (per-field deep-equal guard): no
  re-emission, focus and cursor survive. Hosts must echo synchronously from `onChange`.
- Values are coerced to the wire shape on emit (`coerceGuardrailParameterValue`): a cleared
  number input persists `0`, never `NaN`; text/enum never persist `null`.

**Rule for new work**: a new parameter editor extends `field-renderer` with a first-class
field type (when it's generic) or registers a custom component here (when it's
guardrail-shaped) — never a parallel renderer next to `MetadataForm`.
