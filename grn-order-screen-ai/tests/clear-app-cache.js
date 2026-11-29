// Clears the Power Apps player's cached app package (Cache Storage + IndexedDB + HTTP cache) for every frame origin,
// keeping cookies and localStorage so the signed-in session survives. Then reloads and waits for the app.
async page => {
  const c = await page.context().newCDPSession(page);
  const origins = [...new Set(page.frames().map(f => { try { return new URL(f.url()).origin; } catch { return null; } }).filter(o => o && o.startsWith('https://')))];
  for (const origin of origins) await c.send('Storage.clearDataForOrigin', { origin, storageTypes: 'cache_storage,indexeddb,service_workers' });
  await c.send('Network.clearBrowserCache');
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(15000);
  return 'cleared for: ' + origins.join(', ');
}
