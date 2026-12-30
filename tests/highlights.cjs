'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = resolve(__dirname, '..');
const all = ['dates', 'week', 'season', 'peak', 'hours', 'writing', 'agents', 'tokens'];
const sheet = '#insets > section#highlights';

async function generate(dir, name, rows) {
  const input = join(dir, name + '.jsonl');
  const output = join(dir, name + '.html');
  await fs.writeFile(input, rows.map((row) => JSON.stringify(row)).join('\n'));
  execFileSync(
    process.execPath,
    ['scripts/generate.mjs', '--input', input, '--year', '2032', '--out', output],
    { cwd: root },
  );
  return output;
}

async function inspectLayout(page, expected, label) {
  const state = await page.evaluate(() => {
    const cuts = document.querySelector('#cuts');
    const cards = [...cuts.querySelectorAll('#bStations > article')];
    const bounds = cuts.getBoundingClientRect();
    const overflow = [];
    for (const id of ['sideB', 'highlights', 'cuts', 'paperBack', 'bDeck', 'bDock']) {
      const el = document.getElementById(id);
      const rect = el.getBoundingClientRect();
      if (
        !rect.width ||
        !rect.height ||
        rect.left < -1 ||
        rect.right > innerWidth + 1 ||
        rect.top < -1 ||
        rect.bottom > innerHeight + 1 ||
        el.scrollWidth > el.clientWidth + 1
      )
        overflow.push(id);
    }
    const back = document.querySelector('#highlights .returnScene');
    const edge = back.getBoundingClientRect();
    const frame = document.querySelector('#highlights').getBoundingClientRect();
    if (Math.abs(edge.right - frame.right) > 1 || Math.abs(edge.top - frame.top) > 14)
      overflow.push('return must stay at the top right edge');
    if (!back.contains(document.elementFromPoint(edge.right - 10, edge.top + edge.height / 2)))
      overflow.push('return unavailable');
    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      if (
        cards.some((other) => {
          if (other === card) return false;
          const box = other.getBoundingClientRect();
          return (
            box.left < rect.right &&
            box.right > rect.left &&
            box.top < rect.bottom &&
            box.bottom > rect.top
          );
        })
      )
        overflow.push(card.dataset.kind + ' overlaps another highlight');
      if (
        !rect.height ||
        !rect.width ||
        !card.querySelector('svg')?.childElementCount ||
        !card.querySelector('h3')?.textContent.trim() ||
        !card.querySelector('strong')?.textContent.trim() ||
        rect.left < bounds.left - 1 ||
        rect.right > bounds.right + 1
      )
        overflow.push(card.dataset.kind);
    }
    return {
      selected: selectHighlights(DATA).map(({ kind }) => kind),
      rendered: cards.map((card) => card.dataset.kind),
      overflow,
      scrollable: cuts.scrollHeight > cuts.clientHeight + 1,
      top: cuts.scrollTop,
    };
  });
  assert.deepEqual(state.selected, expected, label + ' selected kinds');
  assert.deepEqual(state.rendered, state.selected, label + ' rendered order');
  assert.deepEqual(state.overflow, [], label + ' hidden or overflowing elements');
  assert.equal(state.top, 0, label + ' opens at the top');
  if (state.scrollable) {
    await page.keyboard.press('End');
    await page.waitForFunction(() => {
      const cuts = document.querySelector('#cuts');
      return cuts.scrollHeight - cuts.clientHeight - cuts.scrollTop <= 1;
    });
    const invite = page.locator('#bQueue > #bStations + .bEncore:last-child #openCrew');
    assert.ok(
      await invite.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }),
      label + ' the invitation must be reachable after the last highlight',
    );
    await page.locator('#bFrequencies button').last().click();
    await page.locator('#bStations:not(.tuning)').waitFor();
  }
  const details = page.locator('#bStations > article details').last();
  const summary = details.locator('summary');
  const toggle = async () => {
    const result = await summary.evaluate(async (el) => {
      const panel = el.parentElement;
      const height = () => panel.getBoundingClientRect().height;
      const start = height();
      el.click();
      const motion = panel.getAnimations()[0];
      if (!motion) return null;
      motion.currentTime = motion.effect.getTiming().duration / 2;
      const mid = height();
      await motion.finished;
      await new Promise(requestAnimationFrame);
      return { start, mid, end: height() };
    });
    if (await page.evaluate(() => reduced.matches)) assert.equal(result, null);
    else {
      assert.ok(result, 'missing detail motion');
      assert.ok((result.mid - result.start) * (result.end - result.mid) > 0, 'detail height jumps');
    }
  };
  await toggle();
  await details.locator('p').waitFor({ state: 'visible' });
  assert.ok(
    await page.locator('#cuts').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    label + ' expanded details overflow',
  );
  await toggle();
  await details.locator('p').waitFor({ state: 'hidden' });
}

async function swipe(page, x, y, dx, dy) {
  const client = await page.context().newCDPSession(page);
  const touch = (type, p) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx * p, y: y + dy * p }],
    });
  try {
    await touch('touchStart', 0);
    for (let step = 1; step <= 6; step++) await touch('touchMove', step / 6);
    await page.waitForTimeout(120);
    await touch('touchEnd', 1);
  } finally {
    await client.detach();
  }
}

async function readBackTilt(page, x, y) {
  await page.mouse.move(x, y);
  return page.locator('#bDeck').evaluate(async (deck) => {
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    await Promise.all(
      deck
        .getAnimations()
        .filter((a) => a instanceof CSSTransition)
        .map((a) => a.finished),
    );
    const { transform, boxShadow } = getComputedStyle(deck);
    const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform);
    return { pitch: matrix.m23, yaw: matrix.m13, transform, boxShadow };
  });
}

async function checkBackHover(page) {
  const back = page.locator('#paperBack');
  const bounds = await back.boundingBox();
  const rest = await readBackTilt(page, 0, 0);
  const sample = async (fraction) => {
    const tilt = await readBackTilt(
      page,
      bounds.x + bounds.width * fraction,
      bounds.y + bounds.height * fraction,
    );
    assert.deepEqual(await back.boundingBox(), bounds, 'hover must keep the paper hit area fixed');
    assert.notEqual(tilt.boxShadow, rest.boxShadow, 'the shadow follows the tilt');
    return tilt;
  };
  const left = await sample(0.2);
  const right = await sample(0.8);
  assert.ok(left.pitch * right.pitch < 0 && left.yaw * right.yaw < 0, 'reverse both tilt axes');
  assert.deepEqual(await readBackTilt(page, 0, 0), rest, 'leaving restores the paper and shadow');
}

async function checkLogin(page, reduced) {
  const login = page.locator('#bLocal');
  const dialog = page.locator('#bLogin');
  const original = page.viewportSize();
  const closed = async () => {
    await dialog.waitFor({ state: 'hidden' });
    assert.ok(await login.evaluate((button) => document.activeElement === button));
    assert.ok(await page.locator(sheet).isVisible(), 'dismiss only the login card');
  };
  await login.click();
  await dialog.waitFor({ state: 'visible' });
  const focused = selector => dialog.evaluate((el, selector) =>
    el.querySelector(selector) === document.activeElement, selector);
  assert.ok(await focused('#bReports'), 'start at My reports');
  await page.keyboard.press('Shift+Tab');
  assert.ok(await focused('.reportSite'), 'site link is reachable before My reports');
  await page.keyboard.press('Tab');
  assert.ok(await focused('#bReports'));
  await page.keyboard.press('Tab');
  assert.ok(await focused('button'), 'dismiss follows My reports');
  for (const container of ['#notes', '#bLoginNote']) {
    const home = page.locator(container + ' .reportSite');
    assert.equal(await home.getAttribute('href'), 'https://ordinaryroad.fun/');
    assert.equal(await home.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(await home.getAttribute('target'), '_blank');
    assert.match(await home.textContent(), /^OrdinaryRoad\.fun/);
  }
  for (const id of ['bReports', 'crewReports', 'worldReports']) {
    const link = page.locator('#' + id);
    assert.equal(
      await link.getAttribute('href'),
      'https://ordinaryroad.fun/year-in-review/reports#upload-report',
    );
    assert.equal(await link.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(await link.getAttribute('target'), '_blank');
  }
  if (reduced) {
    assert.equal(await dialog.evaluate((el) => el.getAnimations({ subtree: true }).length), 0);
    await page.keyboard.press('Escape');
    return closed();
  }
  const checkPath = async (reverse) => {
    const samples = await dialog.evaluate(async (el) => {
      const card = el.querySelector('.bLoginCard');
      const center = (node) => {
        const r = node.getBoundingClientRect();
        return [r.x + r.width / 2, r.y + r.height / 2, r.width];
      };
      const motion = el.getAnimations({ subtree: true });
      await Promise.all(motion.map((a) => a.ready));
      const frames = [0, 0.4, 1].map((fraction) => {
        for (const a of motion) a.currentTime = a.effect.getTiming().duration * fraction;
        return [...center(card), Number(getComputedStyle(el).opacity)];
      });
      for (const a of motion) a.currentTime = a.effect.getTiming().duration;
      return {
        frames,
        rates: motion.map((a) => a.playbackRate),
        targets: motion.map((a) => a.effect.target.id || a.effect.target.className),
        button: center(document.querySelector('#bLocal')),
        shade: getComputedStyle(el).backgroundImage,
      };
    });
    assert.deepEqual(samples.targets.sort(), ['bLogin', 'bLoginCard'], 'only shade and card animate');
    assert.ok(samples.rates.every((rate) => (reverse ? rate < 0 : rate > 0)));
    assert.notEqual(samples.shade, 'none');
    const [start, mid, end] = samples.frames;
    const { width, height } = page.viewportSize();
    assert.ok(
      samples.button.every((n, i) => Math.abs(start[i] - n) < 1),
      'match trigger',
    );
    assert.ok(Math.abs(end[0] - width / 2) < 1 && Math.abs(end[1] - height / 2) < 1);
    assert.ok(start[2] < mid[2] && mid[2] < end[2]);
    assert.ok(start[3] === 0 && mid[3] > 0 && mid[3] < 1 && end[3] === 1);
  };
  await checkPath(false);
  await page.setViewportSize({ width: original.width - 120, height: original.height - 80 });
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await page.keyboard.press('Escape');
  await checkPath(true);
  await closed();
  await page.setViewportSize(original);
  await login.click();
  await page.mouse.click(5, 5);
  await closed();
  await login.evaluate((button) => {
    button.click();
    document.querySelector('#bLogin button').click();
  });
  await closed();
}

async function checkTuning(page, mobile, reduced) {
  const sky = page.locator('.bSky');
  const pos = await sky.boundingBox();
  const x = pos.x + pos.width * 0.8;
  const y = pos.y + pos.height * 0.8;
  const track = page.locator('#cuts');
  const course = () =>
    page.evaluate(() =>
      Number(document.querySelector('#bDeck').style.getPropertyValue('--course')),
    );
  const snapshot = () =>
    page.evaluate(() => ({
      color: getComputedStyle(document.querySelector('.bSky')).backgroundColor,
      boat: new DOMMatrixReadOnly(getComputedStyle(document.querySelector('#bBoat')).transform).m41,
      moon: new DOMMatrixReadOnly(getComputedStyle(document.querySelector('#bMoon')).transform).m41,
    }));
  const settle = () =>
    sky.evaluate(async (sky) => {
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      await Promise.all(sky.getAnimations({ subtree: true }).map((a) => a.finished));
    });
  const start = await snapshot();
  const initial = await track.evaluate((el) => el.scrollTop);
  assert.equal(initial, 0);
  assert.equal(await course(), 0);
  if (mobile) {
    await swipe(page, x, y, -100, 0);
    assert.equal(await course(), 0, 'horizontal touch must not tune');
    await swipe(page, x, y, 0, -110);
  } else {
    await readBackTilt(page, x, y);
    // Measure pinning after the hover transition has settled.
    pos.y = (await sky.boundingBox()).y;
    await page.mouse.wheel(0, 110);
  }
  await page.waitForFunction(() => document.querySelector('#cuts').scrollTop > 0);
  const delta = (await sky.boundingBox()).y - pos.y;
  assert.ok(Math.abs(delta) < 1, 'the radio stays pinned as the cards move');
  await settle();
  const mid = await snapshot();
  assert.ok(
    mid.boat > start.boat && mid.moon < start.moon,
    'vertical motion must drive opposing horizontal layers',
  );
  assert.notEqual(mid.color, start.color, 'a vertical scroll changes the sky');

  // Verify the rendered colors as well as the scroll position on the way back.
  await page.keyboard.press('Home');
  await settle();
  assert.deepEqual(await snapshot(), start, 'reverse scrolling restores the sky and boat');
  await page.keyboard.press('ArrowRight');
  assert.equal(await course(), 0, 'horizontal keys must not tune');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await course(), 0, 'horizontal keys must not tune');
  if (!mobile) {
    await page.mouse.wheel(150, 0);
    await settle();
    assert.equal(await course(), 0, 'horizontal wheel must not tune');
  }
  // Each click paints the requested station immediately. Intermediate sky
  // colors come from the actual vertical distance scrolled, never a timer.
  const colors = await sky.evaluate(async (sky) => {
    const cuts = document.querySelector('#cuts');
    const next = document.querySelector('#bNext');
    const sea = document.querySelector('#bSea stop');
    const read = () => ({
      sky: getComputedStyle(sky).backgroundColor,
      sea: getComputedStyle(sea).stopColor,
      fading: cuts
        .getAnimations({ subtree: true })
        .some((animation) =>
          animation.effect
            .getKeyframes()
            .some((frame) =>
              ['opacity', 'backgroundColor', 'stopColor'].some((key) => key in frame),
            ),
        ),
    });
    const first = read();
    next.click();
    const second = read();
    const list = document.querySelector('#bStations');
    const frame = () => new Promise(requestAnimationFrame);
    const positions = [cuts.scrollTop];
    while (list.classList.contains('tuning') && !cuts.scrollTop) await frame();
    positions.push(cuts.scrollTop);
    next.click();
    const third = read();
    positions.push(cuts.scrollTop);
    while (list.classList.contains('tuning')) {
      await frame();
      positions.push(cuts.scrollTop);
    }
    const distance = cuts.scrollTop;
    document.querySelector('#bPrev').click();
    const reverse = [cuts.scrollTop];
    while (list.classList.contains('tuning')) {
      await frame();
      reverse.push(cuts.scrollTop);
    }
    cuts.scrollTop = distance / 4;
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    return { first, second, third, halfway: read(), positions, reverse };
  });
  const { positions, reverse } = colors;
  if (!reduced) {
    assert.equal(positions[0], 0);
    assert.equal(positions[1], positions[2], 'second click must not teleport the list');
    for (const steps of [positions, reverse.reverse()]) {
      assert.ok(new Set(steps).size > 2, 'missing intermediate station positions');
      assert.ok(steps.every((v, i) => !i || v >= steps[i - 1]), 'wrong slide direction');
    }
  }
  for (const state of [colors.first, colors.second, colors.third, colors.halfway])
    assert.equal(state.fading, false, 'timed color fade');
  for (const layer of ['sky', 'sea']) {
    assert.notEqual(colors.first[layer], colors.second[layer], layer + ' did not update on click');
    assert.notEqual(colors.second[layer], colors.third[layer], layer + ' missed the second click');
    if (!reduced) {
      assert.notEqual(colors.halfway[layer], colors.first[layer], layer + ' stuck at the start');
      assert.notEqual(colors.halfway[layer], colors.second[layer], layer + ' skipped the midpoint');
    }
  }
  await page.keyboard.press('Home');
  await settle();
  assert.deepEqual(await snapshot(), start);
}

async function inspectPaper(page, front, label) {
  const issues = await page.evaluate((front) => {
    const back = document.querySelector('#bDock #paperBack');
    const deck = back.querySelector('#bDeck');
    const issues = [];
    const paper = back.getBoundingClientRect();
    for (const el of [back, deck]) {
      const r = el.getBoundingClientRect();
      if (
        Math.abs(r.width - front.width) > 1 ||
        Math.abs(r.height - front.height) > 1 ||
        Math.abs(r.width - (r.height * 2) / 3) > 1 ||
        Math.abs(r.x + r.width / 2 - front.cx) > 1 ||
        Math.abs(r.y + r.height / 2 - front.cy) > 1
      )
        issues.push(el.id + ' changed the paper bounds');
      const style = getComputedStyle(el);
      if (style.borderRadius !== '0px' || style.opacity !== '1')
        issues.push(el.id + ' rounded or faded the paper');
    }
    if (getComputedStyle(deck).backgroundColor !== front.color)
      issues.push('changed the paper stock');
    for (const selector of ['.backHead', '.backFoot', '.bName', '.bSky', '#bFrequencies']) {
      const el = back.querySelector(selector);
      const box = el?.getBoundingClientRect();
      if (
        !box?.width ||
        !box.height ||
        !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
        box.top < paper.top - 1 ||
        box.bottom > paper.bottom + 1 ||
        box.left < paper.left - 1 ||
        box.right > paper.right + 1
      )
        issues.push(selector + ' missing or outside the paper');
    }
    const sky = deck.querySelector('.bSky').getBoundingClientRect();
    const title = deck.querySelector('.bName').getBoundingClientRect();
    if (
      sky.height < paper.height * 0.55 ||
      title.width < sky.width * 0.45 ||
      Math.abs(title.left + title.width / 2 - sky.left - sky.width / 2) > 2
    )
      issues.push('lost the large centered title or seascape');
    for (const selector of ['.bOnAir', '.bTuning', '#bPrev', '#bNext', '#bQueue']) {
      const el = document.querySelector('#highlights ' + selector);
      if (!el || back.contains(el)) issues.push(selector + ' must stay outside the paper');
    }
    for (const tick of deck.querySelectorAll('#bFrequencies button')) {
      const r = tick.getBoundingClientRect();
      if (!tick.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
        issues.push('unreachable printed frequency');
    }
    return issues;
  }, front);
  assert.deepEqual(issues, [], label + ' reverse must keep the printed layout');
}

async function turnPoster(page, opening, reduced) {
  const observed = await page.evaluateHandle(
    (type) => {
      const panel = document.getElementById('highlights');
      const card = document.getElementById('printCard');
      const dock = document.getElementById('bDock');
      const back = document.getElementById('paperBack');
      const deck = document.getElementById('bDeck');
      const cuts = document.getElementById('cuts');
      const trace = {};
      const ui = new Set([
        panel,
        ...panel.querySelectorAll(
          '.insetHead, #cuts, #bDock, #bDeck, .backHead, .backFoot, .bSky, .bName, .bOnAir, #bTitle, #bValue, .bTuning, #bFrequencies, button, #bQueue, #bStations, article',
        ),
      ]);
      const seen = new WeakSet();
      // Seek within one frame, then restore the live timeline. A slow display
      // may skip paints but the path through the turn must stay continuous.
      function sampleList(animation) {
        const list = animation.effect.target;
        const cuts = list.parentElement;
        const view = cuts.getBoundingClientRect();
        const panel = dock.getBoundingClientRect();
        const stacked = getComputedStyle(cuts).display === 'block';
        const seam = stacked ? panel.bottom : panel.right;
        const distance = (stacked ? view.bottom : view.right) - seam;
        const time = animation.currentTime;
        const offsets = [];
        for (let i = 0; i <= 64; i++) {
          animation.currentTime = animation.effect.getTiming().duration * (i / 64);
          const style = getComputedStyle(list);
          const shift = new DOMMatrixReadOnly(style.transform);
          const box = list.getBoundingClientRect();
          // On the return trip earlier rows are already above the pinned radio.
          const edge = stacked ? box.top + cuts.scrollTop : box.left;
          const offset = stacked ? shift.m42 : shift.m41;
          if (Math.abs(edge - seam - offset) > 1 || Math.abs(stacked ? shift.m41 : shift.m42) > 1)
            trace.displaced = i;
          if (
            stacked &&
            cuts.scrollTop &&
            !(Math.abs(parseFloat(style.clipPath.slice(6)) - cuts.scrollTop) < 1)
          )
            trace.unclipped = i;
          offsets.push(offset);
        }
        animation.currentTime = time;
        trace.list = { distance, offsets };
      }
      function sample() {
        trace.sampled = true;
        if (type === 'keydown' && !panel.hidden && cuts.scrollTop !== trace.scroll)
          trace.drift = [trace.scroll, cuts.scrollTop];
        if (!panel.contains(dock) || !dock.contains(back) || !back.contains(deck))
          trace.detached = true;
        // Projection changes the visible silhouette. The sheet itself must
        // stay exactly the size of the front, even during the turn.
        if (!panel.hidden) {
          for (const el of [back, deck]) {
            if (
              Math.abs(el.offsetWidth - card.offsetWidth) > 1 ||
              Math.abs(el.offsetHeight - card.offsetHeight) > 1
            )
              trace.resized = el.id;
          }
        }
        for (const animation of document.getAnimations()) {
          const el = animation.effect.target;
          if (seen.has(animation) || !(ui.has(el) || el === card || el === back)) continue;
          seen.add(animation);
          const frames = animation.effect.getKeyframes();
          const name = el.id || el.className || el.tagName;
          if (frames.some((f) => 'opacity' in f)) trace.faded = name;
          if (ui.has(el)) {
            if (el.id === 'bQueue' && frames.some((f) => f.transform)) sampleList(animation);
            // Labels and the frequency scale may slide into place in 2D.
            if (
              frames.some(
                (f) =>
                  f.scale || f.rotate || /rotate|perspective|scale|matrix3d/i.test(f.transform),
              )
            )
              trace.moving = name;
            continue;
          }
          const turns = frames
            .map((f) => /rotateY\(([^)]+)\)/.exec(f.transform)?.[1])
            .filter(Boolean);
          if (new Set(turns).size > 1) {
            trace[el.id] = true;
            if (el === back) trace.reverse = animation.effect.getTiming().direction === 'reverse';
          }
        }
        if (document.getElementById('player').classList.contains('turningPrint'))
          requestAnimationFrame(sample);
      }
      if (type === 'keydown') {
        // Turning back while tuning must not jump to the moon's destination.
        const moon = document.getElementById('bMoon');
        const x = () => new DOMMatrixReadOnly(getComputedStyle(moon).transform).m41;
        let before;
        window.addEventListener(
          type,
          () => {
            before = x();
            trace.scroll = cuts.scrollTop;
          },
          { capture: true, once: true },
        );
        window.addEventListener(type, () => (trace.jump = Math.abs(x() - before)), { once: true });
      }
      window.addEventListener(type, () => requestAnimationFrame(sample), {
        capture: true,
        once: true,
      });
      return trace;
    },
    opening ? 'click' : 'keydown',
  );
  if (opening) await page.click('#printCard');
  else await page.keyboard.press('Escape');
  await page.waitForFunction((trace) => trace.sampled, observed);
  await page.waitForFunction((opening) => {
    const panel = document.getElementById('highlights');
    if (
      panel.hidden === opening ||
      document.getElementById('player').classList.contains('turningPrint')
    )
      return false;
    if (panel.getAnimations().some((a) => a.playState === 'running' || a.pending)) return false;
    const button = opening
      ? (document.querySelector('#bNext:enabled') ??
        document.querySelector('#bFrequencies button[aria-pressed="true"]'))
      : document.getElementById('flipTape');
    if (!button) return false;
    const rect = button.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    return !button.closest('[inert]') && !button.disabled && button.contains(hit);
  }, opening);
  const trace = await observed.jsonValue();
  await observed.dispose();
  const label = opening ? 'opening' : 'closing';
  assert.equal(trace.detached, undefined, label + ' replaced or detached the printed reverse');
  assert.equal(trace.resized, undefined, label + ' resized the paper');
  assert.equal(trace.faded, undefined, label + ' changed opacity');
  assert.equal(trace.moving, undefined, label + ' transformed a radio control or panel');
  assert.equal(!!trace.printCard, !reduced, label + ' front turn');
  assert.equal(!!trace.paperBack, !reduced, label + ' reverse turn');
  if (reduced) return;
  if (!opening) assert.ok(trace.jump < 1, label + ' skipped the rest of the moon transition');
  assert.equal(trace.reverse, !opening, label + ' sheet direction');
  assert.ok(trace.list, label + ' missing station slide');
  assert.equal(trace.displaced, undefined, label + ' station list moved off axis');
  assert.equal(trace.drift, undefined, label + ' kept scrolling after the clip was measured');
  assert.equal(trace.unclipped, undefined, label + ' scrolled rows leaked under the radio');
  const { distance, offsets } = trace.list;
  if (!opening) offsets.reverse();
  assert.ok(
    offsets[0] >= distance - 1 && offsets[8] >= distance - 1,
    label + ' stations exposed early',
  );
  assert.ok(Math.abs(offsets.at(-1)) < 1, label + ' stations missed their resting place');
  for (let i = 1; i < offsets.length; i++) {
    const step = offsets[i - 1] - offsets[i];
    assert.ok(step >= -0.5 && step < offsets[0] * 0.2, label + ' station jump at step ' + i);
  }
}

async function openAndReturn(page, chapter, expected, label, escape) {
  await page.evaluate((i) => window.replay.seek(i, true), chapter);
  await page.waitForFunction((i) => Math.abs(window.replay.progress - i) < 0.01, chapter);
  const y = await page.evaluate(() => window.scrollY);
  assert.ok(y > 0, label + ' should begin away from the cover');
  const button = page.locator('header #sideB');
  await button.click();
  const panel = page.locator(sheet);
  await panel.waitFor({ state: 'visible' });
  await page.waitForFunction(() => !insetState?.slide);
  await panel.evaluate((el) =>
    Promise.all(
      el
        .getAnimations()
        .filter((a) => a.effect.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  );
  assert.equal(await button.getAttribute('aria-expanded'), 'true', label);
  assert.ok(await page.locator('#book').evaluate((el) => el.inert), label);
  await inspectLayout(page, expected, label);
  assert.equal(await page.evaluate(() => window.scrollY), y, label + ' inset scroll leaked');
  if (escape) await page.keyboard.press('Escape');
  else await panel.locator('.returnScene').click();
  await panel.waitFor({ state: 'hidden' });
  assert.equal(await button.getAttribute('aria-expanded'), 'false', label);
  assert.ok(await button.evaluate((el) => el === document.activeElement), label + ' focus return');
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  assert.ok(
    await page.evaluate(
      (i) => !document.querySelector('#book').inert && Math.abs(window.replay.progress - i) < 0.01,
      chapter,
    ),
    label + ' chapter return',
  );
  assert.equal(await page.evaluate(() => window.scrollY), y, label + ' scroll return');
}

async function checkPosterControls(page) {
  const { width, height } = page.viewportSize();
  const [decorate, save, restart, flip] = await Promise.all(
    ['#decorate', '#save', '#restart', '#flipTape'].map((id) => page.locator(id).boundingBox()),
  );
  assert.equal(flip, null, 'the hidden invitation must not reserve space');
  if (width < height) {
    const center = (box) => box.y + box.height / 2;
    assert.ok(Math.abs(center(decorate) - center(save)) < 2, 'poster actions share a row');
    assert.ok(decorate.x + decorate.width < save.x, 'poster actions must not overlap');
    assert.ok(Math.abs(decorate.x + save.x + save.width - width) < 6, 'center the two actions');
  } else {
    const gap = restart.y - (save.y + save.height);
    assert.ok(gap > 0 && gap < save.height, 'restart follows save without an empty slot');
  }
}

function cornerRaised() {
  return parseFloat(getComputedStyle(document.getElementById('printCard'), '::before').scale) > 0.5;
}

async function checkCornerHover(page) {
  const corner = await page.evaluate(() => {
    window.replay.seek(document.querySelectorAll('#book > .slide').length - 1, true);
    const r = document.getElementById('printCard').getBoundingClientRect();
    return [r.x + r.width * 0.82, r.y + r.height * 0.9];
  });
  assert.ok(await page.locator('#flipTape').isDisabled());
  await page.mouse.move(...corner);
  assert.ok(await page.locator('#flipTape').isDisabled());
  await page.waitForFunction(cornerRaised, null, { timeout: 1200 });
  await page.waitForTimeout(1500);
  assert.ok(await page.evaluate(cornerRaised), 'hover holds the corner beyond a single breeze');
  assert.ok(await page.locator('#sideB').isHidden());
  await page.mouse.move(0, 0);
  await page.waitForFunction(() => {
    const fold = getComputedStyle(document.getElementById('printCard'), '::before');
    return fold.content === 'none' || parseFloat(fold.scale) <= 0.05;
  });
  await page.mouse.move(...corner);
  await page.waitForFunction(cornerRaised, null, { timeout: 1200 });
  await page.mouse.click(...corner);
  await page.locator(sheet).waitFor({ state: 'visible' });
  await page.locator('#sideB').waitFor({ state: 'visible' });
}

async function checkDiscovery(page, trigger) {
  const shortcut = page.locator('header #sideB');
  const flip = page.locator('#flipTape');
  const curl = page.locator('#printCard.curl');
  const landed = await page.evaluate(() => {
    window.replay.seek(document.querySelectorAll('#book > .slide').length - 1, true);
    return performance.now();
  });
  if (trigger === 'reduced') {
    assert.ok(await page.evaluate(cornerRaised));
    assert.equal(await curl.count(), 0);
  } else {
    assert.ok(await shortcut.isHidden(), 'do not reveal the shortcut on landing');
    assert.ok((await flip.isHidden()) && (await flip.isDisabled()));
    await checkPosterControls(page);
    if (trigger === 'editor') {
      await page.click('#decorate');
      await page.locator('#pressroom').waitFor({ state: 'visible' });
      await page.waitForTimeout(2300);
      assert.ok(await flip.isDisabled(), 'no discovery behind the editor');
      await page.keyboard.press('Escape');
      await page.locator('#pressroom').waitFor({ state: 'hidden' });
      assert.ok(await flip.isDisabled(), 'give the sheet time to settle again');
    } else if (trigger === 'wheel') {
      await page.mouse.wheel(110, 0);
      await page.waitForTimeout(200);
      assert.ok(await flip.isDisabled(), 'horizontal movement should not reveal side B');
      await page.mouse.wheel(0, 110);
    } else if (trigger === 'touch') {
      const { width, height } = page.viewportSize();
      await swipe(page, width / 2, height * 0.65, 0, -110);
    }
    await curl.waitFor({ state: 'attached' });
    const elapsed = await page.evaluate((start) => performance.now() - start, landed);
    if (trigger === 'idle') {
      assert.ok(elapsed >= 1850, 'the finished poster gets a quiet moment');
      await page.waitForFunction(cornerRaised);
      assert.ok(
        await curl.evaluate((el) => {
          const style = getComputedStyle(el);
          return style.opacity === '1' && style.clipPath !== 'none';
        }),
      );
      await curl.waitFor({ state: 'detached', timeout: 2600 });
      const still = await page.evaluate(() => performance.now());
      assert.ok(still - landed - elapsed > 950, 'the first breeze must complete its motion');
      await curl.waitFor({ state: 'attached', timeout: 5000 });
      const pause = await page.evaluate((start) => performance.now() - start, still);
      assert.ok(pause > 2600, 'give the reader a pause before repeating the invitation');
      await page.waitForFunction(cornerRaised);
    }
    if (trigger === 'wheel' || trigger === 'touch')
      assert.ok(elapsed < 1850, trigger + ' must work before the idle timer fires');
    if (trigger === 'editor') {
      const last = (await page.locator('#book > .slide').count()) - 1;
      await page.evaluate((i) => window.replay.seek(i, true), last - 1);
      assert.equal(await curl.count(), 0, 'leaving interrupts the breeze');
      await page.evaluate((i) => window.replay.seek(i, true), last);
    }
    await curl.waitFor({ state: 'detached' });
  }
  assert.ok(await shortcut.isHidden(), 'the header shortcut waits for the first actual turn');
  assert.ok((await flip.isHidden()) && (await flip.isDisabled()));
  await checkPosterControls(page);
  assert.ok(await page.evaluate(() => posterReady(at) && !opened()), 'the hint never auto-turns');
}

async function check(browser, report, expected, width, height, trigger = 'idle') {
  const timeOnly = trigger === 'reduced';
  const label = width + 'x' + height + ' / ' + expected.length + ' highlights';
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: width < 600,
    hasTouch: width < 600,
    reducedMotion: timeOnly ? 'reduce' : 'no-preference',
    offline: true,
    serviceWorkers: 'block',
  });
  const errors = [];
  try {
    await ctx.route(/^https?:/i, (route) => {
      errors.push('external ' + route.request().resourceType() + ' request');
      return route.abort('blockedbyclient');
    });
    await ctx.routeWebSocket(/^wss?:/i, (socket) => {
      errors.push('external WebSocket');
      return socket.close();
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 180)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 180));
    });
    await page.goto(pathToFileURL(report).href, { timeout: 30000 });
    await page.waitForFunction(() => typeof window.replay?.seek === 'function');
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    if (trigger === 'hover') return await checkCornerHover(page);
    const shortcut = page.locator('header #sideB');
    const flip = page.locator('#flipTape');
    assert.ok(await shortcut.isHidden(), label + ' no shortcut on cover');
    await page.evaluate(() => go(paperTrack.limit - 0.08, true));
    assert.ok(await shortcut.isHidden(), label + ' wait for the poster');
    assert.ok(await flip.isDisabled());
    await checkDiscovery(page, trigger);
    const card = page.locator('#printCard');
    const origin = await card.boundingBox();
    // A tilted rectangle's bounding box is larger than its printed dimensions.
    const front = await card.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        width: parseFloat(style.width),
        height: parseFloat(style.height),
        cx: rect.x + rect.width / 2,
        cy: rect.y + rect.height / 2,
        color: style.backgroundColor,
      };
    });
    const scroll = await page.evaluate(() => window.scrollY);
    await turnPoster(page, true, timeOnly);
    await page.locator(sheet).waitFor({ state: 'visible' });
    await inspectPaper(page, front, label + ' after landing');
    assert.ok(await shortcut.isVisible());
    assert.equal(await flip.getAttribute('aria-expanded'), 'true');
    const channels = page.locator('#bFrequencies button');
    // A mouse click over the paper starts its hover tilt even in a touch
    // context. Use the device's input so the mobile layout is measured flat.
    const tuneChannel = (index) =>
      width < 600 ? channels.nth(index).tap() : channels.nth(index).click();
    assert.equal(await channels.count(), expected.length);
    const tuned = async (i) => {
      assert.equal(await channels.nth(i).getAttribute('aria-pressed'), 'true');
      assert.equal(
        await page.locator('#bTitle').textContent(),
        await page.locator('#bStations > article h3').nth(i).textContent(),
      );
    };
    await tuned(0);
    if (trigger === 'idle' || timeOnly) await checkLogin(page, timeOnly);
    if (expected.length === 1) {
      assert.ok(await page.locator('#bPrev').isDisabled());
      assert.ok(await page.locator('#bNext').isDisabled());
      assert.ok(await page.locator('#openCrew').isEnabled());
      await tuneChannel(0);
      await tuned(0);
    } else {
      await checkTuning(page, width < 600, timeOnly);
      await page.click('#bPrev');
      await tuned(expected.length - 1);
      // A browser bringing the pinned button into view must not change the station.
      const shift = await page.locator('#bNext').evaluate((el) => {
        const list = el.closest('#cuts');
        const before = list.scrollTop;
        el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        return list.scrollTop - before;
      });
      assert.ok(Math.abs(shift) <= 1, label + ' tuning controls moved the list');
      await page.click('#bNext');
      await tuned(0);
      await tuneChannel(1);
      await tuned(1);
    }
    if (trigger === 'idle') await checkBackHover(page);
    else if (width >= 600) await readBackTilt(page, 0, 0);
    await inspectPaper(page, front, label + ' after tuning');
    if (trigger === 'idle') {
      const r = await page.locator('#paperBack').boundingBox();
      await readBackTilt(page, r.x + r.width * 0.2, r.y + r.height * 0.2);
    }
    await turnPoster(page, false, timeOnly);
    assert.ok(await flip.evaluate((node) => document.activeElement === node));
    assert.equal(await flip.getAttribute('aria-expanded'), 'false');
    assert.equal(
      await page.evaluate(() => window.scrollY),
      scroll,
      label + ' poster scroll return',
    );
    const restored = await card.boundingBox();
    for (const key of ['x', 'y', 'width', 'height'])
      assert.ok(Math.abs(origin[key] - restored[key]) < 1, label + ' restored poster ' + key);
    assert.ok(await page.evaluate(() => posterReady(at)));
    assert.equal(await page.locator('#printCard.curl').count(), 0, 'do not replay on return');
    if (trigger === 'idle')
      await assert.rejects(
        page.locator('#printCard.curl').waitFor({ state: 'attached', timeout: 3800 }),
        { name: 'TimeoutError' },
        'discovery stops once the reader has seen side B',
      );
    if (timeOnly) {
      const chapters = page.locator('#book > .slide');
      assert.equal(await chapters.count(), 4);
      for (const [index, name] of ['cover', 'monthsPage', 'night', 'end'].entries())
        assert.ok(
          await chapters.nth(index).evaluate((el, key) => el.classList.contains(key), name),
        );
    }
    const count = await page.locator('#book > .slide').count();
    await openAndReturn(page, Math.max(1, Math.floor(count / 4)), expected, label, true);
    await openAndReturn(page, Math.floor(count * 0.6), expected, label, false);
  } finally {
    await ctx.close();
    assert.deepEqual(errors, [], label + ' network or runtime errors');
  }
}

async function test() {
  const dir = await fs.mkdtemp(join(tmpdir(), 'review-highlights-'));
  let browser;
  try {
    const demo = process.argv[2] || join(root, 'dist', 'index.html');
    const one = { time: '2032-02-29T16:30:00+08:00', agent: 'Codex', text: '继续整理画册。' };
    const single = await generate(dir, 'single', [{ ...one, text: '盐粒。' }]);
    const noUsage = await generate(dir, 'no-usage', [
      one,
      { ...one, time: '2032-11-02T08:30:00+08:00' },
      { time: '2032-11-02T09:45:00+08:00', agent: 'Claude Code', text: '读完这本书了吗？' },
    ]);
    browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || undefined,
      headless: true,
    });
    await check(browser, demo, all, 1440, 900);
    await check(browser, demo, all, 1440, 900, 'hover');
    await check(browser, demo, all, 640, 320, 'wheel');
    await check(browser, demo, all, 320, 568, 'touch');
    await check(browser, single, ['dates'], 320, 568, 'reduced');
    await check(
      browser,
      noUsage,
      all.filter((kind) => kind !== 'tokens'),
      390,
      844,
      'editor',
    );
    console.log(
      'Offline highlights passed for desktop, narrow screens, single-day and unmetered reports.',
    );
  } finally {
    await browser?.close();
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

test().catch((error) => {
  console.error(error.stack.slice(0, 1000));
  process.exitCode = 1;
});
