// The scroll position drives the large motion. Time only controls ambient details.
function createIllustrations(c) {
  const ink = '#102744',
    paper = '#fff5dc',
    red = '#ff6242',
    yellow = '#ffce53',
    blue = '#1555bc',
    mint = '#91e1c1';
  const paths = new Map();
  const draw = (p, fill, stroke, width) => {
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(p);
    }
  };
  const path = (d, fill, stroke = ink, width = 4) => {
    let p = paths.get(d);
    if (!p) {
      p = new Path2D(d);
      // Some points move with the playhead. Keep the geometry cache bounded.
      if (paths.size < 320) paths.set(d, p);
    }
    draw(p, fill, stroke, width);
  };
  const oval = (x, y, rx, ry, fill, stroke = ink, width = 4) => {
    const p = new Path2D();
    p.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
    draw(p, fill, stroke, width);
  };
  const box = (x, y, w, h, r, fill, stroke = ink, width = 4) => {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    draw(p, fill, stroke, width);
  };
  const line = (x, y, X, Y, color = ink, width = 4) => {
    const p = new Path2D();
    p.moveTo(x, y);
    p.lineTo(X, Y);
    draw(p, null, color, width);
  };
  const place = (x, y, r, sx, sy, fn) => {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(sx, sy);
    fn();
    c.restore();
  };
  const star = (x, y, r, fill = yellow, stroke = ink, width = 3) => {
    if (r < 0.1) return;
    place(x, y, 0, r, r, () =>
      path(
        'M0 -1 Q.08 -.13 .86 0 Q.08 .13 0 1 Q-.08 .13 -.86 0 Q-.08 -.13 0 -1Z',
        fill,
        stroke,
        width / r,
      ),
    );
  };
  const kit = { c, ink, paper, red, yellow, blue, mint, path, oval, box, line, star, place };
  const { sin, cos, PI } = Math;
  function pencil(k, a) {
    const xx = -130 + 245 * k,
      yy = 60 + sin(k * PI * 6) * 14;
    place(0, 32, -0.12, 1, 1, () => {
      box(-177, -105, 346, 212, 14, ink);
      box(-181, -115, 346, 212, 14, '#c9e0ff');
      box(-185, -124, 346, 212, 14, paper);
      for (let i = 0; i < 6; i++) {
        const x = -150 + i * 54;
        oval(x, -106, 7, 7, ink, null);
        box(x - 4, -145, 9, 43, 4, red, ink, 3);
      }
      for (let i = 0; i < 4; i++) line(-170, -68 + 41 * i, 142, -68 + 41 * i, '#adccc9', 2);
      line(-139, -88, -139, 76, '#fa866d', 2);
      path(
        'M-117 -43 Q-106 -67 -91 -47 T-64 -44 T-36 -45 L20 -45 M-118 -7 L-90 -7 Q-75 -30 -62 -8 Q-52 5 -27 -10 L74 -9',
        null,
        blue,
        6,
      );
      c.beginPath();
      for (let u = 0; u <= k; u += 0.006) c.lineTo(-130 + 245 * u, 29 + sin(u * PI * 6) * 14);
      c.strokeStyle = red;
      c.lineWidth = 7;
      c.stroke();
      place(xx, yy - 31, 0.64 + sin(6 * PI * k) * 0.1, 1, 1, () => {
        path('M0 0L-26 -55V-245Q-25 -258 -12 -258H12Q26 -258 26 -245V-55Z', yellow, ink, 5);
        box(-25, -256, 50, 43, 10, red);
        box(-27, -227, 54, 27, 3, '#9fd7ee');
        line(-22, -218, 21, -218, ink, 2);
        path('M-25 -199H-8V-53H-25Z', '#ff9841', null);
        line(12, -191, 12, -68, paper, 6);
        path('M-26 -55Q-14 -67 -6 -55Q7 -68 15 -55Q22 -64 26 -55L0 0Z', '#f5c397');
        path('M-9 -19H9L0 0Z', ink);
      });
    });
    star(-177, -131, 22 + sin(a * 3) * 4);
    star(146, 137, 20, paper);
    star(-206, 67, 11, red);
  }
  function rocket(k, a) {
    const flame = sin(a * 13) * 8 + sin(k * 52) * 5;
    const deep = '#7760bf';
    place(0, 5, 0, 1, 1, () => {
      path('M-35 97Q-46 142 0 206Q49 150 34 96Z', red, ink, 5);
      place(0, 100, 0, 1, 1 + flame / 66, () =>
        path('M-21 4Q-26 39 0 75Q23 41 21 4Z', yellow, null),
      );
      path('M-55 6Q-125 56 -94 147L-43 94 M55 6Q125 56 94 147L43 94', red, ink, 6);
      box(-42, 76, 84, 32, 10, deep, ink, 5);
      path('M-51 83Q-111 -78 0 -202Q112 -78 51 83Z', paper, ink, 6);
      path('M-47 77Q-94 -52 -22 -168Q-70 -60 -25 77Z', '#a1c8e3', null);
      path('M-54 -111Q-36 -165 0 -202Q34 -165 54 -111Q0 -130 -54 -111Z', red, ink, 5);
      path('M-64 45Q0 33 64 45L52 81H-52Z', red);
      oval(0, -34, 49, 49, yellow, ink, 5);
      oval(0, -34, 37, 37, blue);
      path('M-26 -17Q-39 -57 12 -64L20 -58L-22 -13Z', '#9fe6ff', null);
      star(14, -28, 14, paper, null);
      line(0, 33, 0, 106, ink, 18);
      line(0, 33, 0, 106, red, 9);
    });
    for (let i = 0; i < 10; i++) {
      let t = (k * 1.1 + i * 0.317) % 1,
        x = (i % 2 === 1 ? 96 : -130) - t * 112 + (i % 3) * 34,
        y = -165 + t * 337;
      if (i % 3 === 0) star(x, y, 9 + 14 * sin(t * PI), paper);
      else line(x, y, x - 16, y + 24, i % 2 ? yellow : paper, 4);
    }
    for (const side of [-1, 1]) {
      const b = side * (146 + sin(k * 6) * 10),
        d = side * 73;
      place(b, d, side * 0.31, 0.93, 0.93, () => {
        oval(0, 6, 36, 36, '#ff873b');
        oval(0, -1, 36, 36, yellow);
        oval(0, -1, 26, 26, '#ffb43a', ink, 2);
        star(0, -2, 20, paper);
      });
    }
  }
  function scope(k, a, geometry) {
    // Keep the instrument case registered with both DOM panels. The display
    // blanks briefly between units: token counts and messages are unrelated.
    const { width: w, height: h, t } = geometry;
    const L = -w / 2,
      T = -h / 2;
    box(L, T + 10, w, h, 30, ink, ink, 6);
    box(L, T, w, h, 30, '#c4b3ff', ink, 6);
    c.save();
    c.beginPath();
    c.rect(L - 4, T - 4, (w + 8) * t, h + 8);
    c.clip();
    box(L, T, w, h, 30, paper, ink, 6);
    c.restore();
    line(L + 36, T + 9, -15, T + 9, paper, 4);
    for (let i = 0; i < 3; i++)
      oval(w / 2 - 38 - i * 23, T + 24, 8, 8, [mint, yellow, red][i], ink, 3);
    const top = T + 44,
      H = (h - 72) * mix(0.79, 0.68, t),
      W = w - 52;
    box(L + 24, top, W, H, 20, ink, ink, 5);
    c.save();
    c.beginPath();
    c.roundRect(L + 28, top + 6, W - 8, H - 12, 16);
    c.clip();
    for (let i = 0; i < 13; i++)
      line(L + 28 + (i * W) / 12, top, L + 28 + (i * W) / 12, top + H, '#275061', 1.5);
    for (let i = 0; i < 7; i++)
      line(L + 28, top + (H * i) / 6, W / 2, top + (H * i) / 6, '#275061', 1.5);
    const scan = segment(k, 0.108, 0.91);
    const p = new Path2D();
    for (let i = 0; i <= 128; i++) {
      const u = i / 128,
        pulse = Math.exp(-(((u - scan) / 0.089) ** 2));
      p.lineTo((u - 0.5) * W, top + H * (0.5 + 0.36 * pulse * sin((u - scan) * PI * 14)));
    }
    draw(p, null, '#73efce39', 12);
    draw(p, null, mint, 4);
    oval((scan - 0.5) * W, top + H * 0.5, 6, 6, yellow, null);
    c.restore();
    const cy = (top + H + h / 2) / 2;
    const r = Math.min(29, (h / 2 - cy) * 0.65);
    place(L + 54, cy, t * PI * 1.45, 1, 1, () => {
      oval(0, 0, r, r, yellow, ink, 5);
      line(0, -r * 0.33, 0, -r * 0.91, ink, 5);
    });
    box(-w * 0.255, cy - r * 0.81, w * 0.51, r * 1.62, 9, red, ink, 5);
    for (let i = -1; i <= 1; i++) line(w * 0.32, cy + 8 * i, w * 0.41, cy + 8 * i, ink, 4);
  }
  const painters = [
    voyageArt,
    voyageArt,
    voyageArt,
    airwavesArt,
    null,
    airwavesArt,
    airwavesArt,
    (_, k, a) => pencil(k, a),
    (_, k, a) => rocket(k, a),
    (_, k, a, kit, geometry) => scope(k, a, geometry),
    keepsakeArt,
    keepsakeArt,
    keepsakeArt,
  ];
  // The reference frame belongs to the illustration or chart, never to the
  // viewport. Coordinates are relative to that frame, from -0.5 to 0.5.
  function passage(j, t) {
    const s = soften(t);
    switch (j) {
      case 0: {
        // The hull follows the local height and slope of the swell.
        const phase = t * PI * 2.1;
        return [-0.18 + 0.32 * t, 0.008 * cos(phase), 0.88 / (1 + 0.9 * t), -0.085 * sin(phase)];
      }
      case 1:
        return [0, -0.07 * (1 - s), 0.66 + 0.62 * s, 0.06 * s];
      case 3: {
        // A pendulum with a fixed pivot above the headset bridge.
        const theta = -0.78 * cos(PI * t) * Math.exp(-0.68 * t);
        return [0.39 * sin(theta), -0.42 + 0.39 * cos(theta), 0.84, -theta];
      }
      case 5:
        // A stationary broadcast mast. Recede along the optical axis.
        return [0, 0.026, 1 / (1.78 - 0.86 * s), 0];
      case 7:
        return [0, 0, 0.87 + 0.1 * s, 0.053];
      case 10:
        return [-0.01, 0, 0.68 + 0.49 * s * s, 0.105 * s];
      case 11:
        // The envelope lands on the desk. Its contact edge stays still as
        // the ticket is pulled out and turned over.
        return [
          0.072 - 0.094 * (1 - s),
          0.012 + 0.072 * Math.min(1, (t / 0.29) ** 2),
          0.78 + 0.11 * s,
          -0.15 + 0.2 * s,
        ];
      case 12:
        return [0, instantCamera.offset, instantCamera.scale, 0];
    }
  }

  // Move between two measured points on one long strip. At take-off and
  // landing the sprite follows the same camera displacement as the live DOM.
  function flight(j, f, a, frame, portrait, dpr) {
    const balloon = j === 6;
    const [start, finish] = frame.flight;
    const { out, into, distance } = crossing(j, f);
    const width = c.canvas.width / dpr,
      height = c.canvas.height / dpr;
    const t = segment(f, 0.18, 0.8);
    if (t <= 0 || t >= 1) return;
    const depth = sin(PI * t) ** 2;
    const span = Math.min(width * 0.88, height * (portrait ? 0.404 : 0.57));
    const rise = start.y - finish.y;
    // Drift in the wind. The rocket climbs along its thrust axis while the
    // camera tracks its flight, so pitch follows the world-space trajectory.
    const advance = cue(f, 0.195, 0.736);
    // Lead the flight in a wide frame. On a phone the camera overtakes
    // the launch briefly to hold the whole aircraft in the narrow viewport.
    const lead = balloon ? (portrait ? 0.31 : 0.132) : portrait ? -0.363 : 0.294 * (1 - advance);
    const launch = start.x + out * (1 - cue(f, 0.196, 0.308));
    const land = finish.x + into * cue(f, 0.679, 0.76);
    const x = mix(launch, land, advance) + width * lead * depth;
    const clearance = balloon ? (portrait ? 0.058 * cue(f, 0.426, 0.59) : 0.085) : 0.069;
    const y = start.y - rise * advance + height * clearance * depth;
    const angle = balloon
      ? 0.075 * sin(2 * PI * t) * depth
      : Math.atan2(finish.x - start.x - distance, rise - height * 0.23 * cos(PI * t));
    const minSize = mix(start.width, finish.width, advance) / (balloon ? 285 : 196);
    const lift = cue(t, 0, 0.116) * (1 - cue(t, 0.847, 1));
    const u = mix(minSize, span / 505, depth) * lift;
    c.save();
    c.scale(dpr, dpr);
    c.lineCap = c.lineJoin = 'round';
    c.save();
    // Two depths of distant clouds / starlight make the pan visible even
    // while both pages are near the edges. Never advance them with a timer.
    for (let i = 0; i < 12; i++) {
      const near = i % 2;
      const px =
        width * ((i % 6) * 0.29 - (balloon ? 0.47 : 0.04)) + (out + into) * (0.19 + near * 0.13);
      const py = height * ((i < 6 ? 0.17 : 0.69) + 0.056 * ((3 * i + 1) % 5));
      if (balloon && (portrait ? py > height * 0.6 : py < height * 0.36)) continue;
      if (!balloon && portrait && py < height * 0.45) continue;
      const gap = balloon || portrait ? 1 : cue(px / width, 0.51, 0.57);
      const r = span * (near ? 0.027 : 0.017) * depth * gap;
      if (r < 0.1) continue;
      c.globalAlpha = near ? 0.72 : 0.41;
      if (balloon) {
        line(px - r * 2.7, py, px + r * 2.7, py, paper, r);
        line(px - r, py - r * 0.95, px + r * 0.4, py - r * 0.95, paper, r * 0.62);
      } else star(px, py, r, near ? paper : yellow, null);
    }
    c.restore();
    place(x, y, angle, u, u, () => {
      // The balloon's medallion and the rocket porthole sit above the origin.
      c.translate(0, (balloon ? 111 : 29) * (1 - depth));
      painters[j](j, t, a, kit);
    });
    c.restore();
  }

  function instrument(frame, f) {
    const [from, to] = frame.devices,
      t = cue(f, 0.23, 0.665);
    const width = mix(from.width, to.width * 0.967, t),
      height = mix(from.height, to.height * 0.94, t);
    const u = width / 438;
    return {
      x: mix(from.x, to.x, t),
      y: mix(from.y, to.y, t),
      angle: ((t - 1) * PI) / 60,
      u,
      width: 438,
      height: height / u,
      t,
    };
  }
  function transition(j, f, a, frame, portrait, dpr) {
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    if (!painters[j]) return;
    if (j === 6 || j === 8) return flight(j, f, a, frame, portrait, dpr);
    if (j === 2) {
      c.save();
      c.scale(dpr, dpr);
      c.lineCap = c.lineJoin = 'round';
      railJourney(f, frame, kit);
      c.restore();
      return;
    }
    const from = [
      0.225,
      0.265,
      0.205,
      0.317,
      0,
      0.266,
      0.174,
      0.246,
      0.281,
      0.214,
      0.275,
      0.185,
      instantCamera.from,
    ][j];
    const to = [
      0.608,
      0.651,
      0.759,
      0.731,
      0,
      0.698,
      0.771,
      0.623,
      0.736,
      0.701,
      0.656,
      0.798,
      instantCamera.to,
    ][j];
    // Start the camera's approach while the last strip of the letter is
    // still visible. The exposure and paper feed keep their own clock.
    const entry = j === 12 ? from - 0.048 : from;
    if (f <= entry || f >= to) return;
    const t = Math.max(0, (f - from) / (to - from));
    const span = Math.min(frame.width, frame.height);
    const geometry = j === 9 ? instrument(frame, f) : null;
    const [dx, dy, size, angle] = geometry ? [0, 0, 1, geometry.angle] : passage(j, t);
    let x = geometry ? geometry.x : frame.x + dx * span;
    const u = geometry ? geometry.u : (span / 505) * size;
    let y =
      j === 0
        ? fx.waterline(f, c.canvas.height / dpr, portrait) - u * 90 + dy * span
        : geometry
          ? geometry.y
          : frame.y + dy * span;
    c.save();
    c.scale(dpr, dpr);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    // Keep flying objects away from the text column and navigation controls.
    const width = c.canvas.width / dpr,
      height = c.canvas.height / dpr;
    const inset = 0.558;
    const left = portrait ? 0 : Math.max(0, frame.x - frame.width * inset);
    const right = portrait ? width : Math.min(width, frame.x + frame.width * inset);
    // The camera enters before the bottom controls appear. Let it pass
    // through the viewport edge, then exit under the caption above the print.
    const top =
      j === 12
        ? Math.max(0, frame.y - frame.height * 0.48) * cue(t, 0.45, 0.75)
        : Math.max(height * 0.066, frame.y - frame.height * 0.525);
    const bottom = j === 12 ? height : Math.min(height * 0.935, frame.y + frame.height * 0.525);
    c.beginPath();
    c.rect(left, top, right - left, bottom - top);
    c.clip();
    const entering = 1 - cue(t, 0, 0.24);
    const leaving = cue(t, 0.75, 1);
    let sx = u,
      sy = u;
    switch (j) {
      case 0:
        // Keep the keel on the waterline as the boat crosses the viewport.
        x += (left - x - 270 * u) * entering + (right - x + 270 * u) * leaving;
        break;
      case 1:
      case 7:
        // The calendar pivots over a binding. The notepad turns on its spine.
        sy *= cos(PI * 0.5 * (j === 1 ? entering : leaving));
        sx *= cos(PI * 0.5 * (j === 1 ? leaving : entering));
        y += 174 * (u - sy);
        x -= 164 * (u - sx);
        break;
      case 3:
      case 10: {
        // The train window and the magnifier each leave a circular opening.
        const focus = j === 3 ? 0.12 : 0.07;
        const radius = span * (1 - entering - leaving);
        c.beginPath();
        c.arc(frame.x + frame.width * focus, frame.y, radius, 0, PI * 2);
        c.clip();
        break;
      }
      case 5:
        // The aerial extends from the radio, then the radio retracts.
        y += (bottom + 270 * u - y) * (entering + leaving);
        break;
      case 9: {
        const scan = cue(t, 0, 0.125),
          clear = cue(t, 0.875, 1);
        c.beginPath();
        c.rect(left + clear * (right - left), top, (scan - clear) * (right - left), bottom - top);
        c.clip();
        break;
      }
      case 11:
        // An envelope travels up onto the desk and clears the page sideways.
        y += (bottom + 275 * u - y) * entering;
        x += (left - x - 270 * u) * leaving;
        break;
      case 12: {
        // Follow the departing letter up from below. Hold the camera still
        // from flash deployment until the print clears the rollers.
        const rise = cue(f, entry, from + (to - from) * instantCamera.ready);
        y += (bottom + 220 * u - y) * (1 - rise);
        y += (top - 220 * u - y) * cue(t, instantCamera.clear, 1);
        break;
      }
    }
    place(x, y, angle, sx, sy, () => painters[j](j, t, a, kit, geometry));
    c.restore();
  }
  return transition;
}
