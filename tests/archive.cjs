'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

async function test() {
  const dist = path.resolve(__dirname, '../dist');
  const studio = pathToFileURL(path.join(dist, 'year-in-review-generator.html'));
  const example = await fs.readFile(path.join(dist, 'index.html'));
  const fixture = (name, buffer) => ({ name, buffer, mimeType: 'text/html' });
  const history = Buffer.from('<!doctype html><title>海风 2024</title><p>第一季度</p>');
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    const errors = [];
    const page = await browser.newPage({ offline: true, acceptDownloads: true });
    page.on('pageerror', (error) => errors.push(error.message.slice(0, 180)));
    page.setDefaultTimeout(15000);
    await page.goto(studio.href);
    await page.click('#openArchive');
    await page.waitForSelector('#archive[open]');
    const cards = page.locator('#archiveList .archiveCard');
    const status = page.locator('#archiveStatus');
    const input = page.locator('#archiveImport');
    await input.setInputFiles([fixture('demo.html', example), fixture('2024.html', history)]);
    await status.filter({ hasText: '已导入 2 份' }).waitFor();
    await input.setInputFiles(fixture('copy.htm', history));
    await status.filter({ hasText: '跳过 1 份重复报告' }).waitFor();
    assert.equal(await cards.count(), 2);

    for (const width of [375, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      assert.equal(await page.locator('#archiveType, [aria-label="按类型筛选"]').count(), 0);
      const years = page.locator('#archiveYear');
      assert.ok(await years.isVisible());
      assert.ok(await years.evaluate((el) => el.scrollWidth <= el.clientWidth));
    }
    await page.click('#archiveYear [data-year="2024"]');
    assert.equal(await cards.count(), 1);
    await cards.locator('[data-action="edit"]').click();
    await page.fill('#archiveName', '春季航海日志');
    await page.fill('#archiveEditYear', '2025');
    await page.click('#archiveKinds [data-type="quarter"]');
    await page.click('#archivePeriods [data-period="1"]');
    await page.click('#archiveSave');
    const quarter = cards.filter({ hasText: '春季航海日志' });
    await quarter.waitFor();
    await page.reload();
    await page.waitForSelector('#archive[open]');
    await page.click('#archiveYear [data-year="2025"]');
    assert.equal(await quarter.count(), 1);
    assert.match(await quarter.locator('.archiveStamp').innerText(), /2025.*[1一]/);
    await page.click('#archiveYear [data-year=""]');
    assert.equal(await cards.count(), 2);
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      quarter.locator('[data-action="download"]').click(),
    ]);
    assert.ok(history.equals(await fs.readFile(await file.path())), 'archive changed the HTML');

    await quarter.locator('[data-action="delete"]').click();
    await page.click('#archiveKeep');
    await quarter.locator('[data-action="delete"]').click();
    await page.click('#archiveConfirmDelete');
    await quarter.waitFor({ state: 'detached' });
    await page.reload();
    await cards.locator('[data-action="play"]').click();
    const sandbox = (await page.getAttribute('#archivePlayer', 'sandbox')).split(/\s+/);
    assert.ok(sandbox.includes('allow-scripts') && !sandbox.includes('allow-same-origin'));
    const report = page.frameLocator('#archivePlayer');
    await report.locator('.brand b').waitFor({ state: 'attached' });
    assert.equal(await report.locator('#book > section.slide').count(), 14);
    const shortcuts = () =>
      report.locator('.actions button:visible').evaluateAll((nodes) => nodes.map((el) => el.id));
    await report.locator('#progress button').last().waitFor();
    assert.deepEqual(await shortcuts(), ['music']);
    await report.locator('#progress button').last().click();
    await report.locator('#hint.back').waitFor();
    assert.equal(await report.locator('#count').textContent(), '14 / 14');
    // The menu starts its unlock animation at zero scale after the last page appears.
    await report.locator('#menu').waitFor({ state: 'visible' });
    assert.deepEqual(await shortcuts(), ['music', 'menu']);
    await report.locator('#printCard').click();
    await report.locator('#highlights').waitFor();
    await report.locator('#sideB').waitFor();
    await page.click('#archiveClosePlayer');
    await page.waitForSelector('#archivePlayer', { state: 'detached' });
    assert.equal(await cards.count(), 1);

    // A fresh sandbox has a new blob URL. Only the main track and earned
    // shortcuts should follow this report across a full reload of the host.
    await page.reload();
    await cards.locator('[data-action="play"]').click();
    await report.locator('#hint.back').waitFor();
    assert.equal(await report.locator('#count').textContent(), '14 / 14');
    assert.deepEqual(await shortcuts(), ['music', 'sideB', 'menu']);
    assert.ok(await report.locator('#highlights').isHidden());
    await page.click('#archiveClosePlayer');
    await page.click('#archiveBack');
    await page.waitForSelector('#archive', { state: 'hidden' });
    assert.deepEqual(errors, []);
    console.log(
      'Offline archive import, filters, editing, playback, progress restore, download and deletion passed.',
    );
  } finally {
    await browser.close();
  }
}

test().catch((error) => {
  console.error(error.message.slice(0, 500));
  process.exitCode = 1;
});
