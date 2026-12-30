// Run after npm run bundle. Only public, fictional fixtures are used.
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { captureStory } from './readme-story.mjs';
import { captureExtras } from './readme-extras.mjs';
import { captureDesktop } from './readme-desktop.mjs';

const studioUrl = new URL('../year-in-review-generator.html', import.meta.url).href;
for (const lang of ['zh-CN', 'en']) {
  const en = lang === 'en';
  const locale = en ? 'en-US' : 'zh-CN';
  // Native file controls follow the browser UI language on Windows.
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
    args: ['--lang=' + locale],
  });
  try {
    const demo = new URL('../dist/readme-' + lang + '.html', import.meta.url);
    const images = new URL('../docs/images/' + (en ? 'en/' : ''), import.meta.url);
    mkdirSync(images, { recursive: true });
    execFileSync(
      process.execPath,
      ['scripts/build.mjs', '--lang', lang, '--out', 'dist/readme-' + lang + '.html'],
      {
        stdio: 'inherit',
      },
    );
    for (const capture of [captureStory, captureExtras, captureDesktop]) {
      const mobile = capture !== captureDesktop;
      const context = await browser.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
        deviceScaleFactor: mobile ? 1.5 : 1,
        isMobile: mobile,
        hasTouch: mobile,
        locale,
        offline: true,
        serviceWorkers: 'block',
      });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await page.goto(demo.href);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(
        () =>
          window.replay &&
          document.querySelector('#start')?.getBoundingClientRect().width &&
          getComputedStyle(document.querySelector('#start')).opacity > 0.98 &&
          !window.gsap?.isTweening('#start'),
      );
      async function save(view, name) {
        if ((await view.locator('html').getAttribute('lang')) !== lang)
          throw new Error('Expected ' + lang + ' for ' + name);
        await view.evaluate(
          () =>
            new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        );
        const { data } = await cdp.send(
          'Page.captureScreenshot',
          en ? { format: 'webp', quality: 92 } : { format: 'png' },
        );
        writeFileSync(new URL(name + (en ? '.webp' : '.png'), images), Buffer.from(data, 'base64'));
        console.log('Saved ' + name);
      }
      await capture({ page, save, studioUrl, en });
      await context.close();
    }
  } finally {
    await browser.close();
  }
}
