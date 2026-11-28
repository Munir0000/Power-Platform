// Responsive probe for the GRN order screen (run with: playwright-cli run-code --filename=tests/responsive-probe.js)
// For each viewport: screenshot + measured layout defects inside the Power Apps player iframe.
async page => {
  const viewports = [
    { name: 'phone-390x844', w: 390, h: 844 },
    { name: 'phone-640x1136', w: 640, h: 1136 },
    { name: 'tablet-portrait-810x1080', w: 810, h: 1080 },
    { name: 'tablet-landscape-1080x810', w: 1080, h: 810 },
    { name: 'laptop-1366x768', w: 1366, h: 768 },
    { name: 'desktop-1920x1080', w: 1920, h: 1080 },
  ];
  const key = ['btnCreateOrder', 'txtGrandTotalValue', 'txtSubtotalValue', 'galProducts', 'galCart',
               'conProductList', 'conNewOrder', 'txtSearch', 'cmpOrderSideNav', 'cmpOrderHeader', 'cmpOrderStepBar',
               'btnHeaderNextStep', 'btnHeaderCustomer360', 'txtHeaderTitle', 'drpCategory', 'drpBrand'];
  const results = [];
  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.w, height: vp.h });
    await page.waitForTimeout(3500); // let the canvas re-layout and galleries re-render
    await page.screenshot({ path: `screenshots/responsive-${vp.name}.png` });
    const frame = page.frames().find(f => f.url().includes('apps.powerapps.com') && f !== page.mainFrame()) || page.mainFrame();
    const r = await frame.evaluate(({ key }) => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const ctrl = el => { const c = el.closest('[data-control-name]'); return c ? c.getAttribute('data-control-name') : '(none)'; };
      const visible = el => { const s = getComputedStyle(el); const b = el.getBoundingClientRect();
        return s.visibility !== 'hidden' && s.display !== 'none' && b.width > 0 && b.height > 0; };
      const appWidth = vw;
      const out = { vw, vh, key: {}, hOverflow: new Set(), scrollers: new Set(), truncated: new Set() };
      for (const k of key) {
        const el = document.querySelector(`[data-control-name="${k}"]`);
        if (!el || !visible(el)) { out.key[k] = 'NOT VISIBLE'; continue; }
        const b = el.getBoundingClientRect();
        out.key[k] = `${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}x${Math.round(b.height)}` +
          (b.bottom > vh + 1 ? ' [below fold]' : '') + (b.right > appWidth + 1 ? ' [past right edge]' : '');
      }
      for (const el of document.querySelectorAll('[data-control-name] *')) {
        if (!visible(el)) continue;
        const b = el.getBoundingClientRect(); const s = getComputedStyle(el); const name = ctrl(el);
        if (b.right > appWidth + 2 && b.left < appWidth) out.hOverflow.add(name);
        const oy = s.overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 0) out.scrollers.add(name);
        if (el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 2) out.truncated.add(`${name}: "${el.textContent.trim().slice(0, 40)}"`);
      }
      return { vw, vh, key: out.key, hOverflow: [...out.hOverflow], scrollers: [...out.scrollers], truncated: [...out.truncated].slice(0, 40) };
    }, { key });
    results.push({ viewport: vp.name, ...r });
  }
  return JSON.stringify(results, null, 1);
}
