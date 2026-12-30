export async function captureStory({ page, save }) {
  async function seek(progress) {
    await page.evaluate((p) => window.replay.seek(p, true), progress);
    await page.waitForFunction((p) => Math.abs(window.replay.progress - p) < 0.005, progress);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  }

  for (const [name, progress] of [
    ['journey', 3],
    ['channels', 6],
    // During the crossing, the balloon is in flight above the incoming weekday chart.
    ['balloon', 6.405],
    ['calendar', 7],
    ['tokens', 9],
  ]) {
    await seek(progress);
    await save(page, name);
  }
  await seek(12);
  await page.locator('#letter').click();
  await page.waitForFunction(() => window.replay.reading && document.activeElement?.id === 'post');
  await save(page, 'letter');
}
