function letterText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// Measure after layout. One pixel of scroll moves the unfolded paper by one pixel.
function createMailTrack() {
  const mail = $('#mail'),
    paper = $('#post'),
    intro = $('.night'),
    button = $('#letter');
  const back = $('.envelopeBack'),
    front = $('.envelopeFront'),
    flap = $('.flap'),
    seal = $('.seal');
  const hint = $('#hint span'),
    fold = n - 2 + gallery.span;
  const progress = (x, from, to) => clamp((x - from) / (to - from));
  // Give the shutter and rollers 50% more travel. Keep the letter at 1:1
  // and use the same inverse for scrubbing back and restoring on resize.
  const cameraStart = fold + instantCamera.from;
  const shot = (instantCamera.to - instantCamera.from) * instantCamera.clear;
  const extra = () => (quiet ? 0 : shot / 2);
  function unstretch(raw) {
    return raw - extra() * clamp((raw - gap - cameraStart) / (shot + extra()));
  }
  function ease(x, a, b) {
    const t = progress(x, a, b);
    return t * t * (3 - 2 * t);
  }
  let run = 0,
    start = 0,
    end = 0,
    unit = 0,
    gap = 0,
    top = 0,
    distance = 0,
    sheetHeight = 0,
    foldHeight = 0,
    frameHeight = 0;
  let shown = false,
    readable = false,
    lastPos = -1;
  function measure() {
    frameHeight = mail.clientHeight;
    sheetHeight = paper.offsetHeight;
    foldHeight = back.offsetHeight;
    top = Math.max(18, frameHeight * 0.039, (frameHeight - sheetHeight) * 0.5);
    distance = Math.max(0, sheetHeight + 2 * top - frameHeight);
    unit = h * 0.965;
    run = quiet ? 0.32 : 1;
    start = fold + run;
    end = start + distance / unit;
    gap = end - fold + 0.31;
    $('#distance').style.height =
      Math.round(window.innerHeight + gallery.travel(physical(n - 1)) * unit) + 'px';
    lastPos = -1;
  }
  function position(raw) {
    return gallery.position(raw <= fold ? raw : Math.max(fold, unstretch(raw) - gap));
  }
  function physical(i) {
    const lane = gallery.physical(i);
    return lane > fold ? lane + gap + extra() * clamp((lane - cameraStart) / shot) : lane;
  }
  function remember(raw) {
    if (raw < fold) return { lane: raw };
    if (raw > fold + gap) return { idx: position(raw) };
    if (raw <= start) return { part: 'opening', ratio: (raw - fold) / run };
    if (raw >= end) return { part: 'closing', ratio: raw - end };
    return { part: 'reading', ratio: (raw - start) / (end - start) };
  }
  function restore(v) {
    if (v.lane !== undefined) return v.lane;
    if (v.part === 'opening') return fold + run * v.ratio;
    if (v.part === 'reading') return start + (end - start) * v.ratio;
    if (v.part === 'closing') return end + v.ratio;
    return physical(v.idx);
  }
  function paintLetter(raw, force = false) {
    if (!force && raw === lastPos) return;
    lastPos = raw;
    raw = unstretch(raw);
    const within = raw > fold && raw < fold + gap + 0.49;
    const active = within && raw > fold + run * 0.72 && raw < end + 0.46;
    if (force || active !== readable) {
      readable = active;
      mail.inert = !active;
      mail.setAttribute('aria-hidden', String(!active));
      button.setAttribute('aria-expanded', String(active));
      intro.inert = active || page !== n - 2;
    }
    if (!within) {
      if (shown) {
        mail.style.visibility = 'hidden';
        intro.style.removeProperty('scale');
        if (page === n - 2)
          hint.textContent = small
            ? letterText('向上滑动', 'Swipe up')
            : letterText('滚动继续', 'Scroll down');
        shown = false;
      }
      return;
    }
    shown = true;
    const k = clamp((raw - fold) / run),
      exit = ease(raw, end + 0.23, end + 0.74);
    const done = raw >= end - 0.02;
    const text = done
      ? letterText('领取海报', 'Get poster')
      : k < 0.76
        ? letterText('拆开回信', 'Open letter')
        : letterText('继续读信', 'Read on');
    if (hint.textContent !== text) hint.textContent = text;
    intro.style.scale = quiet ? Number(k <= 0.72) : 1 - ease(k, 0.04, 0.35);
    mail.style.visibility = quiet && !active ? 'hidden' : 'visible';
    const off = distance === 0 ? 0 : distance * progress(raw, start, end);
    const open = ease(k, 0.34, 0.71),
      lift = ease(k, 0.49, 0.99),
      arrive = ease(k, 0.06, 0.4);
    // The raised flap is taller than the pocket. Carry both below the
    // reading window before the letter comes to rest.
    const shift =
      frameHeight * (1 - arrive) * 0.97 +
      lift * (frameHeight * 0.54 + foldHeight * 0.58) +
      ease(k, 0.8, 1) * foldHeight * 0.7;
    const tilt = (1 - arrive) * (small ? 14 : -14) - lift * 6;
    const env =
      'translate3d(0,calc(-50% + ' +
      shift +
      'px),0) rotate(' +
      tilt +
      'deg) scale(' +
      (0.47 + 0.42 * arrive + 0.14 * lift) +
      ')';
    back.style.transform = front.style.transform = env;
    flap.style.transform = 'rotateX(' + -178 * open + 'deg)';
    seal.style.transform = 'rotate(' + 20 * open + 'deg) scale(' + (1 - ease(k, 0.28, 0.46)) + ')';
    const tucked = (1 - ease(k, 0.46, 0.69)) * foldHeight * 0.56;
    const dy = quiet
      ? 0
      : (1 - lift) * (frameHeight * 0.5 - foldHeight * 0.32 - top) +
        shift * (1 - lift) -
        exit * frameHeight * 1.12 +
        tucked;
    paper.style.transform =
      'translate3d(0,' +
      (top - off + dy) +
      'px,0) rotate(' +
      (quiet ? 0 : (1 - lift) * -5) +
      'deg) scale(' +
      (quiet ? 1 : 0.74 + lift * 0.26) +
      ')';
    // While the note emerges, its lower edge stays behind the envelope pocket.
    const pocket = frameHeight * 0.5 + shift + foldHeight * 0.21;
    const exposed = Math.max(0, (pocket - top - dy) / (0.74 + lift * 0.26));
    paper.style.clipPath =
      k >= 0.94 || quiet ? 'none' : 'inset(0 0 ' + Math.max(0, sheetHeight - exposed) + 'px 0)';
  }
  function advance(raw, sign) {
    raw = unstretch(raw);
    // The invitation is already actionable as it comes into view. The
    // forward control must open it even before the chapter lands exactly.
    if (page < n - 2 || raw > fold + gap + 0.47) return null;
    const step = Math.max(0.08, (frameHeight * 0.76) / unit);
    if (sign < 0) {
      if (raw <= fold + 0.015) return null;
      if (raw <= start + 0.015) return fold;
      return Math.max(start, Math.min(end, raw) - step);
    }
    if (raw < start - 0.015) return start;
    if (raw >= end - 0.015) return physical(n - 1);
    return Math.min(end, raw + step);
  }
  return {
    measure,
    remember,
    restore,
    position,
    physical,
    paintLetter,
    advance,
    get start() {
      return start;
    },
    get end() {
      return end;
    },
    get limit() {
      return physical(n - 1);
    },
  };
}
