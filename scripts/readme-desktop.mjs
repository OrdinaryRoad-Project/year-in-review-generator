export async function captureDesktop({ page, save, studioUrl, en }) {
  await page.evaluate(() =>
    window.replay.seek(document.querySelectorAll('#book > .slide').length - 1, true),
  );
  await page.waitForFunction(() => !trip && !newSize && posterReady(at));
  await page.locator('#printCard').click();
  await page.waitForFunction(() => insetState?.sheet.id === 'highlights' && !insetState.turn);
  await page.mouse.move(0, 0);
  await save(page, 'highlights');

  // Leave room below the English form for the full preview and privacy notice.
  await page.setViewportSize({ width: 1440, height: 1080 });
  // Match this edition's fictional data without stopping the cover animation.
  await page.clock.install({ time: new Date('2026-12-30T12:00:00Z') });
  await page.goto(studioUrl);
  if ((await page.locator('html').getAttribute('lang')) !== (en ? 'en' : 'zh-CN')) {
    await page.locator('#studioLanguage').click();
    await page
      .getByRole('menuitemradio', { name: en ? 'English' : '简体中文', exact: true })
      .click();
  }
  await page.mouse.move(0, 0);
  const preview = page.frameLocator('#preview');
  await preview
    .locator(en ? 'html[lang=en] .cover .edge img' : 'html[lang=zh-CN] .cover .edge img')
    .evaluate(async (image) => {
      await Promise.all([document.fonts.ready, image.decode()]);
    });
  await page.evaluate(() => document.fonts.ready);
  // The cover's GSAP entrance in src/motion.js takes 1.09 seconds.
  await page.waitForTimeout(1300);
  await save(page, 'studio');
}
