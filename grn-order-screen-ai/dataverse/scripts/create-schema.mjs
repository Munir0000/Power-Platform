// Creates the GRN publisher, solution, global choices, tables, columns, relationships and key
// through the Dataverse Web API (v9.2). Idempotent: every step checks before it creates.
// Auth: token from `az account get-access-token` at runtime, held in memory only (never logged or written).
// Usage: node dataverse/scripts/create-schema.mjs https://<org>.crm.dynamics.com
import { execSync } from "node:child_process";

const ORG = (process.argv[2] || "").replace(/\/$/, "");
if (!ORG.startsWith("https://")) throw new Error("Pass the org URL, e.g. https://contoso.crm.dynamics.com");
const API = `${ORG}/api/data/v9.2`;
const PREFIX = "grnai";
const SOLUTION = "GRNAIOrderScreen";
const LCID = 1033;

const token = execSync(`az account get-access-token --resource ${ORG} --query accessToken -o tsv`, { encoding: "utf8" }).trim();

const lbl = (t) => ({ "@odata.type": "Microsoft.Dynamics.CRM.Label", LocalizedLabels: [{ "@odata.type": "Microsoft.Dynamics.CRM.LocalizedLabel", Label: t, LanguageCode: LCID }] });
const req = (lvl) => ({ Value: lvl, CanBeChanged: true, ManagedPropertyLogicalName: "canmodifyrequirementlevelsettings" });
const REQUIRED = req("ApplicationRequired"), OPTIONAL = req("None");

async function call(method, path, body, extraHeaders = {}, inSolution = true) {
  const res = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`, Accept: "application/json", "OData-Version": "4.0", "OData-MaxVersion": "4.0",
      "Content-Type": "application/json; charset=utf-8", ...(inSolution ? { "MSCRM.SolutionUniqueName": SOLUTION } : {}), ...extraHeaders,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (res.status === 404 && method === "GET") return null;
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 600)}`);
  return text ? JSON.parse(text) : { location: res.headers.get("OData-EntityId") };
}
const log = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);

// ---------- 1. Publisher + solution ----------
async function ensurePublisher() {
  const found = await call("GET", `/publishers?$select=publisherid,customizationprefix&$filter=uniquename eq 'GRNAIBuild'`);
  if (found.value.length) { log("publisher exists"); return found.value[0].publisherid; }
  const r = await call("POST", "/publishers", {
    uniquename: "GRNAIBuild", friendlyname: "GRN AI Build", customizationprefix: PREFIX,
    customizationoptionvalueprefix: 10000, description: "Publisher for the AI-built GRN order screen (separate from the hand build)",
  }, {}, false);
  log("publisher created"); return r.location.match(/\(([^)]+)\)/)[1];
}
async function ensureSolution(publisherId) {
  const found = await call("GET", `/solutions?$select=solutionid&$filter=uniquename eq '${SOLUTION}'`);
  if (found.value.length) { log("solution exists"); return; }
  await call("POST", "/solutions", {
    uniquename: SOLUTION, friendlyname: "GRN Order Screen (AI build)", version: "1.0.0.0",
    "publisherid@odata.bind": `/publishers(${publisherId})`, description: "Dataverse tables for the AI-built GRN order screen (Canvas)",
  }, {}, false);
  log("solution created");
}

// ---------- 2. Global choices ----------
const CHOICES = {
  grnai_productcategory: ["GRN AI Product Category", ["Coffee Beans", "Coffee Capsules", "Ground Coffee"]],
  grnai_brand: ["GRN AI Brand", ["Craft Roasters", "Highland Coffee Co."]],
  grnai_ordertype: ["GRN AI Order Type", ["Regular Order", "Urgent Order", "Return Order"]],
};
const choiceIds = {};
async function ensureChoices() {
  for (const [name, [display, options]] of Object.entries(CHOICES)) {
    const existing = await call("GET", `/GlobalOptionSetDefinitions(Name='${name}')?$select=MetadataId`);
    if (existing) { choiceIds[name] = existing.MetadataId; log(`choice ${name} exists`); continue; }
    await call("POST", "/GlobalOptionSetDefinitions", {
      "@odata.type": "Microsoft.Dynamics.CRM.OptionSetMetadata", Name: name, DisplayName: lbl(display),
      OptionSetType: "Picklist", IsGlobal: true,
      Options: options.map((o, i) => ({ Value: 100000000 + i, Label: lbl(o) })),
    });
    choiceIds[name] = (await call("GET", `/GlobalOptionSetDefinitions(Name='${name}')?$select=MetadataId`)).MetadataId;
    log(`choice ${name} created`);
  }
}

// ---------- 3. Tables ----------
const primary = (schema, display, max, extra = {}) => ({
  "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName: schema, IsPrimaryName: true,
  MaxLength: max, FormatName: { Value: "Text" }, DisplayName: lbl(display), RequiredLevel: REQUIRED, ...extra,
});
const TABLES = [
  { schema: "grnai_Product", display: "Product", plural: "Products", own: "OrganizationOwned", primary: primary("grnai_Name", "Name", 100) },
  { schema: "grnai_Warehouse", display: "Warehouse", plural: "Warehouses", own: "OrganizationOwned", primary: primary("grnai_Name", "Name", 100) },
  { schema: "grnai_SalesOrder", display: "Sales Order (GRN)", plural: "Sales Orders (GRN)", own: "UserOwned",
    primary: { ...primary("grnai_Name", "Order Number", 100), AutoNumberFormat: "SO-{SEQNUM:6}", RequiredLevel: OPTIONAL } },
  { schema: "grnai_SalesOrderLine", display: "Sales Order Line", plural: "Sales Order Lines", own: "UserOwned",
    primary: { ...primary("grnai_Name", "Name", 200), RequiredLevel: OPTIONAL } },
];
async function ensureTables() {
  for (const t of TABLES) {
    const ln = t.schema.toLowerCase();
    if (await call("GET", `/EntityDefinitions(LogicalName='${ln}')?$select=LogicalName`)) { log(`table ${ln} exists`); continue; }
    await call("POST", "/EntityDefinitions", {
      "@odata.type": "Microsoft.Dynamics.CRM.EntityMetadata", SchemaName: t.schema, DisplayName: lbl(t.display),
      DisplayCollectionName: lbl(t.plural), Description: lbl(`GRN AI build: ${t.display}`), OwnershipType: t.own,
      HasActivities: false, HasNotes: false, IsActivity: false, Attributes: [t.primary],
    });
    log(`table ${ln} created`);
  }
}

// ---------- 4. Columns ----------
const str = (s, d, max, r = OPTIONAL) => ({ "@odata.type": "Microsoft.Dynamics.CRM.StringAttributeMetadata", SchemaName: s, DisplayName: lbl(d), MaxLength: max, FormatName: { Value: "Text" }, RequiredLevel: r });
const money = (s, d, r = OPTIONAL) => ({ "@odata.type": "Microsoft.Dynamics.CRM.MoneyAttributeMetadata", SchemaName: s, DisplayName: lbl(d), Precision: 2, PrecisionSource: 0, MinValue: 0, MaxValue: 1000000000, RequiredLevel: r });
const pick = (s, d, choice, r = OPTIONAL, def) => ({ "@odata.type": "Microsoft.Dynamics.CRM.PicklistAttributeMetadata", SchemaName: s, DisplayName: lbl(d), RequiredLevel: r, "GlobalOptionSet@odata.bind": `/GlobalOptionSetDefinitions(${choiceIds[choice]})`, ...(def ? { DefaultFormValue: def } : {}) });
// Built lazily: Choice columns need the global choice MetadataIds resolved by ensureChoices() first.
const COLUMNS = () => ({
  grnai_product: [
    str("grnai_ProductCode", "Product Code", 10, REQUIRED),
    pick("grnai_Category", "Category", "grnai_productcategory", REQUIRED),
    pick("grnai_BrandChoice", "Brand", "grnai_brand", REQUIRED),
    money("grnai_UnitPrice", "Unit Price", REQUIRED),
    { "@odata.type": "Microsoft.Dynamics.CRM.ImageAttributeMetadata", SchemaName: "grnai_Image", DisplayName: lbl("Image"), IsPrimaryImage: true, MaxSizeInKB: 10240, CanStoreFullImage: false, RequiredLevel: OPTIONAL },
  ],
  grnai_warehouse: [str("grnai_Code", "Code", 20)],
  grnai_salesorder: [
    { "@odata.type": "Microsoft.Dynamics.CRM.DateTimeAttributeMetadata", SchemaName: "grnai_DeliveryDate", DisplayName: lbl("Delivery Date"), Format: "DateOnly", DateTimeBehavior: { Value: "DateOnly" }, RequiredLevel: REQUIRED },
    pick("grnai_OrderType", "Order Type", "grnai_ordertype", REQUIRED, 100000000),
    { "@odata.type": "Microsoft.Dynamics.CRM.MemoAttributeMetadata", SchemaName: "grnai_Notes", DisplayName: lbl("Notes"), MaxLength: 500, Format: "TextArea", RequiredLevel: OPTIONAL },
    money("grnai_Subtotal", "Subtotal"), money("grnai_Tax", "Tax"), money("grnai_GrandTotal", "Grand Total"),
  ],
  grnai_salesorderline: [
    { "@odata.type": "Microsoft.Dynamics.CRM.IntegerAttributeMetadata", SchemaName: "grnai_Qty", DisplayName: lbl("Quantity"), Format: "None", MinValue: 1, MaxValue: 9999, RequiredLevel: REQUIRED },
    money("grnai_UnitPrice", "Unit Price", REQUIRED),
    { "@odata.type": "Microsoft.Dynamics.CRM.DecimalAttributeMetadata", SchemaName: "grnai_DiscountPct", DisplayName: lbl("Discount %"), Precision: 2, MinValue: 0, MaxValue: 1, RequiredLevel: OPTIONAL },
    money("grnai_LineTotal", "Line Total", REQUIRED),
  ],
});
async function ensureColumns() {
  for (const [table, cols] of Object.entries(COLUMNS())) {
    for (const c of cols) {
      const ln = c.SchemaName.toLowerCase();
      if (await call("GET", `/EntityDefinitions(LogicalName='${table}')/Attributes(LogicalName='${ln}')?$select=LogicalName`)) { log(`  ${table}.${ln} exists`); continue; }
      await call("POST", `/EntityDefinitions(LogicalName='${table}')/Attributes`, c);
      log(`  ${table}.${ln} created`);
    }
  }
}

// ---------- 5. Relationships (lookups) ----------
const CASCADE_PARENTAL = { Assign: "Cascade", Delete: "Cascade", Merge: "NoCascade", Reparent: "Cascade", Share: "Cascade", Unshare: "Cascade", RollupView: "NoCascade" };
const CASCADE_RESTRICT = { Assign: "NoCascade", Delete: "Restrict", Merge: "NoCascade", Reparent: "NoCascade", Share: "NoCascade", Unshare: "NoCascade", RollupView: "NoCascade" };
const RELS = [
  { name: "grnai_warehouse_salesorder", from: "grnai_warehouse", to: "grnai_salesorder", lookup: "grnai_Warehouse", display: "Warehouse", cascade: CASCADE_RESTRICT, required: REQUIRED },
  { name: "grnai_salesorder_salesorderline", from: "grnai_salesorder", to: "grnai_salesorderline", lookup: "grnai_Order", display: "Order", cascade: CASCADE_PARENTAL, required: REQUIRED },
  { name: "grnai_product_salesorderline", from: "grnai_product", to: "grnai_salesorderline", lookup: "grnai_Product", display: "Product", cascade: CASCADE_RESTRICT, required: REQUIRED },
];
async function ensureRelationships() {
  for (const r of RELS) {
    if (await call("GET", `/RelationshipDefinitions(SchemaName='${r.name}')?$select=SchemaName`)) { log(`relationship ${r.name} exists`); continue; }
    await call("POST", "/RelationshipDefinitions", {
      "@odata.type": "Microsoft.Dynamics.CRM.OneToManyRelationshipMetadata", SchemaName: r.name,
      ReferencedEntity: r.from, ReferencedAttribute: `${r.from}id`, ReferencingEntity: r.to, CascadeConfiguration: r.cascade,
      Lookup: { "@odata.type": "Microsoft.Dynamics.CRM.LookupAttributeMetadata", SchemaName: r.lookup, DisplayName: lbl(r.display), RequiredLevel: r.required },
    });
    log(`relationship ${r.name} created`);
  }
}

// ---------- 6. Alternate key + publish ----------
async function ensureKey() {
  const keys = await call("GET", `/EntityDefinitions(LogicalName='grnai_product')/Keys?$select=SchemaName`);
  if (keys.value.some((k) => k.SchemaName === "grnai_ProductCodeKey")) { log("key exists"); return; }
  await call("POST", `/EntityDefinitions(LogicalName='grnai_product')/Keys`, { SchemaName: "grnai_ProductCodeKey", DisplayName: lbl("Product Code"), KeyAttributes: ["grnai_productcode"] });
  log("alternate key created (index builds asynchronously)");
}

const pub = await ensurePublisher();
await ensureSolution(pub);
await ensureChoices();
await ensureTables();
await ensureColumns();
await ensureRelationships();
await ensureKey();
log("publishing all customizations…");
await call("POST", "/PublishAllXml", {});
log("DONE");
