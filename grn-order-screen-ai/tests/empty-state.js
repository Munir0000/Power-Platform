// Re-captures the empty-cart state without creating an order: reload (seed cart) -> Clear All -> read totals
async page => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const f = page.frames().find(x => x.url().includes('runtime-app')) || page.mainFrame();
  await f.locator('[data-control-name="btnClearAll"]').locator('button').click();
  await page.waitForTimeout(1500);
  const t = async n => (await f.locator(`[data-control-name="${n}"]`).first().innerText()).trim();
  const r = { sub: await t('txtSubtotalValue'), tax: await t('txtTaxValue'), grand: await t('txtGrandTotalValue'), title: await t('txtSelectedTitle') };
  if (r.sub === '$0.00') await page.screenshot({ path: 'screenshots/empty-state-after-fix.png' });
  return JSON.stringify(r);
}
