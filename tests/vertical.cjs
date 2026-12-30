'use strict';

const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

module.exports = async function vertical(chapter, check) {
  const input = process.argv[2] || resolve(__dirname, '../dist/index.html');
  const url = pathToFileURL(/^file:/i.test(input) ? fileURLToPath(input) : input);
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  async function run(width, height, reduced = false) {
    const mobile = width < 600;
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      offline: true,
      serviceWorkers: 'block',
      reducedMotion: reduced ? 'reduce' : 'no-preference',
    });
    const errors = [];
    page.on('pageerror', () => errors.push('runtime error'));
    page.setDefaultTimeout(9000);
    try {
      await page.goto(url.href + '#' + chapter);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => window.replay && newSize === null && !trip);
      const cdp = mobile ? await page.context().newCDPSession(page) : null;
      async function drag(target, dx, dy = 0) {
        const r = await target.boundingBox();
        const x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        assert.ok(
          x + dx > 0 && x + dx < width && y + dy > 0 && y + dy < height,
          'drag within viewport',
        );
        if (mobile) {
          const touch = (type, points) =>
            cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
          await touch('touchStart', [{ x, y }]);
          for (let k = 1; k <= 8; k++) {
            await touch('touchMove', [{ x: x + (dx * k) / 8, y: y + (dy * k) / 8 }]);
          }
          await page.waitForTimeout(100);
          await touch('touchEnd', []);
        } else {
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x + dx, y + dy, { steps: 8 });
          await page.mouse.up();
        }
      }
      const stop = chapter === 'collection' ? 'relicStop' : 'albumStop';
      async function wheelTo(index) {
        const y = await page.evaluate(
          ([stop, index]) =>
            Math.round(
              (extent() * gallery.travel(gallery[stop](index))) / gallery.travel(paperTrack.limit),
            ),
          [stop, index],
        );
        const now = await page.evaluate(() => scrollY);
        await page.mouse.wheel(0, y - now);
        await page.waitForFunction(
          (y) => Math.abs(scrollY - y) <= 1 && Math.abs(target - at) < 0.0001 && !trip,
          y,
        );
        assert.equal(await page.evaluate(() => scrollX), 0);
      }
      async function noLateralChange(surface) {
        const y = await page.evaluate(() => scrollY);
        await drag(surface, 76);
        await page.mouse.wheel(130, 0);
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(150);
        assert.ok(
          await page.evaluate((y) => !trip && scrollX === 0 && scrollY === y, y),
          'lateral input changed position',
        );
      }
      await check({ width, page, mobile, reduced, drag, noLateralChange, wheelTo });
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  try {
    await Promise.all([run(1366, 768), run(390, 844), run(320, 568, true)]);
    console.log(
      chapter + ' passed | native scroll, reverse, horizontal input ignored, taps, reduced motion',
    );
  } finally {
    await browser.close();
  }
};
