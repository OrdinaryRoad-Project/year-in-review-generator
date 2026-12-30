'use strict';

// node tests/story-paths.cjs [report.html] — use a report with memories, playlist cues and role cues.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { chromium } = require('playwright');

const input = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
const file = /^file:/i.test(input) ? fileURLToPath(input) : path.resolve(input);
const url = pathToFileURL(file).href;

async function arrived(page, stop) {
  await page.waitForFunction((target) => {
    if (trip || newSize !== null || replay.reading) return false;
    if (target === 'bearing') return replay.gallery === target && gallery.onDial(at);
    if (target === 'cabinet') {
      const index = [...document.querySelectorAll('#locker button')].findIndex((el) =>
        el.matches('[aria-pressed=true]'),
      );
      return (
        replay.gallery === target && index >= 0 && Math.abs(at - gallery.relicStop(index)) < 0.01
      );
    }
    return !replay.gallery && Math.abs(replay.progress - target) < 0.01;
  }, stop);
}

async function memory(page) {
  const index = await page.evaluate(() => {
    replay.seek(1, true);
    return DATA.months.findLastIndex((m) => m.memory?.text);
  });
  assert.ok(index >= 0, 'fixture needs a month with a memory');
  await arrived(page, 1);
  await page.locator('.months button').nth(index).click();
  for (const kept of [true, false]) {
    await page.click('#keepMemory');
    // Compare the text in the browser, never in an assertion message or trace.
    await page.waitForFunction(
      ({ index, kept }) => {
        const expected = DATA.months[index].memory.text;
        const note = document.querySelector('#post #savedMemory, #post blockquote[data-kept]');
        const present = Boolean(note && !note.hidden && note.textContent.includes(expected));
        return (
          present === kept &&
          document.querySelector('#keepMemory').getAttribute('aria-pressed') === String(kept)
        );
      },
      { index, kept },
    );
    if (kept) {
      await page.click('#toLetter');
      await arrived(page, 12);
      await page.click('#letter');
      await page.waitForFunction(() => replay.reading && !trip);
      await page.evaluate(() => go(paperTrack.end, true));
      const slip = page.locator('#savedMemory .memoryLink');
      if (await slip.count()) {
        await slip.click();
        await arrived(page, 1);
        await page.click('#storyReturn');
        await page.waitForFunction(
          () => replay.reading && !trip && Math.abs(at - paperTrack.end) < 0.015,
        );
      }
      await returnTo(page, 1, page.locator('.months button').nth(index));
      assert.equal(await page.isVisible('#storyReturn'), false);
    }
  }
}

async function returnTo(page, origin, button) {
  await page.click('#storyReturn');
  await arrived(page, origin);
  assert.ok(await button.isVisible(), 'original control is not visible');
  assert.equal(await button.getAttribute('aria-pressed'), 'true', 'original selection lost');
}

async function followCue(page, role) {
  const origin = role ? 'bearing' : 5;
  const items = page.locator(role ? '#roleChoices button' : '#tracks button');
  const { index, destination, month } = await page.evaluate((role) => {
    if (role) go(11, true);
    else replay.seek(5, true);
    const entries = role ? (DATA.roles ?? []) : DATA.albums;
    // Prefer a chapter for the role and a specific month for the playlist.
    let index = entries.findLastIndex(
      (entry) => entry.cue && entry.cue.startsWith('month:') !== role,
    );
    if (index < 0) index = entries.findLastIndex((entry) => entry.cue);
    const cue = entries[index]?.cue;
    const destinations = {
      calendar: 2,
      song: 4,
      playlist: 5,
      tokens: 9,
      signal: 10,
      details: 11,
      letter: 12,
    };
    if (cue?.startsWith('month:')) {
      const month = DATA.months.findIndex((m) => m.month === Number(cue.slice(6)));
      return { index, destination: 1, month };
    }
    return { index, destination: destinations[cue] };
  }, role);
  assert.ok(index >= 0 && Number.isInteger(destination), 'fixture needs a valid story cue');
  await arrived(page, origin);
  const button = items.nth(index);
  await button.click();
  const originY = await page.evaluate(() => scrollY);
  await page.click(role ? '#roleCue' : '#playlistCue');
  await arrived(page, destination);
  if (destination === 1) {
    assert.ok(month >= 0, 'cue month absent from fixture');
    assert.equal(
      await page.locator('.months button').nth(month).getAttribute('aria-pressed'),
      'true',
      'cue selected the wrong month',
    );
  }
  await returnTo(page, origin, button);
  assert.ok(
    Math.abs((await page.evaluate(() => scrollY)) - originY) <= 1,
    'Returning must restore the original reading, including its scroll position',
  );
}

async function relic(page) {
  await page.evaluate(() => go(12, true));
  await arrived(page, 'cabinet');
  const button = page.locator('#locker button').last();
  await button.click();
  await page.click('#relicScene');
  await arrived(page, 12);
  assert.ok(await page.locator('#letter').isVisible(), 'expected the sealed letter');
  await returnTo(page, 'cabinet', button);
}

// Each path starts in a fresh, offline tab and storage context.
async function exercise(browser, width, height) {
  const cases = {
    memory,
    playlist: (p) => followCue(p, false),
    role: (p) => followCue(p, true),
    relic,
    async radio(page) {
      assert.ok(await page.isHidden('#sideB'));
      await page.goto(url + '#night-radio');
      await page.locator('#bDeck').waitFor({ state: 'visible' });
      assert.ok(await page.evaluate(() => posterReady(at)));
      await page.click('#highlights .returnScene');
      await page.locator('#highlights').waitFor({ state: 'hidden' });
      await arrived(page, 13);
      assert.ok(await page.isHidden('#highlights'));
    },
  };
  for (const [name, run] of Object.entries(cases)) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: width < 600,
      hasTouch: width < 600,
      offline: true,
      serviceWorkers: 'block',
    });
    try {
      let failed = false;
      page.on('pageerror', () => {
        failed = true;
      });
      await page.route(/^https?:/i, (route) => {
        failed = true;
        return route.abort();
      });
      await page.goto(url);
      page.setDefaultTimeout(10_000);
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      await arrived(page, 0);
      await run(page);
      assert.ok(!failed, 'unexpected network request or page error');
    } catch (error) {
      // Playwright can include the input path or rendered text in an error.
      const cause = error.code === 'ERR_ASSERTION' ? error.message : error.name;
      throw new Error(width + '×' + height + ' ' + name + ' — ' + cause);
    } finally {
      await page.close();
    }
  }
}

(async () => {
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
    headless: true,
  });
  try {
    await Promise.all([exercise(browser, 1366, 768), exercise(browser, 390, 844)]);
    console.log(
      'Story paths passed | memory, playlist, roles, relic return, B side | desktop and mobile',
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(
    /^\d+×\d+ /.test(error.message) ? error.message : 'Could not run offline story paths',
  );
  process.exitCode = 1;
});
