// Freshness marker for the loop-4 build: on a 390px phone the New Order card must be locked at 960px (1920 layout units)
async page => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(3000);
  const f = page.frames().find(x => x.url().includes('runtime-app')) || page.mainFrame();
  return await f.evaluate(() => {
    const q = n => document.querySelector(`[data-control-name="${n}"]`);
    return `newOrder=${q('conNewOrder')?.offsetHeight / 2}px (expect 960)  productList=${q('conProductList')?.offsetHeight / 2}px (expect 440)`;
  });
}
