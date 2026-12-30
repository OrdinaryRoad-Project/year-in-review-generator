'use strict';

// node tests/gallery.cjs [report.html] | Keep text and downloads inside the temporary browser context.
// node tests/gallery.cjs --credits [directory] | Only the two public examples can write PNGs.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { fileURLToPath, pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const input = process.argv[2] || path.join(__dirname, '..', 'dist', 'index.html');
const report = /^file:/i.test(input) ? fileURLToPath(input) : path.resolve(input);

// Both gallery stops share chapter 10, so chapter progress alone cannot prove arrival.
async function landed(page, stop) {
  await page.waitForFunction(
    (x) =>
      !trip &&
      newSize === null &&
      Math.abs(
        at -
          (x === 12
            ? gallery.relicStop(
                Array.from(document.querySelectorAll('#locker button')).findIndex((item) =>
                  item.matches('[aria-pressed=true]'),
                ),
              )
            : x),
      ) < 0.005 &&
      replay.gallery === (x === 11 ? 'bearing' : x === 12 ? 'cabinet' : ''),
    stop,
  );
}

async function verifyRole(page, index, type) {
  const valid = await page.evaluate(
    ({ index, type }) => {
      const role = DATA.roles[index];
      const code = type ?? DATA.mbti?.type;
      const heading = (code ? code + ' 型' : '') + role.name;
      const choice = document.querySelectorAll('#roleChoices button')[index];
      return (
        document.querySelector('#traitName').textContent === heading &&
        document.querySelector('#traitProof').textContent.includes(role.reason) &&
        choice.offsetWidth > 0 &&
        !choice.closest('[inert]')
      );
    },
    { index, type },
  );
  assert.ok(valid, 'Job choice ' + index + ' did not update its heading and evidence');
}

async function chooseType(page, reduced) {
  const roles = await page.evaluate(() => DATA.roles?.length || 0);
  if (roles) {
    const choices = page.locator('#roleChoices button');
    assert.ok(roles <= 4);
    assert.equal(await choices.count(), roles);
    // Check the first role before clicking anything: it should be the initial view.
    await verifyRole(page, 0);
    for (let i = 1; i < roles; i++) {
      await choices.nth(i).click();
      await verifyRole(page, i);
    }
    await choices.first().click();
    await verifyRole(page, 0);
  }
  await page.click('#showType');
  const menu = page.locator('#typeSelect');
  const keys = page.locator('#typePairs button[data-letter]');
  const title = page.locator('#traitName');
  const expected = ['EI', 'SN', 'TF', 'JP'].reduce(
    (codes, pair) => codes.flatMap((code) => [...pair].map((letter) => code + letter)),
    [''],
  );
  assert.ok(await menu.isVisible(), 'Expected MBTI picker on its own tab');
  assert.deepEqual(
    await menu.evaluate((el) => Array.from(el.options, (option) => option.value).sort()),
    ['', ...expected].sort(),
  );
  assert.deepEqual(
    await keys.evaluateAll((buttons) => buttons.map((b) => b.dataset.letter).sort()),
    [...'EISNTFJP'].sort(),
  );
  async function selected(letters) {
    const complete = letters.length === 4;
    assert.equal(await title.textContent(), complete ? letters : '我的 MBTI');
    assert.equal(await menu.inputValue(), complete ? letters : '');
    assert.deepEqual(
      await keys.evaluateAll((buttons) =>
        buttons
          .filter((b) => b.getAttribute('aria-pressed') === 'true')
          .map((b) => b.dataset.letter)
          .sort(),
      ),
      [...letters].sort(),
      'Preference buttons must match the current selection',
    );
  }
  // A locally supplied interpretation can initialize the picker. Never log its
  // contents, and start the interaction checks from an explicit blank state.
  const initial = await page.evaluate(() => {
    const type = DATA.mbti?.type || '';
    const selected = [...document.querySelectorAll('#typePairs [aria-pressed=true]')];
    return {
      preset: Boolean(type),
      synced:
        document.querySelector('#traitName').textContent === (type || '我的 MBTI') &&
        document.querySelector('#typeSelect').value === type &&
        selected
          .map((b) => b.dataset.letter)
          .sort()
          .join('') === [...type].sort().join(''),
    };
  });
  assert.ok(initial.synced, 'Picker did not reflect the optional report type');
  if (initial.preset) await page.click('#clearType');
  await selected('');
  for (const code of expected) {
    await menu.selectOption(code);
    await selected(code);
  }
  await page.click('#clearType');
  await selected('');
  const pick = (letter) => page.click('#typePairs button[data-letter="' + letter + '"]');
  await pick('E');
  await selected('E');
  await pick('I');
  await selected('I');
  await pick('N');
  await pick('F');
  await selected('INF');
  await pick('P');
  await selected('INFP');

  await page.click('#showFacts');
  // Focusing an option on the moving dial used to scroll the entire layer.
  await page.locator('#gallery').evaluate((layer) => layer.scrollTo(180, 180));
  assert.deepEqual(
    await page.locator('#gallery').evaluate((layer) => [layer.scrollLeft, layer.scrollTop]),
    [0, 0],
    'The compass slipped out of its frame',
  );
  await inspect(page, 'bearings', reduced);
  await page.click('#showType');
  await selected('INFP');
  if (roles) {
    await page.click('#showRoles');
    await verifyRole(page, 0, 'INFP');
  }
}

async function inspect(page, group, reduced) {
  const dial = group === 'bearings';
  const buttons = page.locator('#' + group + ' button');
  const count = await buttons.count();
  assert.ok(dial ? count === 4 : count >= 4 && count <= 8, 'Unexpected ' + group + ' count');
  for (let i = 0; i < count; i++) {
    const button = buttons.nth(i);
    await button.click();
    const valid = await button.evaluate(
      (el, { dial, i, reduced }) => {
        const get = (id) => document.getElementById(id);
        const inside = (node) => {
          const r = node.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.height > 0 &&
            r.x >= -1 &&
            r.y >= -1 &&
            r.right <= innerWidth + 1 &&
            r.bottom <= innerHeight + 1
          );
        };
        const model = dial ? workStyle(DATA) : travelProfile(DATA);
        const entry = (dial ? model.axes : model.relics)[i];
        const proof = get(dial ? 'traitProof' : 'relicProof');
        const heading = get(dial ? 'traitName' : 'relicName');
        const art = dial ? get('dialNeedle') : get('heroRelic').querySelector('svg');
        return (
          get('book').inert &&
          !el.closest('[inert]') &&
          [el, proof, heading].every(inside) &&
          el.matches('[aria-pressed=true]') &&
          el.parentNode.querySelectorAll('[aria-pressed=true]').length === 1 &&
          el.textContent.includes(dial ? entry.value : entry.title) &&
          heading.textContent === (dial ? model.title : entry.title) &&
          proof.textContent &&
          proof.textContent === entry.detail &&
          art &&
          (!reduced || art.getAnimations().length === 0)
        );
      },
      { dial, i, reduced },
    );
    assert.ok(valid, group + ' item ' + i + ' failed selection, proof, layout or motion check');
  }
  if (dial) {
    await page.click('#starDial');
    assert.equal(await buttons.first().getAttribute('aria-pressed'), 'true', 'Dial did not wrap');
  }
}

async function saveCard(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#saveShelf')]);
  const png = fs.readFileSync(await download.path());
  assert.ok(download.suggestedFilename().endsWith('.png'));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 1800);
  await download.delete();
  return png;
}

// Look at the decoded preview. A missing mark can leave a perfectly valid PNG
// with the same text, dimensions and download URL.
async function checkImprint(page) {
  const mark = await page.locator('#cardViewer img').evaluate(async (image) => {
    await image.decode();
    const ctx = new OffscreenCanvas(1200, 60).getContext('2d');
    ctx.drawImage(image, 0, -1683);
    const rgba = ctx.getImageData(0, 0, 1200, 60).data;
    // Count light ink only, excluding the brass stars and border.
    const ink = (x, y) => rgba[(y * 1200 + x) * 4 + 1] > 220;
    const columns = Array.from({ length: 1200 }, (_, x) => {
      for (let y = 0; y < 60; y++) if (ink(x, y)) return true;
      return false;
    });
    const left = columns.indexOf(true);
    const end = columns.indexOf(false, left);
    const right = columns.lastIndexOf(true);
    return {
      width: end - left,
      span: right - left + 1,
      gap: columns.indexOf(true, end) - end,
      center: (left + right + 1) / 2,
      // Sample the D-pad, faceplate, two red grips and the gap between them.
      dpad: [ink(left + 16, 26), ink(left + 26, 26)],
      grips: [8, 27, 45].map((dx) => {
        const i = (41 * 1200 + left + dx) * 4;
        return rgba[i] > 230 && rgba[i + 1] < 120 && rgba[i + 2] < 90;
      }),
    };
  });
  assert.ok(mark.width >= 52 && mark.width <= 55, 'missing 54px site gamepad');
  assert.deepEqual(mark.dpad, [false, true]);
  assert.deepEqual(mark.grips, [true, false, true]);
  assert.ok(mark.gap >= 12 && mark.gap <= 20, 'the mark must not touch the credit');
  assert.ok(Math.abs(mark.center - 600) < 3, 'center the mark and credit as a group');
  return mark.span;
}

async function checkManualRole(browser) {
  const { assets, template } = await import('../scripts/assets.mjs');
  const { derive, render } = await import('../scripts/report.mjs');
  const { compose } = await import('../scripts/engine.mjs');
  const example = (name) => JSON.parse(fs.readFileSync('examples/' + name + '.json', 'utf8'));
  const story = example('report');
  delete story.roles;
  delete story.mbti;
  const { fields, data } = derive(story, example('stats'));
  const html = compose({ render }, template(), fields, data, () => assets());
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
  const languages = [
    ['zh-CN', '岗位侧写', 1366, 768],
    ['zh-TW', '職務側寫', 390, 844],
    ['ja', '役割タイプ', 720, 360],
    ['ko', '역할 유형', 375, 667],
    ['en', 'Role', 320, 568],
  ];
  try {
    await page.addInitScript((choices) => {
      window.YRSiteLanguage = { choices, resolve: (lang) => lang };
    }, languages);
    await page.route('https://gallery.test/**', (route) =>
      route.fulfill({ contentType: 'text/html', body: html }),
    );
    const select = page.locator('#roleSelect');
    for (const [lang, label, width, height] of languages) {
      await page.setViewportSize({ width, height });
      await page.goto('https://gallery.test/?lang=' + lang + '#compass');
      await landed(page, 11);
      assert.equal(await page.textContent('#showRoles'), label);
      for (const id of ['showRoles', 'showType', 'showFacts', 'roleSelect']) {
        assert.ok(await page.isVisible('#' + id), lang + ' ' + id);
      }
      assert.equal(await select.inputValue(), '');
      assert.equal(await page.isDisabled('#clearRole'), true);
      assert.deepEqual(await select.evaluate((el) => Array.from(el.options, (o) => o.value)), [
        '',
        'CEO',
        'CPO',
        'CTO',
        'Design',
        'Research',
        'QA',
        'Writer',
        'Community',
      ]);
      await select.selectOption('Community');
      assert.equal(await page.textContent('#starDial span'), 'Community');
      assert.equal(await page.isVisible('#roleCue'), false);
      assert.equal(await page.evaluate(() => document.querySelector('#printRole').hidden), false);
      assert.equal(await page.isChecked('#cardRole'), false);
      for (const id of ['roleSelect', 'clearRole']) {
        const box = await page.locator('#' + id).boundingBox();
        assert.ok(
          box &&
            box.x >= 0 &&
            box.y >= 0 &&
            box.x + box.width <= width &&
            box.y + box.height <= height,
          lang + ' ' + id + ' ' + JSON.stringify(box),
        );
      }
      await page.click('#starDial');
      await page.selectOption('#typeSelect', 'INFP');
      await page.click('#showFacts');
      assert.ok(await page.isVisible('#bearings'));
      await page.click('#showRoles');
      assert.equal(await select.inputValue(), 'Community');
      assert.match(await page.textContent('#traitName'), /INFP/);
      assert.equal(
        await page.evaluate(() => Boolean(DATA.roles?.length || DATA.mbti?.type)),
        false,
      );
      await page.click('#clearRole');
      assert.equal(await select.inputValue(), '');
      assert.equal(await page.evaluate(() => document.querySelector('#printRole').hidden), true);
      await select.selectOption('QA');
    }
    await page.reload();
    await landed(page, 11);
    assert.equal(await select.inputValue(), '');
    await select.selectOption('QA');
    await finishDial(page);
    await page.click('#editCard');
    await page.check('#cardRole');
    await page.click('#seeProfile');
    assert.equal(await page.isChecked('#cardRole'), false);
  } finally {
    await page.close();
  }
}

async function checkCredits(browser, directory) {
  const { assets, template } = await import('../scripts/assets.mjs');
  const { derive, render } = await import('../scripts/report.mjs');
  const { compose } = await import('../scripts/engine.mjs');
  const media = assets();
  for (const lang of ['zh-CN', 'en']) {
    const example = (name) =>
      JSON.parse(
        fs.readFileSync('examples/' + name + (lang === 'en' ? '.en' : '') + '.json', 'utf8'),
      );
    const { fields, data } = derive(example('report'), example('stats'), lang);
    const html = compose({ render }, template(), fields, data, () => media);
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1080 },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
      offline: true,
      acceptDownloads: true,
    });
    try {
      // Serve the current source in memory. Never inspect or replace a local dist/ report.
      const url = 'https://gallery.test/';
      await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: html }));
      await page.goto(url + '#collection');
      await landed(page, 12);
      assert.equal(await page.getAttribute('html', 'lang'), lang);
      await page.click('#editCard');
      await page.click('#cardZoom');
      const viewer = page.locator('#cardViewer[open] img');
      await viewer.waitFor();
      const span = await checkImprint(page);
      assert.equal(
        await page.evaluate(() => window.posterImprint.credit),
        'ORDINARYROAD.FUN  ·  ' + (lang === 'en' ? 'Noncommercial sharing only' : '仅供非商用分享'),
      );
      assert.ok(
        lang === 'en' ? span > 740 && span < 990 : span > 520 && span < 740,
        'fit the localized credit between the stars, got ' + span,
      );
      const src = await viewer.evaluate((img) => img.src);
      assert.ok(
        await viewer.evaluate((img) => img.src === document.querySelector('#proofCard').src),
        'thumbnail and enlarged preview must match',
      );
      if (directory) {
        fs.mkdirSync(directory, { recursive: true });
        await page.screenshot({ path: path.join(directory, 'gallery-' + lang + '-preview.png') });
      }
      await page.keyboard.press('Escape');
      const saved = await saveCard(page);
      assert.ok(
        saved.equals(Buffer.from(src.split(',')[1], 'base64')),
        'preview and saved card differ',
      );
      if (directory)
        fs.writeFileSync(path.join(directory, 'gallery-' + lang + '-export.png'), saved);
      console.log('Gallery credit passed |', lang, 'preview and downloaded PNG');
    } finally {
      await page.close();
    }
  }
}

async function customize(page, reduced) {
  // Capture the first frame, including animations that finish before the next Playwright command.
  await page.evaluate(() => {
    document.querySelector('#editCard').addEventListener(
      'click',
      () => {
        window.__cardMoved = document
          .querySelector('#cardZoom')
          .getAnimations()
          .some((a) => a.id === 'card-edit');
      },
      { once: true },
    );
  });
  await page.click('#editCard');
  assert.equal(await page.evaluate(() => window.__cardMoved), !reduced);
  assert.equal(await page.locator('#hint').isVisible(), false);
  const input = page.locator('#cardTitle');
  const slots = page.locator('#locker button');
  const count = await slots.count();
  const caption = '拾贝日记';
  // Observe only card canvases. Neither text nor image URLs leave the page.
  await page.evaluate(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const draw = proto.fillText;
    const encode = HTMLCanvasElement.prototype.toDataURL;
    const drawn = new WeakMap();
    let rendered;
    proto.fillText = function (...args) {
      if (this.canvas.width === 1200 && this.canvas.height === 1800) {
        if (!drawn.has(this.canvas)) drawn.set(this.canvas, new Set());
        drawn.get(this.canvas).add(String(args[0]));
      }
      return draw.apply(this, args);
    };
    HTMLCanvasElement.prototype.toDataURL = function (...args) {
      const url = encode.apply(this, args);
      if (drawn.has(this)) rendered = { url, labels: drawn.get(this) };
      return url;
    };
    // Match the actual preview and download to this render, not a stale draft.
    window.__cardLabels = () => {
      const img = document.querySelector('#proofCard');
      if (
        rendered &&
        img?.complete &&
        img.clientWidth > 0 &&
        img.naturalWidth === 1200 &&
        img.naturalHeight === 1800 &&
        img.src === rendered.url &&
        img.src === document.querySelector('#saveShelf').href
      )
        return rendered.labels;
    };
    window.__restoreDraw = () => {
      proto.fillText = draw;
      HTMLCanvasElement.prototype.toDataURL = encode;
      delete window.__cardLabels;
      delete window.__restoreDraw;
    };
  });
  const previewReady = () => page.waitForFunction(() => Boolean(window.__cardLabels()));
  const checkStyle = async (enabled) => {
    await previewReady();
    const ok = await page.evaluate(
      ({ enabled, caption }) => {
        const labels = window.__cardLabels();
        if (!labels.has(caption)) return false;
        const text = [...labels].join('\n');
        const work = workStyle(DATA);
        if (work.code && text.includes(work.code)) return false;
        if (enabled) return ['INFP', '内向', '直觉', '情感', '知觉'].every((s) => text.includes(s));
        return !/MBTI|[EI][SN][TF][JP]|^[EISNTFJP]$|外向|内向|感觉|直觉|思考|情感|判断|知觉/m.test(
          text,
        );
      },
      { enabled, caption },
    );
    assert.ok(ok, enabled ? 'INFP and preferences missing from PNG' : 'MBTI leaked into PNG');
  };
  const hasRole = await page.evaluate(() => Boolean(DATA.roles?.length));
  const hasWork = await page.evaluate(() => Boolean(workStyle(DATA).code));
  assert.equal(await page.isChecked('#cardRole'), hasRole);
  assert.equal(await page.isChecked('#cardWork'), false);
  if (hasRole) await page.uncheck('#cardRole');
  if (hasWork) {
    await page.check('#cardWork');
    await previewReady();
    assert.ok(
      await page.evaluate(() =>
        [...window.__cardLabels()].some((s) => s.includes(workStyle(DATA).code)),
      ),
      'Enabled collaboration code missing from PNG',
    );
    await page.uncheck('#cardWork');
  }
  await page.check('#cardStyle');
  await input.fill(caption);
  await page.click('#proofCard');
  const viewer = page.locator('#cardViewer');
  await viewer.waitFor({ state: 'visible' });
  await viewer.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  assert.ok(
    await viewer.evaluate((el) => {
      const img = el.querySelector('img');
      const thumb = document.querySelector('#proofCard');
      return (
        img.src === document.querySelector('#saveShelf').href &&
        img.src === thumb.src &&
        img.clientWidth >= thumb.clientWidth * 1.2 &&
        thumb.clientHeight >= Math.min(innerHeight * 0.46, innerWidth * 0.52)
      );
    }),
    'Enlargement should show the current full-resolution card',
  );
  await checkStyle(true);
  await checkImprint(page);
  await page.keyboard.press('Escape');
  await viewer.waitFor({ state: 'hidden' });
  assert.equal(await input.inputValue(), caption);
  for (const [key, pos] of [
    ['Home', 0],
    ['ArrowRight', 1],
    ['ArrowLeft', 0],
  ]) {
    await input.press(key);
    assert.ok(
      await input.evaluate(
        (el, caret) => el.selectionStart === caret && !trip && replay.gallery === 'cabinet',
        pos,
      ),
      key + ' should move only the caret',
    );
  }
  await checkStyle(true);
  await page.uncheck('#cardStyle');
  await checkStyle(false);
  for (let i = 1; i < count; i++) await slots.nth(i).click();
  await slots.first().click();
  assert.equal(await page.locator('#locker [aria-pressed=true]').count(), 1);
  assert.match(await page.textContent('#selectionNote'), /至少/);
  await checkStyle(false);
  assert.ok(
    await page.evaluate((caption) => {
      const labels = window.__cardLabels();
      const { relics } = travelProfile(DATA);
      return (
        labels.has(caption) &&
        labels.has(relics[0].title) &&
        relics.slice(1).every((r) => !labels.has(r.title))
      );
    }, caption),
    'Custom card should contain only the selected item and no style',
  );
  await saveCard(page);
  await page.click('#seeProfile');
  await previewReady();
  await page.evaluate(() => window.__restoreDraw());
  assert.equal(await input.inputValue(), '');
  assert.ok(await page.isChecked('#cardStyle'));
  assert.equal(await page.isChecked('#cardRole'), hasRole);
  assert.equal(await page.isChecked('#cardWork'), false);
  assert.equal(await page.locator('#locker [aria-pressed=true]').count(), count);
  await page.click('#relicScene');
  assert.ok(await page.isHidden('#cardTools'));
  await landed(page, 12);
}

// Sample the real shortcut tween on both sides of its midpoint. The album under
// the aperture should stay selected even when the cabinet is only half open.
async function checkShortcut(page, reduced) {
  const result = await page.evaluate(() => {
    const index = Math.min(1, albums.length - 1);
    const origin = gallery.albumStop(index);
    go(origin, true);
    const layer = document.getElementById('gallery');
    const cabinet = document.getElementById('cabinet');
    const key = document.getElementById('cabinKey');
    const selected = () =>
      Math.abs(at - origin) < 0.001 &&
      document.querySelectorAll('#tracks button')[index].matches('[aria-pressed=true]');
    function pressKey() {
      key.click();
      const tween = trip?.pause();
      if (!tween) return [];
      const frames = [0.35, 0.65].map((t) => {
        tween.progress(t);
        const style = getComputedStyle(layer);
        return {
          radius: parseFloat(style.clipPath.slice('circle('.length)),
          scale: Number(getComputedStyle(cabinet).scale),
          solid: style.opacity === '1' && getComputedStyle(cabinet).opacity === '1',
          album: selected(),
        };
      });
      tween.progress(1);
      return frames;
    }
    const opening = pressKey();
    const opened = replay.gallery === 'cabinet' && !layer.inert;
    const closing = pressKey();
    const restored = selected() && layer.hidden && !trip && !cabinet.style.scale;
    return { opening, closing, opened, restored };
  });
  assert.ok(result.opened && result.restored, 'Cabinet shortcut lost its playlist bookmark');
  for (const [direction, frames] of [
    [1, result.opening],
    [-1, result.closing],
  ]) {
    assert.equal(frames.length, reduced ? 0 : 2, 'Shortcut must respect reduced motion');
    if (reduced) continue;
    const [a, b] = frames;
    assert.ok(a.solid && b.solid && a.album && b.album, 'Underlay or cabinet changed mid-turn');
    assert.ok((b.radius - a.radius) * direction > 0, 'Cabinet must open and close from the key');
    assert.ok((b.scale - a.scale) * direction > 0, 'Cabinet must travel with the aperture');
  }
}

async function checkMenuShortcut(page, reduced) {
  await page.evaluate(() => replay.seek(4, true));
  await page.click('#menu');
  await page.waitForFunction(() => opened() && !insetState.slide);
  const covered = await page.evaluate(() => {
    const layer = document.getElementById('gallery');
    const menu = document.getElementById('insets');
    document.getElementById('cabinKey').click();
    if (quiet) return !opened() && !trip;
    const sweep = trip.pause().progress(0.5);
    const intact =
      document.getElementById('toc').offsetWidth > 0 &&
      layer.offsetWidth > 0 &&
      Number(getComputedStyle(layer).zIndex) > Number(getComputedStyle(menu).zIndex) &&
      getComputedStyle(layer).clipPath.startsWith('circle(');
    sweep.progress(1);
    return intact;
  });
  assert.ok(covered, 'The menu must stay under the opening cabinet');
  await landed(page, 12);
  const visible = await page.evaluate(() => {
    const layer = document.getElementById('gallery');
    const menu = document.getElementById('menu');
    menu.click();
    if (!quiet) insetState.slide.animation.currentTime = 160;
    const entering = layer.offsetWidth > 0 && layer.inert;
    menu.click();
    return entering && layer.offsetWidth > 0 && layer.inert;
  });
  assert.equal(visible, !reduced, 'Keep the cabinet behind the moving menu');
  await page.waitForFunction(() => !opened() && !document.getElementById('gallery').inert);
  await page.click('#cabinKey');
  await landed(page, 4);
}

async function finishDial(page) {
  if ((await page.getAttribute('#showRoles', 'aria-pressed')) === 'true') {
    await page.click('#hint');
    await page.waitForFunction(() => !trip && !document.getElementById('typePairs').hidden);
  }
  await page.click('#hint');
  await page.waitForFunction(() => !trip && !document.getElementById('bearings').hidden);
  await page.click('#hint');
  await landed(page, 12);
}

async function explore(page, reduced) {
  const actions = () =>
    page.locator('.actions button:visible').evaluateAll((nodes) => nodes.map((el) => el.id));
  assert.deepEqual(await actions(), ['music']);
  await page.evaluate(() => go(12, true));
  await landed(page, 12);
  assert.deepEqual(await actions(), ['music']);
  // Jumping from the first relic to chapter 12 must not collect the rest.
  const chapter = page.locator('#progress button').nth(11);
  if (await chapter.isVisible()) await chapter.click();
  else await page.evaluate(() => replay.seek(11));
  await landed(page, 13);
  assert.deepEqual(await actions(), ['music'], 'A chapter jump unlocked an unfinished cabinet');
  await page.evaluate(() => go(12, true));
  await landed(page, 12);
  // Reload the same tab without a seek to reconstruct the current exhibit.
  const relics = page.locator('#locker button');
  const middle = relics.nth(Math.floor((await relics.count()) / 2));
  await middle.click();
  await landed(page, 12);
  assert.equal(await middle.getAttribute('aria-pressed'), 'true');
  await page.reload({ timeout: 30_000 });
  await landed(page, 12);
  assert.equal(
    await middle.getAttribute('aria-pressed'),
    'true',
    'Reload lost the selected exhibit',
  );
  assert.deepEqual(await actions(), ['music'], 'Restoring the cabinet must not complete it');
  await relics.last().click();
  await landed(page, 12);
  assert.deepEqual(await actions(), ['music']);
  const frames = await page.evaluate(() => {
    const last = at;
    return [0.26, 0.5, 0.75, 0.5, 0, 0.91].map((p) => {
      go(last + (1 - (last % 1)) * p, true);
      const rect = document.querySelector('#heroRelic').getBoundingClientRect();
      const key = document.querySelector('#cabinKey');
      return {
        x: rect.x + rect.width / 2,
        y: rect.y + rect.height / 2,
        width: rect.width,
        hidden: key.hidden && !key.checkVisibility({ visibilityProperty: true }),
        solid: getComputedStyle(document.querySelector('#gallery')).opacity === '1',
      };
    });
  });
  if (!reduced) {
    assert.ok(frames.every((f) => f.hidden && f.solid));
    const [a, b, c, back] = frames;
    assert.ok(
      a.width > b.width && b.width > c.width && a.x < b.x && b.x < c.x && a.y > b.y && b.y > c.y,
      'The whole case must shrink towards the upper right',
    );
    assert.deepEqual(b, back, 'The landing must reverse without a jump');
  }
  await page.evaluate(() => go(13, true));
  assert.deepEqual(await actions(), ['music', 'cabinKey']);
  assert.ok(
    await page.evaluate(() => {
      // Paint server IDs are unique for every copy of the same illustration.
      const art = (id) =>
        document.querySelector(id + ' svg').innerHTML.replace(/souvenir-\d+-/g, '');
      return (
        art('#pocket') === art('#heroRelic') &&
        document.querySelector('#pocket svg').getAnimations().length === 0
      );
    }),
    'The landed exhibit must stay in place without changing or bouncing again',
  );
  if (!reduced) {
    const icon = await page.locator('#pocket').boundingBox();
    assert.ok(
      Math.hypot(
        icon.x + icon.width / 2 - frames.at(-1).x,
        icon.y + icon.height / 2 - frames.at(-1).y,
      ) < 3,
      'The last relic missed the shortcut',
    );
  }
  await page.evaluate(() => replay.seek(13, true));
  await page.locator('#menu').waitFor({ state: 'visible' });
  assert.deepEqual(await actions(), ['music', 'cabinKey', 'menu']);
  await page.click('#printCard');
  await page.waitForFunction(() => insetState?.sheet.id === 'highlights' && !insetState.turn);
  await page.click('#highlights .returnScene');
  await page.waitForFunction(() => !opened() && posterReady(at));
  await page.click('#restart');
  await landed(page, 0);
  const unlocked = ['music', 'cabinKey', 'sideB', 'menu'];
  assert.deepEqual(await actions(), unlocked, 'Restart must keep earned shortcuts');
  await page.reload({ timeout: 30_000 });
  await landed(page, 0);
  assert.deepEqual(await actions(), unlocked, 'Reload must keep earned shortcuts after restart');
  assert.ok(
    await page.evaluate(() => !opened()),
    'Restart must not restore the radio over the cover',
  );
}

async function checkChapterEdges(page) {
  // Stop slightly past the chapter following the cabinet, as a wheel can.
  await page.evaluate(() => replay.seek(11.08, true));
  await page.keyboard.press('ArrowUp');
  await landed(page, 12);

  // The invitation is already visible even though scrolling has not settled.
  await page.evaluate(() => replay.seek(11.84, true));
  await page.click('#hint');
  await page.waitForFunction(
    () => !trip && replay.reading && Math.abs(at - paperTrack.start) < 0.005,
  );
  await page.keyboard.press('ArrowUp');
  await page.waitForFunction(() => !trip && !replay.reading && Math.abs(at - 14) < 0.005);

  // The closing sheet and printer overlap. A button promising the poster
  // should always finish printing it before the same control offers replay.
  for (const position of [12.45, 12.82]) {
    await page.evaluate((p) => replay.seek(p, true), position);
    assert.equal(await page.textContent('#hint span'), '领取海报');
    await page.click('#hint');
    await page.waitForFunction(() => !trip && Math.abs(replay.progress - 13) < 0.005);
    assert.equal(await page.textContent('#hint span'), '回到开头');
  }
  await page.click('#hint');
  await landed(page, 0);
}

async function exercise(browser, width, height, reduced = false) {
  const mobile = width < 600;
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    acceptDownloads: true,
    offline: true,
    serviceWorkers: 'block',
  });
  const errors = new Set();
  try {
    await ctx.route(/^https?:/i, (route) => {
      errors.add('network request');
      return route.abort();
    });
    await ctx.routeWebSocket(/^wss?:/i, (socket) => {
      errors.add('WebSocket');
      return socket.close();
    });
    const page = await ctx.newPage();
    page.on('pageerror', () => errors.add('page error'));
    page.on('console', (e) => {
      if (e.type() === 'error') errors.add('console error');
    });
    const url = pathToFileURL(report).href;
    await page.goto(url + (reduced ? '#compass' : ''));
    page.setDefaultTimeout(10_000);
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    if (reduced) {
      await landed(page, 11);
      await page.goto(url + '#collection');
      await landed(page, 12);
      // Keep the original link in the URL. Reload should resume, not reopen its first exhibit.
      await page.keyboard.press('Home');
    }
    await landed(page, 0);
    await explore(page, reduced);
    await checkShortcut(page, reduced);
    await checkMenuShortcut(page, reduced);
    await page.evaluate(() => replay.seek(10, true));
    await page.keyboard.press('ArrowDown');
    await landed(page, 11);
    await chooseType(page, reduced);
    await page.click('#cabinKey');
    await landed(page, 12);
    await inspect(page, 'locker', reduced);
    await saveCard(page);
    await customize(page, reduced);

    // Reverse the physical scroll across both stops, then follow the selected object's link.
    const step = await page.evaluate(
      () =>
        ((document.documentElement.scrollHeight - innerHeight) *
          (gallery.travel(at) - gallery.travel(11))) /
        gallery.travel(paperTrack.limit),
    );
    await page.mouse.wheel(0, -Math.round(step));
    await landed(page, 11);
    await page.keyboard.press('ArrowUp');
    await landed(page, 10);
    await page.evaluate(() => go(12, true));
    await page.click('#seeProfile');
    await landed(page, 11);
    await finishDial(page);
    const destination = await page.evaluate(() => {
      const items = [...document.querySelectorAll('#locker button')];
      const index = items.findIndex((el) => el.matches('[aria-pressed=true]'));
      return travelProfile(DATA).relics[index].scene;
    });
    await page.click('#relicScene');
    await page.waitForFunction(
      (scene) => !trip && !replay.gallery && Math.abs(replay.progress - scene) < 0.005,
      destination,
    );

    // Resizing while in the cabinet must preserve the relative reading position.
    const ratio = await page.evaluate(() => {
      const { start, end } = paperTrack;
      // A short letter can fit entirely in portrait and need scrolling in landscape.
      const fraction = end > start ? 0.55 : 0;
      go(start + (end - start) * fraction, true);
      return fraction;
    });
    assert.ok(await page.evaluate(() => replay.reading), 'Expected open letter');
    await page.click('#cabinKey');
    await landed(page, 12);
    await page.locator('#locker button').last().click();
    const turning = await page.evaluate(() => {
      document.getElementById('seeProfile').click();
      return Boolean(trip);
    });
    assert.equal(turning, !reduced, 'Last keepsake should flip into the compass');
    await landed(page, 11);
    await finishDial(page);
    assert.equal(await page.getAttribute('#cabinKey', 'aria-label'), '返回先前的位置');
    if (mobile) {
      await page.setViewportSize({ width: height, height: width });
      await page.waitForFunction(() => innerWidth > innerHeight && !small);
      await landed(page, 12);
      await inspect(page, 'locker', reduced);
    }
    await page.click('#cabinKey');
    await page.waitForFunction(() => replay.reading && !trip && !replay.gallery);
    assert.ok(
      await page.evaluate((fraction) => {
        const { start, end } = paperTrack;
        return Math.abs(at - start - (end - start) * fraction) < 0.005;
      }, ratio),
      'Reading location lost on return',
    );
    if (mobile) {
      await page.evaluate(() => go(11, true));
      await page.click('#showType');
      assert.equal(await page.textContent('#traitName'), 'INFP');
      await page.click('#showFacts');
      await inspect(page, 'bearings', reduced);
    }
    await checkChapterEdges(page);
    assert.deepEqual([...errors], []);
  } finally {
    await ctx.close();
  }
}

(async () => {
  const creditsOnly = process.argv[2] === '--credits';
  const output = creditsOnly && process.argv[3] ? path.resolve(process.argv[3]) : undefined;
  if (!creditsOnly)
    assert.ok(fs.existsSync(report), 'Build dist/index.html or pass a local report path');
  // The generator reads its template and bundled media relative to the project root.
  process.chdir(path.join(__dirname, '..'));
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    await checkCredits(browser, output);
    if (creditsOnly) return;
    await Promise.all([
      checkManualRole(browser),
      exercise(browser, 1366, 768),
      exercise(browser, 390, 844),
      exercise(browser, 320, 568, true),
    ]);
    console.log(
      'Gallery passed | offline, roles, 16 MBTI choices, work style, relics, card options, navigation, rotation, reduced motion',
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(
    err.stack
      .split('\n')
      .filter((line, i) => !i || line.includes('gallery.cjs:'))
      .join('\n')
      .replace(/(?:file|data|blob):\S+/gi, '[local resource]'),
  );
  process.exitCode = 1;
});
