'use strict';
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const base = pathToFileURL(resolve(__dirname, '../dist/index.html')).href;
async function exercise(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    offline: true,
    reducedMotion: width === 320 ? 'reduce' : 'no-preference',
  });
  page.setDefaultTimeout(16000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push('network');
  });
  try {
    await page.goto(base + (width === 320 ? '#world' : '#encore'));
    await page.evaluate(() => document.fonts.ready);
    if (width !== 320) {
      await page.waitForFunction(() => window.replay && !trip && !newSize && posterReady(at));
      await page.click('#printCard');
      await page.waitForFunction(() => insetState?.sheet.id === 'highlights' && !insetState.turn);
      await page.keyboard.press('End');
      await page.click('#openCrew');
      await page.waitForFunction(() => insetState?.sheet.id === 'crew' && !insetState.swap);
      await page.click('#crewExample');
      await page.click('#crewGlobal');
      assert(
        await page.evaluate(() =>
          document
            .querySelector('#world')
            .getAnimations()
            .some(
              (a) =>
                a.id === 'inset-change' && a.effect.getKeyframes()[0].translate.startsWith('100'),
            ),
        ),
      );
    }
    await page.waitForFunction(() => insetState?.sheet.id === 'world' && !insetState.swap);
    const { annualRanking } = await import('../src/components/ranking.js');
    const { tools, metrics } = annualRanking({});
    for (const [selector, labels] of [['#worldTools', tools], ['#worldMetrics', metrics]]) {
      const keys = await page.locator(selector + ' button').evaluateAll((buttons) =>
        buttons.map((button) => button.dataset.key),
      );
      assert.deepEqual(keys.sort(), Object.keys(labels).sort());
    }
    const entries = page.locator('#worldEntries li');
    assert.equal(await entries.count(), 10);
    assert.equal(await page.locator('#worldEntries .mine').count(), 0);
    assert.match(await page.innerText('#worldStatus'), /虚构/);
    const publicBoard = page.locator('#worldPublic');
    assert.ok(await publicBoard.isVisible());
    assert.equal(await publicBoard.getAttribute('href'), 'https://ordinaryroad.fun/year-in-review#world');
    assert.equal(await publicBoard.getAttribute('target'), '_blank');
    assert.equal(await publicBoard.getAttribute('rel'), 'noopener noreferrer');
    assert.ok(await page.isVisible('#worldReports'));
    assert.equal(await page.innerText('#worldPlace'), '');
    await page.click('#worldTools [data-key=deepseek_harness]');
    assert.match(await page.innerText('#worldScope'), /DeepSeek Harness/);
    await page.click('#worldTools [data-key=deepseek]');
    assert.doesNotMatch(await page.innerText('#worldScope'), /Harness/);
    assert.match(await page.innerText('#worldScope'), /DeepSeek/);
    await page.click('#worldTools [data-key=kilo_code]');
    await page.click('#worldMetrics [data-key=weekend]');
    const weekend = await entries.allTextContents();
    assert.equal(weekend.length, 10);
    const values = weekend.map((line) => Number(line.match(/(\d+)\s*%$/)[1]));
    assert(values.every((n, i) => n >= 0 && n <= 100 && (!i || n <= values[i - 1])));
    await page.click('#worldTools [data-key=all]');
    assert.notDeepEqual(await entries.allTextContents(), weekend);
    const year = await page.evaluate(() => DATA.year);
    const daysInYear = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
    assert.equal(await page.locator('#worldHeat i').count(), daysInYear);
    assert.equal(
      await page.locator('#worldHeat [data-level]:not([data-level="0"])').count(),
      await page.evaluate(() => DATA.yearDays.length),
    );
    assert(await page.isHidden('#worldJoin'));
    await page.click('#worldMetrics [data-key=modelShare]');
    assert.equal(await page.locator('#worldFamilies button:visible').count(), 12);
    await page.click('#worldFamilies [data-key=gpt]');
    const gpt = await entries.allTextContents();
    await page.click('#worldFamilies [data-key=claude]');
    assert.notDeepEqual(await entries.allTextContents(), gpt);
    assert.match(await page.innerText('#worldScope'), /Claude/);
    await page.click('#worldTools [data-key=goose]');
    assert.equal(await page.innerText('#worldValue'), '暂无记录');
    assert(await page.isHidden('#worldHeat'));
    await page.click('#worldMetrics [data-key=tokens]');
    await page.click('#worldTools [data-key=all]');
    if (width < 740) await page.click('#worldJump');
    assert(await page.locator('#worldBody').evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await page.click('#worldBack');
    await page.waitForFunction(() => insetState?.sheet.id === 'crew' && !insetState.swap);
    if (width !== 320) assert(await page.isVisible('#crewBoard'));
    await page.click('#crewBack');
    await page.waitForFunction(() => insetState?.sheet.id === 'highlights' && !insetState.swap);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    for (const [w, h] of [
      [1366, 768],
      [375, 697],
      [320, 568],
    ])
      await exercise(browser, w, h);
    console.log(
      'World passed | local-only calendar, filters, model families, slides, mobile layout',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
