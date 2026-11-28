// Per viewport: player transform on #publishedCanvas and the screen's unscaled layout size (what App.Width/Height see)
async page => {
  const out = [];
  for (const [w, h] of [[390, 844], [640, 1136], [810, 1080], [1080, 810], [1366, 768], [1920, 1080]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(2500);
    const frame = page.frames().find(f => f !== page.mainFrame() && f.url().includes('apps.powerapps.com')) || page.mainFrame();
    out.push(await frame.evaluate(([w, h]) => {
      const pc = document.getElementById('publishedCanvas');
      const sc = document.querySelector('[data-control-name="scrOrder"]');
      const hdr = document.querySelector('[data-control-name="cmpOrderHeader"]');
      return `${w}x${h}  inner=${innerWidth}x${innerHeight}  transform=${pc ? getComputedStyle(pc).transform : 'n/a'} size=${pc ? pc.style.width + '/' + pc.style.height : ''}` +
             `  screenLayout=${sc ? sc.offsetWidth + 'x' + sc.offsetHeight : 'n/a'}  headerLayoutH=${hdr ? hdr.offsetHeight : 'n/a'}`;
    }, [w, h]));
  }
  return out.join('\n');
}
