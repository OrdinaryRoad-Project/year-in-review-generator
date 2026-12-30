'use strict';

// node tests/crew.cjs [local-report.html]
// Keep the pairing codes, report values and error text out of test logs.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const input = process.argv[2] || resolve(__dirname, '../dist/index.html');
const report = pathToFileURL(/^file:/i.test(input) ? fileURLToPath(input) : input);
const peers = '#crewPeers button[aria-pressed]';
const ranks = '#crewRanks [data-rank]';

async function layout(page, label) {
  // Let the shared inset finish travelling before measuring its contents.
  await page.waitForFunction(() => !insetState?.slide && !insetState?.turn && !insetState?.swap);
  const ok = await page.locator('#crew').evaluate((panel) => {
    const body = panel.lastElementChild;
    const inside = (node) => {
      const box = node.getBoundingClientRect();
      return box.left >= -1 && box.right <= innerWidth + 1;
    };
    return (
      document.documentElement.scrollWidth <= innerWidth + 1 &&
      [panel, body].every((el) => inside(el) && el.scrollWidth <= el.clientWidth + 1) &&
      [...panel.querySelectorAll('input,textarea,button,a,[data-rank]')].every(inside)
    );
  });
  assert.ok(ok, page.viewportSize().width + 'px: horizontal overflow in ' + label);
}

async function enter(page) {
  await page.click('#openCrew');
  await page.locator('#crew').waitFor({ state: 'visible' });
  await page.locator('#highlights').waitFor({ state: 'hidden' });
  assert.ok(await page.locator('#book').evaluate((node) => node.inert));
}

async function empty(page) {
  assert.equal(await page.locator(peers).count(), 0);
  assert.ok((await page.locator(ranks + ':visible').count()) <= 1);
  assert.ok(await page.isVisible('#crewEmpty #crewGlobalEmpty[aria-controls="world"]'));
  await layout(page, 'empty state');
}

async function open(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => window.replay && !trip && !newSize && posterReady(at));
  const y = await page.evaluate(() => scrollY);
  await page.click('#printCard');
  await page.waitForFunction(() => insetState?.sheet.id === 'highlights' && !insetState.turn);
  const invite = page.locator('#bQueue > #bStations + .bEncore:last-child #openCrew');
  assert.equal(await page.locator('#highlights .insetHead #openCrew').count(), 0);
  assert.ok(
    await invite.evaluate(
      (el) =>
        el.getBoundingClientRect().top >=
          document.querySelector('#bStations').getBoundingClientRect().bottom - 1 &&
        getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)',
    ),
    'Friend matching should come after the stations',
  );
  // Record the position only after reaching the invitation. Letting click()
  // auto-scroll to it would save a different station from the one we test.
  await page.keyboard.press('End');
  await page.waitForFunction(() => {
    const cuts = document.querySelector('#cuts');
    return (
      cuts.scrollHeight - cuts.scrollTop - cuts.clientHeight <= 1 &&
      document.querySelector('#bFrequencies button:last-child[aria-pressed="true"]')
    );
  });
  const position = await radioPosition(page);
  await enter(page);
  assert.equal(await page.locator('#crew .insetHead button').count(), 1);
  assert.equal(await page.locator('#crewBack').innerText(), '返回电台');
  await empty(page);
  return { y, position };
}

async function score(page) {
  const value = page.locator('#crewScore');
  await value.waitFor({ state: 'visible' });
  const match = (await value.innerText()).match(/(\d+(?:\.\d+)?)\s*[%％]/);
  assert.ok(match && +match[1] <= 100, 'Expected a match percentage');
  return +match[1];
}

async function examples(page) {
  await page.click('#crewExample');
  assert.ok(await page.isVisible('#crewBoard #crewGlobal[aria-controls="world"]'));
  assert.ok(await page.isHidden('#crewGlobalEmpty'));
  const buttons = page.locator(peers);
  assert.equal(await buttons.count(), 3);
  assert.ok(
    await buttons.evaluateAll((nodes) => nodes.every((node) => node.innerText.includes('示例'))),
    'Sample friends must be visibly labeled',
  );
  for (const index of [1, 2, 0]) {
    await buttons.nth(index).click();
    assert.equal(await page.locator('#crewPeers button[aria-pressed=true]').count(), 1);
    assert.equal(await buttons.nth(index).getAttribute('aria-pressed'), 'true');
    await score(page);
  }
  const views = new Set();
  for (const metric of ['days', 'streak', 'night']) {
    await page.click('#crewMetric button[data-key="' + metric + '"]');
    const rows = page.locator(ranks + ':visible');
    assert.equal(await rows.count(), 4, metric + ' should include self and three examples');
    views.add((await rows.allInnerTexts()).join('\n'));
    await layout(page, metric);
  }
  assert.equal(views.size, 3, 'Each metric must update the ranking');
  await page.click('#crewClear');
  await empty(page);
}

async function submit(page, code, name = '') {
  await page.fill('#crewName', name);
  await page.fill('#crewInput', code);
  await page.click('#crewAdd');
  await page.waitForFunction(() => !document.querySelector('#crewAdd').disabled);
}

async function reject(page, code, count, reason) {
  const status = page.locator('#crewStatus');
  const before = await status.textContent();
  await submit(page, code, '另一条备注');
  await status.waitFor({ state: 'visible' });
  const after = await status.innerText();
  assert.ok(after.trim() && after.trim() !== before.trim(), reason + ' needs an explanation');
  assert.equal(await page.locator(peers).count(), count, reason + ' changed the friend list');
}

async function exchange(page, other, name) {
  await submit(page, other, name);
  const buttons = page.locator(peers);
  assert.equal(await buttons.count(), 1);
  assert.equal(await buttons.first().getAttribute('aria-pressed'), 'true');
  if (name) assert.ok((await buttons.first().innerText()).includes(name), 'Local label missing');
  assert.equal(await page.locator(ranks + ':visible').count(), 2);
  const match = await score(page);
  await reject(page, other, 1, 'Duplicate');
  if (name)
    assert.ok((await buttons.first().innerText()).includes(name), 'Duplicate renamed a friend');
  await layout(page, 'pairing');
  return match;
}

async function radioPosition(page) {
  return page.evaluate(() => ({
    station: document.querySelector('#bChannel').textContent,
    top: document.querySelector('#cuts').scrollTop,
    needle: document.querySelector('#bFrequencies').style.getPropertyValue('--needle'),
  }));
}

async function leave(page, origin) {
  const count = await page.locator(peers).count();
  async function backToRadio() {
    await page.locator('#crew').waitFor({ state: 'hidden' });
    assert.ok(
      await page.evaluate(
        () =>
          insetState?.sheet.id === 'highlights' &&
          document.activeElement.id === 'openCrew' &&
          !document.querySelector('#player').scrollTop &&
          !document.querySelector('#player').scrollLeft &&
          document.querySelector('#book').inert,
      ),
    );
    assert.deepEqual(
      await radioPosition(page),
      origin.position,
      'Station or reading position changed',
    );
  }
  assert.ok(
    await page.locator('#crewBack').evaluate((button) => {
      button.click();
      return (
        insetState?.sheet.id === 'highlights' &&
        !insetState.turn &&
        !insetState.slide &&
        (reduced.matches ||
          (insetState.swap?.direction === -1 && insetState.swap.previous.id === 'crew'))
      );
    }),
    'Return should reverse the panel motion without revealing the poster',
  );
  await backToRadio();
  await enter(page);
  assert.equal(await page.locator(peers).count(), count);
  await page.keyboard.press('Escape');
  await backToRadio();
  // Reverse mid-flight. A stale completion callback must not hide the radio.
  await page.click('#openCrew');
  await page.keyboard.press('Escape');
  await backToRadio();
  await page.click('#highlights .returnScene');
  await page.waitForFunction(() => !opened());
  assert.ok(
    await page.evaluate(
      (y) =>
        !opened() &&
        !document.querySelector('#book').inert &&
        posterReady(at) &&
        Math.abs(y - scrollY) <= 1,
      origin.y,
    ),
    'Exit did not restore the poster',
  );
  await page.reload();
  await open(page);
}

async function run(browser, width, height) {
  const mobile = width < 600;
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    offline: true,
    serviceWorkers: 'block',
    reducedMotion: mobile ? 'reduce' : 'no-preference',
  });
  const errors = [];
  try {
    ctx.setDefaultTimeout(10_000);
    await ctx.route(/^https?:/i, (route) => {
      errors.push('network request');
      return route.abort();
    });
    await ctx.routeWebSocket(/^wss?:/i, (socket) => {
      errors.push('WebSocket');
      return socket.close();
    });
    const page = await ctx.newPage();
    page.on('pageerror', () => errors.push('page error'));
    await page.goto(report.href + '#encore', { timeout: 30_000 });
    const origin = await open(page);
    assert.ok(await page.isVisible('#crewLocal'));
    assert.equal(await page.inputValue('#crewCode'), '');
    assert.equal(await page.locator('#crewOnline:visible, #crewSigned:visible').count(), 0);
    assert.ok(await page.isVisible('#crewReports'));
    assert.equal(await page.getAttribute('#crewReports', 'href'),
      'https://ordinaryroad.fun/year-in-review/reports#upload-report');
    await examples(page);
    await page.click('#crewExample');
    await leave(page, origin);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}

// Route both synthetic accounts inside Playwright. No server or network
// access is needed, including when the test input is a local report.
async function tickets(browser) {
  const html = await readFile(report, 'utf8');
  const host = 'https://community.invalid';
  const profiles = new Map();
  const errors = [];
  async function visitor(code, mode, invitation) {
    const page = await browser.newPage({
      viewport: { width: 320, height: 568 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
      offline: true,
    });
    page.setDefaultTimeout(15_000);
    page.on('pageerror', () => errors.push('page error'));
    let signed = mode === 'signed';
    let ticket = null;
    const reportId = invitation ? 'bcd123456789' : 'abc123456789';
    const year = Number(html.match(/const DATA=(\{[^]*?\});/)[1].match(/"year":\s*(\d+)/)[1]);
    let profile;
    const actions = [];
    await page.route('**/*', (route) => {
      const req = route.request();
      if (req.url() === host + '/demo')
        return route.fulfill({
          contentType: 'text/html',
          body: html.replace(
            '<head>',
            '<head><meta name="yr-account" content="' +
              mode +
              '"><script>window.reportMerge={select:d=>({year:d.year})}</script>',
          ),
        });
      if (req.url() === host + '/api/me' && req.method() === 'GET')
        return route.fulfill({
          json: {
            csrf: signed ? 'test' : null,
            name: signed ? '测试' : null,
            ticket,
            reports: signed ? [{ id: reportId, year }] : [],
          },
        });
      if (signed && req.method() === 'GET' && req.url() === host + '/api/reports')
        return route.fulfill({ json: { reports: [{ id: reportId, profile: { year } }] } });
      if (
        !signed ||
        req.method() !== 'POST' ||
        req.headers()['x-yr-csrf'] !== 'test' ||
        !req.headers()['content-type']?.startsWith('application/json')
      ) {
        errors.push('unexpected request');
        return route.abort();
      }
      const body = req.postDataJSON();
      const keys = (value) => Object.keys(value).sort().join();
      if (req.url() === host + '/api/ticket') {
        if (
          keys(body) !== 'consent,reportId,year' ||
          body.consent !== true ||
          body.year !== year ||
          body.reportId !== reportId
        )
          errors.push('ticket shared unexpected fields');
        ticket = { code, profile, expires: Date.now() + 86400000 };
        profiles.set(code, profile);
        actions.push('ticket');
        return route.fulfill({ json: { code, expires: ticket.expires } });
      }
      if (req.url() === host + '/api/match') {
        if (keys(body) !== 'code,reportId,year' || body.reportId !== reportId)
          errors.push('unexpected match fields');
        const profile = profiles.get(body.code);
        actions.push('match');
        if (profile?.year === body.year) return route.fulfill({ json: { profile } });
        return route.fulfill({ status: 404, json: { error: '好友码无效或已过期。' } });
      }
      if (req.url() === host + '/api/revoke' && keys(body) === '') {
        profiles.delete(code);
        ticket = null;
        actions.push('revoke');
        return route.fulfill({ json: { ok: true } });
      }
      errors.push('unrecognized route');
      return route.abort();
    });
    await page.goto(host + '/demo#encore', { timeout: 30_000 });
    profile = await page.evaluate((id) => ({ ...createCrewModel(DATA).me, id }), reportId);
    const origin = await open(page);
    if (!signed) {
      const link = page.locator('#crewOnline');
      await link.waitFor();
      assert.equal(await link.getAttribute('href'), '/auth/login?next=crew');
      assert.equal(await link.getAttribute('target'), '_blank');
      assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
      assert.ok(await page.isHidden('#crewGenerate'));
      const checkUpload = async (id) => {
        assert.equal(await page.getAttribute(id, 'href'), '/auth/login?next=upload-report');
        assert.equal(await page.getAttribute(id, 'target'), '_blank');
        assert.equal(await page.getAttribute(id, 'rel'), 'noopener noreferrer');
      };
      await checkUpload('#bAccount');
      await checkUpload('#crewReports');
      await page.click('#crewGlobalEmpty');
      await page.locator('#worldLogin').waitFor();
      assert.ok(await page.isVisible('#worldPublic'));
      assert.equal(await page.getAttribute('#worldPublic', 'href'), '/year-in-review#world');
      assert.match(await page.innerText('#worldStatus'), /无需登录/);
      assert.equal(await page.getAttribute('#worldLogin', 'href'), '/auth/login?next=choose-world');
      await checkUpload('#worldReports');
      await page.click('#worldBack');
      await page.locator('#crewOnline').waitFor();
      signed = true;
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    }
    await page.locator('#crewGenerate').waitFor();
    assert.ok(await page.isHidden('#crewReports'));
    await page.click('#crewSigned summary');
    assert.deepEqual(actions, [], 'sharing must wait for explicit consent');
    assert.equal(await page.inputValue('#crewCode'), '');
    if (invitation) {
      await submit(page, invitation, '仅在本页');
      assert.equal(await page.locator(peers).count(), 1);
      assert.deepEqual(actions, ['match'], 'accepting an invitation must not share my profile');
      await page.click('#crewClear');
      await empty(page);
    }
    await page.click('#crewGenerate');
    await page.locator('#crewCode').waitFor();
    assert.ok((await page.inputValue('#crewCode')) === code, 'missing server-issued code');
    assert.ok(
      await page
        .locator('#crewCode')
        .evaluate((el) => el.readOnly && el.scrollWidth <= el.clientWidth + 1),
    );
    assert.deepEqual(actions, invitation ? ['match', 'ticket'] : ['ticket']);
    await layout(page, 'issued ticket');
    return { page, origin, actions, code };
  }
  const a = await visitor('ABCD23', 'login');
  const b = await visitor('WXYZ67', 'signed', a.code);
  try {
    await reject(a.page, a.code, 0, 'Self-add');
    await reject(a.page, 'ABCDEF', 0, 'Missing digit');
    assert.deepEqual(a.actions, ['ticket']);
    await a.page.click('#crewExample');
    const left = await exchange(a.page, b.code.toLowerCase(), '蓝帆');
    await empty(b.page);
    const right = await exchange(b.page, a.code, '');
    assert.equal(left, right, 'Match should be symmetric');
    await leave(a.page, a.origin);
    await a.page.locator('#crewCode').waitFor();
    assert.ok((await a.page.inputValue('#crewCode')) === a.code, 'valid ticket lost on reload');
    assert.equal(await b.page.locator(peers).count(), 1, 'Reload affected a different tab');
    for (const cancel of ['Escape', 'button']) {
      await b.page.click('#crewRevoke');
      await b.page.locator('#communityConfirm[open]').waitFor();
      if (cancel === 'Escape') await b.page.keyboard.press('Escape');
      else await b.page.click('#communityCancel');
      await b.page.locator('#crewRevoke:enabled').waitFor();
      assert.equal(await b.page.inputValue('#crewCode'), b.code);
      assert.ok(!b.actions.includes('revoke'));
    }
    await b.page.click('#crewRevoke');
    await b.page.click('#communityAccept');
    await b.page.locator('#crewGenerate').waitFor();
    assert.equal(await b.page.inputValue('#crewCode'), '');
    assert.equal(b.actions.at(-1), 'revoke');
    await reject(a.page, b.code, 0, 'Revoked code');
    assert.deepEqual(errors, []);
  } finally {
    await a.page.close();
    await b.page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    await run(browser, 1366, 768);
    await run(browser, 320, 568);
    await tickets(browser);
    console.log(
      'Crew passed | offline examples, ranks, login, consent, short codes, matching, revoke, exit, reload, narrow layout',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(
    err.stack
      .split('\n')
      .filter((s, i) => !i || s.includes('crew.cjs:'))
      .join('\n')
      .replace(/(?:file|data|blob):\S+/gi, '[local resource]'),
  );
  process.exitCode = 1;
});
