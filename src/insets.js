// A side page shares the chapter's paper, header and footer. Its own scrolling
// never contributes to the report's scroll distance or the letter's progress.
let insetState = null;
const opened = () => insetState !== null;

// Keep the reverse mounted, even when the tuner moves. The physical print
// determines the box on both sides. Other chapters have no visible front.
function layoutPaper() {
  const sheet = $('#highlights');
  if (sheet.hidden || insetState?.turn) return;
  const card = $('#printCard');
  const root = $('#insets').getBoundingClientRect();
  const css = getComputedStyle(card);
  const front = card.getBoundingClientRect();
  const printed = posterReady(at) && front.width;
  const portrait = matchMedia(
    '(max-aspect-ratio: 1/1), (max-width: 740px) and (min-height: 541px)',
  ).matches;
  const width = printed
    ? parseFloat(css.width)
    : Math.min(root.width * (portrait ? 0.76 : 0.32), root.height * (portrait ? 0.36 : 0.57));
  const height = printed ? parseFloat(css.height) : width * 1.5;
  // Saved reports open directly on the reverse. The hidden front may still
  // be sliding in from another chapter, without resizing the observed card.
  const left = printed && !cloudReport.portal
    ? front.left - root.left + (front.width - width) / 2
    : (root.width - width) / 2;
  const top = printed
    ? front.top - root.top + (front.height - height) / 2
    : (root.height - height) * (portrait ? 0.4 : 0.5);
  for (const [name, value] of Object.entries({ left, top, width, height }))
    sheet.style.setProperty('--paper-' + name, value + 'px');
}
new ResizeObserver(layoutPaper).observe($('#insets'));
new ResizeObserver(layoutPaper).observe($('#printCard'));

function turnPrint(closing = false, contact) {
  const state = insetState;
  if (state.turn) {
    if (closing && !state.turn.closing) {
      state.turn.closing = true;
      for (const animation of state.turn.animations) animation.reverse();
    }
    return;
  }
  const player = $('#player');
  const card = $('#printCard');
  const back = $('#paperBack');
  // Hand off the current hover pose (even mid-transition) to the paper.
  // The last 18% of the forward timeline is the lead-in on return.
  const hover = closing && getComputedStyle($('#bDeck')).transform;
  if (closing) paperHint.releaseBack();
  for (const a of card.getAnimations()) if (a.id === 'move-print') a.cancel();
  layoutPaper();
  const root = $('#insets').getBoundingClientRect();
  const { left, top, width, height } = back.getBoundingClientRect();
  const tilt = parseFloat(getComputedStyle(card).rotate) || 0;
  const px = (n) => n + 'px';
  const story = $('.end .story');
  const storyBox = story.getBoundingClientRect();
  const center = (rect) => px(left + width / 2 - rect.left) + ' ' + px(top + height / 2 - rect.top);
  const turn = (state.turn = { animations: [], closing });

  // All layers use one timeline. No transparency swap at the edge: the same
  // projection is applied to both faces and to the thickness of the stock.
  function animate(node, keyframes) {
    const animation = node.animate(keyframes, {
      id: 'paper-' + (node.id || node.className),
      duration: 1080,
      fill: 'both',
      direction: closing ? 'reverse' : 'normal',
    });
    turn.animations.push(animation);
  }
  function move(node, from, to, start = 0.52, stop = 0.95) {
    animate(node, [
      { ...from, offset: 0 },
      { ...from, offset: start, easing: 'cubic-bezier(.39,0,.22,1)' },
      { ...to, offset: stop },
      { ...to, offset: 1 },
    ]);
  }
  const frames = { front: [], back: [], edge: [] };
  const depth = Math.max(960, width * 3);
  for (let i = 0; i <= 40; i++) {
    const time = i / 40;
    const t = time * time * (3 - 2 * time);
    const lift = Math.sin(Math.PI * t);
    const y = -Math.min(20, height * 0.04) * lift;
    const roll = tilt * (1 - t) - 3 * lift;
    const release = Math.max(0, 1 - time * 5) ** 2;
    const pose = (angle) =>
      `translateY(${y}px) perspective(${depth}px) translateZ(${lift * depth * 0.07 + (contact?.z || 0) * release}px) rotateZ(${roll}deg) rotateX(${(contact?.y || 0) * release}deg) rotateY(${angle + (contact?.x || 0) * release}deg)`;
    const angle = -180 * t;
    const offset = time * 0.82;
    const light = lift > 0.001 ? `brightness(${1 - 0.2 * lift ** 3})` : 'none';
    frames.front.push({
      offset,
      '--paper-fold': String(((contact?.fold ?? -1.25) + 1.25) * release - 1.25),
      filter: light,
      visibility: t < 0.5 ? 'visible' : 'hidden',
      rotate: '0deg',
      transform: pose(angle),
    });
    frames.back.push({
      offset,
      filter: light,
      visibility: t > 0.5 ? 'visible' : 'hidden',
      transform: pose(angle + 180),
    });
    frames.edge.push({
      offset,
      visibility: i > 0 && i < 40 ? 'visible' : 'hidden',
      transform: pose(angle) + ` translateX(${width / 2}px) rotateY(90deg)`,
    });
  }
  for (const track of Object.values(frames)) track.push({ ...track.at(-1), offset: 1 });
  if (hover && hover !== 'none') frames.back.at(-1).transform = hover;
  const edge = document.createElement('i');
  edge.className = 'paperEdge';
  edge.setAttribute('aria-hidden', 'true');
  Object.assign(edge.style, {
    left: px(left - root.left + width / 2 - 1),
    top: px(top - root.top),
    height: px(height),
    width: '2px',
  });
  // Lift just the paper above the scrollport. The reverse never changes
  // parents, content, size or colour when the rotation finishes.
  back.style.setProperty('--lift-left', px(left));
  back.style.setProperty('--lift-top', px(top));
  player.classList.add('turningPrint');
  $('#insets').append(edge);
  animate(card, frames.front);
  animate(back, frames.back);
  animate(edge, frames.edge);

  for (const el of [story, $('#sky'), $('#coast')]) {
    const origin = center(el === story ? storyBox : player.getBoundingClientRect());
    move(
      el,
      { transformOrigin: origin, scale: '1' },
      { transformOrigin: origin, scale: '0' },
      0.01,
      el === story ? 0.31 : 0.4,
    );
  }
  const list = $('#bQueue');
  const dock = $('#bDock').getBoundingClientRect();
  const rows = list.getBoundingClientRect();
  const stacked = rows.left < dock.right - 1;
  // Move the visible start of the list beyond the viewport. Sliding a tall
  // list upwards under a stationary clip would expose the later stations.
  const clipTop = stacked ? Math.max(0, dock.bottom - rows.top) : 0;
  const travel = stacked ? root.bottom - dock.bottom + 8 : root.right - rows.left + 8;
  const clipPath = `inset(${clipTop}px -6px -6px -6px)`;
  move(
    list,
    {
      transform: stacked ? `translateY(${travel}px)` : `translateX(${travel}px)`,
      clipPath,
    },
    { transform: 'translate(0,0)', clipPath },
    0.68,
    1,
  );
  for (const node of [...$$('#highlights .insetHead > :not([hidden])'), $('.bTuning')])
    move(
      node,
      {
        transform: stacked ? 'translateY(32px)' : 'translateX(36px)',
        clipPath: stacked ? 'inset(-8px -8px 100% -8px)' : 'inset(-8px 100% -8px -8px)',
      },
      { transform: 'translate(0,0)', clipPath: 'inset(-8px -8px -8px -8px)' },
      0.71,
      0.98,
    );
  function finish() {
    if (state.turn !== turn) return;
    turn.clear();
    if (turn.closing) closeInset();
    else {
      $('#flipTape').disabled = false;
      layoutPaper();
    }
  }
  turn.clear = () => {
    state.turn = null;
    for (const animation of turn.animations) animation.cancel();
    edge.remove();
    back.style.removeProperty('--lift-left');
    back.style.removeProperty('--lift-top');
    player.classList.remove('turningPrint');
    window.removeEventListener('resize', finish);
    reduced.removeEventListener('change', finish);
  };
  turn.animations[0].onfinish = finish;
  window.addEventListener('resize', finish);
  reduced.addEventListener('change', finish);
}

// One opaque sheet travels over the live chapter. Reversing the same
// animation also handles a second tap before the menu has finished opening.
function slideInset(closing) {
  const state = insetState;
  const player = $('#player');
  if (state.slide) {
    if (state.slide.closing !== closing) {
      if (!closing) state.onClosed = null;
      state.slide.closing = closing;
      state.slide.animation.reverse();
    }
    return;
  }
  player.classList.add('slidingInset');
  const animation = $('#insets').animate([{ translate: '110vw 0' }, { translate: '0 0' }], {
    id: 'inset-sheet',
    duration: 420,
    easing: 'cubic-bezier(.28,0,.18,1)',
    direction: closing ? 'reverse' : 'normal',
    fill: 'both',
  });
  const slide = (state.slide = { animation, closing });
  const clear = () => {
    animation.cancel();
    state.slide = null;
    player.classList.remove('slidingInset');
    reduced.removeEventListener('change', finish);
  };
  const finish = () => {
    if (state.slide !== slide) return;
    clear();
    if (slide.closing) closeInset();
  };
  slide.clear = clear;
  animation.onfinish = finish;
  reduced.addEventListener('change', finish);
}

// Keep the current page behind the incoming one when changing panels.
// Both share the same grid cell and travel the same distance. A quick
// return starts at the two live positions, not at either endpoint.
function changePanel(next) {
  const state = insetState;
  const previous = state.sheet;
  const returning = state.swap?.previous === next;
  const direction = returning
    ? -state.swap.direction
    : (previous.id === 'crew' && next.id === 'highlights') ||
        (previous.id === 'world' && next.id === 'crew')
      ? -1
      : 1;
  const from = getComputedStyle(previous).translate;
  const start = returning ? getComputedStyle(next).translate : direction * 100 + 'vw';
  state.swap?.clear();
  state.turn?.clear();
  if (state.slide?.closing) slideInset(false);
  if (reduced.matches) {
    previous.hidden = true;
    return;
  }
  previous.inert = true;
  next.hidden = false;
  const travel = (node, a, b) =>
    node.animate([{ translate: a }, { translate: b }], {
      id: 'inset-change',
      duration: 380,
      easing: 'cubic-bezier(.36,0,.18,1)',
      fill: 'both',
    });
  const out = travel(previous, from, -direction * 100 + 'vw');
  const incoming = travel(next, start, '0px');
  const swap = (state.swap = {
    previous,
    direction,
    clear() {
      state.swap = null;
      previous.hidden = true;
      previous.inert = false;
      out.cancel();
      incoming.cancel();
      reduced.removeEventListener('change', finish);
    },
  });
  function finish() {
    if (state.swap !== swap) return;
    swap.clear();
    if (swap.close) closeInset(true);
  }
  incoming.onfinish = finish;
  reduced.addEventListener('change', finish);
}

// The final sheet can be turned immediately. Only the invitation waits for
// a pause or another deliberate gesture at the end of the scroll range.
const paperHint = (() => {
  const card = $('#printCard');
  const stage = card.parentElement;
  const flip = $('#flipTape');
  const shortcut = $('#sideB');
  const rest = { x: 0, y: 0, z: 0, fold: -1.25 };
  const press = { ...rest };
  let holding = false,
    tracking = false;
  let timer, finger;
  let lastWheel = -Infinity;
  function clear() {
    clearTimeout(timer);
    timer = finger = null;
    card.classList.remove('curl');
  }
  let hinted = false;
  function breeze() {
    clear();
    hinted = true;
    card.classList.add('curl');
  }
  function queue() {
    if (
      !timer &&
      !holding &&
      shortcut.hidden &&
      !opened() &&
      !document.hidden &&
      !reduced.matches &&
      card.classList.contains('landed') &&
      !card.classList.contains('curl')
    )
      timer = setTimeout(breeze, hinted ? 3200 : 2000);
  }
  function reset() {
    gsap.killTweensOf(press);
    tracking = holding = false;
    Object.assign(press, rest);
    card.classList.remove('pressed', 'peeling');
    for (const name of ['--pressure', '--cast', '--peel']) card.style.removeProperty(name);
  }
  function pressureAt(u, v) {
    return { x: 5 * (2 * u - 1), y: -4 * (2 * v - 1), z: -4 };
  }
  function lean(face, { x, y, z }) {
    face.style.setProperty(
      '--pressure',
      `perspective(${Math.max(960, face.offsetWidth * 3)}px) translateZ(${z}px) rotateX(${y}deg) rotateY(${x}deg)`,
    );
    face.style.setProperty('--cast', `${-x * 2}px ${16 + y * 2}px`);
  }
  function paintPressure() {
    lean(card, press);
    const { fold } = press;
    card.style.setProperty('--peel', fold);
    card.classList.toggle('peeling', fold > -1.249);
  }
  function release() {
    if (!tracking) return;
    tracking = holding = false;
    gsap.to(press, {
      ...rest,
      duration: 0.35,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: paintPressure,
      onComplete: reset,
    });
    queue();
  }
  // Measure against the stationary stage. The lifted edge can move out
  // from under the pointer without cancelling its own hover.
  function onPaper(e) {
    const rect = stage.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2,
      dy = e.clientY - rect.top - rect.height / 2;
    const tilt = ((parseFloat(getComputedStyle(card).rotate) || 0) * Math.PI) / 180;
    const u = 0.5 + (dx * Math.cos(tilt) + dy * Math.sin(tilt)) / card.offsetWidth;
    const v = 0.5 + (dy * Math.cos(tilt) - dx * Math.sin(tilt)) / card.offsetHeight;
    return u >= 0 && v >= 0 && u <= 1 && v <= 1 && { u, v };
  }
  stage.addEventListener('pointermove', (e) => {
    if (
      e.pointerType === 'touch' ||
      !card.classList.contains('landed') ||
      opened() ||
      reduced.matches
    )
      return;
    const point = onPaper(e);
    if (!point) return release();
    tracking = true;
    const { u, v } = point;
    const distance = Math.hypot(1 - u, (1 - v) * 1.5);
    holding = distance < 0.3;
    if (holding) {
      clearTimeout(timer);
      timer = finger = null;
    } else queue();
    card.classList.add('pressed');
    gsap.to(press, {
      ...pressureAt(u, v),
      fold: holding ? 0.7 + 0.35 * clamp((0.3 - distance) / 0.18) : -1.25,
      duration: 0.24,
      ease: 'power2.out',
      overwrite: true,
      onUpdate: paintPressure,
    });
  });
  stage.addEventListener('pointerleave', release);
  stage.addEventListener('click', (e) => {
    if (e.target === stage && !dragged && card.classList.contains('landed') && onPaper(e))
      card.click();
  });
  window.addEventListener('blur', release);
  // The turn owns the outer sheet. Tilt only the printed face, keeping the
  // pointer reference and the scrolling station list stationary.
  const back = $('#paperBack');
  const deck = $('#bDeck');
  function releaseBack() {
    deck.style.removeProperty('--pressure');
    deck.style.removeProperty('--cast');
  }
  back.addEventListener('pointermove', (event) => {
    if (
      event.pointerType === 'touch' ||
      reduced.matches ||
      insetState?.sheet.id !== 'highlights' ||
      insetState.turn ||
      insetState.slide ||
      insetState.swap
    )
      return;
    const rect = back.getBoundingClientRect();
    const u = clamp((event.clientX - rect.left) / rect.width);
    const v = clamp((event.clientY - rect.top) / rect.height);
    lean(deck, pressureAt(u, v));
  });
  back.addEventListener('pointerleave', releaseBack);
  back.addEventListener('pointercancel', releaseBack);
  window.addEventListener('blur', releaseBack);
  function enter() {
    unlockAction(shortcut);
    return {
      ...press,
      fold: Math.max(
        press.fold,
        parseFloat(getComputedStyle(card).getPropertyValue('--paper-fold')) || 0,
      ),
    };
  }
  function update(ready) {
    if (insetState?.sheet.id !== 'highlights' || document.hidden || reduced.matches) releaseBack();
    if (!ready && !card.classList.contains('landed')) return;
    card.classList.toggle('landed', ready);
    card.tabIndex = ready ? 0 : -1;
    card.classList.toggle('stillFold', ready && reduced.matches && shortcut.hidden);
    if (ready && !shortcut.hidden && (!opened() || reduced.matches)) flip.disabled = false;
    if (!ready || opened()) hinted = false;
    if (!ready || opened() || document.hidden || reduced.matches) {
      clear();
      if (card.classList.contains('pressed')) reset();
    } else queue();
  }
  card.addEventListener('animationend', (e) => {
    if (e.animationName === 'paperCurl') {
      clear();
      queue();
    }
  });
  card.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) card.click();
  });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () =>
    update(posterReady(at)),
  );
  document.addEventListener('visibilitychange', () => update(posterReady(at)));
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      // A trackpad can coast past the last pixel for many wheel events.
      if (timer && e.deltaY > 0 && e.timeStamp - lastWheel > 150) breeze();
      lastWheel = e.timeStamp;
    },
    { passive: true },
  );
  window.addEventListener(
    'touchstart',
    (e) => {
      finger = timer && e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  window.addEventListener(
    'touchmove',
    (e) => {
      const point = e.touches[0];
      if (!finger || !point || finger.identifier !== point.identifier) return;
      if (finger.clientY - point.clientY > Math.max(32, Math.abs(finger.clientX - point.clientX)))
        breeze();
    },
    { passive: true },
  );
  return { update, enter, releaseBack };
})();

// Keep the modal in the top layer until both the card and its shade have
// returned to the trigger. An early dismissal reverses the current frame.
{
  const trigger = $('#bLocal');
  const dialog = $('#bLogin');
  const card = $('.bLoginCard');
  // A file has no session. Only navigate on a direct click, with no payload
  // or local file path in the URL. The site has its own picker and consent step.
  if (window === window.top && location.protocol === 'file:') {
    // Focus the upload entry when the dialog opens, before the inline site link.
    $('#bReports').autofocus = true;
    const { t } = globalThis.YRLocale;
    const home = document.createElement('a');
    home.href = 'https://ordinaryroad.fun/';
    home.target = '_blank';
    home.rel = 'noopener noreferrer';
    home.className = 'reportSite';
    home.textContent = 'OrdinaryRoad.fun';
    $('#bLoginNote').replaceChildren(
      t('这份年报可以随时离线回看。登录 ', 'Read this report offline anytime. Sign in to ',
        '這份年報可以隨時離線回顧。登入 ', 'このレポートはいつでもオフラインで読めます。', '언제든 오프라인에서 다시 볼 수 있어요. '),
      home,
      t(' 后，在「我的年报」选中这份 HTML，勾选想保存的统计。你可以合并不同工具的记录，也可以选择匹配好友或用 Fun 昵称上榜。',
        ', choose this HTML file in My reports and select the stats to save. You can combine reports, match with friends or join the leaderboard with your Fun nickname.',
        ' 後，在「我的年報」選取這份 HTML，勾選要儲存的統計。你可以合併不同工具的紀錄，也可以選擇配對好友或用 Fun 暱稱上榜。',
        ' にログインし、「マイレポート」でこの HTML を選んで、保存する統計にチェックを入れます。ツール別の記録をまとめたり、友達と比べたり、Fun のニックネームでランキングに参加したりできます。',
        '에 로그인한 뒤 ‘내 연말 결산’에서 이 HTML 파일을 선택하고 저장할 통계를 골라 주세요. 여러 도구의 기록을 합치거나 친구와 비교하고 Fun 닉네임으로 순위에 참여할 수 있어요.'),
    );
    const signature = home.cloneNode(true);
    signature.append(' ↗');
    $('#notes > div:last-child').append(signature);
    for (const link of [$('#bReports'), $('#crewReports'), $('#worldReports')]) {
      link.href = 'https://ordinaryroad.fun/year-in-review/reports#upload-report';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = t('我的年报', 'My reports', '我的年報', 'マイレポート', '내 연말 결산') + ' ↗';
      link.hidden = false;
    }
  }
  // Embedded previews cannot navigate out of their sandbox.
  if (window !== window.top) {
    for (const link of card.querySelectorAll('a')) link.hidden = true;
  }
  let motion = [];
  let closing = false;
  function clear() {
    for (const animation of motion) {
      animation.onfinish = null;
      animation.cancel();
    }
    motion = [];
    window.removeEventListener('resize', settle);
    reduced.removeEventListener('change', settle);
  }
  function settle() {
    clear();
    if (closing) dialog.close();
  }
  function dismiss() {
    if (closing || !dialog.open) return;
    closing = true;
    if (reduced.matches) return settle();
    // Resize invalidates the old origin. Rebuild at the centered endpoint.
    if (!motion.length) {
      animateLogin();
      for (const animation of motion) animation.finish();
    } else if (!motion[0].currentTime) {
      // reverse() at zero would jump to the fully open frame.
      return settle();
    }
    for (const animation of motion) animation.reverse();
    motion[0].onfinish = settle;
  }
  function animateLogin() {
    const from = trigger.getBoundingClientRect();
    const to = card.getBoundingClientRect();
    const x = from.left - to.left + (from.width - to.width) / 2;
    const y = from.top - to.top + (from.height - to.height) / 2;
    const origin = `translate(${x}px, ${y}px) scale(${from.width / to.width})`;
    const duration = 440;
    motion = [
      card.animate(
        [
          { transform: origin, opacity: 0.3 },
          { transform: 'none', opacity: 1 },
        ],
        { duration, easing: 'cubic-bezier(.36,0,.18,1)', fill: 'both' },
      ),
      dialog.animate([{ opacity: 0 }, { opacity: 1, offset: 0.78 }, { opacity: 1 }], {
        duration,
        fill: 'both',
      }),
    ];
    window.addEventListener('resize', settle);
    reduced.addEventListener('change', settle);
  }
  trigger.onclick = () => {
    if (dialog.open) return;
    closing = false;
    dialog.showModal();
    if (!reduced.matches) animateLogin();
  };
  dialog.oncancel = (event) => {
    event.preventDefault();
    dismiss();
  };
  dialog.onclick = (event) => {
    if (event.target === dialog || event.target.closest('button')) dismiss();
  };
}

function openInset(id, button) {
  const contact = id === 'highlights' && posterReady(at) && !opened() ? paperHint.enter() : null;
  if (['highlights', 'crew', 'world'].includes(id) && $('#sideB').hidden) return;
  const sheet = document.getElementById(id);
  const player = $('#player');
  if (!sheet || sheet.parentElement !== $('#insets')) return;
  if (sheet === insetState?.sheet)
    return insetState.slide?.closing ? slideInset(false) : closeInset(true);
  const switching = opened();
  const returningToRadio = id === 'highlights' && insetState?.sheet.id === 'crew';
  const returningToCrew = id === 'crew' && insetState?.sheet.id === 'world';
  if (id === 'world') {
    insetState.crewTop = $('#crewBody').scrollTop;
    insetState.crewLink = document.activeElement;
  }
  if (id === 'crew' && !returningToCrew) {
    const list = $('#cuts');
    insetState.radio = {
      top: list.scrollTop,
      width: list.clientWidth,
      height: list.clientHeight,
      station: $('#bFrequencies [aria-pressed="true"]'),
    };
  }
  const fromPrint = !cloudReport.portal && !switching && id === 'highlights' && posterReady(at);
  halt();
  if (insetState) {
    changePanel(sheet);
    insetState.button?.setAttribute('aria-expanded', 'false');
  } else {
    const scenes = $$('#book, #mail, #gallery').map((node) => [node, node.inert]);
    insetState = { scenes, y: window.scrollY, height: document.documentElement.scrollHeight };
    // A transition may be paused midway through two colours. Use a complete
    // chapter palette so text never crosses a partially painted circular wipe.
    const chapter = typeof page === 'number' ? page : 0;
    const headerInk = getComputedStyle($('header')).color;
    const paper = typeof skies !== 'undefined' && skies[chapter];
    const ink = typeof inks !== 'undefined' && inks[chapter];
    player.style.setProperty('--inset-ink', ink || headerInk);
    player.style.setProperty('--inset-paper', paper || getComputedStyle(player).backgroundColor);
    document.documentElement.classList.add('readingInset');
    player.classList.toggle('paperSide', fromPrint);
    player.classList.add('insetActive');
    for (const [node] of scenes) node.inert = true;
  }
  insetState.sheet = sheet;
  paperHint.update(posterReady(at));
  insetState.button = button;
  if (id !== 'crew' && id !== 'world') button?.setAttribute('aria-controls', id);
  button?.setAttribute('aria-expanded', 'true');
  sheet.hidden = false;
  if (id === 'highlights') layoutPaper();
  const body = sheet.lastElementChild;
  if (returningToRadio) {
    // Keep the exact reading position unless the page reflowed while away.
    const radio = insetState.radio;
    if (radio.station && (body.clientWidth !== radio.width || body.clientHeight !== radio.height))
      radio.station.click();
    else body.scrollTop = radio.top;
  } else body.scrollTop = returningToCrew ? insetState.crewTop : 0;
  if (id === 'toc') {
    body.style.setProperty('--inset-rows', Math.ceil(body.childElementCount / 2));
    const item = body.querySelector('[aria-current="true"]');
    if (item) {
      const top = item.getBoundingClientRect().top - body.getBoundingClientRect().top;
      if (top + item.offsetHeight > body.clientHeight)
        body.scrollTop = top - (body.clientHeight - item.offsetHeight) / 2;
    }
  } else {
    body.tabIndex = 0;
    body.setAttribute('role', 'region');
    body.setAttribute('aria-label', sheet.getAttribute('aria-label'));
  }
  const focus = returningToRadio
    ? $('#openCrew')
    : returningToCrew && insetState.crewLink?.closest('#crew')
      ? insetState.crewLink
      : sheet.querySelector('.returnScene');
  focus.focus({ preventScroll: true });
  if (fromPrint && !reduced.matches) turnPrint(false, contact);
  else if (!switching && !reduced.matches && id !== 'pressroom') slideInset(false);
}

function closeInset(turnBack = false, onClosed) {
  if (!insetState) return;
  if (cloudReport.portal && turnBack && insetState.sheet.id === 'highlights')
    return location.replace('/year-in-review/reports');
  if (onClosed) insetState.onClosed = onClosed;
  // Friends is a child of the radio. Back only unwinds one level,
  // including when reversing a still-moving pair of panels.
  if (turnBack && !insetState.onClosed && insetState.sheet.id === 'world')
    return openInset('crew', insetState.button);
  if (turnBack && !insetState.onClosed && insetState.sheet.id === 'crew')
    return openInset('highlights', insetState.button);
  if (turnBack && insetState.swap) {
    insetState.swap.close = true;
    return;
  }
  if (
    turnBack &&
    insetState.sheet.id === 'highlights' &&
    $('#player').classList.contains('paperSide') &&
    !reduced.matches &&
    posterReady(at)
  )
    return turnPrint(true);
  paperHint.releaseBack();
  if (turnBack && !reduced.matches && insetState.sheet.id !== 'pressroom') return slideInset(true);
  insetState.slide?.clear();
  insetState.turn?.clear();
  insetState.swap?.clear();
  const { sheet, button, scenes, y, height, destination, onClosed: after } = insetState;
  const proof = turnBack && sheet.id === 'pressroom' && printPose($('#zoomProof'));
  insetState = null;
  sheet.hidden = true;
  button?.setAttribute('aria-expanded', 'false');
  for (const [node, previous] of scenes) node.inert = previous;
  const player = $('#player');
  player.classList.remove('insetActive', 'paperSide');
  player.style.removeProperty('--inset-ink');
  player.style.removeProperty('--inset-paper');
  document.documentElement.classList.remove('readingInset');
  // When rotating the screen, the scroll engine has already recomputed the
  // position for the new height. Preserve its result instead of an old pixel.
  if (destination !== undefined) seek(destination, true);
  else if (height === document.documentElement.scrollHeight && y !== window.scrollY)
    window.scrollTo(0, y);
  paperHint.update(posterReady(at));
  button?.focus({ preventScroll: true });
  if (proof) movePrint(proof, $('#printCard'));
  after?.();
}

for (const [selector, id] of [
  ['#sideB', 'highlights'],
  ['#flipTape', 'highlights'],
  ['#menu', 'toc'],
  ['#info', 'notes'],
]) {
  const button = $(selector);
  button.setAttribute('aria-controls', id);
  button.setAttribute('aria-expanded', 'false');
  button.onclick = () => openInset(id, button);
}
$('#printCard').onclick = () => {
  if (posterReady(at)) openInset('highlights', $('#flipTape'));
};
$('#insets').addEventListener('click', (event) => {
  if (event.target.closest('.returnScene')) closeInset(true);
});
$('footer').addEventListener(
  'click',
  (event) => {
    if (event.target.closest('#progress button, #hint')) closeInset();
  },
  true,
);
window.addEventListener('keydown', (event) => {
  if (!opened() || event.ctrlKey || event.altKey || event.metaKey || $('dialog[open]')) return;
  const body =
    insetState.sheet.id === 'pressroom' ? $('#pressFields') : insetState.sheet.lastElementChild;
  if (event.key === 'Escape') {
    event.preventDefault();
    if (!event.repeat) closeInset(true);
    return;
  }
  if (event.target.closest('input,textarea,select')) return;
  const step = body.clientHeight * 0.85;
  const offsets = {
    ArrowUp: -48,
    ArrowDown: 48,
    PageUp: -step,
    PageDown: step,
    Home: -body.scrollHeight,
    End: body.scrollHeight,
  };
  if (Object.hasOwn(offsets, event.key)) {
    event.preventDefault();
    body.scrollTop += offsets[event.key];
  }
});
