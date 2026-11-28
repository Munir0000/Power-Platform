# Dataverse schema: GRN Order screen (AI build)

> **Status: CREATED** on 2026-11-28 with `scripts/create-schema.mjs` (Dataverse Web API, idempotent), at your request.
> - Publisher: **GRN AI Build** (`GRNAIBuild`), prefix **`grnai`**, option value prefix 10000
> - Solution: **GRN Order Screen (AI build)** (`GRNAIOrderScreen`)
> - Environment: same as the app (Development)
>
> Your hand build already uses publisher *GRN Retail* (prefix `grn`) with tables `grn_retailproduct`, `grn_retailorder` and `grn_retailorderline`. Those were **not touched**. The new prefix keeps the two builds separate.
> Seeded with `scripts/seed-data.mjs`: 10 products (with images) and 3 warehouses.

---

## Create these in order

### 1. Global choices (Solutions → New → More → Choice)

| Display name | Name | Options (Label = Value) |
|---|---|---|
| GRN AI Product Category | `grnai_productcategory` | Coffee Beans = 100000000 · Coffee Capsules = 100000001 · Ground Coffee = 100000002 |
| GRN AI Brand | `grnai_brand` | Craft Roasters = 100000000 · Highland Coffee Co. = 100000001 |
| GRN AI Order Type | `grnai_ordertype` | Regular Order = 100000000 · Urgent Order = 100000001 · Return Order = 100000002 |

Fictional brands are used on purpose, so there are no real trademarks in a reviewer deliverable.

---

### 2. `grnai_product`: Product (plural: Products)

| Display name | Logical name | Type | Required | Notes |
|---|---|---|---|---|
| Name | `grnai_name` | Single line of text (100) | Business required | Primary column |
| Product Code | `grnai_productcode` | Single line of text, **max length 10** | Business required | Also add **Keys → New key "Product Code"** on this column (keeps codes unique, makes seed import idempotent) |
| Category | `grnai_category` | Choice → *GRN AI Product Category* (global) | Business required | |
| Brand | `grnai_brandchoice` | Choice → *GRN AI Brand* (global) | Business required | Named `brandchoice` so it can't clash with the global choice's name |
| Unit Price | `grnai_unitprice` | Currency, 2 decimals, min 0 | Business required | Creates `grnai_unitprice_base` and `transactioncurrencyid` automatically, which is fine |
| Image | `grnai_image` | Image, **Primary image = Yes**, max 10 240 KB, can store full images = No | Optional | |

Table options: ownership **Organization**. No activities, notes or audit needed.

---

### 3. `grnai_warehouse`: Warehouse (plural: Warehouses)

| Display name | Logical name | Type | Required |
|---|---|---|---|
| Name | `grnai_name` | Single line of text (100) | Business required (primary) |
| Code | `grnai_code` | Single line of text (20) | Optional |

Ownership: **Organization**.

---

### 4. `grnai_salesorder`: Sales Order (plural: Sales Orders)

> Use **Sales Order (GRN)** as the display name if Dynamics 365 Sales is installed, because the built-in `salesorder` table is also called "Order". The logical name `grnai_salesorder` can't collide either way.

| Display name | Logical name | Type | Required | Notes |
|---|---|---|---|---|
| Order Number | `grnai_name` | **Autonumber**, format `SO-{SEQNUM:6}` | Primary | The app never writes it |
| Delivery Date | `grnai_deliverydate` | Date only (behaviour: **Date only**) | Business required | Avoids time-zone shifts |
| Order Type | `grnai_ordertype` | Choice → *GRN AI Order Type* (global), default Regular Order | Business required | |
| Warehouse | `grnai_warehouse` | Lookup → Warehouse | Business required | Relationship: Referential, Restrict delete |
| Notes | `grnai_notes` | Multiple lines of text, **max length 500** | Optional | |
| Subtotal | `grnai_subtotal` | Currency, 2 decimals | Optional | Written by the app |
| Tax | `grnai_tax` | Currency, 2 decimals | Optional | Written by the app (11%) |
| Grand Total | `grnai_grandtotal` | Currency, 2 decimals | Optional | Written by the app |

Ownership: **User or team** (orders belong to the rep who created them).

---

### 5. `grnai_salesorderline`: Sales Order Line (plural: Sales Order Lines)

| Display name | Logical name | Type | Required | Notes |
|---|---|---|---|---|
| Name | `grnai_name` | Single line of text (200) | Primary, optional | App writes `"<code> – <product name>"` |
| Order | `grnai_order` | Lookup → Sales Order | Business required | Relationship behaviour: **Parental** (lines are deleted with the order) |
| Product | `grnai_product` | Lookup → Product | Business required | Referential, Restrict delete |
| Quantity | `grnai_qty` | Whole number, min 1, max 9 999 | Business required | |
| Unit Price | `grnai_unitprice` | Currency, 2 decimals | Business required | Price snapshot at order time |
| Discount % | `grnai_discountpct` | Decimal, 2 decimals, min 0, max 1 | Optional | Stored as a fraction (0.05 = 5%) |
| Line Total | `grnai_linetotal` | Currency, 2 decimals | Business required | `Round(qty × price × (1 − disc), 2)` |

Ownership: **User or team**.

---

## Relationships summary

```
grnai_product   1 ──< N grnai_salesorderline   (Referential, Restrict delete)
grnai_salesorder 1 ──< N grnai_salesorderline  (Parental, cascade delete)
grnai_warehouse 1 ──< N grnai_salesorder       (Referential, Restrict delete)
```

## Seed data (after the tables exist)

Seeding was done by script. The manual route below is kept for reference.

| File | Target | How to import |
|---|---|---|
| `seed-warehouses.csv` | Warehouse | Table → **Import → Import data from Excel/CSV** (map `Name`, `Code`) |
| `seed-products.csv` | Product | Same import. Map `Category` and `Brand` to the choice labels and set `Product Code` as the key. |
| `images/<code>.png` | Product → Image | Open each product in the table's data view (or a quick model-driven form) and upload the matching image. Five are cropped from the reference; the other five reuse category artwork. |

Orders and order lines start **empty**. The Playwright flow test in Phase 4 creates the first order and its 3 lines.

## Security note for the reviewer
A real deployment would also need a security role giving reps Create/Read on Sales Order and Lines and Read on Products and Warehouses. That's outside this assignment's scope; the System Administrator role is used for the demo.

---

## Verified in the app (Checkpoint 2, via `list_data_sources` and `get_data_source_schema`)

| Power Fx data source | Kind | Capabilities | Key columns as Power Fx sees them |
|---|---|---|---|
| `Products` | CdsNative | Writable, Delegatable | `grnai_name` String · `grnai_productcode` String · `grnai_category` OptionSet *GRN AI Product Category* · `grnai_brandchoice` OptionSet *GRN AI Brand* · `grnai_unitprice` Currency · `grnai_image` Image record (`.Value`, `.Full`) |
| `Warehouses` | CdsNative | Writable, Delegatable | `grnai_name` · `grnai_code` |
| `'Sales Orders (GRN)'` | CdsNative | Writable, Delegatable | `grnai_deliverydate` **Date** · `grnai_ordertype` OptionSet *GRN AI Order Type* · `grnai_Warehouse` lookup (capital W) · `grnai_notes` · `grnai_subtotal` / `grnai_tax` / `grnai_grandtotal` Currency |
| `'Sales Order Lines'` | CdsNative | Writable, Delegatable | `grnai_Order` lookup · `grnai_Product` lookup · `grnai_qty` Number · `grnai_unitprice` Currency · `grnai_discountpct` Number · `grnai_linetotal` Currency |

Formula notes: lookups use the schema-cased names `grnai_Warehouse`, `grnai_Order` and `grnai_Product`. Choice filters compare with the global enum, e.g. `grnai_category = 'GRN AI Product Category'.'Coffee Beans'`.
