// Phase 4 order-flow test for the GRN order screen (playwright-cli run-code --filename=tests/order-flow.js)
// Proves the totals by removing and re-adding the Robusta line, then creates the order.
// Targets controls by their Power Apps names (data-control-name), never by screen position.
async page => {
  const log = [];
  const step = async (n, name) => { await page.waitForTimeout(1200); await page.screenshot({ path: `screenshots/flow-${n}-${name}.png` }); };
  const fail = msg => { throw new Error(msg + '\n' + log.join('\n')); };

  await page.setViewportSize({ width: 1366, height: 768 });
  await page.reload({ waitUntil: 'load' });           // fresh session: App.OnStart seeds the 3 reference lines
  const app = () => page.frames().find(f => f.url().includes('runtime-app')) || page.mainFrame();
  await app().locator('[data-control-name="btnCreateOrder"]').waitFor({ timeout: 60000 });
  await page.waitForTimeout(4000);

  const f = app();
  const ctl = name => f.locator(`[data-control-name="${name}"]`);
  const text = async name => (await ctl(name).first().innerText()).trim();
  const totals = async () => ({ sub: await text('txtSubtotalValue'), tax: await text('txtTaxValue'), grand: await text('txtGrandTotalValue') });
  const expect = (label, actual, expected) => { const ok = actual === expected; log.push(`${ok ? 'PASS' : 'FAIL'} ${label}: ${actual} (expected ${expected})`); if (!ok) fail(`Assertion failed: ${label}`); };
  const cartRow = code => f.locator('[data-control-name="conCartRowShell"]').filter({ hasText: code });

  // 1) Seed cart reproduces the reference
  let t = await totals();
  expect('seed subtotal', t.sub, '$327.15'); expect('seed tax', t.tax, '$35.99'); expect('seed grand total', t.grand, '$363.14');
  expect('seed line count', await text('txtSelectedTitle'), 'Selected Products (3)');
  await step('01', 'seed-cart');

  // 2) Remove the Robusta line -> subtotal 118.75 + 158.00
  await cartRow('1000000011').locator('[data-control-name="btnCartRemove"]').click();
  await page.waitForTimeout(1500);
  t = await totals();
  expect('after remove subtotal', t.sub, '$276.75');
  expect('after remove line count', await text('txtSelectedTitle'), 'Selected Products (2)');
  await step('02', 'robusta-removed');

  // 3) Search "Robusta" (delayed trigger -> one Dataverse query) and add it
  await ctl('txtSearch').locator('input').fill('Robusta');
  await page.waitForTimeout(2500);
  const productRow = f.locator('[data-control-name="conProductRow"]').filter({ hasText: '1000000011' });
  await productRow.first().waitFor({ timeout: 20000 });
  const visibleRows = await f.locator('[data-control-name="conProductRow"]').count();
  log.push(`INFO search "Robusta" -> ${visibleRows} product row(s) rendered`);
  await step('03', 'search-robusta');
  await productRow.first().locator('[data-control-name="btnAddProduct"]').click();
  await page.waitForTimeout(1500);
  expect('after add line count', await text('txtSelectedTitle'), 'Selected Products (3)');
  await step('04', 'robusta-added');

  // 4) Qty 5 and discount 10% on the Robusta line
  const qty = cartRow('1000000011').locator('[data-control-name="numCartQty"] input');
  await qty.fill('5'); await qty.press('Tab');
  await page.waitForTimeout(1200);
  await cartRow('1000000011').locator('[data-control-name="drpCartDiscount"]').click();
  await f.getByRole('option', { name: '10%' }).click();
  await page.waitForTimeout(1500);
  expect('Robusta line total', (await cartRow('1000000011').locator('[data-control-name="txtCartLineTotal"]').innerText()).trim(), '$50.40');
  t = await totals();
  expect('final subtotal', t.sub, '$327.15'); expect('final tax', t.tax, '$35.99'); expect('final grand total', t.grand, '$363.14');
  await step('05', 'totals-match-reference');

  // 5) Create Order -> success notification with the new order number
  await ctl('btnCreateOrder').locator('button').click();
  // The player may render the notification in the host page or in the app frame: poll each frame separately
  const re = /Order SO-\d+ created with 3 lines/;
  let noteText = '';
  for (let i = 0; i < 90 && !noteText; i++) {
    for (const fr of page.frames()) {
      const loc = fr.getByText(re);
      if (await loc.count().catch(() => 0)) { noteText = (await loc.first().innerText()).trim(); break; }
    }
    if (!noteText) await page.waitForTimeout(500);
  }
  if (!noteText) fail('Success notification not found within 45s');
  log.push(`PASS success notification: "${noteText}"`);
  await step('06', 'order-created');
  await page.waitForTimeout(1500);
  expect('cart reset after save', await text('txtSelectedTitle'), 'Selected Products (0)');
  await step('07', 'form-reset-empty-state');

  return log.join('\n') + `\nORDER=${(noteText.match(/SO-\d+/) || [''])[0]}`;
}
