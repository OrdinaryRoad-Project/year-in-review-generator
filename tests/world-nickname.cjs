'use strict';
// Exercise the hosted component against an in-page fixture, without contacting the site.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium } = require('playwright');
const source = file => readFileSync(resolve(__dirname, '../src/components', file), 'utf8');

async function exercise(browser, index) {
  const page = await browser.newPage({ offline: true, viewport: { width: 360, height: 800 } });
  page.setDefaultTimeout(4000);
  await page.setContent('<button id="crewGlobal"></button><button id="crewGlobalEmpty"></button>' + source('world.html'));
  await page.addStyleTag({ content: source('world.css') });
  await page.addScriptTag({ content: source('ranking.js').replace('export function', 'function') });
  await page.evaluate(language => {
    window.$ = selector => document.querySelector(selector);
    window.YRLocale = { en: language === 1, t: (...labels) => labels[language] };
    window.DATA = { year: 2028, total: 1, yearDays: [['2028-02-01', 1]] };
    window.fmt = String;
    window.cloudReport = { stats: DATA, data: DATA, id: 'example', sync() {} };
    window.communityEnabled = true;
    window.insetState = { sheet: $('#world') };
    insetState.sheet.hidden = false;
    window.communityApi = async (action, body) => {
      if (action === 'me') {
        if (window.fail) await new Promise((_, reject) => { window.rejectRequest = reject; });
        return { csrf: 'fixture', nickname: window.currentNickname ?? null };
      }
      if (!body.metric) return { options: [] };
      if (action === 'publish') window.published = body;
      return {
        mine: window.published ? [body.metric] : [],
        entries: [{ value: 2 }, ...(window.published ? [{ value: 1, mine: true, nickname: body.nickname }] : [])],
      };
    };
  }, index);
  await page.addScriptTag({ content: source('world.js') });
  const refresh = page.locator('#worldRefresh');
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const link = page.locator('#worldNickname');
  await link.waitFor();
  assert.equal(await link.getAttribute('href'), '/me#nickname');
  assert.equal(await link.getAttribute('target'), '_blank');
  assert.ok(await page.isHidden('#worldJoin'));
  await page.evaluate(() => { window.fail = true; });
  await refresh.click();
  await page.waitForFunction(() => window.rejectRequest !== undefined);
  assert.ok(await refresh.isDisabled());
  assert.equal(await refresh.getAttribute('aria-busy'), 'true');
  await page.evaluate(() => { window.fail = false; window.rejectRequest(); });
  await page.locator('#worldStatus[data-error]').waitFor();
  assert.ok(await refresh.isEnabled());
  for (const name of ['First', '<i>Fun</i>']) {
    await page.evaluate(value => {
      window.currentNickname = value;
      window.dispatchEvent(new Event('focus'));
    }, name);
    await page.locator('#worldConsentText').filter({ hasText: name }).waitFor();
    assert.equal(await page.isChecked('#worldConsent'), false);
    assert.ok(await page.isDisabled('#worldPublish'));
    await page.check('#worldConsent');
  }
  await page.click('#worldPublish');
  const submitted = await page.evaluate(() => window.published);
  assert.equal(submitted.nickname, '<i>Fun</i>');
  assert.equal(submitted.publicConsent, true);
  assert.equal(submitted.consent, true);
  assert.equal(await page.innerText('#worldEntries li:first-child span'), ['匿名', 'Anonymous', '匿名', '匿名', '익명'][index]);
  assert.match(await page.innerText('#worldEntries li.mine span'), /<i>Fun<\/i>/);
  assert.equal(await page.locator('#worldEntries i, #worldConsentText i').count(), 0);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
  try {
    for (let index = 0; index < 5; index++) await exercise(browser, index);
    console.log('Report rankings passed | five languages, nickname consent, loading and retry');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
