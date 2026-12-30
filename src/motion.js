function motionText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// One clock drives the DOM, the charts, the line and the sea, in either direction.
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
const shell = $('#player'),
  fx = window.coastFX($('#coast')),
  track = $('#thread'),
  ctx = track.getContext('2d');
const scrubber = document.createElement('div');
scrubber.id = 'scrub';
shell.append(scrubber);
const compact = matchMedia('(max-aspect-ratio:1/1),(max-width:740px) and (min-height:541px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(v, b));
const mix = (a, b, t) => a + (b - a) * t;
const pct = (v) => v + '%';
let w = 0,
  h = 0,
  dpr = 1,
  small = compact.matches,
  quiet = reduced.matches,
  at = -1,
  target = 0,
  trip = null,
  clock = 0,
  timeline = null,
  trigger = null;
const skies = [
  '#68bcf1',
  '#1547bb',
  '#ffce53',
  '#16294f',
  '#ff654a',
  '#fff2d5',
  '#a7e6c2',
  '#fff1d1',
  '#112750',
  '#174dd0',
];
const inks = [
  '#102744',
  '#fff3d7',
  '#102744',
  '#fff3d7',
  '#102744',
  '#102744',
  '#102744',
  '#102744',
  '#fff3d7',
  '#fff3d7',
];
const feet = [
  '#fff8e5',
  '#fff3d7',
  '#102744',
  '#fff3d7',
  '#102744',
  '#102744',
  '#102744',
  '#102744',
  '#fff3d7',
  '#fff3d7',
];
const sunColors = [
  '#ff8932',
  '#0c2f89',
  '#fff2c9',
  '#e77542',
  '#f64428',
  '#8ed1f7',
  '#d4ffe1',
  '#ffbd3f',
  '#6588cd',
  '#103cae',
];
const pathD = [
  [80, 38, 1, 1],
  [50, 80, 1.68, 0.48],
  [73, 52, 1.32, 0.66],
  [71, 35, 1.19, 0.68],
  [74, 48, 1.32, 0.65],
  [27, 44, 1.45, 0.9],
  [77, 49, 1.39, 0.85],
  [27, 51, 1.31, 0.81],
  [75, 48, 1.35, 0],
  [50, 50, 1.4, 0.8],
];
const pathM = [
  [67, 63, 1, 1],
  [50, 77, 1.48, 0.42],
  [51, 68, 1.24, 0.65],
  [50, 53, 1.22, 0.8],
  [51, 68, 1.27, 0.71],
  [48, 32, 1.35, 0.84],
  [47, 70, 1.36, 0.91],
  [50, 28, 1.29, 0.8],
  [54, 74, 1.25, 0],
  [50, 46, 1.22, 0.92],
];
// Four interludes after the keyword records. All chapters share a reversible timeline.
skies.splice(6, 0, '#173876', '#a7e6d0', '#ffb454');
inks.splice(6, 0, '#fff3d7', '#102744', '#102744');
feet.splice(6, 0, '#fff3d7', '#102744', '#102744');
sunColors.splice(6, 0, '#1661ae', '#d8ffbf', '#ffe483');
pathD.splice(6, 0, [50, 50, 1.35, 0.86], [50, 67, 1.38, 0.86], [27, 50, 1.29, 0.94]);
pathM.splice(6, 0, [50, 47, 1.29, 0.9], [50, 33, 1.2, 0.68], [52, 68, 1.29, 0.93]);
skies.splice(9, 0, '#282461');
inks.splice(9, 0, '#fff3d7');
feet.splice(9, 0, '#fff3d7');
sunColors.splice(9, 0, '#5644a5');
pathD.splice(9, 0, [76, 50, 1.46, 0.85]);
pathM.splice(9, 0, [51, 68, 1.4, 0.87]);
// Compact the palette and camera path with the same map as the directory.
for (const values of [skies, inks, feet, sunColors, pathD, pathM]) {
  values.splice(0, values.length, ...sceneIds.map((id) => values[id]));
}
const sections = slides.map((node, i) => {
  const stamp = node.querySelector('.eyebrow')?.firstChild;
  if (i && stamp?.nodeType === 3) stamp.data = stamp.data.replace(/^\s*\d{2}(?=\s*\/)/u, num(i));
  const label = num(i + 1) + ' ' + node.dataset.name;
  node.setAttribute('aria-label', label);
  const dot = btn('#progress', label, () => seek(i));
  const item = btn(
    '#tocbody',
    node.dataset.name,
    () => {
      // Put the destination behind the menu before pulling it back.
      if (!opened()) return seek(i);
      insetState.destination = i;
      seek(i, true);
      closeInset(true);
    },
    '<b>' + num(i + 1) + '</b>' + esc(node.dataset.name),
  );
  return {
    node,
    dot,
    item,
    story: node.querySelector('.story'),
    art: node.querySelector('.art'),
  };
});
function build() {
  const plan = small
    ? pathM.map(([x, y, z, a], i) => [x, y, i && h / w < 1.95 ? z * 0.84 : z, a])
    : pathD;
  // Keep defaults valid for the plain timing object below as well as DOM elements.
  const t = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
  t.to({ v: 0 }, { v: n - 1, duration: n - 1 }, 0);
  const glow = (i) => ({
    left: pct(plan[quiet ? 0 : i][0]),
    top: pct(plan[quiet ? 0 : i][1]),
    scale: quiet ? 1 : plan[i][3] ? plan[i][2] : 0,
  });
  const discs = [sun, nextSun];
  gsap.set(discs, { xPercent: -50, yPercent: -50, x: 0, y: 0, ...glow(0) });
  for (let i = 0; i < n - 1; i++) {
    t.fromTo(
      discs,
      glow(i),
      { ...glow(i + 1), duration: 0.505, ease: 'sine.inOut', immediateRender: false },
      i + 0.115,
    );
  }
  // Entrance cues are written relative to their destination in the full deck.
  function entrance(selector, from, to, start) {
    const scene = Math.ceil(start);
    const index = pageOf(scene);
    if (index > 0) t.fromTo(selector, from, to, index + (start - scene));
  }
  if (!quiet) {
    entrance(
      '.months i',
      { scaleY: 0.005 },
      { scaleY: 1, duration: 0.234, stagger: { amount: 0.132 }, ease: 'power2.out' },
      0.489,
    );
    entrance(
      '.months button b',
      { scaleY: 0, transformOrigin: '50% 100%', y: 16 },
      { scaleY: 1, y: 0, duration: 0.12, stagger: { amount: 0.108 } },
      0.75,
    );
    entrance(
      '.quoteBox',
      { yPercent: 40, clipPath: 'inset(0 0 100% 0)' },
      {
        yPercent: 0,
        clipPath: 'inset(-8px -8px -8px -8px)',
        duration: 0.21,
        ease: 'back.out(1.35)',
      },
      0.71,
    );
    entrance(
      '.dates button',
      { scale: 0 },
      { scale: 1, duration: 0.135, stagger: 0.0075, ease: 'back.out(1.4)' },
      1.526,
    );
    entrance(
      '#hours i',
      { scaleY: 0.005 },
      { scaleY: 1, duration: 0.2, stagger: 0.01, ease: 'power2.out' },
      2.393,
    );
    entrance('.rays', { scale: 0 }, { scale: 1, duration: 0.35, ease: 'back.out(1.55)' }, 3.49);
    entrance(
      '.cassette',
      { rotation: 13 },
      { rotation: -8, duration: 0.34, ease: 'back.out(2.25)' },
      3.52,
    );
    entrance(
      '.sleeve',
      { rotationY: -90, transformOrigin: '0 50%', transformPerspective: 900 },
      { rotationY: 0, duration: 0.34, ease: 'sine.inOut' },
      4.416,
    );
    entrance(
      '.lpquote',
      { y: 14, clipPath: 'inset(0 0 100% 0)' },
      { y: 0, clipPath: 'inset(-5px -5px -5px -5px)', duration: 0.19, ease: 'power1.out' },
      4.655,
    );
    entrance(
      '#tracks button',
      { yPercent: 47, scaleY: 0, transformOrigin: '50% 100%' },
      { yPercent: 0, scaleY: 1, duration: 0.21, stagger: 0.058, ease: 'power2.out' },
      4.35,
    );
    const stage = (sel, start, source, dest, span, amount = 0, ease = 'power2.out') => {
      entrance(sel, source, { ...dest, duration: span, stagger: { amount }, ease }, start);
    };
    stage(
      '.calendar',
      1.453,
      { rotationX: -62, transformPerspective: 950, transformOrigin: '50% 0%' },
      { rotationX: 0 },
      0.427,
      0,
      // Small-angle pendulum released at rest, damped at the binding.
      (p) => 1 - (1 - p) ** 3 * (Math.cos(8 * p) + 0.375 * Math.sin(8 * p)),
    );
    stage('.radioTuner i', 5.64, { rotation: -225 }, { rotation: 0 }, 0.31, 0.04, 'back.out(1.35)');
    stage(
      '.bandBars i',
      5.6,
      { scaleY: 0.02, transformOrigin: '50% 100%' },
      { scaleY: 1 },
      0.18,
      0.15,
    );
    stage(
      '#weekHits button',
      6.47,
      { yPercent: -65, scaleY: 0, transformOrigin: '50% 0%' },
      { yPercent: 0, scaleY: 1 },
      0.155,
      0.2,
      'back.out(1.8)',
    );
    stage('#pulseGrid > *', 6.395, { scale: 0 }, { scale: 1 }, 0.13, 0.22);
    stage(
      '.tickets',
      7.484,
      { clipPath: 'inset(0 0 99% 0)' },
      { clipPath: 'inset(0 0 0% 0)' },
      0.34,
    );
    stage(
      '#lengthRows button',
      7.62,
      { scaleX: 0, transformOrigin: '0% 50%' },
      { scaleX: 1 },
      0.15,
      0.18,
    );
    stage(
      '#usageBars button',
      8.451,
      { scaleY: 0.01, transformOrigin: '50% 100%' },
      { scaleY: 1 },
      0.22,
      0.15,
      'back.out(1.3)',
    );
    stage('.tokenFace i', 8.75, { scale: 0 }, { scale: 1 }, 0.09, 0.13);
    stage(
      '.night .edge img',
      11.44,
      { clipPath: 'circle(1% at 62% 39%)' },
      { clipPath: 'circle(95% at 62% 39%)' },
      0.385,
    );
    entrance(
      '.lineQuote',
      { rotationX: -90, transformOrigin: '50% 0%' },
      { rotationX: 0, duration: 0.26, stagger: 0.088, ease: 'power2.out' },
      10.344,
    );
    entrance('#letter', { scale: 0.72 }, { scale: 1, duration: 0.23, ease: 'back.out(2)' }, 11.68);
    for (const [idx, node] of $$('.number').entries()) {
      const index = pageOf(idx + 1);
      if (index < 0) continue;
      const count = { value: 0 },
        total = DATA.counters[idx];
      t.to(
        count,
        {
          value: total,
          duration: 0.284,
          ease: 'power2.out',
          onUpdate() {
            node.textContent = Math.round(count.value);
          },
        },
        index - 1 + 0.322,
      );
    }
  }
  t.time(0);
  return t;
}
function status(i) {
  if (sceneIds[page] === 4 && i !== page) resetLoop();
  page = i;
  if (i === n - 1) preparePoster();
  sections.forEach(({ node, dot, item }, j) => {
    const hit = i === j;
    node.classList.toggle('active', hit);
    node.inert = !hit;
    node.setAttribute('aria-hidden', String(!hit));
    dot.classList.toggle('done', j < i);
    dot.classList.toggle('current', hit);
    dot.setAttribute('aria-current', hit);
    item.setAttribute('aria-current', hit);
  });
  $('#count').textContent = pageLabel(i);
  $('#hint span').textContent = small
    ? motionText('向上滑动', 'Swipe up')
    : motionText('滚动继续', 'Scroll down');
  $('#hint').classList.remove('back');
  $('meta[name="theme-color"]').content = skies[i];
}
const wash = $('#wash'),
  header = $('header'),
  footer = $('footer');
// The two printed skies meet at the wipe. Their discs follow one path, so
// the moving edge changes the ink without a full-disc colour jump.
const sun = $('#sun'),
  nextSun = sun.cloneNode(true),
  nextSky = document.createElement('div');
nextSun.id = 'nextSun';
nextSky.id = 'nextSky';
nextSky.append(nextSun);
wash.append(nextSky);
$('#sky').after(wash);
function discColour(i) {
  const tint = (small ? pathM : pathD)[i][3] * 100;
  return 'color-mix(in srgb, ' + sunColors[i] + ' ' + tint + '%, ' + skies[i] + ')';
}
const illustrate = createIllustrations(ctx);
const gallery = createGallery();
const paperTrack = createMailTrack();
// A bookmark only contains a position on the main track. Never persist the
// report itself, edited posters, friend codes or the contents of a panel.
const readingProgress = (() => {
  // A sandboxed archive player has an opaque origin. Its host supplies only
  // this report's bookmark and unlocked actions, never the rest of its library.
  let embedded;
  if (
    window.parent !== window &&
    location.protocol === 'blob:' &&
    window.name.startsWith('annual-replay:')
  ) {
    try {
      embedded = JSON.parse(window.name.slice('annual-replay:'.length));
    } catch {}
  }
  // The same URL can host a different edition. Keep the name opaque, including
  // on file: origins where a path could contain a personal directory name.
  let id = 0;
  for (const ch of location.pathname + JSON.stringify(DATA))
    id = (Math.imul(id, 31) + ch.codePointAt(0)) | 0;
  const prefix = 'annual-replay:1:' + (id >>> 0).toString(36) + ':';
  function read(key) {
    if (embedded) return embedded[key];
    try {
      return localStorage.getItem(prefix + key);
    } catch {
      return null;
    }
  }
  function write(key, value) {
    if (embedded) {
      window.parent.postMessage({ kind: 'annual-progress', key, value }, '*');
      return;
    }
    try {
      localStorage.setItem(prefix + key, value);
    } catch {
      // Private browsing, sandboxed previews and some offline readers deny storage.
    }
  }
  for (const button of $$('#cabinKey, #menu, #sideB'))
    if (read(button.id) === '1') button.hidden = false;
  let timer;
  function save() {
    clearTimeout(timer);
    timer = null;
    if (at < 0) return;
    const link = gallery.linkedStop(location.hash) === null ? '' : location.hash;
    write('bookmark', JSON.stringify({ link, point: paperTrack.remember(at) }));
  }
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  return {
    unlock(button) {
      button.hidden = false;
      write(button.id, '1');
    },
    moved() {
      clearTimeout(timer);
      timer = setTimeout(save, 280);
    },
    resume() {
      try {
        const mark = JSON.parse(read('bookmark'));
        if (!mark?.point) return false;
        // An explicit chapter link wins on arrival. Refreshing the tab
        // keeps the reader's place even if its original hash is still there.
        if (
          gallery.linkedStop(location.hash) !== null &&
          (mark.link !== location.hash ||
            performance.getEntriesByType('navigation')[0]?.type !== 'reload')
        )
          return false;
        const raw = paperTrack.restore(mark.point);
        if (!Number.isFinite(raw) || raw < 0 || raw > paperTrack.limit + 0.002) return false;
        go(Math.min(raw, paperTrack.limit), true);
        return true;
      } catch {
        return false;
      }
    },
  };
})();
const storyPaths = createStoryPaths();
createLetterBookmark();
const camera = createChoreography();
const carriage = $('.dusk .edge img');
let band = -1,
  shown = -1,
  feather = 0;
function measureScenes() {
  const book = $('#book').getBoundingClientRect();
  for (const part of sections) {
    const { story, art } = part;
    part.top = book.top + story.offsetTop;
    part.lines = Array.from(story.children, (el) => ({
      el,
      start: el.offsetTop,
      end: el.offsetTop + el.offsetHeight,
      title: el.matches('h1,h2'),
    }));
    part.bottom = part.top + story.offsetHeight;
    part.left = book.left + story.offsetLeft;
    part.width = story.offsetWidth;
    part.height = story.offsetHeight;
    // The top line must stop below the fixed player controls.
    part.lift = Math.max(
      0,
      Math.min(part.height * 0.18, part.top + part.lines[0].start - header.offsetHeight),
    );
    part.drop = Math.max(
      0,
      Math.min(part.height * 0.22, h - footer.offsetHeight - part.top - part.lines.at(-1).end),
    );
    const title = part.lines.find((line) => line.title);
    part.head = part.top + (title.start + title.end) / 2;
    part.frame = {
      x: book.left + art.offsetLeft + art.offsetWidth / 2,
      y: book.top + art.offsetTop + art.offsetHeight / 2,
      width: art.offsetWidth,
      height: art.offsetHeight,
    };
  }
  if (pageOf(3) >= 0)
    sections[pageOf(3)].frame.corner = parseFloat(getComputedStyle(carriage).borderTopLeftRadius);
  // Read the actual tuning knob before any chapter transforms are applied.
  const knob = $('.scopeKnob circle').getBoundingClientRect();
  const port = sections[gallery.anchor].frame;
  port.knob =
    pageOf(10) < 0
      ? { x: port.x, y: port.y, d: Math.min(port.width, port.height) * 0.12 }
      : {
          x: knob.x + knob.width / 2,
          y: knob.y + knob.height / 2,
          d: knob.width,
        };
  feather = Math.min(h * 0.079, 68);
  wash.style.clipPath = 'none';
  nextSky.style.inset = feather + 'px 0';
  wash.style.top = -feather + 'px';
  wash.style.height = h + 2 * feather + 'px';
  band = -1;
}
const soften = (t) => t * t * (3 - 2 * t);
// Keep the printed colours solid. The incoming sheet covers the outgoing
// one at the same horizon that clips the two blocks of type.
function scrollStory(p) {
  const j = Math.min(n - 2, Math.floor(p)),
    bridge = bridgeAt(j),
    f = p - j;
  camera.art(j, f);
  nextSun.style.translate = sun.style.translate;
  nextSun.style.scale = sun.style.scale;
  if (band !== j) {
    sun.style.backgroundColor = discColour(j);
    nextSun.style.backgroundColor = discColour(j + 1);
  }
  const cut = bridgeAt(j) === 2 && !quiet ? railCut(f) : 0;
  carriage.style.clipPath = cut > 0 ? 'inset(-6% -4% -6% ' + cut * 100 + '%)' : '';
  if (camera.story(j, f)) return;
  const before = sections[j],
    after = sections[j + 1];
  if (band !== j) {
    shell.style.backgroundColor = skies[j];
    wash.style.clipPath = 'none';
    wash.style.backgroundImage = 'none';
    wash.style.backgroundColor = skies[j + 1];
    band = j;
  }
  const t = quiet ? Number(f >= 0.5) : cue(f, 0.092, 0.467);
  const edge = h * (1 - t);
  wash.style.transform = 'none';
  wash.style.clipPath = t === 1 ? 'none' : 'inset(' + (edge + feather) + 'px 0 0)';
  header.style.color = inks[j + Number(edge < h * 0.078)];
  footer.style.color = feet[j + Number(edge < h * 0.93)];
  function position(part, shift, incoming) {
    const { story, top, bottom } = part;
    const crop = incoming ? edge - top - shift : bottom + shift - edge;
    story.style.transform = shift ? translation(0, shift) : 'none';
    story.style.visibility = crop >= bottom - top ? 'hidden' : '';
    story.style.clipPath =
      crop <= 0
        ? ''
        : incoming
          ? 'inset(' + crop + 'px -20% 0 -20%)'
          : 'inset(0 -20% ' + crop + 'px -20%)';
  }
  position(before, quiet ? 0 : -before.lift * t, false);
  if (bridgeAt(j) === 12 && !quiet) {
    // The camera owns the stage until the flash closes. Bring the caption
    // and controls in as whole pieces on both the side and stacked layouts.
    after.story.style.transform = 'none';
    after.story.style.visibility = f > 0.46 ? '' : 'hidden';
    after.story.style.clipPath = '';
    for (const [i, line] of after.lines.entries()) {
      const start = i < 2 ? 0.46 : i === 2 ? 0.5 : 0.56;
      const size = cue(f, start, start + 0.106);
      line.el.style.scale = size === 1 ? '' : size;
    }
  } else position(after, quiet ? 0 : after.drop * (1 - t), true);
}
// The final chapter becomes active while the printer is still feeding
// the poster. Offer replay only once it has landed, allowing pixel rounding.
const posterReady = (raw) => raw >= paperTrack.limit - 0.002;
function paint(raw, force = false) {
  raw = clamp(raw, 0, paperTrack.limit);
  const p = paperTrack.position(raw),
    j = Math.min(n - 2, Math.floor(p)),
    bridge = bridgeAt(j),
    f = p - j;
  if (force || raw !== at) {
    const i = j + Number(f >= (quiet ? 0.5 : 0.35));
    if (page !== i || force) status(i);
    if (p !== shown || force) {
      sections.forEach(({ node }, k) => {
        const show = k === j || k === j + 1;
        if (show !== node._show || force) {
          node.style.visibility = show ? 'visible' : 'hidden';
          node._show = show;
        }
      });
      timeline.time(p, false);
      scrollStory(p);
      shown = p;
    }
    gallery.paint(raw, force);
    paperTrack.paintLetter(raw, force);
    const ready = posterReady(raw);
    if (ready) unlockAction($('#menu'));
    paperHint.update(ready);
    if (i === n - 1) {
      const hint = $('#hint span');
      const label = ready
        ? motionText('回到开头', 'Start over')
        : motionText('领取海报', 'Get poster');
      if (hint.textContent !== label) hint.textContent = label;
      $('#hint').classList.toggle('back', ready);
    }
    scrubber.style.transform =
      'scaleX(' + gallery.travel(raw) / gallery.travel(paperTrack.limit) + ')';
    if (quiet || bridge < 0 || bridge === 4 || f <= 0.175 || f >= 0.823)
      ctx.clearRect(0, 0, track.width, track.height);
    if (at >= 0 && at !== raw) readingProgress.moved();
    at = raw;
  }
  if (!quiet && bridge >= 0 && bridge !== 4 && f > 0.175 && f < 0.823)
    illustrate(bridge, f, clock, sections[j + 1].frame, small, dpr);
  const skyPhase = (id) => (id <= 5 ? id : id < 10 ? 5 + (id - 5) / 5 : id - 4);
  fx.draw(mix(skyPhase(sceneIds[j]), skyPhase(sceneIds[j + 1]), f), clock, w, h, small, quiet);
}
const extent = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
// Skip intervening scenes on a long jump, so navigation never flashes through the whole year.
function halt() {
  if (trip) {
    trip.kill();
    trip = null;
  }
}
function seek(i, instant = false) {
  if (i <= 0) storyPaths.clear();
  go(paperTrack.physical(clamp(+i || 0, 0, n - 1)), instant);
}
function go(i, instant = false, letter = false) {
  halt();
  const unit = extent() / gallery.travel(paperTrack.limit);
  const y = unit * gallery.travel(i);
  const arrive = () => {
    window.scrollTo(0, y);
    ScrollTrigger.update();
    target = i;
    paint(i, true);
    if (letter && !$('#mail').inert) $('#post').focus({ preventScroll: true });
  };
  if (instant || quiet || Math.abs(at - i) < 0.012) {
    arrive();
    return;
  }
  const pos = { y: unit * gallery.travel(gallery.shortcut(at, i)) },
    delta = Math.abs(at - i);
  const withinStrip =
    (at >= 5 && i >= 5 && at < 6 && i < 6) || (at >= 12 && i >= 12 && at < 13 && i < 13);
  const reading =
    at >= paperTrack.start - 0.01 && i >= paperTrack.start - 0.01 && i <= paperTrack.end + 0.01;
  const toCompass = gallery.onDial(i) && gallery.view === 'cabinet';
  if (toCompass) gallery.prepareDial(i);
  const tuning = gallery.onDial(i) && gallery.view === 'bearing';
  if (delta > 1.55 && !reading && !toCompass) {
    arrive();
    return;
  }
  trip = gsap.to(pos, {
    data: toCompass ? 'toCompass' : tuning ? 'dial' : null,
    y: unit * gallery.travel(gallery.shortcut(i, at)),
    duration: tuning
      ? 0.68
      : withinStrip
        ? 0.52
        : reading
          ? 0.57
          : Math.min(1.65, 1.12 + 0.15 * delta),
    ease: reading ? 'power2.inOut' : 'sine.inOut',
    onUpdate() {
      window.scrollTo(0, pos.y);
    },
    onComplete() {
      trip = null;
      arrive();
    },
  });
}
function turn(sign) {
  const stop = gallery.advance(at, sign);
  if (stop !== null) return go(stop);
  const next = paperTrack.advance(at, sign);
  if (next !== null) go(next, false, next === paperTrack.start);
  else seek(page + sign);
}

function dimensions() {
  w = shell.clientWidth;
  h = shell.clientHeight;
  small = compact.matches;
  quiet = reduced.matches;
  dpr = Math.min(1.6, window.devicePixelRatio || 1);
  track.width = Math.round(w * dpr);
  track.height = Math.round(h * dpr);
  if (timeline) timeline.revert();
  camera.reset();
  if (quiet) $$('.number').forEach((el, i) => (el.textContent = DATA.counters[i]));
  paperTrack.measure();
  measureScenes();
  camera.measure();
  timeline = build();
}
dimensions();
paint(0, true);
let newSize = null,
  changedAt = 0;
trigger = ScrollTrigger.create({
  start: 0,
  end: extent,
  invalidateOnRefresh: true,
  onUpdate(self) {
    if (newSize !== null || shell.clientWidth !== w || shell.clientHeight !== h) return;
    target = gallery.fromTravel(clamp(self.progress) * gallery.travel(paperTrack.limit));
    changedAt = performance.now();
  },
});
ScrollTrigger.refresh();
function followReportLink() {
  const hash =
    cloudReport.portal && !['#friends', '#world'].includes(location.hash)
      ? '#radio'
      : location.hash;
  const stop = gallery.linkedStop(hash);
  if (stop === null && location.hash !== '') return;
  if (opened()) closeInset();
  go(stop ?? 0, true);
  if (hash === '#night-radio' || hash === '#radio') openInset('highlights', $('#flipTape'));
  if (hash === '#world' || hash === '#friends') {
    openInset('highlights', $('#flipTape'));
    $('#flipTape').disabled = false;
    $('#openCrew').click();
    if (hash === '#world') $('#crewGlobalEmpty').click();
  }
  if (hash === '#poster-studio') $('#decorate').click();
}
if (cloudReport.portal)
  cloudReport.boot().then((ok) => {
    if (ok) {
      followReportLink();
      document.documentElement.classList.remove('profilePending');
    }
  });
else if (!readingProgress.resume() && gallery.linkedStop(location.hash) !== null)
  followReportLink();
window.addEventListener('hashchange', followReportLink);
if (!quiet) {
  const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
  intro
    .from('.overline', { y: 24, duration: 0.57 }, 0.04)
    .from(
      '.bigYear>span',
      {
        yPercent: 32,
        scale: 0.83,
        rotation: 8,
        duration: 0.68,
        stagger: 0.067,
        ease: 'back.out(1.45)',
      },
      0.1,
    )
    .from(
      '.cover .edge img',
      {
        scale: 0.8,
        rotation: -9,
        yPercent: 11,
        duration: 1.05,
        ease: 'back.out(1.27)',
      },
      0.04,
    )
    .from('.cover .intro, #start', { y: 26, duration: 0.51, stagger: 0.072 }, 0.36);
  const rider = $('.cover .edge img');
  const mx = gsap.quickTo(rider, 'x', { duration: 1.2, ease: 'power3.out' }),
    my = gsap.quickTo(rider, 'y', { duration: 1.2, ease: 'power3.out' });
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || quiet || small || at > 0.5 || opened() || !intro.progress())
        return;
      mx((e.clientX / w - 0.5) * 22);
      my((e.clientY / h - 0.5) * 16);
    },
    { passive: true },
  );
}
let last = 0;
gsap.ticker.add((secs, ms) => {
  if (document.hidden || opened() || newSize !== null) return;
  clock = secs;
  if (at !== target) {
    const caughtUp = performance.now() - changedAt > 285 || Math.abs(target - at) > 1.35;
    let p =
      quiet || trip || caughtUp
        ? target
        : at + (target - at) * (1 - Math.exp(-Math.min(ms, 145) / 56));
    if (Math.abs(target - p) < 0.00055) p = target;
    paint(p);
    last = secs;
  } else if (!quiet && secs - last > 1 / 35) {
    paint(at);
    last = secs;
  }
});
let rAF = 0;
function resize() {
  if (newSize === null) newSize = paperTrack.remember(at);
  cancelAnimationFrame(rAF);
  rAF = requestAnimationFrame(() => {
    const keep = newSize;
    halt();
    dimensions();
    ScrollTrigger.refresh();
    go(paperTrack.restore(keep), true);
    newSize = null;
  });
}
document.fonts.ready.then(resize);
window.addEventListener('resize', resize, { passive: true, capture: true });
reduced.addEventListener('change', resize);
window.addEventListener(
  'wheel',
  (e) => {
    if (!e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX)) halt();
  },
  { passive: true },
);
window.addEventListener('touchstart', halt, { passive: true });
window.addEventListener('pointerdown', halt, { passive: true });
window.addEventListener('keydown', (e) => {
  if (opened() || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input,textarea,select'))
    return;
  const k = e.key;
  if (k === 'ArrowDown' || k === 'PageDown' || (k === ' ' && !e.target.closest('button,a')))
    turn(1);
  else if (k === 'ArrowUp' || k === 'PageUp') turn(-1);
  else if (k === 'Home' || k === 'End') seek(k === 'Home' ? 0 : n - 1);
  else return;
  e.preventDefault();
});
$('#start').onclick = () => seek(1);
$('#letter').onclick = () => go(paperTrack.start, false, true);
$('#hint').onclick = () => (posterReady(at) ? seek(0) : turn(1));
$('#restart').onclick = () => seek(0);
// Short, local feedback for the controls. Never start another scroll tween.
function respond(event) {
  if (quiet || opened()) return;
  const target = event.target.closest('button,select');
  if (!target) return;
  const pulse = (selector, frames, duration = 360) => {
    const el = $(selector);
    if (!el) return;
    el.getAnimations()
      .filter((a) => a.id === 'selection')
      .forEach((a) => a.cancel());
    el.animate(frames, { id: 'selection', duration, easing: 'cubic-bezier(.18,.72,.22,1)' });
  };
  if (target.matches('#calBack,#calNext')) {
    const sign = target.id === 'calBack' ? -1 : 1;
    pulse('.dates', [
      { transform: 'perspective(420px) rotateX(' + sign * 54 + 'deg)' },
      { transform: 'perspective(420px) rotateX(0deg)' },
    ]);
  } else if (target.matches('.months button')) {
    pulse('.quoteBox', [{ clipPath: 'inset(0 95% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }]);
  } else if (target.matches('#tracks button')) {
    pulse(
      '.sleeve',
      [
        { translate: '0 0' },
        { translate: '-6% 0', rotate: '-2deg' },
        { translate: '0 0', rotate: '0deg' },
      ],
      460,
    );
  } else if (target.matches('#bandList,#prevBand,#nextBand')) {
    const direction = target.id === 'prevBand' ? -1 : 1;
    pulse(
      '.radioTuner i:last-child',
      [{ rotate: -160 * direction + 'deg' }, { rotate: '0deg' }],
      425,
    );
  } else if (target.matches('#lengthRows button')) {
    pulse('#lengthRead', [{ translate: '0 -30%' }, { translate: '0 0' }], 220);
  } else if (target.matches('#usageBars button,#usageSource')) {
    pulse('.tokenFace i:last-child', [{ scale: 1 }, { scale: 1.65 }, { scale: 1 }], 410);
  }
}
$('#book').addEventListener('click', (e) => {
  if (e.target.closest('button')) respond(e);
});
$('#book').addEventListener('change', respond);
window.replay = {
  seek,
  get gallery() {
    return gallery.view;
  },
  get reading() {
    return !$('#mail').inert;
  },
  get progress() {
    return shown;
  },
};
