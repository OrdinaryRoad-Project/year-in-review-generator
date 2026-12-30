'use strict';

// node tests/transitions.cjs [report.html]  •  BROWSER_CHANNEL and TEST_RESULTS_DIR are optional.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const input = process.argv[2] || path.join(root, 'dist', 'index.html');
const report = /^file:/i.test(input) ? fileURLToPath(input) : path.resolve(input);
const results = path.resolve(process.env.TEST_RESULTS_DIR || path.join(root, 'test-results'));
const screens = [
  [1440, 900],
  [390, 844],
];
const count = 13;
const beforePlaylist = 4;
const errors = new Set();
let screenshots = 0;

function message(error) {
  return String(error.message || error)
    .split('\n')[0]
    .replace(/(?:data|blob|file):\S+/gi, '[local resource]')
    .slice(0, 180);
}

async function sample(page, progress, quiet, fail) {
  const resting = Number.isInteger(progress);
  const midpoint = progress % 1 === 0.5;
  const takingPhoto = !quiet && progress >= 12.32 && progress < 12.46;
  const { at, visible, colour, heading, interstitial } = await page.evaluate(
    async ({ position, pixels }) => {
      window.replay.seek(position, true);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const slides = document.querySelectorAll('#book > section.slide');
      const heading = [Math.floor(position), Math.ceil(position)].some((index) => {
        const title = slides[index].querySelector('.story h1, .story h2');
        if (!title?.textContent.trim()) return false;
        const rect = title.getBoundingClientRect();
        const x = rect.left + rect.width / 2,
          y = rect.top + rect.height / 2;
        if (!rect.width || !rect.height || x < 0 || x > innerWidth || y < 0 || y > innerHeight)
          return false;
        let opacity = 1;
        for (let el = title; el; el = el.parentElement) {
          const style = getComputedStyle(el);
          if (style.visibility !== 'visible' || style.display === 'none') return false;
          opacity *= Number(style.opacity);
        }
        return opacity >= 0.35;
      });
      const state = {
        at: window.replay.progress,
        heading,
        interstitial: !!document.querySelector('#caption, #disc'),
      };
      if (!pixels) return state;
      const canvas = document.querySelector('#thread');
      const { width, height } = canvas;
      const rgba = canvas.getContext('2d').getImageData(0, 0, width, height).data;
      let visible = 0,
        colour = 0;
      for (let i = 0; i < rgba.length; i += 4) {
        if (!rgba[i + 3]) continue;
        visible++;
        const r = rgba[i],
          g = rgba[i + 1],
          b = rgba[i + 2];
        if (rgba[i + 3] > 100 && Math.max(r, g, b) - Math.min(r, g, b) > 24) colour++;
      }
      return { ...state, visible, colour: colour / (width * height) };
    },
    { position: progress, pixels: resting || midpoint || quiet || takingPhoto },
  );
  const tag = (quiet ? 'reduced ' : '') + progress + ' ';
  if (!Number.isFinite(at) || Math.abs(at - progress) > 0.005) fail(tag + 'seek missed target');
  if (interstitial) fail(tag + 'unexpected interstitial cover');
  if (takingPhoto) {
    if (heading || colour < 0.02) fail(tag + 'camera must occupy the stage before the caption');
  } else if (!quiet && !heading) fail(tag + 'no readable chapter heading in view');
  if (quiet || resting) {
    if (visible !== 0) fail(tag + 'decorative layer was not cleared');
  } else if (midpoint && Math.floor(progress) !== beforePlaylist && !(colour > 0.002)) {
    fail(tag + 'missing or too few coloured pixels');
  }
}

// The lamp rises and holds its full output before the first paper leaves the
// slot. Sample the actual light in the drawing in both scroll directions.
async function shutter(page, fail) {
  const shots = await page.evaluate(() => {
    const canvas = document.getElementById('thread');
    const ctx = canvas.getContext('2d');
    return [12.32, 12.38, 12.41, 12.455, 12.41, 12.38, 12.32].map((p) => {
      window.replay.seek(p, true);
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let light = 0;
      for (let i = 0; i < rgba.length; i += 4) {
        if (rgba[i] >= 250 && rgba[i + 1] >= 250 && rgba[i + 2] >= 235 && rgba[i + 3] === 255)
          light++;
      }
      const paper = getComputedStyle(document.getElementById('printCard')).clipPath;
      return { light, paper, y: scrollY };
    });
  });
  if (!shots.every((s) => s.paper.startsWith('inset(100%'))) fail('print emerged before exposure');
  const resting = Math.max(shots[0].light, shots[3].light, shots[6].light);
  for (const i of [1, 2, 4, 5]) {
    if (shots[i].light <= resting * 1.35) fail('flash did not hold while shutter was open');
  }
  if (shots[2].y - shots[1].y < page.viewportSize().height * 0.04)
    fail('insufficient scroll distance for the flash');
}

async function inspect(browser, [width, height]) {
  const mobile = width < 600;
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: 'no-preference',
    offline: true,
    serviceWorkers: 'block',
  });
  const fail = (reason) => errors.add(width + 'x' + height + ': ' + reason);
  try {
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
      if (e.type() === 'error') fail(message(e.text()));
    });
    page.on('requestfailed', (r) => {
      if (r.failure()?.errorText !== 'net::ERR_ABORTED')
        fail('failed ' + r.resourceType() + ' request');
    });
    await page.goto(pathToFileURL(report).href, { waitUntil: 'load', timeout: 30_000 });
    await page.waitForFunction(() => typeof window.replay?.seek === 'function');
    assert.equal(await page.locator('#book > section.slide').count(), count + 1);
    assert.equal(await page.locator('.record').count(), 1, 'expected a single record');
    assert.equal(
      await page
        .locator('#book > section.slide')
        .nth(beforePlaylist + 1)
        .locator('.record')
        .count(),
      1,
      'record should belong to the playlist',
    );
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    await page.waitForFunction(() => !window.gsap?.isTweening('.cover .edge img'));
    await sample(page, 0, false, fail);
    await shutter(page, fail);
    for (let i = 0; i < count; i++) {
      await sample(page, i + 0.37, false, fail);
      await sample(page, i + 0.5, false, fail);
      const name = 'motion-' + width + '-' + String(i).padStart(2, '0') + '.png';
      await page.screenshot({ path: path.join(results, name) });
      screenshots++;
      await sample(page, i + 0.63, false, fail);
      await sample(page, i + 1, false, fail);
    }
    for (let i = count - 1; i >= 0; i--)
      await sample(page, i + 0.5, false, (reason) => fail('reverse ' + reason));
    // Change the OS preference while the first transition is still visible.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    for (let i = 0; i < count; i++) await sample(page, i + 0.5, true, fail);
    await sample(page, count, true, fail);
    await sample(page, 1, true, fail);
    const reducedScene = await page.evaluate(() => ({
      bars: [...document.querySelectorAll('.months button b')].every(
        (b) => +getComputedStyle(b).opacity === 1 && b.getBoundingClientRect().height > 1,
      ),
      days: Number(document.querySelector('.number').textContent),
    }));
    if (!reducedScene.bars || !(reducedScene.days > 0)) fail('reduced motion left chart frozen');
  } catch (error) {
    fail(message(error));
  } finally {
    await ctx.close();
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
    await Promise.all(screens.map((size) => inspect(browser, size)));
  } finally {
    await browser.close();
  }
  const expected = screens.length * count;
  console.log('Transitions ' + screenshots + '/' + expected + ' | Errors ' + errors.size);
  for (const reason of errors) console.error(reason);
  if (errors.size || screenshots !== expected) process.exitCode = 1;
})().catch((error) => {
  console.error(message(error));
  process.exitCode = 1;
});
