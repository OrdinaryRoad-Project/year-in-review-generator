'use strict';
// The whole compass must pass vertical gestures through to the document.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const report = pathToFileURL(process.argv[2] || resolve(__dirname, '../dist/index.html')).href;

async function exercise(browser, width, height) {
  const touch = width < height;
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    offline: true,
  });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.name));
  p.setDefaultTimeout(6500);
  try {
    await p.goto(report + '#daylight');
    await p.evaluate(() => document.fonts.ready);
    await p.waitForFunction(() => newSize === null && page === 3);
    // The foreground post should divide two solid panes, never two translucent
    // panoramas. Probe opposite sides twice, including a reverse seek.
    const panes = await p.evaluate(() => {
      const art = document.querySelector('.dusk .art');
      const canvas = document.getElementById('thread');
      const ctx = canvas.getContext('2d');
      const px = (x, y) =>
        ctx.getImageData(
          Math.round((x * canvas.width) / innerWidth),
          Math.round((y * canvas.height) / innerHeight),
          1,
          1,
        ).data[3];
      return [2.7, 3, 2.7, 3].map((position) => {
        replay.seek(position, true);
        const box = art.getBoundingClientRect();
        const y = box.top + box.height / 2;
        return [
          getComputedStyle(art).visibility,
          getComputedStyle(art).opacity,
          getComputedStyle(art.querySelector('img')).opacity,
          px(box.left + box.width * 0.2, y),
          px(box.left + box.width * 0.8, y),
        ];
      });
    });
    const border = ['visible', '1', '1', 255, 0];
    const landed = ['visible', '1', '1', 0, 0];
    assert.deepEqual(panes, [border, landed, border, landed], 'opaque, reversible train window');
    for (const [hour, key] of [
      [6, 'dawn'],
      [9, 'morning'],
      [12, 'noon'],
      [15, 'afternoon'],
      [18, 'sunset'],
      [20, 'evening'],
      [23, 'midnight'],
    ]) {
      await p.locator('#hours button').nth(hour).click();
      assert.equal(await p.getAttribute('.dusk', 'data-daypart'), key);
      assert.equal(await p.locator('.dusk .art img').count(), 1, 'only one live window');
      await p.evaluate(() => document.querySelector('.dusk img').decode());
      await p.evaluate(() => go(11, true));
      assert.equal(await p.getAttribute('#starDial', 'data-daypart'), key);
      await p.evaluate(() => replay.seek(3, true));
    }
    const flight = await p.evaluate(() => {
      const sample = (x) => {
        go(x, true);
        const point = (s) => {
          const { x, y, width, height } = document.querySelector(s).getBoundingClientRect();
          return [x + width / 2, y + height / 2, width];
        };
        return [point('.scopeKnob circle'), point('#starDial')];
      };
      return [10.04, 10.35, 11, 10.35, 11].map(sample);
    });
    for (const dim of [0, 1, 2])
      assert.ok(Math.abs(flight[0][0][dim] - flight[0][1][dim]) < 2, 'Knob alignment ' + dim);
    assert.ok(flight[0][1][2] < flight[1][1][2] && flight[1][1][2] < flight[2][1][2]);
    assert.deepEqual(flight[1][1], flight[3][1]);
    const count = await p.locator('#roleChoices button').count();
    assert.equal(count, 4, 'Run on the four-role fixture');
    const index = () =>
      p.evaluate(() =>
        Array.from(document.querySelectorAll('#roleChoices button')).findIndex(
          (b) => b.getAttribute('aria-pressed') === 'true',
        ),
      );
    const needle = () =>
      p.evaluate(() =>
        Number(document.querySelector('#dialNeedle').style.transform.match(/-?[\d.]+/)[0]),
      );
    const first = await needle();
    const unit = await p.evaluate(() => {
      const scale =
        (document.documentElement.scrollHeight - innerHeight) / gallery.travel(paperTrack.limit);
      return (gallery.travel(12) - gallery.travel(11) - 1) * scale;
    });
    assert.ok(unit > height);
    const start = await p.evaluate(() => scrollY);
    assert.equal(await p.locator('#typeNote').count(), 0, 'No separate explanatory caption');
    const original = await p.inputValue('#typeSelect');
    const stops = count + 4 + 4;
    const steps = Array.from({ length: stops }, (_, i) => i);
    async function wheelTo(step) {
      const y = Math.round(start + (unit * step) / (stops - 1));
      await p.mouse.wheel(0, y - (await p.evaluate(() => scrollY)));
      await p.waitForFunction((y) => Math.abs(scrollY - y) <= 1 && at === target, y);
    }
    async function reading(step) {
      const tab = Math.floor(step / 4);
      const selector = ['#roleChoices', '#typePairs', '#bearings'][tab];
      const visible = await p
        .locator('#bearing .vaultCaption [aria-pressed=true]')
        .getAttribute('id');
      assert.equal(visible, ['showRoles', 'showType', 'showFacts'][tab], 'Tab at stop ' + step);
      assert.ok(await p.isVisible(selector));
      const selected = tab === 1 ? '.pointed' : '[aria-pressed=true]';
      assert.equal(
        await p
          .locator(selector + ' > ' + selected)
          .evaluate((el) => [...el.parentNode.children].indexOf(el)),
        step % 4,
        'Reading at stop ' + step,
      );
    }
    for (const step of [...steps, ...steps.slice(0, -1).reverse()]) {
      await wheelTo(step);
      await reading(step);
      assert.equal(await p.inputValue('#typeSelect'), original, 'Browsing must not change MBTI');
      assert.ok(
        Math.abs((await needle()) - first - step * 90) < 1,
        'Continuous forward and reverse rotation',
      );
    }
    const box = await p.locator('#starDial').boundingBox();
    const cdp = touch ? await p.context().newCDPSession(p) : null;
    async function drag(fx, fy, dx, dy) {
      for (let i = 0; i <= 10; i++) {
        const x = box.x + box.width * fx + (dx * i) / 10,
          y = box.y + box.height * fy + (dy * i) / 10;
        if (cdp)
          await cdp.send('Input.dispatchTouchEvent', {
            type: i ? 'touchMove' : 'touchStart',
            touchPoints: [{ x, y }],
          });
        else {
          await p.mouse.move(x, y);
          if (!i) await p.mouse.down();
        }
      }
      if (cdp) {
        // Let the finger rest before lifting so inertial scrolling doesn't
        // carry this gesture into the cabinet on fast machines.
        await p.waitForTimeout(160);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else await p.mouse.up();
    }
    await drag(0.2, 0.28, box.width * 0.6, 0);
    assert.equal(await index(), 0, 'Horizontal drag cannot dial a role or trigger a click');
    assert.ok(Math.abs((await needle()) - first) < 1);
    assert.ok(Math.abs((await p.evaluate(() => scrollY)) - start) <= 1);
    if (touch) {
      await drag(0.1, 0.5, 0, -170);
      await p.waitForFunction((y) => scrollY > y + 80 && at === target, start);
      const down = await p.evaluate(() => scrollY);
      const turned = await needle();
      assert.ok(turned > first + 5, 'Swiping up from the rim turns the compass');
      await drag(0.9, 0.5, 0, 170);
      await p.waitForFunction((y) => scrollY < y - 80 && at === target, down);
      assert.ok((await needle()) < turned - 5, 'Swiping down reverses the hand');
      for (const boundary of [3, 7]) {
        await wheelTo(boundary);
        await reading(boundary);
        const top = await p.evaluate(() => scrollY);
        await drag(0.5, 0.7, 0, -195);
        await p.waitForFunction((y) => scrollY > y + 130 && at === target, top);
        await reading(boundary + 1);
        await drag(0.5, 0.3, 0, 195);
        await p.waitForFunction((y) => scrollY < y + 50 && at === target, top);
        await reading(boundary);
      }
      await wheelTo(0);
    }
    await p.click('#starDial');
    assert.equal(await index(), 1, 'Tap the centre to advance');
    await p.click('#showType');
    const choice = original === 'INTJ' ? 'ESFP' : 'INTJ';
    await p.selectOption('#typeSelect', choice);
    await wheelTo(8);
    await reading(8);
    await wheelTo(3);
    await reading(3);
    for (const step of [4, 8]) {
      await p.click('#hint');
      await p.waitForFunction(() => !trip && at === target);
      await reading(step);
    }
    await p.click('#hint');
    await p.waitForFunction(() => !trip && Math.abs(at - 12) < 0.005);
    assert.equal(await p.inputValue('#typeSelect'), choice, 'Browsing preserves an edited MBTI');
    await p.click('#seeProfile');
    await p.waitForFunction(() => !trip && gallery.view === 'bearing' && gallery.onDial(at));
    await reading(1);
    assert.equal(await index(), 1, 'Returning restores the explicitly chosen role');
    assert.equal(await p.inputValue('#typeSelect'), choice);
    assert.deepEqual(errors, []);
  } finally {
    await p.close();
  }
}
(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    await Promise.all([exercise(browser, 390, 844), exercise(browser, 1280, 720)]);
    console.log(
      'Compass passed | shared sky and knob, reversible vertical scroll, inert horizontal drag, tap and selection',
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(
    e.stack
      .split('\n')
      .filter((s, i) => !i || s.includes('dial-turn.cjs:'))
      .join('\n'),
  );
  process.exitCode = 1;
});
