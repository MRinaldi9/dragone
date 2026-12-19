# Filter Shells and the Table Integration Seam

One entry point, `@dragone/ui/filter`, exposes the four filter topologies the Sirio "Filtri" page
draws, plus the action bar and the two building blocks they project:

- **`FilterPanel`** (`<drgn-filter-panel>`): the inline topology. A collapsible shell that composes
  `NgpCollapsible` through `hostDirectives` and projects any filter content — typically a
  `TabContainer` — into the disclosure body. `[(open)]` tracks the state and `toggle()` drives it
  programmatically; `contentId` is the id of the content region so an external control can point
  `aria-controls` at it. `surface="subtle" | "base"` picks the tinted or the plain surface and is
  reflected as `data-surface` on the host.
- **`FilterDrawer`** (`<drgn-filter-drawer>`): the modal topology. It portals a private drawer panel
  through `NgpDialogManager`, so the body is a real `role="dialog"` with `aria-modal="true"`, the
  title in `ngpDialogTitle`, and escape / close-button dismissal. `[(open)]` mirrors the dialog
  back into the consumer's signal.
- **`FilterSidebar`** (`<drgn-filter-sidebar>`): the desktop sidebar topology, and the responsive
  composition of the two above. On `layout="desktop"` it renders an inline `role="region"` with its
  title and the projected content; on `layout="mobile"` the same content moves into `FilterDrawer`,
  opened through `[(mobileOpen)]`.
- **`FilterSummary`** (`<drgn-filter-summary>`): the summary strip. One `drgn-chip-input` per
  selected filter, `(itemRemove)` when a chip's remove button is clicked. The host stays rendered
  even with no items: a persistent, visually hidden `role="status"` paragraph announces the filter
  count, `data-empty` marks the empty state and `hidden` moves to the chip list so the live region
  keeps announcing (ESC-001).
- **`FilterActions`** (`<drgn-filter-actions>`): the action bar — a secondary reset button and a
  primary apply button, each with its own label and disabled input, emitting `(resetFilters)` and
  `(apply)`.
- **`FilterSectionTitle`** (`<drgn-filter-section-title>`): the heading of one filter section. It
  renders the title text and, when `popoverTitle` / `popoverDescription` are given, an info button
  (`infoButtonLabel`, default `Informazioni sulla sezione`) that opens the explanation in a
  portaled `NgpPopover`. Escape or an outside click dismisses it; without an explanation no trigger
  is rendered, so a plain section title costs no extra controls.
- **`FilterChipGroup`** (`<drgn-filter-chip-group>`): the horizontal container for projected
  `drgnChipSelected` filters. It exposes `role="group"` with an optional `ariaLabel` and reflects
  `overflow` (`'wrap' | 'scroll'`) as `data-overflow`: `wrap` grows onto multiple rows, `scroll`
  keeps one row and scrolls it horizontally.

Every shell composes the Primitives it needs (ADR-0001) and is a container, not a Field Control
(ADR-0004): filters are projected Signal Forms controls, not values the shells own. The only tokens
the shells consume are the `--drgn-filter-*` Component Tokens in `projects/dragone/ui/src/components.css`
(ADR-0003), each mapped to the Primitive Token it stands for.

## Considered Options

- **Four shells in one entry point (chosen)**: the design draws the same filters in a panel, a
  drawer, a sidebar and a summary strip; the shells differ in where the content lives, not in what
  filters are. One entry point keeps the shared tokens, the summary strip and the action bar in one
  place, and lets `FilterSidebar` compose `FilterDrawer` instead of duplicating it.
- **One shell with a `topology: 'panel' | 'drawer' | 'sidebar'` input**: the modal shell needs a
  dialog ref and a portaled panel, the inline one needs a disclosure; a discriminator would hide two
  unrelated lifecycles behind one input.
- **A field-control ("filter model") API owned by the shells**: it would tie the shells to one data
  shape and duplicate what Signal Forms already does for each projected control.
- **Shipping the table integration now**: the table entry point does not exist yet, so the seam is
  documented here rather than implemented.

## Consequences

- `FilterPanel` relies on `NgpCollapsible` for `data-open` / `data-closed`, the content id and
  `aria-controls`, but owns the open state API: `open` seeds the controlled value, `defaultOpen`
  seeds the uncontrolled one and `openChange` emits every `toggle()`. The Component also owns the
  surface, the padding tokens and `toggle()`. The action that toggles it is the consumer's, which
  is why `contentId` is public: a `TitleBarActionItem` with `expanded` and `controls` gets the
  matching `aria-expanded` / `aria-controls` attributes, and the panel exposes the id those point
  at.
- `FilterDrawer` keeps one dialog ref: it opens on `open === true`, closes on `open === false`, and
  closes the active dialog on destroy so a portaled panel never outlives its host. The panel itself
  is a private Component (not exported) so the dialog markup exists once, shared by `FilterDrawer`
  and `FilterSidebar`.
- `FilterSidebar` owns no markup of its own beyond the title: it renders the projected content in the
  inline region or hands it to `FilterDrawer`. `mobileOpen` is the drawer's `open`, so closing the
  drawer (button or escape) writes `false` back to the consumer.
- Accessibility notes, all inside Dragone templates and CSS (WCAG 2.2 AA): the sidebar and the
  summary expose `role="region"` with an accessibly named label; the summary's remove buttons take
  their name from `removeAriaLabel` and fall back to `Rimuovi <label>`; the drawer is a modal dialog
  with a labelled title and a labelled close button; the panel's content id is a real `id`, so
  `aria-controls` from the toggling control resolves. `FilterSectionTitle` owns the `NgpPopover`
  lifecycle, so the info button carries the accessible name from `infoButtonLabel` and the popover
  is dismissed by escape or an outside click, and `FilterChipGroup` is an explicitly labelled
  `role="group"` (WCAG 4.1.2) whose `overflow` never hides chips from assistive technology.
- `FilterPanel` animates its disclosure from the runtime height alias
  (`--drgn-runtime-filter-panel-height` mapped to the primitive's content height) over the shared
  motion tokens, and the drawer panel slides in from the trailing edge; both keep the
  reduced-motion override the tokens already define.
- Integration seam for the future `@dragone/ui/table` entry point: the shells emit state
  (`openChange`, `mobileOpen`, `resetFilters`, `apply`, `itemRemove`) and never fetch or store
  filters.
  The table will consume those signals reactively — one `FilterPanel` / `FilterDrawer` /
  `FilterSidebar` per table toolbar, `FilterSummary` fed from the table's active filter list, and
  `(apply)` / `(resetFilters)` writing into the table's filter signal. Because every shell is driven by
  `input()` / `model()` signals, the table can bind its filter state with `[(open)]`,
  `[(mobileOpen)]` and `(apply)` without an adapter, and can keep the summary in sync with the same
  `FilterSummaryItem[]` it renders. No API change is needed in this entry point when the table
  lands; the shells already accept the table's signals.

## A11y escalations (ADR-0005)

Escalations are recorded here until a shared escalation log exists; the rules are ADR-0005's:
implement the Sirio spec faithfully, track the limitation, never patch Primitive Tokens or specs.

- **ESC-001 — `FilterSummary`, WCAG 4.1.3 Status Messages (Serious).** The Sirio "Filtri" frames
  hide the summary entirely when no filter is selected, which removes the region and makes the
  removal of the last chip silent for screen-reader users: nothing in the accessibility tree
  changes to announce it. Dragone keeps the `FilterSummary` host rendered at all times and
  announces the count from a persistent, visually hidden `role="status"` paragraph
  (`Nessun filtro selezionato` / `1 filtro selezionato` / `N filtri selezionati`). The `hidden`
  attribute the spec implies now sits on the chip list instead of the host, so the live region
  stays in the tree — a deliberate, recorded deviation from the visual spec. Escalated to the Sirio
  design owners: the design needs an empty-summary state that keeps an announcement target in the
  DOM, or an explicit acknowledged silence. No Primitive Token or component spec was edited to work
  around it.
