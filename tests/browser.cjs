'use strict';

// node tests/browser.cjs [report.html]    Select an installed browser via BROWSER_CHANNEL.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const input = process.argv[2] || path.join(root, 'dist', 'index.html');
const report = /^file:/i.test(input) ? fileURLToPath(input) : path.resolve(input);
const results = path.resolve(process.env.TEST_RESULTS_DIR || path.join(root, 'test-results'));
const slides = '#player > #book > section.slide';
const screens = [
  [1440, 900],
  [1366, 720],
  [390, 844],
  [375, 667],
  [320, 568],
];
const errors = new Set();
let screenshots = 0;

function message(error) {
  return String(error.message || error)
    .split('\n')[0]
    .replace(/(?:data|blob|file):\S+/gi, '[local resource]')
    .slice(0, 180);
}

async function withReport(browser, tag, [width, height], run) {
  const mobile = width < 600;
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: 'no-preference',
    acceptDownloads: true,
    offline: true,
    serviceWorkers: 'block',
  });
  const fail = (reason) => errors.add(tag + ': ' + reason);
  try {
    // Reject network attempts even if the application catches the failure.
    await ctx.route(/^https?:/i, (route) => {
      fail('external ' + route.request().resourceType() + ' request');
      return route.abort('blockedbyclient');
    });
    if (ctx.routeWebSocket)
      await ctx.routeWebSocket(/^wss?:/i, (socket) => {
        fail('external WebSocket');
        return socket.close();
      });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10_000);
    page.on('pageerror', (e) => fail(message(e)));
    page.on('console', (e) => {
      if (
        e.type() === 'error' ||
        (e.type() === 'warning' && /^Invalid property .*Missing plugin\?/.test(e.text()))
      )
        fail(message(e.text()));
    });
    page.on('requestfailed', (r) => {
      if (r.failure()?.errorText !== 'net::ERR_ABORTED')
        fail('failed ' + r.resourceType() + ' request');
    });
    await page.goto(pathToFileURL(report).href, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForFunction(() => typeof window.replay?.seek === 'function');
    assert.equal(await page.locator(slides).count(), 14, 'expected fourteen chapters');
    await page.evaluate(async () => {
      await document.fonts.ready;
      // The cabinet assigns these PNGs only when an editor or preview opens.
      // Decode any assigned source, including a broken one with naturalWidth 0.
      const pendingCard = (im) =>
        im.matches('#proofCard, #cardViewer img') &&
        !im.hasAttribute('src') &&
        !im.currentSrc &&
        !im.checkVisibility();
      await Promise.all(
        [...document.images]
          .filter((im) => im.loading !== 'lazy' && !pendingCard(im))
          .map((im) => im.decode()),
      );
      const audit = (window.__audit = { invalid: false, last: null, stable: 0 });
      function sample() {
        const p = window.replay.progress;
        if (!Number.isFinite(p) || p < 0 || p > 13) audit.invalid = true;
        audit.stable = audit.last === p ? audit.stable + 1 : 0;
        audit.last = p;
        requestAnimationFrame(sample);
      }
      sample();
    });
    // Wait for the finite GSAP entrance tweens. The sea and floating art keep moving.
    await page.waitForFunction(() => {
      const entries = document.querySelectorAll(
        '.overline, .bigYear>span, .cover .edge img, .cover .intro, #start',
      );
      return (
        entries.length > 0 &&
        [...entries].every(
          (el) => Number(getComputedStyle(el).opacity) > 0.98 && !window.gsap?.isTweening(el),
        )
      );
    });
    await run(page, ctx);
    assert.ok(
      await page.evaluate(() => !window.__audit.invalid),
      'animation progress left [0, 13]',
    );
  } catch (error) {
    fail(message(error));
  } finally {
    await ctx.close();
  }
}

async function settle(page, index) {
  await page.waitForFunction((i) => {
    const { last, stable } = window.__audit;
    return (
      stable >= 3 &&
      Math.abs(last - i) < 0.01 &&
      document.querySelectorAll('#book > section.slide')[i].getAttribute('aria-hidden') === 'false'
    );
  }, index);
}
async function seek(page, index) {
  await page.evaluate((i) => {
    window.__audit.stable = 0;
    window.replay.seek(i, true);
  }, index);
  await settle(page, index);
}

// Check actual line boxes, excluding off-scene neighbours, icons, and decorative artwork.
async function overflow(page, index) {
  return page
    .locator(slides)
    .nth(index)
    .evaluate((scene) => {
      const issues = new Set();
      const visible = (el) =>
        !el.closest(
          'svg,script,style,[inert],[aria-hidden=true],.sr-only,.visually-hidden,.decor',
        ) && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
      const viewport = { top: 0, left: 0, right: innerWidth, bottom: innerHeight };
      function check(el, rect) {
        if (rect.width < 1 || rect.height < 1) return;
        const name = el.id || el.classList[0] || el.localName;
        function bound(parent, box, tolerance) {
          const delta = Math.max(
            box.left - rect.left,
            rect.right - box.right,
            box.top - rect.top,
            rect.bottom - box.bottom,
          );
          if (delta > tolerance)
            issues.add(name + ' outside ' + parent + ' by ' + Math.ceil(delta) + 'px');
        }
        bound('viewport', viewport, 3);
        if (scene.contains(el)) {
          bound('scene', scene.getBoundingClientRect(), 5);
          const panel = el.closest('.story, .art');
          if (panel) bound('panel', panel.getBoundingClientRect(), 6);
        }
      }
      for (const button of document.querySelectorAll('button, a[href], input, [role=button]')) {
        if (visible(button)) check(button, button.getBoundingClientRect());
      }
      const iter = document.createTreeWalker(scene, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      for (let node; (node = iter.nextNode()); ) {
        if (!node.textContent.trim() || !visible(node.parentElement)) continue;
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) check(node.parentElement, rect);
      }
      if (document.documentElement.scrollWidth > innerWidth + 3) issues.add('horizontal scrolling');
      if (!scene.querySelector('.story') || !scene.querySelector('.art'))
        issues.add('missing chapter content');
      for (const img of scene.querySelectorAll('img')) {
        if (visible(img) && !img.naturalWidth) issues.add('broken image');
      }
      return [...issues];
    });
}

async function capture(browser, size) {
  const tag = size.join('x');
  await withReport(browser, tag, size, async (page) => {
    for (let i = 0; i < 14; i++) {
      await seek(page, i);
      const id = tag + '_' + String(i + 1).padStart(2, '0');
      const issues = await overflow(page, i);
      if (i === 1) {
        const ready = await page
          .locator('.months button b')
          .evaluateAll(
            (labels) =>
              labels.length > 0 &&
              labels.every((label) => Number(getComputedStyle(label).opacity) > 0.999),
          );
        if (!ready) issues.push('monthly values still fading at rest');
      }
      if (issues.length) errors.add(id + ': ' + issues.slice(0, 5).join(', '));
      await page.screenshot({ path: path.join(results, id + '.png') });
      screenshots++;
    }
  });
}

async function toggleAudio(page) {
  const audio = page.locator('audio').first();
  const toggle = page.locator('#music');
  const configured =
    (await audio.count()) &&
    (await audio.evaluate((el) =>
      Boolean(el.getAttribute('src') || el.querySelector('source[src]') || el.currentSrc),
    ));
  if (!configured) {
    console.log('Audio omitted in this report');
    return;
  }
  assert.ok(await audio.evaluate((el) => el.paused), 'audio unexpectedly autoplays');
  await toggle.click();
  await page.waitForFunction(() => {
    const a = document.querySelector('audio');
    return !a.paused && !a.muted && a.volume > 0 && a.currentTime > 0;
  });
  await toggle.click();
  await page.waitForFunction(() => {
    const a = document.querySelector('audio');
    return a.paused || a.muted || a.volume === 0;
  });
}

async function poster(page) {
  await seek(page, 13);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#save').click()]);
  const bytes = fs.readFileSync(await dl.path());
  assert.equal(bytes.toString('ascii', 1, 4), 'PNG', 'expected a PNG poster');

  // Compare the downloaded pixels against a glyph mask in the same browser.
  // This checks that the credit survives export and the paper texture.
  const coverage = await page.evaluate(async (png) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + png;
    await image.decode();
    if (image.naturalWidth !== 1200 || image.naturalHeight !== 1800) return 0;
    const ctx = new OffscreenCanvas(1200, 80).getContext('2d');
    const expected = 'ORDINARYROAD.FUN  ·  仅供非商用分享';
    ctx.font = '700 32px ' + getComputedStyle(document.querySelector('#printCard')).fontFamily;
    ctx.textAlign = 'center';
    const m = ctx.measureText(expected);
    const markX = Math.round((1200 - 54 - 14 - Math.min(1068, m.width)) / 2);
    ctx.fillText(
      expected,
      634,
      41 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
      1068,
    );
    const mask = ctx.getImageData(0, 0, 1200, 80).data;
    ctx.drawImage(image, 0, -1700);
    const pixels = ctx.getImageData(0, 0, 1200, 80).data;
    let ink = 0;
    let glyphs = 0;
    for (let i = 0; i < mask.length; i += 4) {
      if (mask[i + 3] < 240) continue;
      glyphs++;
      if (pixels[i + 2] - pixels[i] > 80) ink++;
    }
    // Look for the red grips and navy controls in the gamepad beside the text.
    const mark = ctx.getImageData(markX, 21, 54, 40).data;
    let red = 0, navy = 0;
    for (let i = 0; i < mark.length; i += 4) {
      if (mark[i] > 235 && mark[i + 1] < 120 && mark[i + 2] < 80) red++;
      if (mark[i] < 35 && mark[i + 1] < 60 && mark[i + 2] < 90) navy++;
    }
    if (red < 180 || navy < 280) return 0;
    return ink / glyphs;
  }, bytes.toString('base64'));
  assert.ok(coverage > 0.98, 'expected readable source and sharing terms on the 1200×1800 poster');
}

async function assertInlineReport(page) {
  // Reading must leave previews, login, confirmation and upload dialogs closed.
  const dialogs = page.locator('dialog, [aria-modal="true"], [role="dialog"]');
  assert.deepEqual(
    await dialogs.evaluateAll((nodes) =>
      nodes.map((node) => [node.localName, node.id, node.open, node.checkVisibility()]),
    ),
    [
      ['dialog', 'cardViewer', false, false],
      ['dialog', 'bLogin', false, false],
      ['dialog', 'communityConfirm', false, false],
      ['dialog', 'cloudUpload', false, false],
    ],
  );
}

async function controls(page) {
  await assertInlineReport(page);
  const start = page.locator('#start');
  async function keyState(travel) {
    await page.waitForFunction(y => {
      const css = getComputedStyle(document.getElementById('start'));
      return css.translate === '0px ' + y + 'px' || (y === 0 && css.translate === '0px');
    }, travel);
    return start.evaluate(button => {
      const css = getComputedStyle(button);
      return [css.backgroundColor, css.boxShadow, css.borderColor];
    });
  }
  const rest = await keyState(0);
  await start.hover();
  const raised = await keyState(-2);
  await page.mouse.down();
  const pressed = await keyState(2);
  assert.equal(raised[0], rest[0]);
  assert.equal(pressed[0], rest[0]);
  assert.notEqual(rest[0], rest[2], 'The cover key needs a visible outline');
  assert.notEqual(raised[1], rest[1]);
  assert.notEqual(pressed[1], rest[1]);
  await page.mouse.move(1, 1);
  await page.mouse.up();
  await keyState(0);
  assert.deepEqual(
    await page.locator('.actions button:visible').evaluateAll((nodes) => nodes.map((el) => el.id)),
    ['music'],
  );
  await seek(page, 13);
  await seek(page, 0);
  assert.ok(await page.isHidden('#cabinKey'), 'Skipping the shelf must not grant its shortcut');
  for (const [button, inside] of [
    ['#info', '#notes'],
    ['#menu', '#toc'],
  ]) {
    await page.locator(button).click();
    await page.locator(inside).waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');
    await page.locator(inside).waitFor({ state: 'hidden' });
    assert.ok(await page.locator(button).evaluate((el) => el === document.activeElement));
  }
  // Same-button dismissal must move the same opaque sheet back. Pause the
  // timeline to also exercise a second tap halfway through the entrance.
  const menuMotion = await page.evaluate(async () => {
    const button = document.querySelector('#menu');
    const host = document.querySelector('#insets');
    const check = () => {
      const animation = host.getAnimations().find((a) => a.id === 'inset-sheet');
      if (!animation || animation.effect.getKeyframes().some((frame) => 'opacity' in frame))
        throw Error('missing solid menu motion');
      animation.pause();
      animation.currentTime = animation.effect.getTiming().duration * 0.45;
      return [animation, host.getBoundingClientRect().left];
    };
    button.click();
    const [opening, x] = check();
    button.click();
    const reversed = insetState.slide.closing && insetState.slide.animation === opening;
    const continues = Math.abs(host.getBoundingClientRect().left - x) < 1;
    await opening.finished;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    button.click();
    const active = insetState.slide.animation;
    await active.finished;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    button.click();
    const [exit, y] = check();
    exit.play();
    await exit.finished;
    return { reversed, continues, travels: x > innerWidth * 0.1 && y > innerWidth * 0.1 };
  });
  assert.deepEqual(menuMotion, { reversed: true, continues: true, travels: true });
  await page.locator('#toc').waitFor({ state: 'hidden' });

  // Changing the top-level shortcut should not reveal the chapter between
  // the panels, even if the reader immediately goes back.
  await page.click('#menu');
  await page.waitForFunction(() => !insetState.slide);
  const exchange = await page.evaluate(() => {
    const toc = document.querySelector('#toc');
    const info = document.querySelector('#notes');
    const x = () => [toc, info].map((node) => node.getBoundingClientRect().left);
    document.querySelector('#info').click();
    for (const node of [toc, info]) {
      const a = node.getAnimations().find((a) => a.id === 'inset-change');
      a.pause();
      a.currentTime = a.effect.getTiming().duration * 0.37;
    }
    const midway = x();
    const covered = !toc.hidden && toc.inert && !info.hidden && !info.inert && !insetState.slide;
    document.querySelector('#menu').click();
    return covered && x().every((v, i) => Math.abs(v - midway[i]) < 1) && info.inert && !toc.inert;
  });
  assert.ok(exchange, 'shortcut change should keep the old sheet mounted and reverse in place');
  await page.locator('#notes').waitFor({ state: 'hidden' });
  await page.click('#toc .returnScene');
  await page.locator('#toc').waitFor({ state: 'hidden' });
  await seek(page, 0);
  await toggleAudio(page);
  await page.locator('#start').click();
  await settle(page, 1);
  await page.locator('#menu').click();
  const items = page.locator('#tocbody button');
  assert.equal(await items.count(), 14, 'expected fourteen navigation links');
  await items.nth(3).click();
  await page.locator('#toc').waitFor({ state: 'hidden' });
  await settle(page, 3);

  for (const [index, group] of [
    [1, '.months'],
    [2, '.dates'],
    [3, '#hours'],
    [5, '#tracks'],
    [6, '.bandBars'],
    [7, '#weekHits'],
    [8, '#lengthRows'],
    [9, '#usageBars'],
  ]) {
    await seek(page, index);
    const choices = page.locator(group + ' button:enabled');
    const count = await choices.count();
    assert.ok(count > 0, group + ' contains no options');
    assert.equal(
      await page.locator(group + ' [aria-pressed=true]').count(),
      1,
      group + ' initial selection',
    );
    if (count > 1) {
      const k = (await choices.first().getAttribute('aria-pressed')) === 'true' ? count - 1 : 0;
      await choices.nth(k).click();
      await page.waitForFunction(
        ({ group, k }) => {
          const buttons = [...document.querySelectorAll(group + ' button:enabled')];
          return (
            buttons[k].getAttribute('aria-pressed') === 'true' &&
            buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').length === 1
          );
        },
        { group, k },
      );
    }
  }
  await seek(page, 4);
  await page.locator('#loop12').click();
  await page.waitForFunction(() => document.querySelectorAll('#shouts i').length === 12);
  await seek(page, 6);
  if ((await page.locator('#bandList option').count()) > 1) {
    const all = await page.textContent('#bandTotal');
    await page.click('#nextBand');
    assert.equal(await page.inputValue('#bandList'), '1');
    assert.notEqual(await page.textContent('#bandTotal'), all);
    await page.click('#prevBand');
    assert.equal(await page.textContent('#bandTotal'), all);
  }
  await seek(page, 9);
  const usage = page.locator('#usageSource');
  if (await usage.isVisible()) {
    const first = await page.textContent('#usageTotal');
    await usage.selectOption('1');
    assert.notEqual(await page.textContent('#usageTotal'), first);
    await usage.selectOption('0');
    assert.equal(await page.textContent('#usageTotal'), first);
  }
  await page.locator('#usageMore').click();
  await page.locator('#usageDetailView').waitFor({ state: 'visible' });
  await page.locator('#usageDetailView .returnScene').click();
  await page.locator('#usageDetailView').waitFor({ state: 'hidden' });
  await seek(page, 10);
  const scope = page.locator('.scope-switch');
  const full = page.locator('.scope-demo.scope-full');
  await scope.click();
  await full.waitFor({ state: 'visible' });
  await scope.click();
  await full.waitFor({ state: 'detached' });

  await poster(page);
  await page.locator('#restart').click();
  await settle(page, 0);
}

async function mail(page) {
  await seek(page, 13);
  await seek(page, 12);
  await page.locator('#letter').click();
  await page.waitForFunction(() => window.replay.reading && document.activeElement?.id === 'post');
  await assertInlineReport(page);
  const post = page.locator('#post');
  const frame = await page.locator('#mail').boundingBox();
  const paper = await post.boundingBox();
  assert.ok(paper.y >= frame.y && paper.y < frame.y + frame.height, 'letter begins off screen');
  assert.equal(await page.locator('#letter').getAttribute('aria-expanded'), 'true');
  await page.screenshot({
    path: path.join(results, 'letter-' + page.viewportSize().width + '.png'),
  });

  const y = await page.evaluate(() => window.scrollY);
  for (const [button, inside] of [
    ['#info', '#notes'],
    ['#menu', '#toc'],
  ]) {
    await page.locator(button).click();
    await page.locator(inside + ' .returnScene').click();
    await page.locator(inside).waitFor({ state: 'hidden' });
    assert.ok(await page.evaluate(() => window.replay.reading), 'letter did not reopen');
    assert.ok(
      Math.abs((await page.evaluate(() => window.scrollY)) - y) <= 1,
      'lost reading position',
    );
  }

  // Short letters may already fit on screen. Check the actual signature before leaving.
  const hint = page.locator('#hint span');
  const steps = Math.ceil(paper.height / (frame.height * 0.7)) + 1;
  for (let i = 0; i < steps && (await hint.innerText()) !== '领取海报'; i++) {
    const before = (await post.boundingBox()).y;
    await page.keyboard.press('PageDown');
    await page.waitForFunction(
      (y) => document.querySelector('#post').getBoundingClientRect().y < y - 1,
      before,
    );
    await page.waitForFunction(() => {
      const audit = window.__audit;
      audit.stationary = audit.y === window.scrollY ? audit.stationary + 1 : 0;
      audit.y = window.scrollY;
      return audit.stationary >= 6;
    });
  }
  assert.equal(await hint.innerText(), '领取海报');
  const signature = await page.locator('#post .sign').boundingBox();
  assert.ok(
    signature.y >= frame.y && signature.y + signature.height <= frame.y + frame.height,
    'signature clipped',
  );
  await page.locator('#hint').click();
  await settle(page, 13);
  assert.equal(await page.evaluate(() => window.replay.reading), false);
  await page.keyboard.press('PageUp');
  await settle(page, 12);
  await post.waitFor({ state: 'hidden' });
  assert.equal(await page.locator('#letter').getAttribute('aria-expanded'), 'false');
  // A normal scroll opens the same letter without pressing the button.
  await page.evaluate(() => window.scrollBy(0, window.innerHeight));
  await page.waitForFunction(() => window.replay.reading);
  await post.waitFor({ state: 'visible' });
}

// Keep the real scroll physics; a short wheel gesture need not complete a chapter.
async function movement(page, direction, fire) {
  await seek(page, 3);
  const start = await page.evaluate(() => window.replay.progress);
  await fire();
  await page.waitForFunction(
    ({ start, direction }) =>
      direction * (window.replay.progress - start) > 0.002 && window.__audit.stable >= 3,
    { start, direction },
  );
}
async function desktop(page) {
  await page.mouse.move(320, 370);
  for (const sign of [1, -1]) {
    await movement(page, sign, () => page.keyboard.press(sign > 0 ? 'ArrowDown' : 'ArrowUp'));
    await movement(page, sign, () => page.mouse.wheel(0, 310 * sign));
  }
}
async function swipe(page, ctx) {
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: y ? [{ x: 145, y, id: 1 }] : [],
    });
  for (const sign of [1, -1]) {
    await movement(page, sign, async () => {
      const from = sign > 0 ? 570 : 194;
      await touch('touchStart', from);
      for (let i = 1; i <= 12; i++) {
        await touch('touchMove', Math.round(from - (sign * 376 * i) / 12));
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)));
      }
      await touch('touchEnd');
    });
  }
}

(async () => {
  assert.ok(fs.existsSync(report), 'Build dist/index.html first or pass the local HTML path');
  fs.mkdirSync(results, { recursive: true });
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
    headless: true,
  });
  try {
    await Promise.all([
      (async () => {
        for (const size of screens) await capture(browser, size);
      })(),
      (async () => {
        await withReport(browser, 'keyboard and wheel', screens[0], desktop);
        await withReport(browser, 'swipe', screens[2], swipe);
        await withReport(browser, 'controls', screens[0], controls);
        await withReport(browser, 'mobile poster', screens[2], poster);
      })(),
      (async () => {
        await withReport(browser, 'desktop letter', screens[0], mail);
        await withReport(browser, 'mobile letter', screens[2], mail);
      })(),
    ]);
  } finally {
    await browser.close();
  }
  const expected = 14 * screens.length;
  console.log('Screenshots ' + screenshots + '/' + expected + ' | Errors ' + errors.size);
  for (const item of errors) console.error(item);
  if (errors.size || screenshots !== expected) process.exitCode = 1;
})().catch((error) => {
  console.error(message(error));
  process.exitCode = 1;
});
