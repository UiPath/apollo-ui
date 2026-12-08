# Canvas Consumer Guide

Two topics live here. The first part is the Tailwind CSS integration guide: Apollo React canvas components use [apollo-wind](../../../apollo-wind) (Tailwind CSS v4) for styling, and consumers need to wire the required CSS in a way that fits their application architecture. The second part, [Sequential view](#sequential-view), covers the vertical projection of the flow canvas and the compatibility contract hosts work against.

## Background

Canvas components import from `@uipath/apollo-wind` and use Tailwind utility classes (e.g., `p-4`, `bg-surface`, `text-foreground`, `border-border`). These utilities depend on:

1. **Tailwind CSS v4 utility class definitions** — the actual `.p-4 { padding: 1rem }` rules
2. **Apollo-core theme variables** (`--color-foreground`, `--color-border`, etc.) — defined per-theme on `body.light`, `body.dark`, etc.
3. **Apollo-wind bridge variables** (`--surface`, `--brand`, `--foreground`, etc.) — map semantic names to core variables, also scoped to theme selectors

### What apollo-react ships

Apollo-react exports a pre-compiled CSS file at:

```
@uipath/apollo-react/canvas/styles/tailwind.canvas.css
```

This contains all three layers above, compiled and minified (~160KB). It is **not** auto-injected — consumers must explicitly integrate it based on their architecture.

---

## Integration Patterns

### Pattern A: Standard App (no Shadow DOM)

**Example:** PO.Frontend — Rsbuild app with SCSS, styled-components, and MUI.

#### The challenge

Tailwind v4 wraps all utility classes in `@layer utilities`. Per the CSS specification, **un-layered CSS always takes precedence over layered CSS**, regardless of source order or specificity. If your app has un-layered styles (MUI, styled-components, global SCSS), they will override Tailwind utilities on any conflicting properties.

Simply importing the pre-compiled `tailwind.canvas.css` will not work — the utilities will be overridden by your existing styles.

#### Solution: Set up Tailwind CSS processing via PostCSS

By processing Tailwind at build time through PostCSS, Tailwind owns the CSS cascade from the top of your stylesheet. This ensures utility classes work correctly while your existing styles continue to function (un-layered styles still take precedence, which is desirable for your app's own components).

**1. Install dependencies**

```bash
npm install @uipath/apollo-wind postcss
```

**2. Create `postcss.config.js`** (project root)

```js
import apolloWindConfig from "@uipath/apollo-wind/postcss";

export default {
  plugins: [...apolloWindConfig.plugins],
};
```

Rsbuild automatically detects and uses `postcss.config.js` — no additional build config is needed.

**3. Create a CSS entry point** (e.g., `src/tailwind.css`)

```css
@import "@uipath/apollo-wind/tailwind.css";

/* Scan apollo-wind and apollo-react canvas components for Tailwind class usage */
@source "../node_modules/@uipath/apollo-wind";
@source "../node_modules/@uipath/apollo-react/dist/canvas";
```

The `@source` directives tell Tailwind which files to scan for class names. Only utilities actually used by these components are included in the output.

**4. Import in your app entry** (e.g., `bootstrap.tsx`)

```tsx
import "./tailwind.css";
```

Import it early, before component code, so the CSS is available when components render.

#### How specificity works after setup

| Style source | Layered? | Priority |
|---|---|---|
| MUI / styled-components | No (un-layered) | Highest — always wins |
| App SCSS / global CSS | No (un-layered) | High |
| Tailwind `@layer utilities` | Yes | Normal — wins over other layers |
| Tailwind `@layer base` | Yes | Low |
| CSS reset (`@layer reset`) | Yes | Lowest |

Apollo-wind components in the canvas use **only** Tailwind classes. As long as your app's MUI/styled-component styles don't target the same elements, there are no conflicts. The two styling systems coexist on separate parts of the DOM.

---

### Pattern B: Shadow DOM App

**Example:** Agents/frontend-sw — Emotion/MUI app rendering canvas inside a Shadow DOM boundary.

#### The challenge

Shadow DOM provides style encapsulation — CSS from the outer document does not apply inside a shadow root. This creates two problems:

1. **Utility classes must be injected into the shadow root.** Global `<style>` or `<link>` tags in the document head won't reach shadow DOM content.

2. **Theme CSS variables must be available inside the shadow root.** The apollo-core theme variables (`--color-foreground`, `--color-border`, etc.) are defined on `body.light` / `body.dark` in the outer document. CSS custom properties **do inherit** through the shadow DOM boundary, so these are available. However, the **bridge variables** (`--surface`, `--brand`, `--foreground`, etc.) are scoped to `.light` / `.dark` selectors in the Tailwind CSS — these selectors won't match inside the shadow DOM.

#### Solution: Inline CSS injection with theme class wrapper

**1. Import the pre-compiled CSS as an inline string**

Using your bundler's `?inline` query (Rsbuild/Vite):

```tsx
import TailwindCanvasCSS from "@uipath/apollo-react/canvas/styles/tailwind.canvas.css?inline";
```

**2. Ensure a theme class wrapper exists inside the shadow DOM**

The bridge variables are defined under selectors like `body.light, .light { ... }` and `body.dark, .dark { ... }`. For these to activate inside the shadow DOM, an ancestor element within the shadow root must have the appropriate theme class.

Add a wrapper element with `apollo-design` and the active theme class:

```tsx
// Inside your shadow DOM component
<div className={`apollo-design ${theme}`}>
  {/* Canvas and other content */}
</div>
```

The compiled CSS includes selectors for both `body.light` and `.apollo-design.light` (and their dark/hc variants), so this wrapper activates all theme variable definitions.

**3. Inject the CSS into the shadow root**

Using Emotion's `<Global>` component (if your Emotion cache targets the shadow root):

```tsx
<Global styles={[TailwindCanvasCSS, /* other CSS */]} />
```

Or by creating a `<style>` element directly:

```tsx
const styleElement = document.createElement("style");
styleElement.textContent = TailwindCanvasCSS;
shadowRoot.prepend(styleElement);
```

#### Variable resolution chain inside Shadow DOM

```
Outer document: body.light { --color-foreground: #273139; ... }
                          ↓ (CSS custom property inheritance)
Shadow root:    <div class="apollo-design light">
                  → .apollo-design.light { --color-foreground: #273139; }  (core vars, redundant but ensures availability)
                  → .light { --surface: var(--color-background); ... }     (bridge vars, NOW active)
                  → .bg-surface { background-color: var(--surface); }      (utility classes, NOW resolved)
```

#### Existing canvas variables

If you already use `@uipath/apollo-react/canvas/styles/variables.css` with shadow DOM re-scoping (as in `canvas-styles.utils.ts`), that pattern continues to work alongside the Tailwind CSS. The canvas variables (`--canvas-*`) and the bridge variables (`--surface`, `--brand`, etc.) are independent — both reference the same underlying `--color-*` tokens.

---

## Exported CSS files

| Export path | Contents | Use case |
|---|---|---|
| `@uipath/apollo-react/canvas/styles/tailwind.canvas.css` | Pre-compiled Tailwind utilities + theme variables (~160KB) | Shadow DOM consumers (inline import) |
| `@uipath/apollo-react/canvas/styles/variables.css` | Canvas-specific CSS variable mappings (`--canvas-*`) | All consumers (canvas component theming) |
| `@uipath/apollo-react/canvas/xyflow/style.css` | React Flow base styles | All consumers (canvas rendering) |
| `@uipath/apollo-wind/tailwind.css` | Tailwind CSS v4 entry point with Apollo theme | Standard apps via PostCSS processing |
| `@uipath/apollo-wind/postcss` | PostCSS plugin config export | Standard apps (postcss.config.js) |

## Troubleshooting

### Tailwind utility classes have no effect

**Symptom:** Elements have Tailwind classes (e.g., `p-4`) but the styles don't appear in DevTools, or appear but are overridden.

**Cause:** Un-layered CSS from MUI, styled-components, or global SCSS overrides `@layer utilities`.

**Fix:** Use Pattern A (PostCSS setup). Do not import the pre-compiled CSS directly in non-shadow-DOM apps.

### CSS variables are undefined inside Shadow DOM

**Symptom:** Elements show `var(--surface)` or `var(--color-foreground)` as undefined in computed styles.

**Cause:** Bridge variables are scoped to `.light` / `.dark` selectors that don't match inside the shadow root.

**Fix:** Add a wrapper element with the theme class inside the shadow DOM (see Pattern B, step 2).

### Borders or backgrounds look wrong

**Symptom:** Unexpected border colors or missing backgrounds on canvas components.

**Cause:** The Tailwind base layer includes `* { border-color: var(--color-border-de-emp) }` and `body { background-color: var(--background) }`. These may conflict with existing component styles.

**Fix:** These rules are in `@layer base`, so they lose to un-layered styles. If conflicts persist in Shadow DOM, override with more specific selectors in your injected CSS.

---

## Sequential view

`SequentialCanvas` is an n8n/Zapier-style vertical projection of the same flow graph, built on the existing `BaseCanvas`. It reuses the same node manifests, icons, execution status, validation badges, and theming as the flow view; only the layout is different. A `ViewSwitcher` lets the host toggle a canvas between the free-form `flow` layout and the vertical `sequential` layout.

### Projection model

The consumer keeps one canonical `nodes`/`edges` array. `SequentialCanvas` derives vertical geometry from graph structure and never writes that geometry back. Entering Flow through `prepareCanvasViewTransition` computes a deterministic left-to-right layout and updates only canonical presentation fields (`position` and container dimensions); ids, data, containment, handles, and edges are unchanged. Nodes added in Sequential are normalized during the same transition.

Sequential is not a symmetric conversion for every graph. `prepareCanvasViewTransition('sequential', ...)` returns a compatibility report with a `level` and an `editable` flag, and the guidance is three-way:

1. **Editable.** `level: 'exact'`, and also `level: 'degraded'` when the only issues are `multiple-roots` or `orphan`. These graphs render correctly and are recoverable by ordinary editing, so keep them fully editable. Locking the view as soon as a user has two disconnected steps would lock them out of the only view that flags the problem.
2. **Read-only.** A report containing a `cycle`, `unstructured-merge`, `cross-scope-edge`, or `duplicate-edge` issue (the rows marked "No" in the table under "Degraded graphs"). The slot-based mutation operations cannot express a safe splice across a `goto` connector, because a `goto` carries no insertion slot.
3. **Not supported.** `level: 'unsupported'`, which means malformed containment (a duplicate node id, a missing parent, or a parent cycle).

The component does not enforce any of this. The host reads `report.editable` and chooses the `mode` it passes to `SequentialCanvas`, which is what the example below does. Presentation-only nodes and edges can be excluded from the projection and preserved in the canonical graph.

### Availability

Everything ships from `@uipath/apollo-react/canvas`, the same entry point as the rest of the canvas. The component surface (`SequentialCanvas`, `SequentialCanvasProps`, `prepareCanvasViewTransition`, `ViewSwitcher`, `useCanvasViewMode`, `SequentialViewProvider`) and the pure projection engine (`analyzeSequentialCompatibility`, `projectSequence`, `layoutSequence`, the report types) are both re-exported from it. The projection engine follows the package's normal semver. The component surface is pre-GA: its props can still change between releases, and such changes are called out in the release notes.

Plan around that: the component's documented v1 limitations (see "Degraded graphs" below, plus bare branch owners that cannot be moved and loop-close edges that are not relocated) mean the props are still likely to change, so pin the package version if you adopt it early and read the release notes before upgrading. If you only need to reason about a graph rather than render it, depend on the projection engine and skip the component entirely: it is pure, has no xyflow or registry dependency, and is the more settled half of the two.

### Minimal usage

```tsx
import { useState } from 'react';
import { applyEdgeChanges, applyNodeChanges } from '@uipath/apollo-react/canvas/xyflow/react';
import {
  prepareCanvasViewTransition,
  SequentialCanvas,
  useCanvasNodeLayout,
  useCanvasViewMode,
  ViewSwitcher,
} from '@uipath/apollo-react/canvas';

function MyFlow({ initialNodes, initialEdges }) {
  const [view, setView] = useCanvasViewMode('my-flow.view');
  const [nodes, setNodes] = useState(initialNodes);
  const [edges, setEdges] = useState(initialEdges);
  const [report, setReport] = useState(undefined);
  // Derives containment from the node manifest; see "Containers" below.
  const { isContainerNode } = useCanvasNodeLayout();

  const changeView = (nextView) => {
    const transition = prepareCanvasViewTransition(nextView, nodes, edges, {
      // Required whenever the graph can hold containers.
      isContainerNode,
    });
    setNodes(transition.nodes);
    // Only populated when entering sequential. Recompute it whenever the graph
    // changes while sequential is on screen, or the advice below goes stale.
    setReport(transition.sequentialCompatibility);
    setView(nextView);
  };

  // The component never locks itself. The host decides, from `editable`.
  const mode = view === 'sequential' && report && !report.editable ? 'readonly' : 'design';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <ViewSwitcher value={view} onChange={changeView} />
      <SequentialCanvas
        view={view}
        mode={mode}
        nodes={nodes}
        edges={edges}
        onNodesChange={(changes) => setNodes((current) => applyNodeChanges(changes, current))}
        onEdgesChange={(changes) => setEdges((current) => applyEdgeChanges(changes, current))}
      />
    </div>
  );
}
```

`SequentialCanvas` supplies its own `ReactFlowProvider` and keeps one `BaseCanvas` mounted while `view` changes. For a worked example, including per-view pan save/restore and a live compatibility banner, see `SequentialCanvasStoryHarness` and the `InteractiveSequence` story. Note that pan is saved per view but zoom is not: it carries across the toggle from the view being left, so switching views reframes the graph without changing how far the user is zoomed in.

### Containers

`prepareCanvasViewTransition` needs to be told which nodes are structural containers, via `isContainerNode`. Pass it whenever the graph can hold a for-each, a scope, or any other node with a body. Take the predicate from `useCanvasNodeLayout()` rather than writing it by hand: it derives containment from the node manifest, which is the same source of truth the rest of the canvas uses.

The flow layout can otherwise only infer containment from "has at least one child in the nodes array", so a container whose body is **empty** is laid out as an ordinary node. It is never given container dimensions, and it contributes only a leaf-sized footprint to its own parent's required size. One container nested inside another is where that surfaces: the inner one is measured as a leaf but renders as a container, so it does not fit the box the layout built around it.

The result reads as broken containment rather than as bad sizing, because inserted nodes carry `extent: 'parent'` and xyflow re-clamps such a node into its parent's measured bounds on every measurement pass. A child larger than its parent is pulled to a position outside the parent's own origin, so the inner container appears to escape the outer one even though its `parentId` is correct throughout.

Containers are sized by the layout, not by xyflow: `expandParent` is deliberately never set, so a container's footprint comes from `prepareCanvasViewTransition` alone and there is one authority over it.

#### Parent ordering

xyflow requires every parent to appear **before** its children in the `nodes` array. When it doesn't, xyflow logs `Parent node <id> not found. Please make sure that parent nodes are in front of their child nodes in the nodes array.` and then leaves the child unparented for that pass: no `parentLookup` entry, and the child's relative `position` is used as an absolute one.

That reads as broken containment even though `parentId` is correct throughout. The container reports zero children, so it renders an empty body with the "+ Add step" affordance; dragging it leaves its children behind; and the children sit at coordinates unrelated to the box they belong to.

Neither the projection nor the flow layout notices, because both bucket by `parentId` and are order-independent, so a mis-ordered graph projects and lays out perfectly and only misrenders. `prepareCanvasViewTransition` therefore repairs the order when entering flow view (`orderNodesParentsFirst`), and moves are forwarded as a single `replace` so React Flow applies them in place instead of appending a container behind its own children.

### Sequenced containers

A flow canvas can show one container's body as the bar stack inside its own frame while everything outside stays a flow. Render `SequentialCanvas` with `view="flow"` and pass `sequencedContainerIds` (plus `onSequencedContainerIdsChange` to own the state; omit it and the canvas holds the choice itself). `ContainerNode` shows a flow/sequence switch in its header when it renders inside such a canvas.

Inside a sequenced frame the children render as bars parented to the container and are not draggable: the frame is the unit that moves in the outer flow. The frame is sized to the stack, its children's canonical positions are never written, and selection, renames, and inserts from the plus buttons go through the usual `onNodesChange` / `onEdgesChange`. The canvas mounts the Add Node panel itself in design mode while any container is sequenced, so a host must not render a second `AddNodeManager` in that case. Only adds started from a plus inside a sequenced body are treated as sequence inserts; an ordinary add from a handle elsewhere on the flow canvas passes through that panel untouched and keeps the placement it was given.

Every sequenced body shows step numbers and expand/collapse chevrons in a gutter inside the frame, numbered from 1 per container. Collapse uses the same `collapsedStepIds` as the whole-canvas sequence (held internally when `onCollapsedStepIdsChange` is absent), and the frame shrinks to the visible rows. Nested steps render as indented bars of the outer frame: a for-each inside a sequenced container is one of its rows, not a frame of its own, so its header switch is hidden while the outer body is a sequence.

**Runtime containers.** A container manifest with `display.container.kind: 'runtime'` (`RUNTIME_CONTAINER_KIND`) and no inner-boundary handles is self-contained (`isSelfContainedContainerManifest`; the story manifest also sets `badge: false`). A container of any other kind is never self-contained, even with no inner handles. Nothing wires the frame to its first or last step, so its sequence opens with its own "Workflow start" row, and a trigger inside the body folds into that row. The start row's "Add trigger" calls `onAddTrigger(containerId)`, so the same prop serves the whole-canvas start row (called without an argument) and every runtime container. In flow presentation, adding the first step to an empty runtime container creates an unconnected child; that empty-state add needs the host's `AddNodeManager`, as other flow-view adds already do, because the canvas mounts its own only while some container is sequenced.

Limits: move, delete, and keyboard navigation inside a frame are not available yet; a populated body whose last step has no continuation output (an If whose source handles are all lanes) offers no trailing "Add step", since appending there would add a lane; children the projection excludes (sticky notes, artifact resources) keep their flow positions inside the frame.

### Artifact nodes

Resources wired to a step through artifact handles (agent tools, context, memory, escalation) are not steps. By default any node whose manifest handles are all `handleType: 'artifact'` is excluded from the projection, listed in the report's `preservedOnlyNodeIds`, and rendered on the owning step's bar as attachment chips instead. The artifact edges themselves are never drawn as connectors and are listed in `preservedOnlyEdgeIds`. Toggling back to flow view returns the resources and their edges untouched. A host-supplied `isSequenceNode` replaces this default entirely, so a host that projects resources as rows must also exclude sticky notes itself.

Deleting a step in sequential view removes its artifact edges with it and leaves the resource nodes in canonical state, which matches deleting the step in flow view.

### Triggers

A start node (the first-run type, or any manifest in the `trigger` category) has no row of its own: it folds into the "Workflow start" row, and its edge into the first step is not drawn as a connector. The edge is still part of the graph the view edits. Inserting a step above the first one splits the trigger's edge, and moving the first step re-points it, so the trigger always fires whichever step is first in the list. A host that drives the pure engine directly reads these edges from `projection.startEdges`; `insertAtSlot` and `moveSubtree` already account for them.

### Degraded graphs

Not every graph is a clean, structured sequence. The projection degrades gracefully instead of failing:

| Shape | Issue code | Rendering | Still editable? |
|---|---|---|---|
| Multiple roots or disconnected components | `multiple-roots` | Stacked lanes ordered by flow-view y | Yes |
| Orphans (no sequence edges at all) | `orphan` | A de-emphasized trailing section after the terminal placeholder | Yes |
| Unstructured merge (a node with more than one incoming edge) | `unstructured-merge` | Placed under its first incomer; the extra incoming edge draws a dashed goto connector | No |
| Cycles other than a loop's `loopBack` handle | `cycle` | A dashed, arrowless goto connector closes the cycle | No |
| An edge that crosses from one container scope into another | `cross-scope-edge` | A dashed goto connector between the two rows | No |
| Two edges between the same pair of handles | `duplicate-edge` | The first edge is kept; the duplicate is ignored by the projection | No |

Nothing is dropped from the picture. Every node renders: the cycle guard prevents infinite recursion, and unreachable or disconnected nodes are always appended as trailing rows. Every sequence edge renders too: an edge the structured walk cannot place as a spine step, a lane, or a merge-back (a second continuation edge out of a node whose branches are declared by its manifest, an edge into another container's scope, an unreachable fan-in) is drawn as a dashed goto connector after the walk, so the rendering never hides wiring that exists in canonical state. The compatibility report is still the authoritative place to look: read its `issues` rather than inferring health from the picture. The toggle is never blocked, and rendering is independent of editability. A read-only degraded graph is still worth showing, since seeing the dashed goto connector is how a user finds the structure to fix.

Both CSS delivery patterns described earlier in this guide (PostCSS scanning and precompiled Shadow DOM injection) cover the sequential view's markup with no extra configuration, since it is built entirely from Tailwind utility classes scanned from this package's `dist/canvas`.
