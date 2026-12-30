'use strict';

const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, firefox, webkit } = require('playwright');
const report = pathToFileURL(process.argv[2] || resolve(__dirname, '../dist/index.html'));
report.hash = 'encore';

async function download(page, action) {
  const [file] = await Promise.all([page.waitForEvent('download'), action()]);
  try {
    const png = await readFile(await file.path());
    assert.ok(file.suggestedFilename().endsWith('.png'));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 1800]);
    return png;
  } finally {
    await file.delete();
  }
}

async function checkLiveEdits(page) {
  await page.waitForFunction(
    () =>
      document.querySelector('#posterProof')?.complete &&
      !document.querySelector('#zoomProof').getAnimations().length,
  );
  const result = await page.evaluate(async () => {
    const proof = () => document.querySelector('#posterProof');
    const room = document.querySelector('#pressroom');
    const input = document.querySelector('#posterTitle');
    const ctx = new OffscreenCanvas(1200, 1800).getContext('2d', { willReadFrequently: true });
    function pixels() {
      ctx.drawImage(proof(), 0, 0);
      return ctx.getImageData(0, 0, 1200, 1800).data;
    }
    const before = pixels();
    const title = input.value === '海上拾光' ? '晴日来信' : '海上拾光';
    let steady = true;
    let redraws = 0;
    const proto = CanvasRenderingContext2D.prototype;
    const draw = proto.drawImage;
    proto.drawImage = function (...args) {
      if (this.canvas.width === 1200 && this.canvas.height === 1800) redraws++;
      return draw.apply(this, args);
    };
    async function frame() {
      await new Promise(requestAnimationFrame);
      const image = proof();
      const style = image && getComputedStyle(image);
      steady &&=
        image?.complete &&
        image.naturalWidth === 1200 &&
        style.visibility === 'visible' &&
        style.opacity === '1' &&
        (style.scale === 'none' || style.scale === '1') &&
        getComputedStyle(document.querySelector('#zoomProof span')).display === 'none';
    }
    try {
      for (let i = 1; i <= title.length; i++) {
        input.value = title.slice(0, i);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await frame();
      }
      const stop = performance.now() + 10000;
      while (room.getAttribute('aria-busy') === 'true' && performance.now() < stop) await frame();
      await frame();
    } finally {
      proto.drawImage = draw;
    }
    const after = pixels();
    const row = 1200 * 4;
    return {
      steady,
      redraws,
      latest:
        proof().alt.includes(title) && proof().src === document.querySelector('#posterSave').href,
      changed: after.some((v, i) => v !== before[i]),
      unchangedArt: after.subarray(0, 1040 * row).every((v, i) => v === before[i]),
      unchangedFooter: after.subarray(1606 * row).every((v, i) => v === before[1606 * row + i]),
    };
  });
  assert.deepEqual(result, {
    steady: true,
    redraws: 0,
    latest: true,
    changed: true,
    unchangedArt: true,
    unchangedFooter: true,
  });
}

async function run(browser, width, height) {
  const mobile = width < 600;
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: mobile ? 2 : 1,
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: mobile ? 'reduce' : 'no-preference',
    serviceWorkers: 'block',
    offline: true,
  });
  ctx.setDefaultTimeout(15000);
  const errors = [];
  try {
    await ctx.route(/^https?:/i, (route) => {
      errors.push('network');
      return route.abort();
    });
    await ctx.routeWebSocket(/^wss?:/i, (ws) => {
      errors.push('websocket');
      return ws.close();
    });
    const page = await ctx.newPage();
    page.on('pageerror', () => errors.push('runtime'));
    // Guard the WebKit export path even when this suite runs in Chromium.
    // The PNG texture must still be applied, but never as a data: image pattern.
    await page.addInitScript(() => {
      const proto = CanvasRenderingContext2D.prototype;
      const createPattern = proto.createPattern;
      window.__posterTile = false;
      proto.createPattern = function (tile, repeat) {
        if (this.canvas.width === 1200 && this.canvas.height === 1800 && repeat === 'repeat') {
          if (tile instanceof HTMLImageElement && tile.src.startsWith('data:'))
            throw new DOMException('Unsafe image pattern', 'SecurityError');
          window.__posterTile =
            tile instanceof HTMLCanvasElement && tile.width > 0 && tile.height > 0;
        }
        return createPattern.apply(this, arguments);
      };
    });
    const editor = page.locator('#pressroom');
    const tabs = page.locator('#posterTabs button');
    const open = async () => {
      await page.waitForFunction(() => window.replay && !trip && !newSize && posterReady(at));
      await page.click('#decorate');
      await editor.waitFor({ state: 'visible' });
      await tabs.first().click();
    };
    await page.goto(report.href, { timeout: 30000 });
    await open();
    if (mobile) {
      const layout = await page.evaluate(() => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        const available = box('#insets');
        const stage = box('.pressStage');
        const desk = box('#pressDesk');
        return {
          top: stage.top - available.top,
          split: stage.height - available.height / 2,
          gap: desk.top - stage.bottom,
          bottom: available.bottom - desk.bottom,
          preview: box('#zoomProof').height / stage.height,
        };
      });
      assert.ok(Math.abs(layout.top) <= 1 && Math.abs(layout.split) <= 1, 'uneven portrait split');
      assert.ok(Math.abs(layout.gap) <= 1 && Math.abs(layout.bottom) <= 8, 'misplaced editor');
      assert.ok(layout.preview >= 0.85 && layout.preview <= 1, 'preview must fill the upper half');
    }
    assert.equal(await tabs.count(), 4);
    assert.ok(await page.isChecked('#posterStats'));
    const title = page.locator('#posterTitle');
    const original = await title.inputValue();
    await checkLiveEdits(page);
    assert.ok(await page.evaluate(() => window.__posterTile), 'missing paper grain on the poster');
    assert.match(await page.textContent('#pressPaint'), /ImageGen/);
    // Observe only the rendering boundary. Never log report text or image URLs.
    await page.evaluate(() => {
      const make = window.makePoster;
      const keys = ['title', 'motto', 'signature', 'layout', 'art', 'theme', 'stats', 'relics'];
      window.makePoster = async (...args) => {
        const [card, options] = args;
        if (
          args.length !== 2 ||
          card.id !== 'printCard' ||
          !Object.keys(options).every((key) => keys.includes(key)) ||
          !options.relics.every((item) => Object.keys(item).sort().join() === 'kind,title')
        )
          window.__unsafePoster = true;
        const png = await make(...args);
        if (
          options.title === '海风来信' &&
          options.motto === '浪花是信号' &&
          options.signature === '小帆' &&
          options.relics.length === 3 &&
          !options.stats
        )
          window.__editedPoster = png;
        return png;
      };
    });
    await page.click('#chooseStats');
    const slots = page.locator('#posterSlots button');
    const slot = (key) => page.locator(`#posterSlots button[value="${key}"]`);
    const expectStats = async (...keys) => {
      const selected = await slots.evaluateAll((buttons) =>
        buttons
          .filter((b) => b.getAttribute('aria-pressed') === 'true')
          .map((b) => [b.value, Number(b.dataset.order)])
          .sort((a, b) => a[1] - b[1]),
      );
      assert.deepEqual(
        selected,
        keys.map((key, i) => [key, i + 1]),
      );
    };
    const waitForPrint = () =>
      page.waitForFunction(
        () => document.querySelector('#pressroom').getAttribute('aria-busy') === 'false',
      );
    assert.equal(await page.locator('#posterSlots select').count(), 0);
    const keys = await slots.evaluateAll((buttons) =>
      buttons.filter((b) => b.offsetWidth && b.offsetHeight).map((b) => b.value),
    );
    assert.equal(new Set(keys).size, await slots.count());
    await expectStats('days', 'total', 'streak');
    assert.equal(
      keys.includes('tokens'),
      await page.evaluate(() => !!DATA.usage?.some((row) => row.total)),
    );
    const hint = page.locator('#statHint');
    const before = (await hint.textContent()).trim();
    await slot('peak').click();
    await expectStats('days', 'total', 'streak');
    assert.ok(await hint.isVisible());
    const warning = (await hint.textContent()).trim();
    assert.ok(warning && warning !== before);
    // Selection order follows clicks, even when the options are listed in
    // a different order. Removing a middle item closes the gap immediately.
    await slot('total').click();
    await expectStats('days', 'streak');
    await slot('hour').click();
    await slot('days').click();
    await slot('peak').click();
    await expectStats('streak', 'hour', 'peak');
    await slot('hour').click();
    await slot('streak').click();
    await slot('hour').click();
    await expectStats('peak', 'hour');
    await waitForPrint();
    const selectedAlt = await page.getAttribute('#posterProof', 'alt');
    assert.match(selectedAlt, /单日最高条数.*高峰时段起点/);
    assert.doesNotMatch(selectedAlt, /天连续记录/);
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('#posterProof').src === document.querySelector('#posterSave').href,
      ),
    );
    await page.uncheck('#posterStats');
    await waitForPrint();
    assert.doesNotMatch(
      await page.getAttribute('#posterProof', 'alt'),
      /单日最高条数|高峰时段起点/,
    );
    await page.check('#posterStats');
    await expectStats('peak', 'hour');
    await waitForPrint();
    assert.ok((await page.getAttribute('#posterProof', 'alt')) === selectedAlt);
    await page.click('#clearStats');
    await expectStats();
    assert.ok(!(await page.isChecked('#posterStats')));
    await page.check('#posterStats');
    await expectStats('days', 'total', 'streak');
    await tabs.first().click();
    const scheme = () =>
      page
        .locator('#pressroom [data-setting][aria-pressed="true"]')
        .evaluateAll((buttons) => buttons.map((b) => b.value));
    const initial = await scheme();
    await page.click('#posterShuffle');
    assert.notDeepEqual(await scheme(), initial);
    await page.click('#posterReset');
    assert.deepEqual(await scheme(), initial);
    assert.ok((await title.inputValue()) === original);
    const titles = page.locator('#posterTitles button');
    assert.ok((await titles.count()) > 1);
    await titles.last().click();
    await page.fill('#posterMotto', '浪花是信号');
    await page.fill('#posterSign', '小帆');
    await tabs.nth(1).click();
    const relics = page.locator('#posterRelics button');
    const selected = page.locator('#posterRelics button[aria-pressed="true"]');
    if (await selected.count()) await page.click('#posterClear');
    assert.equal(await selected.count(), 0);
    for (let i = 0; i < 3; i++) await relics.nth(i).click();
    if ((await relics.count()) > 3) await relics.nth(3).click();
    assert.equal(await selected.count(), 3);
    for (const [key, count] of [
      ['Layouts', 3],
      ['Arts', 4],
      ['Themes', 4],
    ]) {
      if (key === 'Arts') {
        await tabs.nth(2).click();
        if (mobile) {
          assert.ok(
            await page.locator('#pressFields').evaluate((fields) => {
              const area = fields.getBoundingClientRect();
              const buttons = fields.querySelectorAll('#posterArts button, #posterThemes button');
              return [...buttons].every((button) => {
                const rect = button.getBoundingClientRect();
                return rect.height >= 24 && rect.top >= area.top && rect.bottom <= area.bottom;
              });
            }),
            'art and paper choices must be visible together on opening the tab',
          );
        }
        await page.waitForFunction(() => {
          const samples = [...document.querySelectorAll('#posterArts canvas')];
          return samples.length === 4 && samples.every((c) => c.width === 288);
        });
        // A cutout alone leaves the paper visible instead of sky over water.
        assert.ok(
          await page.locator('#posterArts [value="rider"] canvas').evaluate((c) => {
            const ctx = c.getContext('2d');
            return [4, c.height - 6].every((y) => {
              const [r, , b, a] = ctx.getImageData(4, y, 1, 1).data;
              return a === 255 && b > r;
            });
          }),
          'Rider thumbnail lost its illustrated background',
        );
      }
      const choices = page.locator('#poster' + key + ' button');
      assert.equal(await choices.count(), count);
      await choices.last().click();
      assert.equal(await choices.last().getAttribute('aria-pressed'), 'true');
    }
    await page.uncheck('#posterStats');
    await tabs.first().click();
    // Trigger download in the same task as the final edit, before any debounce.
    const saved = await download(page, () =>
      title.evaluate((input) => {
        input.value = '海风来信';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('#posterSave').click();
      }),
    );
    const matches = (id) =>
      page.waitForFunction((id) => {
        const img = document.getElementById(id);
        return (
          img?.naturalWidth === 1200 &&
          img.naturalHeight === 1800 &&
          img.complete &&
          img.src === window.__editedPoster
        );
      }, id);
    await matches('posterProof');
    // The midnight edition uses dark paper and light ink all the way down.
    // Catch a return of the old cream strip, even when the PNG and preview agree.
    assert.ok(
      await page.locator('#posterProof').evaluate((image) => {
        const ctx = new OffscreenCanvas(1200, 92).getContext('2d');
        ctx.drawImage(image, 0, -1708);
        const pixels = ctx.getImageData(0, 0, 1200, 92).data;
        let paper = 0;
        let ink = 0;
        let gamepadRed = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i] < 40 && pixels[i + 2] > 55) paper++;
          if (pixels[i] > 175 && pixels[i + 1] > 175) ink++;
          if (pixels[i] > 235 && pixels[i + 1] < 120 && pixels[i + 2] < 80) gamepadRed++;
        }
        return window.posterImprint.credit.startsWith('ORDINARYROAD.FUN  ·  ') &&
          paper > 1200 * 92 * 0.72 && ink > 3000 && gamepadRed > 180;
      }),
      'site gamepad and credit must be printed directly on midnight paper',
    );
    assert.ok(
      await page
        .locator('#posterProof')
        .evaluate((img) => img.alt.includes('小帆') && !/活跃日|条消息|连续记录/.test(img.alt)),
    );
    await page.click('#zoomProof');
    assert.equal(await page.getAttribute('#zoomProof', 'aria-pressed'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await page.getAttribute('#zoomProof', 'aria-pressed'), 'false');
    assert.ok(await editor.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    await editor.locator('.returnScene').click();
    await editor.waitFor({ state: 'hidden' });
    await matches('posterPrint');
    const source = await page.evaluate(() => window.__editedPoster);
    assert.ok(saved.equals(Buffer.from(source.split(',')[1], 'base64')), 'stale editor download');
    const final = await download(page, () => page.click('#save'));
    assert.ok(final.equals(saved), 'poster changed after leaving editor');
    await open();
    assert.ok((await title.inputValue()) === '海风来信');
    assert.ok(!(await page.isChecked('#posterStats')));
    await page.keyboard.press('Escape');
    await editor.waitFor({ state: 'hidden' });
    assert.ok(await page.evaluate(() => !window.__unsafePoster && posterReady(at)));
    await page.reload({ timeout: 30000 });
    await open();
    assert.ok((await title.inputValue()) === original && (await page.isChecked('#posterStats')));
  } finally {
    await ctx.close();
    assert.deepEqual(errors, []);
  }
}

// POSTER_COMPAT=1 node tests/poster.cjs [report.html]
// Exercise real browser encoders without the Chromium-only pattern guard above.
async function checkExport(engine) {
  const browser = await engine.launch({
    channel: engine === chromium ? process.env.BROWSER_CHANNEL : undefined,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: engine !== firefox,
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    const errors = [];
    // WebKit's simulated offline switch also rejects file: navigation.
    await page.route(/^https?:/i, (route) => {
      errors.push('network');
      return route.abort();
    });
    page.on('pageerror', (err) => errors.push(err.name));
    await page.goto(report.href);
    await page.waitForFunction(() => document.querySelector('#posterPrint')?.naturalWidth === 1200);
    const print = page.locator('#posterPrint');
    const source = await print.evaluate((img) => img.src);
    const saved = await download(page, () => page.click('#save'));
    assert.ok(saved.equals(Buffer.from(source.split(',')[1], 'base64')), 'download differs from print');
    const sizes = await page.evaluate(async () => {
      const result = [];
      for (const art of ['desk', 'train', 'rider', 'night']) {
        const img = new Image();
        img.src = await window.makePoster(document.querySelector('#printCard'), { art });
        await img.decode();
        result.push([img.naturalWidth, img.naturalHeight]);
      }
      return result;
    });
    assert.deepEqual(sizes, Array(4).fill([1200, 1800]));
    assert.deepEqual(errors, []);
    console.log('Poster export passed', engine.name(), browser.version(), saved.length, 'bytes');
  } finally {
    await browser.close();
  }
}

(async () => {
  if (process.env.POSTER_COMPAT === '1') {
    for (const engine of [webkit, firefox, chromium]) await checkExport(engine);
    return;
  }
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    await run(browser, 1366, 768);
    await run(browser, 375, 697);
    await run(browser, 320, 568);
    console.log(
      'Poster passed | offline, customization, privacy, immediate PNG, return and reload',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(
    err.stack
      .split('\n')
      .filter((line, i) => !i || line.includes('poster.cjs:'))
      .join('\n')
      .slice(0, 800),
  );
  process.exitCode = 1;
});
