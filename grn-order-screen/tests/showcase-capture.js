// 2x-density portfolio captures of the app frame only (no player chrome, developer-environment banner dismissed).
// Run in a session opened with deviceScaleFactor 2 (.playwright/shots.config.json). Each size reloads so the app lays out fresh.
async page => {
  const views = [
    { name: 'desktop-1440x900', w: 1440, h: 900 },
    { name: 'laptop-1366x768', w: 1366, h: 768 },
    { name: 'tablet-834x1112', w: 834, h: 1112 },
    { name: 'phone-390x844', w: 390, h: 844 },
  ];
  const out = [];
  for (const v of views) {
    await page.setViewportSize({ width: v.w, height: v.h });
    await page.reload({ waitUntil: 'load' });
    const f = () => page.frames().find(x => x.url().includes('runtime-app'));
    await f().locator('[data-control-name="btnCreateOrder"]').waitFor({ timeout: 60000 });
    await page.waitForTimeout(6000);
    // dismiss the player's "Developer environment" message bar if present (it overlays the app header)
    for (const fr of page.frames()) {
      const bar = fr.getByText(/Developer environment/i).first();
      if (await bar.count().catch(() => 0)) {
        const close = fr.locator('[role="alert"] button, .ms-MessageBar button, button[aria-label*="Close" i], button[aria-label*="Dismiss" i]').first();
        if (await close.count().catch(() => 0)) await close.click().catch(() => {});
      }
    }
    await page.waitForTimeout(2500);
    const frameEl = await f().frameElement();
    await frameEl.screenshot({ path: `showcase/raw/${v.name}.png` });
    out.push(`${v.name}: ${await f().locator('[data-control-name="txtGrandTotalValue"]').first().innerText()}`);
  }
  return out.join(' | ');
}
