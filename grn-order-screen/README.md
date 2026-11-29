<p align="center">
  <img src="../assets/readme/banners/grn-order-screen.svg" alt="GRN Order Screen: the retail order screen recreated from its design as a Canvas app in Power Apps Studio and verified with Playwright" width="100%">
</p>

**The GRN retail order screen, recreated from its design as a Canvas app on Dataverse: three layouts (desktop, tablet, phone), named-formula theming, reusable components, and an order flow verified end to end in the published app.**

<p>
  <img src="https://img.shields.io/badge/Canvas%20App-742774?style=flat-square" alt="Canvas App">
  <img src="https://img.shields.io/badge/Dataverse-088142?style=flat-square" alt="Dataverse">
  <img src="https://img.shields.io/badge/Power%20Fx-742774?style=flat-square" alt="Power Fx">
  <img src="https://img.shields.io/badge/Power%20Apps%20Studio-742774?style=flat-square" alt="Power Apps Studio">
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
  <img src="docs/images/order-flow.gif" alt="Order flow: seed cart, search, add a product, set its discount, fill in notes, create the order, empty state" width="100%">
</p>

| Step | |
|---|---|
| **1 · Open the order step.** The cart starts with three products and reproduces the design's totals exactly. | <img src="docs/images/flow-01-seed-cart.webp" alt="Seed cart with totals 327.15, 35.99 and 363.14"> |
| **2 · Find a product.** Search matches any part of a product name or code; category and brand filters sit underneath. | <img src="docs/images/flow-02-search.webp" alt="Search for Vanilla returns the Vanilla product"> |
| **3 · Add it to the order.** The arrow button adds the product as a new cart line and the count goes to 4. | <img src="docs/images/flow-03-added.webp" alt="Vanilla added as the fourth cart line"> |
| **4 · Set quantity and discount.** The + button raises the quantity; each line has its own discount (0, 5, 10 or 15%). | <img src="docs/images/flow-04-discount.webp" alt="Discount list open on the Vanilla line"> |
| **5 · Add delivery details.** Delivery date, order type, warehouse and notes with a live 0/500 counter. The new line is $25.65 (3 × $9.50 − 10%) and the totals follow. | <img src="docs/images/flow-05-ready.webp" alt="Notes filled in, grand total 391.61"> |
| **6 · Create the order.** The order and its lines are saved to Dataverse and a confirmation shows the order number and total. | <img src="docs/images/flow-06-order-created.webp" alt="Order ORD-01007 created for 391.61"> |
| **7 · Ready for the next order.** The cart clears and shows an empty-cart message, totals return to $0.00 and Create Order is disabled until a product is added. | <img src="docs/images/flow-07-empty.webp" alt="Empty cart message with zero totals and a disabled Create Order button"> |
| **8 · Saved in Dataverse.** Each order line with its quantity, price, discount and line total. | <img src="docs/images/data-order-lines.webp" alt="Retail Order Line table data in Dataverse"> |

## 2. Results

| | |
|---|---|
| ✅ **Exact totals** | The starting cart reproduces the design: $118.75 + $158.00 + $50.40 → **$327.15 · $35.99 · $363.14**, the same at all 4 screen sizes |
| ✅ **Order saved correctly** | `ORD-01007`: subtotal $352.80, tax $38.81, grand total **$391.61**, with 4 lines whose quantities, prices, discounts and line totals match the screen (read back through the Dataverse Web API) |
| ✅ **Per-line discount** | Setting 10% on the new line changes it from $28.50 to $25.65 and updates the order totals at once |
| ✅ **Three layouts** | Desktop side by side, tablet stacked with an icon rail, phone with a bottom nav bar and wrapped cart lines |
| ✅ **Clean reset** | After saving or Clear All, the cart shows an empty-cart message, totals reset and Create Order is disabled until the next product is added |
| ✅ **No runtime errors** | Phone, tablet and desktop each load with no error message from the player |
| ✅ **Theming in one place** | Colours, the tax rate, icons and breakpoints are named formulas in `App.Formulas` (`nfTheme`, `nfTaxRate`, `nfIcons`, `nfIsPhone` / `nfIsTablet` / `nfIsDesktop`) |

**How it was built.** By hand in Power Apps Studio, step by step: Dataverse tables first, then `App.Formulas`, two components (`cmpSideNav`, `cmpStepper`) and the order screen in auto-layout containers.

| Tool | What it did |
|---|---|
| **Power Apps Studio** | The screen, both components and every formula, built and published by hand |
| **Dataverse** | Three tables with choices, an alternate key on product code, an autonumber order number and a parental relationship to the order lines |
| **Playwright** | Ran the order flow in the published app and captured every image on this page at 2× ([`tests/`](tests)) |

## 3. Reusable components

Two canvas components hold the app's navigation. Each is built once and driven by input properties, so the screen only passes data in (`colNav`, `colSteps`) and the layout adapts on its own.

### `cmpSideNav`: side navigation

<table>
<tr>
<td width="50%" align="center"><img src="docs/images/component-sidenav-desktop.webp" alt="Side nav on desktop: logo, icons with labels, Calendar selected" height="420"><br><b>Desktop:</b> icons with labels</td>
<td width="50%" align="center"><img src="docs/images/component-sidenav-tablet.webp" alt="Side nav on tablet: icon rail, Calendar selected" height="420"><br><b>Tablet:</b> icon rail</td>
</tr>
</table>

| Property | Kind | What it does |
|---|---|---|
| `NavItems` | Input · table | One row per item with its label and outline SVG icon; the screen passes `colNav` |
| `SelectedItem` | Input · text | The item shown as selected (`"Calendar"`) |
| `ShowLabels` | Input · boolean | Labels under the icons on desktop, icons only on tablet (`nfIsDesktop`) |
| `Accent` | Input · colour | Fill of the selected item |
| `SelectedLabel` | Output · text | The label of the item the user picked, readable from the screen |

On phone the screen hides the component and shows a bottom nav bar built from the same `colNav` collection.

### `cmpStepper`: visit progress

<p align="center"><img src="docs/images/component-stepper-desktop.webp" alt="Stepper on desktop: six steps with titles, Order is the current step" width="100%"><br><b>Desktop:</b> numbers, titles and connector lines</p>

<p align="center"><img src="docs/images/component-stepper-tablet.webp" alt="Stepper on tablet: six steps with titles and short connectors" width="78%"><br><b>Tablet:</b> titles kept, connectors shorten</p>

<p align="center"><img src="docs/images/component-stepper-phone.webp" alt="Stepper on phone: six numbered circles without titles" width="300"><br><b>Phone:</b> circles only</p>

| Property | Kind | What it does |
|---|---|---|
| `Steps` | Input · table | One row per step with its number, title and status (`Done`, `Current` or `Todo`); the screen passes `colSteps` |

The status sets each step's style: done steps are filled green, the current step has a green outline and a bold title, and upcoming steps are grey. Every step gets an equal share of the width, and a title hides when its step is narrower than 140 px, which is why the phone shows circles only.

## 4. Screenshots

All captured at 2× from the published app, with the Power Apps header and app name.

**Desktop** (1440 × 900)

<img src="docs/images/view-desktop.webp" alt="Desktop view of the GRN Order Screen app" width="100%">

**Tablet landscape** (1112 × 834) · **Tablet portrait** (834 × 1112) · **Phone** (390 × 844)

<table>
<tr>
<td width="46%"><img src="docs/images/view-tablet-landscape.webp" alt="Tablet landscape view: cards stack, icon rail"></td>
<td width="32%"><img src="docs/images/view-tablet-portrait.webp" alt="Tablet portrait view: cards stack, icon rail"></td>
<td width="22%"><img src="docs/images/view-phone.webp" alt="Phone view: short title, step circles, bottom nav bar"></td>
</tr>
</table>

| Width | Layout |
|---|---|
| ≥ 1280 px | Desktop: Product List and New Order side by side, full side nav with labels |
| 768 – 1279 px | Tablet: the cards stack and the page scrolls, the nav becomes an icon rail |
| < 768 px | Phone: the nav moves to a bottom bar, short date and icon buttons in the header, step circles only, cart lines wrap |

**Features**

| | |
|---|---|
| <img src="docs/images/flow-02-search.webp" alt="Search by name"> **Search anywhere in the name or code, plus category and brand filters** on the product list | <img src="docs/images/flow-04-discount.webp" alt="Discount list on a cart line"> **Per-line discount**, totals update instantly |

<table>
<tr>
<td width="50%" align="center"><img src="docs/images/flow-08-phone-cart.webp" alt="Phone cart with wrapped lines" width="300"><br><b>Phone cart:</b> lines wrap, quantity and discount stay usable</td>
<td width="50%" align="center"><img src="docs/images/flow-09-phone-empty.webp" alt="Phone empty cart message above the totals" width="300"><br><b>Empty cart:</b> a message replaces the lines after Clear All or a saved order</td>
</tr>
</table>

**Table data in Dataverse**

| | |
|---|---|
| <img src="docs/images/data-products.webp" alt="Retail Product table data"> **Retail Products**: 5 products with code, brand, category and image | <img src="docs/images/data-orders.webp" alt="Retail Order table data"> **Retail Orders** created by the app (autonumber, delivery details, totals) |
| <img src="docs/images/data-order-lines.webp" alt="Retail Order Line table data"> **Retail Order Lines** with quantity, unit price, discount and line total | **Choices**: Category (2), Brand (5), Order Type (Regular, Urgent, Pre-Order) and Warehouse (3 distribution centres) are local choice columns |

## 5. Solution

**[⬇ GRNRetailOrder_1_0_0_0.zip](solution/GRNRetailOrder_1_0_0_0.zip)**: unmanaged solution export, ready to import. Unpacked source in [`solution/src`](solution/src).

<p align="center">
  <img src="docs/images/solution.webp" alt="The GRN Retail Order solution: canvas app, model-driven admin app, site map and tables" width="100%">
</p>

| Component | |
|---|---|
| Canvas app | GRN Order Screen |
| Model-driven app | GRN Admin (with its site map) |
| Tables used by the app | `grn_retailproduct` · `grn_retailorder` · `grn_retailorderline` |
| Also in the solution | The four `grnai_*` tables of the [AI-built version](../grn-order-screen-ai), added without their subcomponents |
| Publisher | GRN Retail (prefix `grn`) |

The Playwright scripts that took every image are in [`tests/`](tests).

## 6. Data model

<p align="center">
  <img src="docs/images/erd.webp" alt="Entity relationship diagram: retail product to retail order line (remove link on delete), retail order to retail order line (parental cascade), with each table's columns" width="100%">
</p>

| Relationship | Behaviour |
|---|---|
| Retail Order → Retail Order Lines | **Parental**: deleting an order deletes its lines |
| Retail Product → Retail Order Lines | **Remove link**: deleting a product clears the product on its order lines |
