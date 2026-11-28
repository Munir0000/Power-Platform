# Deviations from the reference

Reference: [`images/reference.webp`](images/reference.webp). Build: [`images/hero-desktop.webp`](images/hero-desktop.webp) (published app).
Rule followed: **fidelity beats "improvements"**. Every difference below is either forced by the platform, requested by the product owner, or required by the brief, and the reason is stated.

## A. Forced by the platform

| # | Area | Reference | Build | Why |
|---|---|---|---|---|
| A1 | Delivery Date format | `Nov 4, 2026` | `11/4/2026` | The Modern date picker only offers `Short`, `LongAbbreviated` (renders "Wednesday, November 4, 2026", too wide for the field) and `YearMonth`. No custom format string. |
| A2 | Qty stepper | `−  10  +` buttons either side | `10` with ▲▼ spin buttons (Modern Number Input) | A canvas component can't be placed inside a gallery row (`describe_control`: "Canvas Component descendants supported: False"), so `cmpQtyStepper` couldn't be used per cart line. The native control is keyboard and screen-reader complete and clamps to Min 1. |
| A3 | Nav and header icons | Custom glyphs (clipboard, building-calendar, box, Copilot logo, overlapping cards) | Closest Fluent icons: Edit, Calendar, Building, Tag, Sparkle, People | The Modern Icon control ships about 180 Fluent icons. The Copilot logo is a Microsoft brand mark and is deliberately not reproduced. |
| A4 | Search icon | Magnifier inside the field | Plain text field with placeholder | The Modern Text Input's `Search` type doesn't render a leading icon in this runtime, and an icon can't be overlaid inside an AutoLayout container. |
| A5 | Success feedback | (not shown) | Green banner at the top of the app | `Notify()` uses the player's own notification bar. |
| A6 | Product photos | Studio photography | Cut-outs from the reference image (5) and reuses (5) | No source assets were provided. Images are stored in the Dataverse Image column. |

## B. Requested by the product owner during the build

| # | Area | Change | Why |
|---|---|---|---|
| B1 | Control family | Modern (Fluent) controls instead of Classic | Owner request. Hover, pressed, focus and disabled states come from `BasePaletteColor = ThemeColors.Primary` (Fluent palette) instead of hand-set colours: one source of truth, accessible by construction. |
| B2 | Responsiveness | The reference is a single 1366-wide desktop design; the build adapts to phone, tablet and desktop | Owner request ("100% responsive in the 3 devices"); verified with Playwright at 6 viewports (see README). Phone and tablet layouts are additions, not changes to the desktop design. |

## C. Required by the brief (states the static reference can't show)

| # | Area | Addition |
|---|---|---|
| C1 | Empty cart | "No products added yet" state with a hint; Clear All and Create Order disabled. |
| C2 | Validation | Create Order disabled until Delivery Date, Order Type and Warehouse are set and the cart has lines; Delivery Date can't be before the visit date. |
| C3 | Live Notes counter | `0 / 500`, turns red at the limit (input hard-capped at 500). |
| C4 | Duplicate add | Adding a product already in the cart increases its quantity instead of creating a second line. |
| C5 | Non-functional nav and header actions | Other modules (Activities, Accounts, Customer 360, Back/Next Step) show an information notification instead of a dead click; they're outside the assignment scope. |

## D. Responsive behaviour that changes the reference layout below desktop width

| Width | Change |
|---|---|
| < 1000 px (tablet) | Cards stack (Product List above New Order) and the page scrolls; nav rail becomes icons only; step bar labels only the current step; Customer 360 becomes an icon button. |
| < 1200 px desktop / < 760 px tablet | Cart hides the Unit Price column (still part of each line total). |
| < 600 px (phone) | No nav rail; step bar shows circles only; Delivery Date and Order Type stack; each cart line wraps (product on top, Qty · Discount · Total · ✕ below); Back becomes an arrow icon; short title "Oct 28 · 13:00–13:15". |

## Matches (checked item by item)

Left nav with selected Calendar tile · green header tile, visit title, Customer 360 / Back / Next Step · six-step bar with done/current/upcoming states · Product List title and subtitle, All Categories / All Brands filters, product rows (image, name, category, 10-digit code, green → button) · New Order title and subtitle, required asterisks, Order Type "Regular Order", Warehouse "Main DC – Jakarta", Notes with `0 / 500` inside the box · Selected Products (3), Clear All · table columns Product / Qty / Unit Price / Discount / Total / ✕ · seed lines and totals **$118.75 · $158.00 · $50.40 → $327.15 · $35.99 · $363.14** · Grand Total band · ✓ Create Order.
