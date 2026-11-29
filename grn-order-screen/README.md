<p align="center">
  <img src="../assets/readme/banners/grn-order-screen.svg" alt="GRN Order Screen: a Canvas app built through the Canvas Authoring MCP and verified with Playwright" width="100%">
</p>

**A retail order-taking screen rebuilt from an architect's design as a Power Apps Canvas app on Dataverse, authored end to end with Claude Code through the Canvas Authoring MCP server, and verified in the published app with Playwright.**

<p>
  <img src="https://img.shields.io/badge/Canvas%20App-742774?style=flat-square" alt="Canvas App">
  <img src="https://img.shields.io/badge/Dataverse-088142?style=flat-square" alt="Dataverse">
  <img src="https://img.shields.io/badge/Power%20Fx-742774?style=flat-square" alt="Power Fx">
  <img src="https://img.shields.io/badge/Claude%20Code-D97757?style=flat-square" alt="Claude Code">
  <img src="https://img.shields.io/badge/Canvas%20Authoring%20MCP-1F2937?style=flat-square" alt="Canvas Authoring MCP">
  <img src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright">
</p>

<p align="center">
  <img src="docs/images/hero-desktop.webp" alt="The order screen: product list with search and filters, new order form, three cart lines and totals of $327.15, $35.99 and $363.14" width="100%">
</p>

## The brief

A technical assignment for a Senior Power Apps role: rebuild the architect's [reference screen](docs/images/reference.webp) in Canvas, backed by Dataverse. It would be judged on pixel fidelity, layout, data handling, delegation, formula efficiency and clean structure.

I set myself one more rule: **no clicking it together.** Every control, formula and component was written as `.pa.yaml` by Claude Code and applied to the live app through the **Canvas Authoring MCP server**, then proven in the real published player with Playwright.

## Results

| | |
|---|---|
| ✅ **Exact totals** | Seed cart reproduces the design: $118.75 + $158.00 + $50.40 → **$327.15 · $35.99 · $363.14** |
| ✅ **Zero delegation warnings** | Product search runs fully in Dataverse; App Checker reports 0 issues |
| ✅ **Zero accessibility errors** | Down from 52 on the first pass |
| ✅ **Order flow 14/14** | Playwright: remove → search → add → qty → discount → **Create Order** → order + 3 lines verified in Dataverse |
| ✅ **Responsive, measured** | 6 viewports from 390 to 1920 px: no truncated text, no overflow, no stray scrollbars |
| ✅ **No hard-coded values** | Every colour, size, space and radius comes from named formulas in `App.Formulas` |

## How it was built

<p align="center">
  <img src="docs/images/pipeline.webp" alt="Pipeline: reference design to Claude Code, which drives Dataverse scripts and the Canvas Authoring MCP; the MCP writes to Studio, the app is published, Playwright measures it and feeds defects back to the MCP; the design skills inform Claude Code" width="100%">
</p>

<details>
<summary>Diagram source (Mermaid)</summary>

```mermaid
flowchart LR
    A["Reference design"] --> B["Claude Code<br/>plan · tokens · schema"]
    B --> C["Dataverse<br/>Web API scripts"]
    B --> D["Canvas Authoring MCP<br/>describe · compile · sync"]
    D --> E["Power Apps Studio<br/>live coauthoring"]
    E --> F["Published app"]
    F --> G["Playwright<br/>probe · flow test"]
    G -- "measured defects" --> D
    H["Design skills<br/>impeccable · Emil Kowalski"] -.-> B
```

</details>

| Tool | What it actually did |
|---|---|
| **Claude Code + Canvas Authoring MCP** | Described every control before using it, wrote the screen, 3 components and `App.Formulas` as YAML, and validated each change with `compile_canvas`, the App Checker and the accessibility checker before it reached Studio. |
| **Playwright** (`playwright-cli`) | Measured every control by its `data-control-name` at 6 viewports, ran the order flow with assertions, and captured the screenshots and GIF on this page. |
| **impeccable** design skill | Set the design rules translated for Canvas: hierarchy, a 4-point spacing rhythm, AA contrast, and the states a static design can't show (empty cart, validation, disabled actions). |
| **Emil Kowalski** design skill | Shaped the interaction details Canvas can express: immediate feedback (live totals, a live `0 / 500` counter), consistent press and focus states, aligned money columns, no animation on frequent actions. |
| **Dataverse Web API** (Node, token at runtime only) | Created the publisher, solution, choices, 4 tables, relationships and key, seeded the data, and verified the saved order. |

## One app, three devices

<p align="center">
  <img src="docs/images/devices.webp" alt="The same order screen on desktop, tablet and phone" width="100%">
</p>

| Width | Layout |
|---|---|
| ≥ 1000 px | The reference layout, scaled with the window (up to 1.4×), and shrunk to fit short laptop screens |
| < 1000 px | Cards stack, the page scrolls, the nav becomes an icon rail |
| < 600 px | Phone: no rail, short title, stacked fields, cart lines wrap |

## The order flow, end to end

<p align="center">
  <img src="docs/images/order-flow.gif" alt="Order flow: seed cart, remove Robusta, search, add, set quantity and discount, create order, success notification, empty state" width="100%">
</p>

## Screens in detail

| | |
|---|---|
| <img src="docs/images/02-search.webp" alt="Search by name or code"> **Delegated search** by name or product code | <img src="docs/images/07-category-filter.webp" alt="Category filter open"> **Category and brand filters** from Dataverse choices |
| <img src="docs/images/03-discount-picker.webp" alt="Discount picker on a cart line"> **Per-line discount**, totals update instantly | <img src="docs/images/04-ready-to-submit.webp" alt="Notes with live counter and matching totals"> **Live 0/500 notes counter**, totals match the design |
| <img src="docs/images/05-order-created.webp" alt="Order created notification"> **Create Order**: header + 3 lines in one bulk write | <img src="docs/images/06-empty-state.webp" alt="Empty cart state"> **Designed empty state**, actions disabled until valid |

<p align="center"><img src="docs/images/08-phone-cart.webp" alt="Phone cart with wrapped lines" width="320"></p>

## Data model

<p align="center">
  <img src="docs/images/erd.webp" alt="Entity relationship diagram: product and sales order line (restrict delete), sales order and sales order line (parental cascade), warehouse and sales order (restrict delete), with each table's columns" width="100%">
</p>

<details>
<summary>Diagram source (Mermaid)</summary>

```mermaid
erDiagram
    grnai_product ||--o{ grnai_salesorderline : "Restrict delete"
    grnai_salesorder ||--o{ grnai_salesorderline : "Parental (cascade)"
    grnai_warehouse ||--o{ grnai_salesorder : "Restrict delete"
    grnai_product { string productcode "10 chars, alternate key" choice category choice brand currency unitprice image image }
    grnai_salesorder { autonumber name "SO-000001" date deliverydate choice ordertype memo notes "500" currency subtotal currency tax currency grandtotal }
    grnai_salesorderline { int qty currency unitprice "price snapshot" decimal discountpct currency linetotal }
    grnai_warehouse { string name string code }
```

</details>

<p align="center">
  <img src="docs/images/solution.webp" alt="The GRN Order Screen solution: the canvas app, three choices and four tables" width="100%">
</p>
<p align="center">
  <img src="docs/images/relationships.webp" alt="Sales Order Line relationships: Order to Sales Order and Product to Product, many-to-one" width="100%">
</p>

## Engineering highlights

**Delegation that holds.** The category and brand filters resolve to choice values once. The "All" branch sits *outside* `Filter`, so each branch is a pure Dataverse query:

```powerfx
With({ cat: LookUp(Choices('GRN AI Product Category'), Text(Value) = drpCategory.Selected.Label).Value },
    If(IsBlank(cat),
        Filter(Products, StartsWith(grnai_name, txtSearch.Text) || StartsWith(grnai_productcode, txtSearch.Text)),
        Filter(Products, (StartsWith(grnai_name, txtSearch.Text) || StartsWith(grnai_productcode, txtSearch.Text)) && grnai_category = cat)))
```

**One bulk write for the lines.** The header is created first, then every cart line in a single `Patch`, all inside `IfError` with user feedback:

```powerfx
Patch('Sales Order Lines', ForAll(colCart, Defaults('Sales Order Lines')), ForAll(colCart, { grnai_Order: gblLastOrder, grnai_Product: Product, grnai_qty: Qty, … }))
```

**Responsive from tokens, not per control.** `ViewW = App.Width / UnitsPerPx`, `IsPhone`, `IsCompact` and `Scale` live in `App.Formulas`, so 109 sizes respond together.

## What's in this folder

```
src/          Screen, 3 components and App.Formulas (.pa.yaml)
dataverse/    Schema spec, seed data and images, Web API scripts (create, seed, verify)
tests/        Playwright: responsive probe, order flow, cache handling, captures
docs/         Deviations from the reference, full engineering log, images
```

Deviations from the design are listed with reasons in [`docs/DEVIATIONS.md`](docs/DEVIATIONS.md). The step-by-step log, including every error and fix, is in [`docs/BUILD_LOG.md`](docs/BUILD_LOG.md).
