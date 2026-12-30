'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const studio = path.resolve(__dirname, '../dist/year-in-review-generator.html');
const fixture = (text) => ({
  name: 'example.ndjson',
  mimeType: 'application/x-ndjson',
  buffer: Buffer.from(text),
});

async function checkSparseChapters(preview, expected) {
  const slides = preview.locator('#book > section.slide');
  const dots = preview.locator('#progress button');
  await dots.first().waitFor({ state: 'attached' });
  assert.equal(await slides.count(), expected.length, 'sparse report chapters');
  assert.equal(await dots.count(), expected.length, 'one navigation dot per chapter');
  assert.equal(await preview.locator('#tocbody button').count(), expected.length);
  const total = String(expected.length).padStart(2, '0');
  for (const [index, name] of expected.entries()) {
    const slide = slides.nth(index);
    const number = String(index + 1).padStart(2, '0');
    assert.ok(await slide.evaluate((el, key) => el.classList.contains(key), name), name);
    const label = number + ' ' + (await slide.getAttribute('data-name'));
    assert.equal(await slide.getAttribute('aria-label'), label, name);
    assert.equal(await dots.nth(index).getAttribute('aria-label'), label, name);
    assert.equal(await preview.locator('#tocbody button b').nth(index).textContent(), number);
    await slide.evaluate((el, i) => el.ownerDocument.defaultView.replay.seek(i, true), index);
    await preview
      .locator('#book > .slide.' + name + '[aria-hidden="false"]')
      .waitFor({ state: 'attached' });
    assert.equal(await preview.locator('#count').textContent(), number + ' / ' + total);
  }
  const anchor = String(expected.indexOf('night')).padStart(2, '0');
  for (const [hash, side] of [
    ['#compass', 'A'],
    ['#collection', 'B'],
  ]) {
    // The host owns the blob URL. Chromium 141 blocks navigation to it from the opaque sandbox.
    await preview.owner().evaluate((frame, hash) => {
      const url = new URL(frame.src);
      url.hash = hash;
      frame.src = url.href;
    }, hash);
    const label = anchor + ' ' + side + ' / ' + total;
    await preview.locator('#count').filter({ hasText: label }).waitFor({ state: 'attached' });
    assert.equal(await preview.locator('#count').textContent(), label);
  }
}

async function test() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
    headless: true,
  });
  try {
    const errors = [];
    const ctx = await browser.newContext({
      offline: true,
      acceptDownloads: true,
      timezoneId: 'Asia/Shanghai',
    });
    await ctx.route(/^https?:/i, (route) => {
      errors.push('external ' + route.request().resourceType() + ' request');
      return route.abort('blockedbyclient');
    });
    await ctx.routeWebSocket(/^wss?:/i, (socket) => {
      errors.push('external WebSocket');
      return socket.close();
    });
    const page = await ctx.newPage();
    page.on('pageerror', (error) => errors.push(error.message.slice(0, 180)));
    page.setDefaultTimeout(15000);
    const preview = page.frameLocator('#preview');
    // Just past local midnight, still the previous year in UTC. Cover a leap year
    // and a century that is not a leap year. Both languages use the same dates.
    for (const year of [2032, 2100]) {
      await page.clock.setFixedTime(new Date(`${year - 1}-12-31T16:05:00Z`));
      await page.goto(pathToFileURL(studio).href, { timeout: 30000 });
      assert.equal(await page.inputValue('#year'), String(year));
      for (const lang of ['zh-CN', 'en']) {
        if (lang === 'en') {
          await page.fill('#year', '2031');
          await page.click('#studioLanguage');
          await page.getByRole('menuitemradio', { name: 'English', exact: true }).click();
          assert.equal(await page.inputValue('#year'), '2031');
        }
        const cover = preview.locator('html[lang="' + lang + '"] .bigYear');
        assert.equal((await cover.textContent()).trim(), String(year));
        assert.ok(
          await cover.evaluate((_, year) => {
            const days = [DATA.yearDays, ...DATA.agents.map((agent) => agent.daily)].flat();
            return (
              DATA.year === year &&
              days.length > 0 &&
              days.every(([date]) => date.startsWith(year + '-'))
            );
          }, year),
        );
      }
      await page.click('#studioLanguage');
      await page.getByRole('menuitemradio', { name: '简体中文', exact: true }).click();
      await preview.locator('html[lang="zh-CN"] .bigYear').waitFor({ state: 'attached' });
    }
    const source = preview.locator('.brand b');
    await source.waitFor({ state: 'attached' });
    const chapters = preview.locator('#book > section.slide');
    assert.equal(await chapters.count(), 14);

    const marker = 'private-raw-input-2031';
    const row = {
      time: '2031-02-10T18:15:00Z',
      text: marker + '继续',
      conversation: 'demo',
      agent: 'WorkBuddy',
    };
    const rows = [row, row, { ...row, time: '2031-06-01T10:00:00Z', text: '继续设计' }];
    const input = page.locator('#messages');
    const generate = page.locator('#generate');
    const download = page.locator('#download');
    await input.setInputFiles(fixture(rows.map((item) => JSON.stringify(item)).join('\n')));
    await page.fill('#year', '2031');
    await page.fill('#source', '春日书店');
    await page.fill('#word', '继续');
    assert.equal(await download.getAttribute('href'), null);
    await generate.click();
    await source.filter({ hasText: '春日书店' }).waitFor({ state: 'attached' });
    await checkSparseChapters(preview, [
      'cover',
      'monthsPage',
      'dusk',
      'single',
      'lengthPage',
      'night',
      'end',
    ]);
    assert.equal((await preview.locator('.bigYear').textContent()).trim(), '2031');
    assert.match(await download.getAttribute('href'), /^blob:/);
    const [file] = await Promise.all([page.waitForEvent('download'), download.click()]);
    const html = await fs.readFile(await file.path(), 'utf8');
    assert.ok(html.includes('春日书店') && /<title>[^<]*2031/.test(html));
    assert.ok(html.includes('"counters":[2,1]'), 'expected two days and a one-day streak');
    assert.ok(html.includes('"peak":1'), 'duplicate message counted twice');
    assert.ok(!html.includes(marker), 'a raw message was copied to the report');
    assert.ok(html.includes('"activity":true') && !html.includes('"usage":['));
    await input.setInputFiles(fixture(JSON.stringify({ ...row, text: '盐粒。' })));
    await page.fill('#source', '一日书店');
    await generate.click();
    await source.filter({ hasText: '一日书店' }).waitFor({ state: 'attached' });
    await checkSparseChapters(preview, ['cover', 'monthsPage', 'night', 'end']);
    await input.setInputFiles(fixture(JSON.stringify({ ...row, text: '设计灵感写作相机跑步' })));
    await page.fill('#source', '两张歌单');
    await generate.click();
    await source.filter({ hasText: '两张歌单' }).waitFor({ state: 'attached' });
    await checkSparseChapters(preview, ['cover', 'monthsPage', 'mixes', 'night', 'end']);
    assert.equal(await preview.locator('.slide.mixes #tracks button').count(), 2);
    await page.fill('#source', '春日书店');
    await input.setInputFiles([
      fixture(
        JSON.stringify({
          ...row,
          agent: 'Cursor',
          usage: { input: 140, output: 23, cacheRead: 100 },
        }),
      ),
      {
        ...fixture(
          JSON.stringify({ type: 'session_meta', payload: { id: 'demo' } }) +
            '\n' +
            JSON.stringify({
              timestamp: row.time,
              type: 'event_msg',
              payload: { type: 'user_message', message: row.text },
            }) +
            '\n' +
            JSON.stringify({
              timestamp: row.time,
              type: 'event_msg',
              payload: {
                type: 'token_count',
                info: {
                  total_token_usage: { input_tokens: 45, output_tokens: 2, total_tokens: 47 },
                },
              },
            }),
        ),
        name: 'rollout.jsonl',
      },
    ]);
    await generate.click();
    await page.waitForSelector('#saveStats', { state: 'visible' });
    const [statsFile] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#saveStats'),
    ]);
    const statsData = await fs.readFile(await statsFile.path(), 'utf8');
    assert.ok(!statsData.includes(marker));
    const merged = JSON.parse(statsData);
    assert.equal(merged.agents.length, 2);
    assert.equal(
      merged.usage.reduce((n, u) => n + u.total, 0),
      210,
    );
    assert.equal(merged.threads, 2);
    await preview.locator('#usageRead').filter({ hasText: '210' }).waitFor({ state: 'attached' });
    assert.equal(await preview.locator('#book > .slide.channelPage').count(), 1);
    assert.equal(await preview.locator('#book > .slide.tokenPage').count(), 1);
    assert.equal(await page.locator('#status.warning').count(), 0);

    await input.setInputFiles([
      fixture(JSON.stringify({ ...row, role: 'user', usage: { [marker]: 9 } })),
      {
        ...fixture(
          JSON.stringify([
            { type: 'usage', time: row.time, usage: { total: 31 }, cumulative: true },
          ]),
        ),
        name: 'partial.json',
      },
    ]);
    await generate.click();
    const warning = page.locator('#status.warning');
    await warning.waitFor({ state: 'visible' });
    const note = await warning.textContent();
    assert.match(note, /1 条.*总量/);
    assert.match(note, /1 条.*会话标识/);
    assert.ok(!note.includes(marker));
    assert.match(await download.getAttribute('href'), /^blob:/);
    const [partial] = await Promise.all([page.waitForEvent('download'), download.click()]);
    const partialHtml = await fs.readFile(await partial.path(), 'utf8');
    assert.ok(!partialHtml.includes(marker) && !partialHtml.includes('Token 用量提示'));

    await page.fill('#source', '冬日书店');
    assert.equal(await warning.count(), 0);
    assert.equal(await download.getAttribute('href'), null);
    await input.setInputFiles(fixture('{"text":"' + marker));
    const previous = await page.textContent('#status');
    await generate.click();
    await page.waitForFunction((prev) => {
      const text = document.querySelector('#status').textContent.trim();
      return text && text !== prev && text.includes('1');
    }, previous.trim());
    assert.ok(!(await page.textContent('#status')).includes(marker));
    assert.equal(await download.getAttribute('href'), null);
    await page.click('#custom');
    for (const [field, name] of [
      ['#config', 'report'],
      ['#stats', 'stats'],
    ]) {
      await page.setInputFiles(field, path.resolve(__dirname, '../examples/' + name + '.json'));
    }
    await generate.click();
    await page.waitForSelector('#download[href]');
    const [example] = await Promise.all([page.waitForEvent('download'), download.click()]);
    const expected = await fs.readFile(path.resolve(__dirname, '../dist/index.html'));
    const actual = await fs.readFile(await example.path());
    assert.ok(expected.equals(actual), 'editor and CLI produced different example reports');
    const importedYear = (await preview.locator('.bigYear').textContent()).trim();
    // Switching the editor in place must preserve user data even if it matches a UI label.
    await page.click('#raw');
    await page.fill('#source', '个人中心');
    await page.click('details summary');
    await page.fill('#letter', '保存');
    await input.setInputFiles(fixture(JSON.stringify(row)));
    const language = page.locator('#studioLanguage');
    const menu = page.getByRole('menu');
    const english = page.getByRole('menuitemradio', { name: 'English', exact: true });
    const chinese = page.getByRole('menuitemradio', { name: '简体中文', exact: true });
    const before = await page.evaluate(() => performance.timeOrigin);
    await page.setViewportSize({ width: 320, height: 568 });
    await language.click();
    await menu.waitFor();
    const box = await menu.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 320 && box.y >= 0 && box.y + box.height <= 568);
    assert.equal(await page.getAttribute('html', 'lang'), 'zh-CN');
    assert.equal(await chinese.getAttribute('aria-checked'), 'true');
    assert.equal(await english.getAttribute('aria-checked'), 'false');
    await page.keyboard.press('Escape');
    assert.ok(await menu.isHidden());
    assert.ok(await language.evaluate((button) => document.activeElement === button));
    await language.click();
    await page.mouse.click(1, 1);
    assert.ok(await menu.isHidden());
    await language.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    assert.ok(await english.evaluate((item) => document.activeElement === item));
    await page.keyboard.press('Enter');
    assert.ok(await menu.isHidden());
    await preview.locator('html[lang=en]').waitFor({ state: 'attached' });
    assert.equal((await preview.locator('.bigYear').textContent()).trim(), importedYear);
    assert.equal(await page.inputValue('#source'), '个人中心');
    assert.equal(await page.inputValue('#letter'), '保存');
    assert.equal(await input.evaluate((el) => el.files.length), 1);
    assert.equal(await page.textContent('#openArchive'), 'My reports');
    for (const width of [320, 375, 821, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    await generate.click();
    await page.waitForSelector('#download[href]');
    assert.match(await page.textContent('#status'), /2031 report ready/);
    await page.click('#openArchive');
    await page.waitForSelector('#archive[open]');
    await page.setInputFiles('#archiveImport', {
      name: '2031.html',
      mimeType: 'text/html',
      buffer: Buffer.from('<title>保存</title>'),
    });
    await page.waitForSelector('.archiveTitle');
    assert.equal(await page.textContent('.archiveTitle'), '保存');
    assert.equal(await page.textContent('[data-action=edit]'), 'Edit');
    await page.click('#archiveLanguage');
    await menu.waitFor();
    assert.equal(await english.getAttribute('aria-checked'), 'true');
    await page.keyboard.press('Escape');
    assert.ok(await page.isVisible('#archive[open]'));
    assert.ok(await menu.isHidden());
    await page.click('#archiveLanguage');
    await chinese.click();
    assert.ok(await menu.isHidden());
    assert.equal(await page.evaluate(() => performance.timeOrigin), before);
    assert.equal(await page.textContent('.archiveTitle'), '保存');
    assert.equal(await page.textContent('[data-action=edit]'), '编辑');
    await page.click('#archiveBack');
    await preview.locator('html[lang=zh-CN]').waitFor({ state: 'attached' });
    assert.ok(await download.getAttribute('href'));
    assert.equal(await page.inputValue('#letter'), '保存');
    assert.deepEqual(errors, []);
    console.log('Offline studio preview, export, privacy and input checks passed.');
  } finally {
    await browser.close();
  }
}

test().catch((error) => {
  console.error(error.message.slice(0, 500));
  process.exitCode = 1;
});
