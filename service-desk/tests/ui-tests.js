// In-app tests for the Service Desk form logic: business rules and BPF branching.
// Drives the real model-driven form through the Client API (Xrm) in Playwright.
// Nothing is saved: every save, including autosave, is cancelled before any field changes.
//
//   npm i -D playwright
//   DATAVERSE_URL=https://yourorg.crm.dynamics.com APP_ID=<app module id> node tests/ui-tests.js
//
// First run opens a browser window: sign in once, the session is kept in tests/.profile.
// Optional: BROWSER_PATH to use an installed Chrome/Edge instead of Playwright's Chromium.
const { chromium } = require('playwright');
const path = require('path');
const { BASE, dv, one } = require('./dataverse');

const APP_ID = process.env.APP_ID;
if (!APP_ID) { console.error('Set APP_ID to the Service Desk app module id'); process.exit(2); }
const APP = `${BASE}/main.aspx?appid=${APP_ID}`;
const CHOICE = { HARDWARE_FAULT: 100000000, SOFTWARE: 100000001, ACCESS_REQUEST: 100000003, CRITICAL: 100000003, FIXED: 100000000 };

const results = [];
const check = (name, pass, detail = '') => {
  results.push(pass);
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${detail ? ` (${detail})` : ''}`);
};

(async () => {
  const caseId = async title => (await one('cr_cases', `cr_casetitle eq '${title}'`, 'cr_caseid')).cr_caseid;
  const hardware = await caseId('Monitor flickering intermittently');
  const access = await caseId('Access to Finance shared drive');
  const before = await dv('GET', `cr_cases(${hardware})?$select=cr_category,cr_priority,cr_escalated,cr_resolutiontype`);

  const ctx = await chromium.launchPersistentContext(process.env.PROFILE_DIR || path.join(__dirname, '.profile'), {
    headless: !!process.env.HEADLESS,
    executablePath: process.env.BROWSER_PATH || undefined,
    viewport: { width: 1440, height: 860 },
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('dialog', d => d.accept().catch(() => {}));

  async function openCase(id) {
    await page.goto(`${APP}&pagetype=entityrecord&etn=cr_case&id=${id}`).catch(() => {});
    for (let i = 0; i < 240; i++) { // allows time for an interactive sign-in on first run
      const ready = await page.evaluate(() => !!(window.Xrm && Xrm.Page && Xrm.Page.data && Xrm.Page.getAttribute('cr_category')
        && Xrm.Page.data.process && Xrm.Page.data.process.getActiveProcess && Xrm.Page.data.process.getActiveProcess())).catch(() => false);
      if (ready) break;
      await page.waitForTimeout(2000);
    }
    await page.evaluate(() => Xrm.Page.data.entity.addOnSave(c => c.getEventArgs().preventDefault()));
    await page.waitForTimeout(2500);
  }
  const set = async (a, v) => { await page.evaluate(([a, v]) => { const x = Xrm.Page.getAttribute(a); x.setValue(v); x.fireOnChange(); }, [a, v]); await page.waitForTimeout(1500); };
  const required = a => page.evaluate(a => Xrm.Page.getAttribute(a).getRequiredLevel(), a);
  const visible = a => page.evaluate(a => {
    const c = Xrm.Page.getAttribute(a).controls.get().filter(x => !x.getName().startsWith('header_'));
    return c.length ? c[0].getVisible() : null;
  }, a);
  const route = () => page.evaluate(() => { const r = []; Xrm.Page.data.process.getActivePath().forEach(s => r.push(s.getName().trim())); return r.join(' > '); });

  try {
    await openCase(hardware);
    check('BPF: a hardware case routes Identify > Diagnose > Resolve', (await route()) === 'Identify > Diagnose > Resolve', await route());
    check('Rule 2: Hardware Fault makes Asset required', (await required('cr_asset')) === 'required');
    check('Rule 4: Access Approved is hidden for Hardware Fault', (await visible('cr_accessapproved')) === false);

    await set('cr_category', CHOICE.ACCESS_REQUEST);
    check('Rule 4: Access Request shows Access Approved', (await visible('cr_accessapproved')) === true);
    check('Rule 2 (else): Access Request makes Asset optional', (await required('cr_asset')) === 'none');
    check('BPF: switching to Access Request re-routes to Approve', (await route()) === 'Identify > Approve > Resolve', await route());

    await set('cr_category', CHOICE.SOFTWARE);
    check('Rule 4 (else): Software hides Access Approved', (await visible('cr_accessapproved')) === false);

    await set('cr_priority', CHOICE.CRITICAL);
    check('Rule 1: Priority Critical sets Escalated = Yes', (await page.evaluate(() => Xrm.Page.getAttribute('cr_escalated').getValue())) === true);

    await set('cr_resolutiontype', CHOICE.FIXED);
    check('Rule 3: Resolution Type makes Resolution Notes required', (await required('cr_resolutionnotes')) === 'required');
    await set('cr_resolutiontype', null);
    check('Rule 3 (else): clearing Resolution Type makes Notes optional', (await required('cr_resolutionnotes')) === 'none');


    await openCase(access);
    const stage = await page.evaluate(() => Xrm.Page.data.process.getActiveStage().getName().trim());
    check('BPF: an access case routes Identify > Approve > Resolve', (await route()) === 'Identify > Approve > Resolve', `${await route()} @ ${stage}`);
    check('Form: the Asset quick view is embedded', (await page.evaluate(() => Xrm.Page.ui.quickForms.get().length)) >= 1);
  } catch (e) {
    check('Test run', false, e.message);
  } finally {
    await ctx.close();
    const after = await dv('GET', `cr_cases(${hardware})?$select=cr_category,cr_priority,cr_escalated,cr_resolutiontype`);
    const same = ['cr_category', 'cr_priority', 'cr_escalated', 'cr_resolutiontype'].every(k => after[k] === before[k]);
    check('Safety: the test case is unchanged (nothing was saved)', same);
    console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
    process.exit(results.every(Boolean) ? 0 : 1);
  }
})();
