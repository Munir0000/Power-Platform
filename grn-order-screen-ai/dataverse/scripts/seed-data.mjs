// Seeds grnai_warehouse and grnai_product (incl. images) from dataverse/seed-*.csv and dataverse/images/.
// Idempotent: warehouses matched by name, products by product code (existing rows are updated, not duplicated).
// Auth: token from `az account get-access-token` at runtime, memory only.
// Usage: node dataverse/scripts/seed-data.mjs https://<org>.crm.dynamics.com
import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ORG = (process.argv[2] || "").replace(/\/$/, "");
if (!ORG.startsWith("https://")) throw new Error("Pass the org URL");
const API = `${ORG}/api/data/v9.2`;
const DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const token = execSync(`az account get-access-token --resource ${ORG} --query accessToken -o tsv`, { encoding: "utf8" }).trim();

async function call(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "OData-Version": "4.0", "Content-Type": "application/json; charset=utf-8" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}
const csv = (f) => {
  const [head, ...rows] = readFileSync(join(DIR, f), "utf8").trim().split(/\r?\n/);
  const cols = head.split(",");
  return rows.map((r) => Object.fromEntries(r.split(",").map((v, i) => [cols[i], v.trim()])));
};
const q = (s) => s.replace(/'/g, "''");
const log = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);

// Resolve choice labels -> values from the live metadata (no hard-coded option values)
async function choiceMap(name) {
  const os = await call("GET", `/GlobalOptionSetDefinitions(Name='${name}')`);
  return Object.fromEntries(os.Options.map((o) => [o.Label.UserLocalizedLabel.Label, o.Value]));
}

const categories = await choiceMap("grnai_productcategory");
const brands = await choiceMap("grnai_brand");

for (const w of csv("seed-warehouses.csv")) {
  const found = await call("GET", `/grnai_warehouses?$select=grnai_warehouseid&$filter=grnai_name eq '${q(w.Name)}'`);
  const body = { grnai_name: w.Name, grnai_code: w.Code };
  if (found.value.length) { await call("PATCH", `/grnai_warehouses(${found.value[0].grnai_warehouseid})`, body); log(`warehouse updated: ${w.Name}`); }
  else { await call("POST", "/grnai_warehouses", body); log(`warehouse created: ${w.Name}`); }
}

for (const p of csv("seed-products.csv")) {
  const code = p["Product Code"];
  const img = join(DIR, "images", `${code}.png`);
  const body = {
    grnai_name: p.Name, grnai_productcode: code,
    grnai_category: categories[p.Category], grnai_brandchoice: brands[p.Brand],
    grnai_unitprice: Number(p["Unit Price"]),
    ...(existsSync(img) ? { grnai_image: readFileSync(img).toString("base64") } : {}),
  };
  if (body.grnai_category === undefined || body.grnai_brandchoice === undefined) throw new Error(`Unknown category/brand for ${code}`);
  const found = await call("GET", `/grnai_products?$select=grnai_productid&$filter=grnai_productcode eq '${code}'`);
  if (found.value.length) { await call("PATCH", `/grnai_products(${found.value[0].grnai_productid})`, body); log(`product updated: ${code}`); }
  else { await call("POST", "/grnai_products", body); log(`product created: ${code} ${p.Name}`); }
}

// Verify
const prods = await call("GET", `/grnai_products?$select=grnai_productcode,grnai_name,grnai_unitprice,grnai_category,grnai_brandchoice,grnai_image_url&$orderby=grnai_productcode`);
console.table(prods.value.map((r) => ({ code: r.grnai_productcode, price: r.grnai_unitprice, cat: r.grnai_category, brand: r.grnai_brandchoice, image: !!r.grnai_image_url, name: r.grnai_name })));
const wh = await call("GET", `/grnai_warehouses?$select=grnai_name,grnai_code&$orderby=grnai_name`);
console.table(wh.value.map((r) => ({ name: r.grnai_name, code: r.grnai_code })));
