'use strict';

const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const demo = pathToFileURL(process.argv[2] || resolve(__dirname, '../dist/index.html')).href;
const chapters = 14;
const fractions = [0.16, 0.24, 0.29, 0.34, 0.38, 0.41, 0.5, 0.59, 0.655, 0.71, 0.77, 0.84];
const points = Array.from({ length: chapters - 1 }, (_, i) => fractions.map((f) => i + f)).flat();
const settle = (page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

// Capture synchronous seek results in one browser call. The ambient sea, rotating
// record, floating details and pointer parallax are deliberately outside the sample.
function sample(positions) {
  const slides = [...document.querySelectorAll('#book > section.slide')];
  const thread = document.querySelector('#thread');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 80;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  function foreground() {
    ctx.clearRect(0, 0, 80, 80);
    ctx.drawImage(thread, 0, 0, 80, 80);
    const rgba = ctx.getImageData(0, 0, 80, 80).data;
    let mass = 0,
      x = 0,
      y = 0;
    for (let i = 0; i < 6400; i++) {
      const alpha = rgba[i * 4 + 3] / 255;
      mass += alpha;
      x += (i % 80) * alpha;
      y += Math.floor(i / 80) * alpha;
    }
    return { area: mass / 6400, x: x / (mass || 1) / 80, y: y / (mass || 1) / 80 };
  }
  function visible(el) {
    const r = el.getBoundingClientRect();
    if (
      !r.width ||
      !r.height ||
      r.right <= 0 ||
      r.bottom <= 0 ||
      r.left >= innerWidth ||
      r.top >= innerHeight
    )
      return null;
    let opacity = 1;
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.visibility !== 'visible') return null;
      opacity *= Number(style.opacity);
    }
    return { x: r.left, y: r.top, w: r.width, h: r.height, opacity };
  }
  return positions.map((target) => {
    // A null target inspects the live frame after resize without correcting it.
    if (target !== null) window.replay.seek(target, true);
    const position = target ?? window.replay.progress;
    const items = {};
    // Flat artwork can contain static shaded details. The surfaces that
    // carry that artwork and the type must stay opaque throughout the wipe.
    const surfaces = [...document.querySelectorAll('#wash, #sun, #nextSun, #thread')];
    for (const i of new Set([Math.floor(position), Math.ceil(position)])) {
      const slide = slides[i];
      surfaces.push(...slide.querySelectorAll('.art, .story, .edge img, .record, #printCard'));
      const art = visible(slide.querySelector('.art'));
      const title = visible(slide.querySelector('.story h1, .story h2'));
      if (title) items['title' + i] = title;
      if (art) items['art' + i] = art;
    }
    // The unfolded letter occupies the stage before the final poster enters.
    if (position > 12 && position < 13) {
      const sheet = visible(document.querySelector('#post'));
      if (sheet) items.letter = sheet;
    }
    const translucent = surfaces
      .filter((el) => Number(getComputedStyle(el).opacity) !== 1)
      .map((el) => el.id || el.className || el.tagName);
    const wash = getComputedStyle(document.getElementById('wash')).backgroundImage;
    return { progress: window.replay.progress, items, ink: foreground(), translucent, wash };
  });
}

function compare(a, b, tag) {
  assert.deepEqual(Object.keys(a.items), Object.keys(b.items), tag + ' changed visible subjects');
  for (const [name, rect] of Object.entries(a.items)) {
    for (const key of Object.keys(rect)) {
      const delta = Math.abs(rect[key] - b.items[name][key]);
      assert.ok(
        delta <= (key === 'opacity' ? 0.02 : 2),
        tag + ' ' + name + '.' + key + ' drift ' + delta,
      );
    }
  }
  // Canvas is optional. Compare its silhouette, allowing for small animated accents.
  const area = Math.max(a.ink.area, b.ink.area);
  assert.ok(Math.abs(a.ink.area - b.ink.area) <= 0.003 + area * 0.2, tag + ' changed silhouette');
  if (area > 0.006) {
    assert.ok(Math.hypot(a.ink.x - b.ink.x, a.ink.y - b.ink.y) < 0.05, tag + ' moved silhouette');
  }
}

async function roundTrip(page, tag) {
  const forward = await page.evaluate(sample, points);
  await settle(page);
  await page.evaluate(() => window.replay.seek(13, true));
  const reverse = (await page.evaluate(sample, [...points].reverse())).reverse();
  for (const [i, p] of points.entries()) {
    const label = tag + ' at ' + p;
    for (const frame of [forward[i], reverse[i]]) {
      assert.ok(Math.abs(frame.progress - p) < 0.005, label + ' missed seek');
      assert.deepEqual(frame.translucent, [], label + ' fading surfaces');
      assert.equal(frame.wash, 'none', label + ' gradient instead of solid sky');
      for (const [name, rect] of Object.entries(frame.items))
        assert.equal(rect.opacity, 1, label + ' translucent ' + name);
      assert.ok(Object.keys(frame.items).length || frame.ink.area > 0.001, label + ' empty stage');
    }
    compare(forward[i], reverse[i], label);
  }
  // Keep the camera moving in the same direction as the departing letter.
  // Its silhouette must settle during exposure, then leave above the print.
  const camera = (position) => forward[points.indexOf(position)].ink;
  const entry = camera(12.24),
    flash = camera(12.38),
    feed = camera(12.59),
    exit = camera(12.655);
  assert.ok(entry.area > 0.01 && entry.y > flash.y + 0.2, tag + ' camera must enter from below');
  assert.ok(Math.abs(flash.y - feed.y) < 0.025, tag + ' camera moved during exposure or feed');
  assert.ok(exit.area > 0.01 && exit.y < feed.y - 0.07, tag + ' camera did not clear the print');
}

// Matching actors are the real UI elements. Their positions must survive a
// jump from an unrelated scene, and all transition masks must clear on landing.
async function anchors(page, tag) {
  const result = await page.evaluate(() => {
    function center(selector) {
      const r = document.querySelector(selector).getBoundingClientRect();
      return [r.x + r.width / 2, r.y + r.height / 2];
    }
    window.replay.seek(4.115, true);
    const [x, y] = center('.reels i:last-child'),
      [X, Y] = center('.record');
    const card = document.querySelector('#printCard');
    window.replay.seek(12.5, true);
    const partial = getComputedStyle(card).clipPath;
    const exposed = getComputedStyle(document.querySelector('#thread')).zIndex;
    window.replay.seek(13, true);
    const landed = getComputedStyle(card).clipPath;
    window.replay.seek(9.48, true);
    const screens = [...document.querySelectorAll('.tokenPage .art,.signal .art')].map(
      (el) => el.style.transform,
    );
    const colours = [4.96, 7.96, 9.96].map((p) => {
      window.replay.seek(p, true);
      const style = getComputedStyle(document.querySelector('#wash'));
      return { clip: style.clipPath, opacity: Number(style.opacity) };
    });
    return { delta: Math.hypot(x - X, y - Y), partial, exposed, landed, screens, colours };
  });
  assert.ok(result.delta < 2, tag + ' reel centres differ by ' + result.delta + 'px');
  assert.match(result.partial, /^inset\(/, tag + ' paper was not fed through the slot');
  assert.equal(result.exposed, '0', tag + ' rollers covered the print');
  assert.equal(result.landed, 'none', tag + ' final poster remained clipped');
  assert.ok(
    result.screens.length === 2 && result.screens.every((t) => t.includes('scale')),
    tag + ' invalid instrument geometry',
  );
  for (const colour of result.colours)
    assert.deepEqual(colour, { clip: 'none', opacity: 1 }, tag + ' missing sky on arrival');
}

// Measure the finished layouts rather than requiring particular grid definitions.
// The chart and calendar span the stage. Controls surround the physical objects.
async function layouts(page, mobile, tag) {
  const checks = await page.evaluate((portrait) => {
    function box(i, selector) {
      window.replay.seek(i, true);
      const rect = document.querySelector(selector).getBoundingClientRect();
      return { w: rect.width, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    const stage = box(0, '#book'),
      months = box(1, '.months'),
      windowView = box(3, '.dusk .art'),
      hours = box(3, '#hours'),
      vinyl = box(5, '.record'),
      tracks = box(5, '#tracks'),
      receiver = box(6, '.radio'),
      title = box(6, '#bandTitle'),
      station = box(6, '.bandNav'),
      calendar = box(7, '#pulseGrid'),
      daySelector = box(7, '#weekHits'),
      writing = box(8, '#writingHeadline'),
      prose = box(8, '#writingStory'),
      print = box(13, '#printCard');
    const middle = (item) => Math.abs(item.x - stage.x) < stage.w * 0.06;
    const axis = portrait ? 'y' : 'x';
    return {
      months: middle(months) && months.w > stage.w * 0.7,
      panorama: hours.w > stage.w * 0.7 && hours.y > windowView.y,
      playlist: vinyl[axis] < tracks[axis],
      tuning: middle(receiver) && title[axis] < receiver[axis] && receiver[axis] < station[axis],
      almanac: calendar.w > stage.w * 0.7 && calendar.y < daySelector.y === portrait,
      ticket:
        writing.x > prose.x &&
        getComputedStyle(document.querySelector('#writingHeadline')).writingMode === 'vertical-rl',
      keepsake: middle(print),
    };
  }, mobile);
  for (const [name, ok] of Object.entries(checks)) assert.ok(ok, tag + ' misplaced ' + name);
}

async function resize(page, viewport, tag) {
  const p = 6.5;
  const [before] = await page.evaluate(sample, [p]);
  const smaller = viewport.width < 600 ? { width: 360, height: 640 } : { width: 1080, height: 720 };
  for (const size of [smaller, viewport]) {
    await page.setViewportSize(size);
    await settle(page);
    const current = await page.evaluate(() => window.replay.progress);
    assert.ok(Math.abs(current - p) < 0.01, tag + ' resize changed progress to ' + current);
  }
  const [after] = await page.evaluate(sample, [null]);
  compare(before, after, tag + ' after restoring viewport');
}

async function wheel(page, tag) {
  const unit = await page.evaluate(() => {
    window.replay.seek(3, true);
    const end = scrollY;
    window.replay.seek(2, true);
    const distance = end - scrollY;
    window.replay.seek(2.1, true);
    return distance;
  });
  await settle(page);
  const read = () =>
    page.evaluate(() => {
      const slides = document.querySelectorAll('#book > section.slide');
      const left = (i) =>
        slides[i].querySelector('.story').getBoundingClientRect().left / innerWidth;
      return { y: scrollY, x: scrollX, outgoing: left(2), incoming: left(3) };
    });
  const states = [await read()];
  let last = 2.1;
  for (const p of [2.34, 2.49, 2.69]) {
    await page.mouse.wheel(0, Math.round((p - last) * unit));
    await page.waitForFunction((target) => Math.abs(window.replay.progress - target) < 0.008, p);
    const next = await read();
    assert.ok(next.y > states.at(-1).y && next.x === 0, tag + ' expected native vertical scroll');
    states.push(next);
    last = p;
  }
  assert.ok(
    states[0].outgoing - states[1].outgoing > 0.02,
    tag + ' outgoing story did not move left',
  );
  assert.ok(
    states[2].incoming - states[3].incoming > 0.02,
    tag + ' incoming story did not move left',
  );
}

async function reduced(page, tag) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  await settle(page);
  const rests = await page.evaluate(
    sample,
    Array.from({ length: chapters }, (_, i) => i),
  );
  const midpoints = Array.from({ length: chapters - 1 }, (_, i) => i + 0.5);
  const frames = await page.evaluate(sample, midpoints);
  for (const [i, frame] of frames.entries()) {
    const label = tag + ' reduced motion at ' + midpoints[i];
    assert.equal(frame.ink.area, 0, label + ' active canvas transition');
    assert.ok(
      Object.keys(frame.items).some((name) => name.startsWith('title')),
      label + ' missing title',
    );
    const resting = { ...rests[i].items, ...rests[i + 1].items };
    for (const [name, box] of Object.entries(frame.items)) {
      if (name === 'letter') continue;
      const ref = resting[name];
      assert.ok(ref && Math.hypot(box.x - ref.x, box.y - ref.y) < 2, label + ' moving ' + name);
    }
  }
}

async function check(browser, viewport) {
  const mobile = viewport.width < 600;
  const tag = viewport.width + 'x' + viewport.height;
  const ctx = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    offline: true,
    serviceWorkers: 'block',
    reducedMotion: 'no-preference',
  });
  const errors = [];
  try {
    await ctx.route(/^https?:/i, (route) => {
      errors.push('external ' + route.request().resourceType() + ' request');
      return route.abort('blockedbyclient');
    });
    await ctx.routeWebSocket(/^wss?:/i, (socket) => {
      errors.push('external WebSocket');
      return socket.close();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', (error) => errors.push(error.message.slice(0, 180)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 180));
    });
    await page.goto(demo, { timeout: 30000 });
    await page.waitForFunction(() => typeof window.replay?.seek === 'function');
    assert.equal(await page.locator('#book > section.slide').count(), chapters);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await settle(page);
    await layouts(page, mobile, tag);
    await roundTrip(page, tag);
    await resize(page, viewport, tag);
    await anchors(page, tag);
    await reduced(page, tag);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
    await settle(page);
    await wheel(page, tag);
  } finally {
    await ctx.close();
    assert.deepEqual(errors, [], tag + ' network or runtime errors');
  }
}

async function test() {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
    headless: true,
  });
  try {
    const results = await Promise.allSettled([
      check(browser, { width: 1440, height: 900 }),
      check(browser, { width: 390, height: 844 }),
    ]);
    const failures = results.filter((result) => result.status === 'rejected');
    if (failures.length) throw new Error(failures.map(({ reason }) => reason.message).join('\n'));
    console.log(
      'Continuity passed: 13 transitions, ' +
        fractions.length +
        ' samples each way, opaque surfaces, desktop and mobile layouts, resize, wheel and reduced motion.',
    );
  } finally {
    await browser.close();
  }
}

test().catch((error) => {
  console.error(error.stack.slice(0, 1000));
  process.exitCode = 1;
});
