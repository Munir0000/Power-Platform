// Showcase captures of the published GRN Order Screen (recreated in Power Apps Studio).
// Run with: npx playwright cli -s=grnm run-code --filename=tests/showcase-capture.js
// The session is opened with deviceScaleFactor 2 (.playwright/shots.config.json), so every PNG is 2x.
// Full-page screenshots keep the Power Apps header with the app name. Output goes to showcase-raw/ (gitignored);
// the PNGs are then converted to WEBP in docs/images/.
// NOTE: the flow clicks Create Order, which creates one real order (+ its lines) in Dataverse.
async page => {
  const OUT = 'showcase-raw';
  const log = [];
  const RUN_VIEWS = true;
  const RUN_FLOW = true; // walk the order flow at 1440 x 900
  const CREATE_ORDER = false; // true also clicks Create Order (creates one real order + its lines)
  const RUN_PHONE = true;

  const app = () => page.frames().find(x => x.url().includes('runtime-app'));
  const ctl = (name, i = 0) => app().locator(`[data-control-name="${name}"]`).nth(i);
  const settle = ms => page.waitForTimeout(ms);
  const shot = name => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });

  async function load() {
    await page.reload({ waitUntil: 'load' });
    for (let i = 0; i < 60 && !app(); i++) await settle(1000);
    await ctl('btnCreateOrder').waitFor({ timeout: 90000 });
    await settle(5000);
    // the player's "Developer environment" message bar overlays the app header; close it or wait until it hides
    // it can appear a few seconds after load, so watch for it, then click its visible Close button
    const bar = page.getByText(/Developer environment/i).first();
    for (let i = 0; i < 10; i++) {
      if (await bar.isVisible().catch(() => false)) {
        const closes = page.locator('button[aria-label="Close"]');
        for (let j = 0; j < await closes.count(); j++) {
          const b = closes.nth(j); const box = await b.boundingBox().catch(() => null);
          if (box && box.y > 30 && box.y < 200) { await b.click().catch(() => {}); break; }
        }
        await bar.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
        break;
      }
      await settle(1000);
    }
    // close any other player message bar (e.g. a runtime error toast) so it doesn't cover the app header;
    // the message text is returned in the log so nothing is hidden silently
    for (const fr of page.frames()) {
      const err = fr.getByText(/Invalid operation|error/i).first();
      if (await err.isVisible().catch(() => false)) {
        log.push(`message bar: ${await err.innerText()}`);
        const btns = fr.locator('button[aria-label*="Close" i], button[aria-label*="Dismiss" i]');
        for (let i = 0; i < await btns.count(); i++) {
          const b = btns.nth(i); const box = await b.boundingBox().catch(() => null);
          if (box && box.y < 200) { await b.click().catch(() => {}); break; }
        }
      }
    }
    await settle(2000);
  }



  // ---- 1. Device views ----
  if (RUN_VIEWS) {
    const views = [
      { name: 'view-desktop', w: 1440, h: 900 },
      { name: 'view-tablet-landscape', w: 1112, h: 834 },
      { name: 'view-tablet-portrait', w: 834, h: 1112 },
      { name: 'view-phone', w: 390, h: 844 },
    ];
    for (const v of views) {
      await page.setViewportSize({ width: v.w, height: v.h });
      await load();
      await shot(v.name);
      log.push(`${v.name}: ${await ctl('lblGrandValue').innerText()}`);
    }
  }

  // ---- 2. Order flow at 1440 x 900 ----
  if (RUN_FLOW) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await load();
    await shot('flow-01-seed-cart');
    log.push(`seed: ${await ctl('lblSubValue').innerText()} / ${await ctl('lblTaxValue').innerText()} / ${await ctl('lblGrandValue').innerText()}`);

    // search (matches anywhere in the name or the product code)
    await ctl('txtSearch').locator('input').click();
    await ctl('txtSearch').locator('input').pressSequentially('Vanilla', { delay: 60 });
    await settle(4000);
    await shot('flow-02-search');
    log.push(`search rows: ${await app().locator('[data-control-name="lblProdName"]').count()}`);

    // add
    await ctl('icoAdd').click();
    await settle(1000);
    await shot('flow-03-added');
    await settle(500);
    log.push(`cart: ${await ctl('lblSelected').innerText()}`);

    // quantity + discount on the new line (last row)
    const rows = await app().locator('[data-control-name="btnPlus"]').count();
    const last = rows - 1;
    await ctl('btnPlus', last).click(); await settle(400);
    await ctl('btnPlus', last).click(); await settle(400);
    // the discount control is a modern dropdown: click its combobox input to open the list
    await ctl('drpDiscount', last).locator('input[role="combobox"]').click();
    await settle(1200);
    await shot('flow-04-discount');
    await app().getByRole('option', { name: '10%', exact: true }).first().click();
    await settle(1500);
    log.push(`after qty/discount: ${await ctl('lblGrandValue').innerText()}`);

    // details
    await ctl('txtSearch').locator('input').fill('');
    await ctl('txtNotes').locator('textarea').fill('Deliver before 10:00. Use the loading dock at the back of the store.');
    await ctl('lblNOTitle').click();
    await settle(2000);
    await shot('flow-05-ready');
    log.push(`ready: ${await ctl('lblNotesCount').innerText()} / ${await ctl('lblGrandValue').innerText()}`);

  }
  // create order (creates one order + lines in Dataverse)
  if (RUN_FLOW && CREATE_ORDER) {
    await ctl('btnCreateOrder').click();
    const note = page.frames().map(f => f.getByText(/order .*created|created|saved/i).first());
    for (let i = 0; i < 40; i++) {
      let seen = false;
      for (const n of note) if (await n.isVisible().catch(() => false)) seen = true;
      if (seen) break;
      await settle(500);
    }
    await settle(600);
    await shot('flow-06-order-created');
    await settle(9000);
    await shot('flow-07-empty');
    log.push(`after save: ${await ctl('lblSelected').innerText()} / ${await ctl('lblGrandValue').innerText()}`);
  }

  // ---- 3. Phone close-ups: cart lines, then the empty cart after Clear All (nothing is saved) ----
  if (RUN_PHONE) {
    await page.setViewportSize({ width: 390, height: 844 });
    await load();
    await ctl('lblSelected').scrollIntoViewIfNeeded(); await settle(1500);
    await shot('flow-08-phone-cart');
    await ctl('btnClearAll').click(); await settle(2000);
    await ctl('conCartEmpty').scrollIntoViewIfNeeded(); await settle(1000);
    await page.screenshot({ path: `${OUT}/flow-09-phone-empty.png` });
    log.push(`phone empty state visible: ${await ctl('conCartEmpty').isVisible()}`);
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  return log.join(' | ');
}
