// Read-only check of the latest GRN AI orders and their lines (token from az at runtime, memory only)
// Usage: node dataverse/scripts/verify-orders.mjs https://<org>.crm.dynamics.com [top]
import { execSync } from "node:child_process";
const ORG = process.argv[2].replace(/\/$/, ""); const TOP = Number(process.argv[3] || 1);
const token = execSync(`az account get-access-token --resource ${ORG} --query accessToken -o tsv`, { encoding: "utf8" }).trim();
const get = async p => (await fetch(`${ORG}/api/data/v9.2${p}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json", Prefer: 'odata.include-annotations="OData.Community.Display.V1.FormattedValue"' } })).json();
const count = (await get(`/grnai_salesorders?$select=grnai_salesorderid&$count=true`))["@odata.count"];
console.log(`orders in table: ${count}`);
const orders = await get(`/grnai_salesorders?$select=grnai_name,grnai_deliverydate,grnai_ordertype,grnai_subtotal,grnai_tax,grnai_grandtotal,grnai_notes,createdon&$expand=grnai_Warehouse($select=grnai_name),grnai_salesorder_salesorderline($select=grnai_name,grnai_qty,grnai_unitprice,grnai_discountpct,grnai_linetotal)&$orderby=createdon desc&$top=${TOP}`);
for (const o of orders.value || []) {
  console.log(`\n${o.grnai_name}  created ${o.createdon}`);
  console.log(`  delivery ${o.grnai_deliverydate} | type ${o["grnai_ordertype@OData.Community.Display.V1.FormattedValue"]} | warehouse ${o.grnai_Warehouse?.grnai_name}`);
  console.log(`  subtotal ${o.grnai_subtotal} | tax ${o.grnai_tax} | grand total ${o.grnai_grandtotal}`);
  const lines = o.grnai_salesorder_salesorderline || [];
  console.log(`  lines: ${lines.length}`);
  for (const l of lines.sort((a, b) => a.grnai_name.localeCompare(b.grnai_name)))
    console.log(`    ${l.grnai_name} | qty ${l.grnai_qty} x ${l.grnai_unitprice} - ${l.grnai_discountpct * 100}% = ${l.grnai_linetotal}`);
}
