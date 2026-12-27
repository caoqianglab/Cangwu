'use strict';
// Run after node build.cjs. Exercise the shipped page offline in Chrome.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function test() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ offline: true });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, '..', 'Cangwu.html')).href);
    await page.locator('[data-act="demo"]').click();
    const plot = page.locator('.graph svg.plot');
    const chosen = page.locator('[data-select="focus"]');
    let clicks = 0, overlaps = 0;
    for (const width of [1366, 1024, 390]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await plot.locator('[data-frame]').count(), 39);
      // Use actual glyph origins, independent of the data used for hit testing.
      for (let i = 0; i < 39; i++) {
        const point = await plot.locator('[data-order="' + i + '"]').evaluate(g => {
          g.ownerSVGElement.scrollIntoView({ block: 'center' });
          const { x, y } = new DOMPoint(0, 0).matrixTransform(g.getScreenCTM());
          const top = document.elementFromPoint(x, y)?.closest('[data-frame]');
          return { x, y, key: g.dataset.frame, covered: top && top !== g };
        });
        if (point.covered) overlaps++;
        await page.mouse.click(point.x, point.y);
        assert.equal(await chosen.inputValue(), point.key, 'Wrong selection at width ' + width + ', point ' + i);
        clicks++;
      }
    }
    assert.ok(overlaps > 0, 'The demo should exercise overlapping hit targets');
    for (const tab of ['plane', 'course']) {
      await page.locator('#dock [data-val="' + tab + '"]').click();
      const initial = page.locator('main svg.plot [data-frame][tabindex="0"]');
      assert.equal(await initial.count(), 1);
      await initial.focus();
      for (const keys of [['Home', 'ArrowRight', 'Enter'], ['End', 'Space']]) {
        for (const key of keys.slice(0, -1)) await page.keyboard.press(key);
        const expected = await page.evaluate(() => document.activeElement.dataset.frame);
        assert.ok(expected);
        assert.equal(await page.evaluate(() => MRView.hit(new MouseEvent('click'), document.activeElement)), null);
        await page.keyboard.press(keys.at(-1));
        assert.equal(await chosen.inputValue(), expected);
        assert.equal(await initial.count(), 1);
        assert.equal(await initial.getAttribute('data-frame'), expected);
        assert.equal(await page.evaluate(() => document.activeElement.dataset.frame), expected);
        assert.equal(await page.evaluate(() => document.activeElement.getAttribute('aria-pressed')), 'true');
      }
    }
    const result = await page.evaluate(() => ({
      metric: MRView.metric('MDpaired'),
      ci: MRView.ci({ est: 0.001, lo: 0.000999999, hi: 0.001000001 })
    }));
    assert.equal(result.metric, 'Paired mean difference');
    assert.equal(result.ci, '0.001 [0.000999999, 0.001000001]');
    assert.deepEqual(errors, []);
    console.log('Chrome', browser.version(), { clicks, overlaps, keyboard: 'passed' });
  } finally {
    await browser.close();
  }
}
test().catch(error => { console.error(error); process.exitCode = 1 });
