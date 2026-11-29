// Maker-portal captures: each table's "columns and data" card, and the solution.
// IDs are not stored here. The placeholders are filled from .auth/targets.json (gitignored) into a
// temporary copy before running, e.g. with tests/run-table-data.ps1.
async page => {
  const ENV = '__ENV__';
  const SOLUTION = '__SOLUTION__';
  const tables = [
    { name: 'data-orders', id: '__ORDERS__' },
    { name: 'data-products', id: '__PRODUCTS__' },
    { name: 'data-order-lines', id: '__LINES__' },
  ];
  const base = `https://make.powerapps.com/environments/${ENV}`;
  const log = [];
  await page.setViewportSize({ width: 1440, height: 900 });

  async function collapseNav() {
    // the left-nav toggle is an unlabeled button at the top left; the nav is expanded while its labels are visible
    const label = page.getByText('Learn', { exact: true }).first();
    for (let attempt = 0; attempt < 2 && await label.isVisible().catch(() => false); attempt++) {
      const buttons = page.locator('button');
      for (let i = 0; i < await buttons.count(); i++) {
        const box = await buttons.nth(i).boundingBox().catch(() => null);
        if (box && box.x < 30 && box.y > 40 && box.y < 80) { await buttons.nth(i).click(); break; }
      }
      await page.waitForTimeout(1000);
    }
  }

  for (const t of tables) {
    await page.goto(`${base}/entities/${t.id}`, { waitUntil: 'load' });
    const card = page.getByText(/columns and data/i).first();
    await card.waitFor({ timeout: 60000 });
    await collapseNav();
    // wait for the grid to render rows
    const rows = page.locator('[role="row"]');
    for (let i = 0; i < 60 && (await rows.count()) < 3; i++) await page.waitForTimeout(1000);
    await page.waitForTimeout(2000);
    // scroll the "columns and data" card to the top of the page's scroll pane
    await card.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await page.mouse.move(900, 500);
    await page.mouse.wheel(0, -40);
    await page.waitForTimeout(1200);
    await page.keyboard.press('Escape'); // close any flyout panel that opened
    await page.waitForTimeout(800);
    await page.screenshot({ path: `showcase-raw/${t.name}.png` });
    log.push(`${t.name}: ${(await rows.count()) - 1} rows visible`);
  }

  await page.goto(`${base}/solutions/${SOLUTION}`, { waitUntil: 'load' });
  await page.getByText(/Canvas app|GRN Order Screen/i).first().waitFor({ timeout: 60000 }).catch(() => {});
  await collapseNav();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: 'showcase-raw/solution.png' });
  log.push('solution captured');
  return log.join(' | ');
}
