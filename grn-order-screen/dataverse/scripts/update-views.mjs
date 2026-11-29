// Adds the key columns to the 4 default "Active" views and publishes (owner-approved 29 Nov 2026). Idempotent.
// Usage: node dataverse/scripts/update-views.mjs https://<org>.crm.dynamics.com
import { execSync } from "node:child_process";
const ORG = process.argv[2];
const token = execSync(`az account get-access-token --resource ${ORG} --query accessToken -o tsv`, { encoding: "utf8" }).trim();
const H = { Authorization: `Bearer ${token}`, Accept: "application/json", "Content-Type": "application/json", "OData-Version": "4.0" };
const views = [
  { id: "08799112-7b52-45ed-aaa9-9f301c89a104", t: "grnai_product", otc: 10732, order: "grnai_productcode",
    cols: [["grnai_name", 300], ["grnai_productcode", 120], ["grnai_category", 140], ["grnai_brandchoice", 120], ["grnai_unitprice", 100]] },
  { id: "0581c260-c2f5-4d77-a037-826f4d29343c", t: "grnai_warehouse", otc: 10733, order: "grnai_name",
    cols: [["grnai_name", 300], ["grnai_code", 120], ["createdon", 140]] },
  { id: "76c668e6-4968-4836-b06c-244a67607376", t: "grnai_salesorder", otc: 10734, order: "grnai_name",
    cols: [["grnai_name", 120], ["grnai_deliverydate", 120], ["grnai_ordertype", 130], ["grnai_warehouse", 170], ["grnai_subtotal", 100], ["grnai_tax", 90], ["grnai_grandtotal", 110], ["createdon", 150]] },
  { id: "6207ebe5-9d57-4c50-a7f8-57c91b0b51ff", t: "grnai_salesorderline", otc: 10735, order: "grnai_name",
    cols: [["grnai_order", 120], ["grnai_product", 280], ["grnai_qty", 70], ["grnai_unitprice", 100], ["grnai_discountpct", 100], ["grnai_linetotal", 100]] },
];
for (const v of views) {
  const layoutxml = `<grid name="resultset" object="${v.otc}" jump="grnai_name" select="1" icon="1" preview="1"><row name="result" id="${v.t}id">` +
    v.cols.map(([c, w]) => `<cell name="${c}" width="${w}" />`).join("") + `</row></grid>`;
  const attrs = [...new Set([`${v.t}id`, "grnai_name", ...v.cols.map(c => c[0])])];
  const fetchxml = `<fetch version="1.0" mapping="logical"><entity name="${v.t}">` + attrs.map(a => `<attribute name="${a}" />`).join("") +
    `<order attribute="${v.order}" descending="${v.t === "grnai_salesorder"}" /><filter type="and"><condition attribute="statecode" operator="eq" value="0" /></filter></entity></fetch>`;
  const r = await fetch(`${ORG}/api/data/v9.2/savedqueries(${v.id})`, { method: "PATCH", headers: H, body: JSON.stringify({ layoutxml, fetchxml }) });
  console.log(v.t, r.status, r.ok ? "" : (await r.text()).slice(0, 300));
}
const px = `<importexportxml><entities>${views.map(v => `<entity>${v.t}</entity>`).join("")}</entities></importexportxml>`;
const p = await fetch(`${ORG}/api/data/v9.2/PublishXml`, { method: "POST", headers: H, body: JSON.stringify({ ParameterXml: px }) });
console.log("publish", p.status, p.ok ? "" : (await p.text()).slice(0, 300));
