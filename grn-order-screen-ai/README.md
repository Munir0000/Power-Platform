<p align="center">
  <img src="../assets/readme/banners/grn-order-screen-ai.svg" alt="GRN Order Screen: a Canvas app built through the Canvas Authoring MCP and verified with Playwright" width="100%">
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

## Contents

1. [The order flow, end to end](#1-the-order-flow-end-to-end)
2. [Results](#2-results)
3. [Reusable components](#3-reusable-components)
4. [Screenshots](#4-screenshots)
5. [Solution](#5-solution)
6. [Data model](#6-data-model)

---

## 1. The order flow, end to end

<p align="center">
  <img src="docs/images/order-flow.gif" alt="Order flow: seed cart, search, set quantity and discount, create order, success notification, empty state" width="100%">
</p>

| Step | |
|---|---|
| **1 · Open the order step.** The cart is seeded with three products and reproduces the design's totals exactly. | <img src="docs/images/flow-01-seed-cart.webp" alt="Seed cart with totals 327.15, 35.99 and 363.14"> |
| **2 · Find a product.** Search by name or product code; the query runs in Dataverse (fully delegated). | <img src="docs/images/flow-02-search.webp" alt="Search for Robusta returns two products"> |
| **3 · Set quantity and discount.** Each line has its own discount; line and order totals update instantly. | <img src="docs/images/flow-03-discount-picker.webp" alt="Discount picker open on the Robusta line"> |
| **4 · Add delivery details.** Date, order type, warehouse and notes with a live 0/500 counter. Create Order stays disabled until the form is valid. | <img src="docs/images/flow-04-ready-to-submit.webp" alt="Notes filled in, totals match the design"> |
| **5 · Create the order.** The header and all lines are saved in one bulk write, with a confirmation message. | <img src="docs/images/05-order-created.webp" alt="Order SO-001004 created with 3 lines"> |
| **6 · Ready for the next order.** The form resets to a designed empty state with $0.00 totals. | <img src="docs/images/flow-06-empty-state.webp" alt="Empty cart with zero totals"> |
| **7 · Saved in Dataverse.** The order and its three lines, as stored. | <img src="docs/images/data-orders.webp" alt="Sales Orders table data in Dataverse"> |

## 2. Results

| | |
|---|---|
| ✅ **Exact totals** | Seed cart reproduces the design: $118.75 + $158.00 + $50.40 → **$327.15 · $35.99 · $363.14** |
| ✅ **Zero delegation warnings** | Product search runs fully in Dataverse; App Checker reports 0 issues |
| ✅ **Zero accessibility errors** | Down from 52 on the first pass |
| ✅ **Order flow 14/14** | Playwright: remove → search → add → qty → discount → **Create Order** → order + 3 lines verified in Dataverse |
| ✅ **Responsive, measured** | 6 viewports from 390 to 1920 px: no truncated text, no overflow, no stray scrollbars |
| ✅ **No hard-coded values** | Every colour, size, space and radius comes from named formulas in `App.Formulas` |

**How it was built.** No clicking it together: every control, formula and component was written as `.pa.yaml` by Claude Code, applied to the live app through the Canvas Authoring MCP server, and proven in the published player with Playwright.

<p align="center">
  <img src="docs/images/pipeline.webp" alt="Pipeline: reference design to Claude Code, which drives Dataverse scripts and the Canvas Authoring MCP; the MCP writes to Studio, the app is published, Playwright measures it and feeds defects back to the MCP; the design skills inform Claude Code" width="100%">
</p>

| Tool | What it did |
|---|---|
| **Claude Code + Canvas Authoring MCP** | Wrote the screen, 3 components and `App.Formulas` as YAML; validated every change with `compile_canvas`, the App Checker and the accessibility checker |
| **Playwright** | Measured every control at 6 viewports, ran the order flow with assertions, captured every image on this page |
| **impeccable** · **Emil Kowalski** design skills | Hierarchy, 4-point spacing, AA contrast, empty and disabled states; instant feedback, consistent press and focus states, aligned money columns |
| **Dataverse Web API** | Created the publisher, solution, choices, 4 tables, relationships and key; seeded the data; verified the saved order |

## 3. Reusable components

The screen is assembled from three canvas components, plus shared design tokens and functions in `App.Formulas`. Each component adapts to the window width by itself, so desktop, tablet and phone use the same component. Source: [`src/Components`](src/Components).

### cmpHeader: visit header

<img src="docs/images/comp-header-desktop.webp" alt="cmpHeader on desktop: visit date and time, Customer 360, Back and Next Step" width="100%">

<table>
<tr>
<td width="66%"><img src="docs/images/comp-header-tablet.webp" alt="cmpHeader on tablet: shorter date, Customer 360 becomes an icon button"></td>
<td width="34%"><img src="docs/images/comp-header-phone.webp" alt="cmpHeader on phone: compact date, Back becomes an arrow"></td>
</tr>
<tr><td align="center">Tablet: shorter date, icon-only Customer 360</td><td align="center">Phone: compact date, arrow Back</td></tr>
</table>

| Property | Kind | Purpose |
|---|---|---|
| `Title` | Input (Text) | The visit date and time slot |
| `OnBack` · `OnCustomer360` · `OnNextStep` | Event | Raised to the host screen, so the component holds no navigation logic |

### cmpStepBar: process indicator

<img src="docs/images/comp-stepbar-desktop.webp" alt="cmpStepBar on desktop: six labelled steps, four complete, Order current, Finalization upcoming" width="100%">

<table>
<tr>
<td width="66%"><img src="docs/images/comp-stepbar-tablet.webp" alt="cmpStepBar on tablet: only the current step keeps its label"></td>
<td width="34%"><img src="docs/images/comp-stepbar-phone.webp" alt="cmpStepBar on phone: circles only"></td>
</tr>
<tr><td align="center">Tablet: only the current step keeps its label</td><td align="center">Phone: circles only</td></tr>
</table>

| Property | Kind | Purpose |
|---|---|---|
| `Steps` | Input (Table `{Num, Label}`) | The steps to show |
| `CurrentStep` | Input (Number) | Earlier steps show as complete, this one as current, later ones as upcoming |

### cmpSideNav: navigation rail

<table>
<tr>
<td align="center" valign="top"><img src="docs/images/comp-sidenav-desktop.webp" alt="cmpSideNav on desktop: GRN brand, labelled items, Calendar selected" width="124"><br>Desktop: brand and labels</td>
<td align="center" valign="top"><img src="docs/images/comp-sidenav-tablet.webp" alt="cmpSideNav on tablet: icon rail" width="77"><br>Tablet: icon rail</td>
<td valign="top">

| Property | Kind | Purpose |
|---|---|---|
| `SelectedKey` | Input (Text) | Highlights the item whose key matches |

The items come from the `NavItems` table in `App.Formulas`. On phones the rail is hidden.

</td>
</tr>
</table>

### Shared formulas (`App.Formulas`)

| Name | What it is |
|---|---|
| `ThemeColors` · `Space` · `Radius` · `FontSize` · `Sizes` | Design tokens: every colour, spacing, radius and size in the app |
| `IsPhone` · `IsCompact` · `Scale` | Breakpoints and scaling that every component and the screen read |
| `LineTotal()` · `TaxAmount()` · `GrandTotal()` · `Money()` | User-defined functions for the order maths and money formatting |

## 4. Screenshots

All captured at 2× from the published app, with the Power Apps header and app name.

**Desktop** (1440 × 900)

<img src="docs/images/view-desktop.webp" alt="Desktop view of the GRN Green Retail Suite (AI build) app" width="100%">

**Tablet landscape** (1112 × 834) · **Tablet portrait** (834 × 1112) · **Phone** (390 × 844)

<table>
<tr>
<td width="46%"><img src="docs/images/view-tablet-landscape.webp" alt="Tablet landscape view"></td>
<td width="32%"><img src="docs/images/view-tablet-portrait.webp" alt="Tablet portrait view: cards stack, icon rail"></td>
<td width="22%"><img src="docs/images/view-phone.webp" alt="Phone view: no rail, short title, step circles"></td>
</tr>
</table>

| Width | Layout |
|---|---|
| ≥ 1000 px | The reference layout, scaled with the window (up to 1.4×) |
| < 1000 px | Cards stack, the page scrolls, the nav becomes an icon rail |
| < 600 px | Phone: no rail, short title, stacked fields, cart lines wrap |

**Features**

| | |
|---|---|
| <img src="docs/images/flow-07-category-filter.webp" alt="Category filter open"> **Category and brand filters** from Dataverse choices | <img src="docs/images/flow-03-discount-picker.webp" alt="Discount picker on a cart line"> **Per-line discount**, totals update instantly |

<p align="center"><img src="docs/images/flow-08-phone-cart.webp" alt="Phone cart with wrapped lines" width="320"><br><b>Phone cart:</b> lines wrap, quantity and discount stay usable</p>

**Table data in Dataverse**

| | |
|---|---|
| <img src="docs/images/data-products.webp" alt="Products table data"> **Products**: 10 items, 3 categories, 2 brands, with images | <img src="docs/images/data-warehouses.webp" alt="Warehouses table data"> **Warehouses** |
| <img src="docs/images/data-orders.webp" alt="Sales Orders table data"> **Sales Orders** created by the app (autonumber, totals) | <img src="docs/images/data-order-lines.webp" alt="Sales Order Lines table data"> **Sales Order Lines** with price snapshot and discount |

## 5. Solution

**[⬇ GRNAIOrderScreen_1_0_0_1.zip](solution/GRNAIOrderScreen_1_0_0_1.zip)**: unmanaged solution export, ready to import. Unpacked source in [`solution/src`](solution/src).

<p align="center">
  <img src="docs/images/solution.webp" alt="The GRN Order Screen solution: the canvas app, three choices and four tables" width="100%">
</p>

| Component | |
|---|---|
| Canvas app | GRN Green Retail Suite (AI build) |
| Tables | `grnai_product` · `grnai_warehouse` · `grnai_salesorder` · `grnai_salesorderline` |
| Global choices | Product Category · Brand · Order Type |
| Publisher | GRN AI Build (prefix `grnai`) |

The app's `.pa.yaml` source is in [`src/`](src), the Dataverse scripts and seed data in [`dataverse/`](dataverse), the Playwright scripts in [`tests/`](tests).

## 6. Data model

<p align="center">
  <img src="docs/images/erd.webp" alt="Entity relationship diagram: product and sales order line (restrict delete), sales order and sales order line (parental cascade), warehouse and sales order (restrict delete), with each table's columns" width="100%">
</p>

| Relationship | Behaviour |
|---|---|
| Sales Order → Sales Order Lines | **Parental**: deleting an order deletes its lines |
| Product → Sales Order Lines | **Restrict**: a product on an order can't be deleted |
| Warehouse → Sales Orders | **Restrict** |

<p align="center">
  <img src="docs/images/relationships.webp" alt="Sales Order Line relationships: Order to Sales Order and Product to Product, many-to-one" width="100%">
</p>
