async page => {
  await page.goto('about:blank');
  await page.setViewportSize({ width: 1400, height: 900 });
  const def = `erDiagram
  grn_retailproduct ||--o{ grn_retailorderline : "Remove link (referential)"
  grn_retailorder ||--|{ grn_retailorderline : "Parental (cascade)"
  grn_retailproduct {
    string name "product name"
    string productcode "required, alternate key"
    choice category "Coffee Beans, Coffee Capsules"
    choice brand "5 brands"
    currency unitprice "required"
    image image "primary image"
  }
  grn_retailorder {
    autonumber ordernumber "ORD--{SEQNUM:5}"
    date deliverydate "required"
    choice ordertype "Regular, Urgent, Pre-Order"
    choice warehouse "3 DCs"
    memo notes "max 500"
    currency subtotal ""
    currency tax "11%"
    currency grandtotal ""
  }
  grn_retailorderline {
    lookup retailorder "required"
    lookup product "required"
    string productcode ""
    int quantity "required"
    currency unitprice ""
    decimal discount "fraction, 0.05 = 5%"
    currency linetotal ""
  }`;
  await page.setContent(`<html><body style="margin:0;background:#fff"><pre class="mermaid">${def}</pre>
    <script src="https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js"></script>
    <script>mermaid.initialize({ startOnLoad: true, theme: 'base', themeVariables: { primaryColor: '#E1F5D0', primaryBorderColor: '#3A9A1E', lineColor: '#888', fontFamily: 'Segoe UI, Arial', fontSize: '16px', tertiaryColor: '#F2F2F2' }, er: { useMaxWidth: false } });</script></body></html>`);
  await page.waitForSelector('svg[id^="mermaid"]', { timeout: 30000 });
  await page.waitForTimeout(1000);
  const svg = page.locator('svg[id^="mermaid"]').first();
  await svg.screenshot({ path: 'showcase-raw/erd.png' });
  return JSON.stringify(await svg.boundingBox());
}
