'use strict';

// node tests/playlist-drag.cjs [local-report.html]
const assert = require('node:assert/strict');
const vertical = require('./vertical.cjs');

vertical('playlist', async ({ width, page, mobile, reduced, drag, noLateralChange, wheelTo }) => {
  const cover = page.locator('.sleeve');
  const check = async (i) => {
    assert.ok(
      await page.evaluate((i) => {
        const keys = [...document.querySelectorAll('#tracks button')];
        return (
          Math.abs(replay.progress - 5) < 0.005 &&
          !trip &&
          keys.filter((el) => el.matches('[aria-pressed=true]')).length === 1 &&
          keys[i].matches('[aria-pressed=true]') &&
          document.querySelector('.lphead').textContent.includes('0' + (i + 1))
        );
      }, i),
      width + ' expected playlist ' + i,
    );
  };
  const matrix = () => cover.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11);
  await check(0);
  await noLateralChange(cover);
  await drag(page.locator('.mixHint'), -69);
  await check(0);
  await wheelTo(0.4);
  const first = await matrix();
  assert.ok(reduced ? Math.abs(first - 1) < 0.01 : first < 0.8, 'sleeve tilt');
  assert.equal(
    await page.locator('.lpquote').evaluate((el) => getComputedStyle(el).opacity),
    '1',
    'the caption should stay opaque while the sleeve turns',
  );
  await wheelTo(1);
  await check(1);
  await wheelTo(2);
  await check(2);
  await wheelTo(0.4);
  assert.ok(Math.abs(first - (await matrix())) < 0.015, 'same tilt at same scroll position');
  await wheelTo(0);
  await check(0);
  await page.locator('#tracks button').nth(1).click();
  await check(1);
  if (await page.isVisible('#playlistCue')) {
    await page.click('#playlistCue');
    await page.click('#storyReturn');
    await check(1);
  }
  if (mobile) {
    const y = await page.evaluate(() => scrollY);
    await drag(cover, 0, -104);
    await page.waitForFunction((y) => scrollY > y + 20, y);
  }
}).catch((e) => {
  console.error(e.stack.slice(0, 650));
  process.exitCode = 1;
});
