export async function captureExtras({ page, save, en }) {
  const demo = page.url().split('#')[0];
  await page.goto(demo + '#compass');
  await page.waitForFunction(() => !trip && !newSize && replay.gallery === 'bearing');
  await save(page, 'compass');

  await page.goto(demo + '#collection');
  await page.waitForFunction(() => !trip && !newSize && replay.gallery === 'cabinet');
  const slots = page.locator('#locker button');
  await slots.nth(2).click();
  await page.waitForFunction(() => !trip && Math.abs(at - gallery.relicStop(2)) < 0.005);
  await save(page, 'collection');

  await page.click('#editCard');
  await page.fill('#cardTitle', en ? 'Sea Notes' : '海边手记');
  await slots.nth(3).click();
  await slots.nth(4).click();
  await page.waitForFunction(() => {
    const proof = document.querySelector('#proofCard');
    return (
      proof.complete &&
      proof.naturalWidth === 1200 &&
      proof.src === document.querySelector('#saveShelf').href
    );
  });
  await save(page, 'card-editor');

  await page.click('#editCard');
  await page.goto(demo + '#friends');
  await page.waitForFunction(
    () => insetState?.sheet.id === 'crew' && !insetState.turn && !insetState.swap,
  );
  await page.click('#crewExample');
  await page.locator('#crewBoard').waitFor();
  await page
    .locator('#crewResult')
    .evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'instant' }));
  await save(page, 'crew');
}
