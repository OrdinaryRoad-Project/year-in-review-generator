// Camera paths are functions of scroll distance. There is no simulation state
// to lose when the reader scrubs backwards, changes viewport or skips chapters.
const segment = (f, a, b) => clamp((f - a) / (b - a));
const cue = (f, a, b) => soften(segment(f, a, b));
const translation = (x, y) => 'translate3d(' + x + 'px,' + y + 'px,0)';
const scaleBy = (k) => ' scale(' + k + ')';
const turnBy = (deg) => ' rotate(' + deg + 'deg)';
const perspective = ' perspective(1050px) ';

// A continuous strip of scenery. The nearer objects cross more of the
// viewport than the sky. The balloon drifts west and the rocket flies east.
function crossing(j, f) {
  const west = j === 6;
  const direction = west ? 1 : -1;
  const distance = direction * w * (west ? 1.12 : 1.31);
  return {
    distance,
    out: distance * cue(f, 0.14, 0.492),
    into: distance * (cue(f, 0.379, 0.765) - 1),
  };
}

function createChoreography() {
  const record = $('.record'),
    spool = $('.reels i:last-child'),
    print = $('#printCard'),
    hint = $('#hint'),
    sun = $('#sun');
  const positions = [0.12, 0.86, 0.12, 0.5, 0.95];
  const badges = [$('.brand'), $('.actions'), $('.footnav'), $('#hint'), $('#info')];
  const screen = $('.tokenDeck'),
    scope = $('.scope-face');
  let initial,
    final,
    last = -1;
  function center(el) {
    const r = el.getBoundingClientRect();
    return {
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      width: el.offsetWidth ?? r.width,
      height: el.offsetHeight ?? r.height,
    };
  }
  function cleanPrint() {
    print.style.transform = print.style.clipPath = '';
    hint.style.transform = '';
    for (const line of sections.at(-1).lines || []) line.el.style.scale = '';
  }
  function pinDeparture() {
    // Capture the chosen day only on layout or selection changes. When the
    // reader returns, the station light lands back on exactly the same cell.
    const day = $('.dates button[aria-pressed="true"]');
    if (day && pageOf(3) >= 0) sections[pageOf(3)].frame.day = center(day);
  }
  $('.calendar').addEventListener('click', pinDeparture);
  function reset() {
    cleanPrint();
    for (const el of badges) el.style.color = '';
    track.style.zIndex = '';
    record.style.translate = record.style.scale = '';
    sun.style.translate = sun.style.scale = '';
    for (const { art, story } of sections) {
      for (const el of [art, story]) {
        el.style.transform =
          el.style.transformOrigin =
          el.style.visibility =
          el.style.clipPath =
            '';
      }
    }
    last = -1;
  }
  function measure() {
    pinDeparture();
    initial = center(spool);
    final = center(record);
    const from = center(screen),
      to = center(scope);
    // Both instruments stay on the same workbench. The in-between frame
    // uses the actual case dimensions, including short and unmetered reports.
    if (pageOf(10) >= 0) sections[pageOf(10)].frame.devices = [from, to];
    // Match the aircraft to the physical dial, calendar star, ticket and
    // instrument lamp. A resize rebuilds these coordinates before GSAP starts.
    if (pageOf(7) >= 0)
      sections[pageOf(7)].frame.flight = [
        center($('.radioTuner i')),
        center($('.pulseHeading svg')),
      ];
    if (pageOf(9) >= 0)
      sections[pageOf(9)].frame.flight = [
        center($('.stubFoot i')),
        center($('.tokenFace i:nth-last-child(2)')),
      ];
  }
  function reel(f) {
    const t = cue(f, 0.115, 0.6),
      travel = 1 - cue(f, 0.115, 0.405),
      dx = (initial.x - final.x) * travel,
      dy = (initial.y - final.y) * travel;
    record.style.translate = dx + 'px ' + dy + 'px';
    record.style.scale = mix(initial.width / final.width, 1, t) * cue(f, 0.09, 0.18);
  }

  // Each pair has two independent supports. A top hinge holds the date pad,
  // the turntable stays on its spindle, and the ticket folds around a fixed edge.
  function art(index, f) {
    const j = bridgeAt(index);
    const from = sections[index],
      to = sections[index + 1];
    const a = from.art.style,
      b = to.art.style;
    const span = Math.min(to.frame.width, to.frame.height);
    function pose(style, amount, transform = '', origin = '') {
      style.transformOrigin = origin;
      style.visibility = amount > 0 ? '' : 'hidden';
      style.transform = transform;
      style.clipPath = '';
      if (amount <= 0 || amount >= 1) return;
      // Keep each illustration opaque. Uncover flat sheets along their
      // edges, and let hinged objects travel around their own pivot.
      if ([2, 7, 9].includes(j)) {
        const crop = (1 - amount) * 110 - 10;
        style.clipPath =
          style === a
            ? 'inset(-10% -10% ' + crop + '% -10%)'
            : 'inset(' + crop + '% -10% -10% -10%)';
      } else if (j !== 3 || style !== a) {
        style.transform += scaleBy(amount);
      }
    }
    if (last !== j) {
      // Put the print above the rollers and both live screens above their housing.
      track.style.zIndex = !quiet && (j === 12 || j === 9) ? '0' : '';
      if (last === 4) reel(1);
      if (last === 12) cleanPrint();
      last = j;
    }
    if (quiet) {
      const t = Number(f >= 0.5);
      pose(a, 1 - t);
      pose(b, t);
      return;
    }
    const x = cue(f, 0.08, 0.44),
      y = 1 - cue(f, 0.45, 0.83);
    // The same light stays in the sky. Parallax comes from camera travel,
    // not a fresh entrance of the sun on every page.
    const arc = Math.sin(Math.PI * cue(f, 0.07, 0.8));
    sun.style.translate =
      (j === 2 ? -span * 0.23 * arc : j === 6 ? 0.15 * w * arc : j === 8 ? -0.12 * w * arc : 0) +
      'px ' +
      (j === 6 ? span * 0.25 * arc : j === 8 ? span * 0.31 * arc : 0) +
      'px';
    // The outside glow slips behind the window while the carriage is in
    // view. Keep the clock strip clear of the orange disc on narrow screens.
    const behindGlass = j === 2 ? cue(f, 0.15, 0.31) * (1 - cue(f, 0.69, 0.92)) : 0;
    sun.style.scale = 1 - behindGlass + arc * ([3, 10].includes(j) ? 0.38 : j === 5 ? -0.17 : 0);
    switch (j) {
      case -1:
        // No shared object to hand off between two non-adjacent scenes.
        pose(a, 1 - cue(f, 0.11, 0.4), translation(0, -span * 0.16 * x));
        pose(b, cue(f, 0.36, 0.7), translation(0, span * 0.16 * y));
        break;
      case 0: {
        const lift = segment(f, 0.035, 0.45);
        pose(
          a,
          1 - cue(f, 0.17, 0.365),
          translation(span * 0.1 * lift, -span * 0.63 * lift * lift) + turnBy(-13 * lift),
        );
        pose(b, cue(f, 0.472, 0.695), translation(0, span * 0.13 * y));
        break;
      }
      case 1: {
        pose(
          a,
          1 - cue(f, 0.15, 0.39),
          perspective + 'rotateX(' + 57 * x + 'deg)' + scaleBy(1 - 0.16 * x),
          '50% 75%',
        );
        pose(b, cue(f, 0.455, 0.625));
        break;
      }
      case 2: {
        const day = to.frame.day || from.frame;
        const anchor =
          day.x -
          from.frame.x +
          from.frame.width / 2 +
          'px ' +
          (day.y - from.frame.y + from.frame.height / 2) +
          'px';
        const zoom = cue(f, 0.117, 0.321);
        pose(a, 1 - cue(f, 0.17, 0.302), scaleBy(1 + zoom * 0.24), anchor);
        // The painted panorama and live carriage window share a frame.
        pose(b, Number(f >= 0.6));
        break;
      }
      case 3: {
        const zoom = 1 / (1 - 0.32 * x);
        pose(a, 1 - cue(f, 0.16, 0.374), scaleBy(zoom), '62% 48%');
        a.clipPath = 'circle(' + mix(91, 0, cue(f, 0.16, 0.374)) + '% at 62% 48%)';
        pose(b, cue(f, 0.54, 0.739), translation(0, -0.13 * span * y) + scaleBy(1 - 0.24 * y));
        break;
      }
      case 4: {
        // The destination disc begins at the measured right cassette hub.
        // Keep the tape still until the two centres coincide.
        const sink = cue(f, 0.185, 0.54);
        pose(a, 1 - cue(f, 0.143, 0.314), scaleBy(1 - 0.23 * sink) + turnBy(11 * sink), '66% 42%');
        pose(b, 1);
        reel(f);
        break;
      }
      case 5: {
        pose(a, 1 - cue(f, 0.098, 0.29), scaleBy(1 - 0.55 * x));
        pose(
          b,
          cue(f, 0.535, 0.72),
          perspective + 'rotateX(' + 49 * y + 'deg)' + scaleBy(1 - 0.15 * y),
          '50% 87%',
        );
        break;
      }
      case 6:
      case 8: {
        const { out, into } = crossing(j, f);
        pose(a, 1 - cue(f, 0.23, 0.392), translation(out, 0));
        pose(b, cue(f, 0.476, 0.69), translation(into, 0));
        break;
      }
      case 7: {
        // Align the two paper edges before the pencil marks the new sheet.
        const fold = cue(f, 0.115, 0.492),
          unfold = 1 - cue(f, 0.44, 0.805);
        pose(a, 1 - cue(f, 0.116, 0.301), turnBy(-5.6 * fold) + scaleBy(1 - 0.226 * fold));
        pose(b, cue(f, 0.52, 0.676), scaleBy(1 - 0.21 * unfold));
        break;
      }
      case 9: {
        const [start, end] = to.frame.devices;
        const t = cue(f, 0.23, 0.665);
        const dx = end.x - start.x,
          dy = end.y - start.y;
        pose(
          a,
          1 - cue(f, 0.25, 0.39),
          translation(dx * t, dy * t) + turnBy(3 * t) + scaleBy(mix(1, end.width / start.width, t)),
        );
        pose(
          b,
          cue(f, 0.51, 0.676),
          translation(dx * (t - 1), dy * (t - 1)) +
            turnBy(3 * (t - 1)) +
            scaleBy(mix(start.width / end.width, 1, t)),
        );
        break;
      }
      case 10: {
        pose(a, 1 - cue(f, 0.158, 0.362), scaleBy(1 - 0.29 * x) + turnBy(-6 * x));
        const open = cue(f, 0.462, 0.793);
        // The new image is visible only through the magnifying glass at first.
        pose(b, cue(f, 0.46, 0.557), scaleBy(1 + 0.16 * (1 - open)), '57% 50%');
        b.clipPath = 'circle(' + (5 + 75 * open * open) + '% at 57% 50%)';
        break;
      }
      case 11: {
        pose(
          a,
          1 - cue(f, 0.12, 0.287),
          perspective + 'rotateX(' + 28 * x + 'deg)' + scaleBy(1 - 0.2 * x),
          '50% 90%',
        );
        pose(b, cue(f, 0.604, 0.786), scaleBy(1 + 0.09 * y));
        break;
      }
      case 12: {
        // The camera rises through the footer. Tuck the centre prompt out
        // of its path, without moving the navigation buttons at either end.
        const tuck = cue(f, 0.175, 0.21) * (1 - cue(f, 0.278, 0.315));
        hint.style.transform = tuck ? translation(0, Math.max(80, h * 0.1) * tuck) : '';
        pose(a, 1 - cue(f, 0.07, 0.32), scaleBy(1 - 0.28 * x));
        pose(b, 1);
        placePrint(f, to.frame, print);
        break;
      }
    }
  }
  // The scroll input always remains vertical. Only the camera changes axes.
  // Clip the rail pan to the text column so words never cross the train.
  function story(j, f) {
    const before = sections[j],
      after = sections[j + 1];
    const route = bridgeAt(j);
    const mode =
      quiet || route < 0
        ? 'flow'
        : [
            'flow',
            'flow',
            'rail',
            'push',
            'match',
            'tune',
            'balloon',
            'fold',
            'launch',
            'match',
            'lens',
            'post',
            'flow',
          ][route];
    const set = (part, amount, transform, trim = 0) => {
      const { style } = part.story;
      style.visibility = amount > 0 ? '' : 'hidden';
      style.transform = transform;
      const cut = (1 - amount) * 110 - 10;
      style.clipPath =
        amount === 1 && !trim
          ? ''
          : part === before
            ? 'inset(-10% -12% ' + cut + '% -12%)'
            : 'inset(' + cut + '% ' + (trim ? trim + 'px' : '-12%') + ' -10% -12%)';
    };
    const cover = (progress) => {
      wash.style.clipPath = progress === 1 ? 'none' : 'inset(' + (1 - progress) * 100 + '% 0 0)';
    };
    if (band !== j) {
      for (const el of badges) el.style.color = '';
      for (const part of [before, after]) part.story.style.clipPath = '';
    }
    if (mode === 'flow') return false;
    const t = cue(f, 0.06, 0.602);
    if (band !== j) {
      shell.style.backgroundColor = skies[j];
      wash.style.color = skies[j + 1];
      wash.style.backgroundImage = 'none';
      wash.style.backgroundColor = 'currentColor';
      wash.style.transform = 'none';
      wash.style.clipPath = 'none';
      band = j;
    }
    const incoming = Number(f > 0.305);
    header.style.color = inks[j + incoming];
    footer.style.color = feet[j + incoming];
    if (mode === 'rail') {
      const u = 1 - (1 - cue(f, 0.045, 0.701)) ** 1.45;
      const edge = mix(w + feather, -feather, cue(f, 0.032, small ? 0.479 : 0.426));
      wash.style.clipPath = edge <= 0 ? 'none' : 'inset(0 0 0 ' + edge + 'px)';
      // Switch each cluster as the new sky passes behind it.
      badges.forEach(
        (el, i) => (el.style.color = (i < 2 ? inks : feet)[j + Number(w * positions[i] > edge)]),
      );
      set(before, 1 - cue(f, 0.128, 0.29), translation(-0.18 * u * before.width, 0));
      // Pan with the carriage only once the new copy is visible. Sharing the
      // exit easing consumed most of this movement while the text was hidden.
      const shift = (1 - cue(f, 0.292, 0.695)) * w * 0.052;
      set(after, cue(f, 0.29, 0.408), translation(shift, 0), shift);
      return true;
    }
    if (mode === 'balloon' || mode === 'launch') {
      const west = mode === 'balloon';
      const { out } = crossing(route, f);
      const sky = cue(f, 0.167, west ? 0.49 : 0.394);
      const edge = mix(-feather, w + feather, sky);
      const rest = Math.max(0, w - edge) + 'px';
      wash.style.clipPath =
        edge >= w ? 'none' : west ? 'inset(0 ' + rest + ' 0 0)' : 'inset(0 0 0 ' + rest + ')';
      badges.forEach((el, i) => {
        const pos = west ? positions[i] : 1 - positions[i];
        el.style.color = (i < 2 ? inks : feet)[j + Number(w * pos < edge)];
      });
      // The copy occupies a shallower plane. Hand off before both columns
      // can occupy the same reading line, even on a narrow portrait screen.
      const drift = (west ? -1 : 1) * w * (small ? 0.58 : 0.435);
      const arrive = 1 - cue(f, 0.141, west && !small ? 0.418 : 0.392);
      set(before, 1 - cue(f, 0.217, 0.302), translation(out * 0.55, 0));
      set(after, cue(f, 0.302, 0.395), translation(drift * arrive, 0));
      return true;
    }
    const away = cue(f, 0.072, 0.332),
      arrive = 1 - cue(f, 0.264, 0.615);
    const leave = 1 - cue(f, 0.207, 0.302),
      enter = cue(f, 0.302, 0.391);
    if (mode === 'tune' || mode === 'post') {
      // The page changes sides. Let the outgoing print clear the text area
      // before the next paragraph becomes legible.
      cover(cue(f, 0.124, 0.403));
      const side = mode === 'post' ? 1 : -1;
      set(
        before,
        1 - cue(f, 0.077, 0.245),
        translation(0, -side * before.height * away * 0.188) + turnBy(-side * 4 * away),
      );
      set(
        after,
        cue(f, 0.273, 0.412),
        translation(0, side * after.height * arrive * (small ? 0.026 : 0.085)),
      );
      return true;
    }
    if (mode === 'push' || mode === 'lens') {
      const home = after.frame;
      const radius = Math.hypot(Math.max(home.x, w - home.x), Math.max(home.y, h - home.y));
      const open = cue(f, 0.039, 0.464);
      wash.style.clipPath =
        open === 1
          ? 'none'
          : 'circle(' +
            radius * open * 1.02 +
            'px at ' +
            home.x +
            'px ' +
            (home.y + feather) +
            'px)';
      badges.forEach((el, i) => {
        const inside =
          Math.hypot(w * positions[i] - home.x, h * (i < 2 ? 0.068 : 0.935) - home.y) <
          radius * open * 1.02;
        el.style.color = (i < 2 ? inks : feet)[j + Number(inside)];
      });
      set(before, leave, scaleBy(1 + away * (mode === 'lens' ? -0.24 : 0.18)));
      set(after, enter, scaleBy(1 + arrive * (mode === 'lens' ? 0.17 : -0.23)));
    } else if (mode === 'fold') {
      cover(t);
      set(before, leave, perspective + 'rotateX(' + away * 71 + 'deg)');
      set(after, enter, perspective + 'rotateX(' + -arrive * 55 + 'deg)');
    } else {
      // Match the actual heading baselines even when the copy wraps differently.
      const dy = route === 4 ? 0 : after.head - before.head;
      cover(cue(f, 0.105, 0.495));
      set(before, route === 4 ? 1 - cue(f, 0.112, 0.27) : leave, translation(0, dy * t));
      set(after, route === 4 ? cue(f, 0.296, 0.422) : enter, translation(0, dy * (t - 1)));
    }
    return true;
  }
  return { art, story, reset, measure };
}
