'use strict';

// node tests/cabinet-swipe.cjs [local-report.html]
const assert = require('node:assert/strict');
const vertical = require('./vertical.cjs');

// Stress the real compositor with an oversized exhibit. The middle of
// the glass should show it, while the curved shoulders, rim and foot hide it.
async function checkGlass(page) {
  const marker = await page.addStyleTag({
    content:
      '#heroRelic::after{content:"";position:absolute;inset:-50%;background:magenta;z-index:4}',
  });
  try {
    const frame = await page.locator('.glassArch').screenshot();
    const result = await page.evaluate(async (png) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + png;
      await image.decode();
      const { width, height } = image;
      const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const exposed = (x, y) => {
        const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
        return r > 160 && g < 100 && b > 160;
      };
      return {
        middle: exposed(width / 2, height / 2),
        left: exposed(width * 0.12, height * 0.12),
        right: exposed(width * 0.88, height * 0.12),
        rim: exposed(4, height * 0.6),
        foot: exposed(width / 2, height * 0.96),
      };
    }, frame.toString('base64'));
    assert.deepEqual(result, { middle: true, left: false, right: false, rim: false, foot: false });
  } finally {
    await marker.evaluate((el) => el.remove());
  }
}

vertical('collection', async ({ width, page, mobile, reduced, drag, noLateralChange, wheelTo }) => {
  const slots = page.locator('#locker button'),
    count = await slots.count();
  const hero = page.locator('#heroRelic');
  assert.ok(count >= 4 && count <= 8);
  async function check(index) {
    await page.waitForFunction(() => !trip && !newSize);
    const valid = await page.evaluate((index) => {
      const buttons = [...document.querySelectorAll('#locker button')];
      const entry = travelProfile(DATA).relics[index];
      return (
        replay.gallery === 'cabinet' &&
        Math.abs(at - gallery.relicStop(index)) < 0.005 &&
        buttons.filter((el) => el.matches('[aria-pressed=true]')).length === 1 &&
        buttons[index].matches('[aria-pressed=true]') &&
        document.querySelector('#relicName').textContent === entry.title &&
        document.querySelector('#relicProof').textContent === entry.detail &&
        !!document.querySelector('#heroRelic svg.relic-' + entry.kind)
      );
    }, index);
    assert.ok(valid, width + ' expected relic ' + index);
  }
  const artX = () => hero.evaluate((el) => el.firstElementChild.getBoundingClientRect().x);
  await check(0);
  await noLateralChange(hero);
  await drag(page.locator('#relicName'), -78);
  await drag(slots.nth(1), -23);
  await check(0);
  const x = await artX();
  await wheelTo(0.4);
  const midway = await artX();
  assert.ok(
    reduced ? Math.abs(midway - x) < 1 : midway < x - 12,
    'scroll should move artwork left',
  );
  assert.equal(await page.locator('#heroRelic .relicGhost').count(), reduced ? 0 : 1);
  await checkGlass(page);
  assert.ok(
    await page.evaluate(() => {
      const parts = document.querySelectorAll('#heroRelic > *, #relicWords');
      return (
        document.querySelectorAll('.relicViewport h3').length === 1 &&
        [...parts].every((el) => getComputedStyle(el).opacity === '1')
      );
    }),
    'the glass should clip solid artwork and show one caption at a time',
  );
  for (let i = 1; i < count; i++) {
    await wheelTo(i);
    await check(i);
  }
  await wheelTo(0.4);
  assert.ok(Math.abs(midway - (await artX())) < 1, 'same position on reverse');
  await wheelTo(0);
  await check(0);
  await page.click('#prevRelic');
  await check(count - 1);
  await page.click('#nextRelic');
  await check(0);
  await page.keyboard.press('ArrowDown');
  await check(1);
  await page.keyboard.press('ArrowUp');
  await check(0);
  await slots.nth(2).click();
  await check(2);
  await page.click('#editCard');
  assert.ok(
    (await page.locator('#prevRelic').isHidden()) && (await page.locator('#nextRelic').isHidden()),
  );
  await slots.first().click();
  const choices = () =>
    slots.evaluateAll((nodes) => nodes.map((el) => el.matches('[aria-pressed=true]')));
  const draft = await choices();
  assert.equal(draft.filter(Boolean).length, count - 1);
  await drag(slots.nth(1), -23);
  assert.deepEqual(await choices(), draft);
  await page.click('#editCard');
  await check(2);
  if (mobile) {
    const y = await page.evaluate(() => scrollY);
    await drag(slots.nth(1), 0, -110);
    await page.waitForFunction((y) => scrollY > y + 20, y);
  }
}).catch((e) => {
  console.error(e.stack.slice(0, 650));
  process.exitCode = 1;
});
