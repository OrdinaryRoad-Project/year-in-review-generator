(function (global) {
  'use strict';
  const TAU = Math.PI * 2;
  const { sin, cos, abs, min, max, floor } = Math;
  const clamp = (x) => max(0, min(1, x));
  const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
  const mod = (v, m) => ((v % m) + m) % m;
  const paths = new Map();
  function path(d) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }

  // The same three plates at different ink densities: daylight, last light, moonlight.
  const day = {
    paper: '#fff7da',
    bright: '#fffdef',
    cloud: '#fffae5',
    shade: '#c2e5ed',
    shade2: '#8fc9e4',
    rim: '#4379a5',
    ink: '#123459',
    hill: '#5595c9',
    hill2: '#326bab',
    cape: '#204985',
    cliff: '#19385d',
    grass: '#5eb1ac',
    tree: '#166078',
    roof: '#ff5732',
    sea: ['#59c6e1', '#298bdc', '#2355b7'],
    swell: '#134fa5',
    foam: '#bdf5e9',
    glitter: '#fffbd9',
    warm: '#ffde86',
  };
  const dusk = {
    paper: '#ffdc9d',
    bright: '#fff3c7',
    cloud: '#df9391',
    shade: '#b56889',
    shade2: '#795783',
    rim: '#713e71',
    ink: '#4c3864',
    hill: '#845887',
    hill2: '#534d7f',
    cape: '#32386c',
    cliff: '#272955',
    grass: '#925982',
    tree: '#472f5a',
    roof: '#ff8350',
    sea: ['#ef9376', '#825788', '#303970'],
    swell: '#35366f',
    foam: '#edabb5',
    glitter: '#ffe7af',
    warm: '#ffb267',
  };
  const night = {
    hill: '#273e72',
    hill2: '#1b3156',
    cape: '#102640',
    ink: '#0b1d3a',
    sea: ['#31548c', '#1e3a73', '#112247'],
    swell: '#0d274c',
    foam: '#7bb6dd',
    glitter: '#c5eaff',
    warm: '#87c0fa',
  };
  // Hand-cut cloud contours. Place by baseline so the wind carries all the layers together.
  const puff =
    'M4 124 Q16 113 43 114 Q36 108 45 101 Q55 94 72 97 C67 82 82 72 100 75 C111 53 132 53 151 61 C145 35 165 19 192 24 C202 3 244 -7 265 19 C288 13 314 36 301 63 Q315 56 329 69 Q351 65 358 92 Q376 86 386 101 Q414 102 408 114 Q436 112 444 121 Q405 127 364 126 Q317 131 268 127 L177 132 L123 127 Q60 132 4 124Z';
  const underside =
    'M36 124 Q65 115 108 112 Q100 98 135 95 Q131 83 155 81 Q177 81 188 91 Q175 73 197 65 Q190 41 231 47 Q204 50 210 70 Q193 72 198 93 Q223 76 248 92 C256 71 280 77 294 91 Q311 83 331 95 Q338 112 357 107 Q366 103 378 113 Q403 111 414 122 Q340 119 303 127 L225 123 L162 127Z';
  const baseShadow =
    'M83 122 Q125 112 156 114 Q181 105 221 114 Q249 102 265 115 Q290 105 307 114 Q358 113 366 121 Q289 117 259 122 Q160 119 83 122Z';
  const glint =
    'M155 60 Q151 25 194 28 Q212 0 248 12 Q217 7 196 35 Q165 29 155 60Z M261 24 Q292 18 299 47 Q287 28 261 24Z M78 96 Q77 77 103 80 Q115 58 136 63 Q116 62 104 85 Q87 81 78 96Z';
  const wisp =
    'M0 17Q32 13 78 11Q92 1 128 7Q151 -2 185 9L254 11L211 15Q128 14 101 18Z M186 22L291 18L271 22Z';
  const star =
    'M0 -1 C.1 -.25 .14 -.13 .72 0 C.14 .1 .1 .26 0 1 C-.1 .26 -.14 .1 -.72 0 C-.14 -.13 -.1 -.25 0 -1Z';
  const ridgeFar =
    'M0 3 L0 -68 L43 -54 L67 -59 L106 -40 L124 -38 L146 -47 L161 -42 L199 -59 L211 -61 L247 -46 L278 -40 L316 -16 L351 -29 L379 -17 L396 -21 L428 -8 L466 -6 L504 1 L781 1 L847 -11 L875 -9 L911 -21 L925 -20 L941 -29 L969 -20 L1008 -46 L1034 -48 L1045 -57 L1084 -43 L1119 -48 L1146 -43 L1197 -75 L1233 -70 L1280 -96 L1280 6Z';
  const ridgeNear =
    'M0 4L0 -42L52 -34L65 -42L103 -27L137 -34L170 -13L183 -17L215 -9L256 -26L280 -17L300 -19L355 -4L407 0L918 0L947 -8L963 -6L1003 -17L1015 -16L1035 -26L1069 -27L1095 -36L1117 -31L1145 -32L1157 -28L1195 -39L1240 -33L1280 -44L1280 4Z';
  const cape =
    'M0 8L0 -38L69 -27L86 -32L122 -26L136 -32L153 -37L203 -35L221 -30L245 -32L265 -22L271 -13L291 -10L300 -4L337 1L365 7L316 11L265 9L214 14L151 9L99 14Z';
  const cliffLight =
    'M0 -38L69 -27L87 -32L122 -26L153 -37L203 -35L220 -30L245 -32L265 -22L277 -11L268 -10L246 -21L238 -18L212 -25L202 -21L146 -28L132 -18L105 -21L71 -17L23 -26Z';
  const reflection = 'M-15 0Q-6 -1 0 -2L13 -.5L7 1L-10 1Z';
  const starInk = [
    ['#fffbe0', '#fffbe0'],
    ['#ffce7c', '#bfeaf5'],
    ['#17498a', '#fffde6'],
    ['#ffdd92', '#ffeac2'],
    ['#fff3c6', '#ffd693'],
    ['#f87349', '#4278c2'],
    ['#286ba3', '#fffeeb'],
    ['#ff784d', '#4a78bd'],
    ['#ffe6a5', '#a6d8ff'],
    ['#ffcf6e', '#a4eddf'],
  ];

  global.coastFX = function coastFX(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    let w = 0,
      h = 0,
      mobile = false,
      t = 0,
      p = 0,
      quiet = false,
      seed = 269;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const stars = Array.from({ length: 78 }, () => [
      random(),
      random(),
      random(),
      random(),
      random(),
    ]);
    const ripples = Array.from({ length: 160 }, () => [
      random(),
      random(),
      random(),
      random(),
      random(),
    ]);
    const dots = Array.from({ length: 40 }, () => [random(), random(), random()]);
    function ink(shape, color) {
      ctx.fillStyle = color;
      ctx.fill(path(shape));
    }
    function line(x1, y1, x2, y2, c, a, width) {
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.strokeStyle = c;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }
    function oval(x, y, rx, ry, c) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
      ctx.fill();
    }
    function cloud(x, y, width, height, flip, c, opacity) {
      if (x + width / 2 < 0 || x - width / 2 > w || y - height > h) return;
      ctx.save();
      ctx.globalAlpha *= opacity;
      ctx.translate(x, y);
      ctx.scale(((flip ? -1 : 1) * width) / 448, height / 132);
      ctx.translate(-224, -132);
      ink(puff, c.cloud);
      ctx.lineWidth = 1.55;
      ctx.strokeStyle = c.rim;
      ctx.stroke(path(puff));
      ink(underside, c.shade);
      ink(baseShadow, c.shade2);
      ink(glint, c.bright);
      ctx.strokeStyle = c.rim;
      ctx.globalAlpha *= 0.61;
      ctx.lineWidth = 1.1;
      ctx.stroke(
        path(
          'M148 58Q164 62 168 77 M303 55Q302 60 297 68 M93 110Q122 103 138 107 M227 110Q239 108 252 113 M324 106Q354 96 366 108',
        ),
      );
      ctx.globalAlpha *= 0.36;
      for (let j = 0; j < dots.length; j++) {
        const [a, b, c1] = dots[j];
        oval(154 + 123 * a, 93 + 19 * b, 0.55 + c1, 0.5 + c1, c.rim);
      }
      ctx.restore();
    }
    function streak(x, y, width, opacity, c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(width / 290, width / 290);
      ctx.globalAlpha *= opacity;
      ink(wisp, c);
      ctx.restore();
    }
    function gull(x, y, span, phase, c, flip) {
      const wing = sin(t * 2.1 + phase) * 0.13 + 0.28;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.17 * sin(t * 0.67 + phase) - 0.12);
      ctx.scale((flip ? -1 : 1) * span, span);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-0.54, -wing);
      ctx.quadraticCurveTo(-0.21, -wing - 0.04, 0, -0.085);
      ctx.quadraticCurveTo(0.15, -wing - 0.16, 0.54, -wing * 0.79);
      ctx.quadraticCurveTo(0.18, -wing * 0.9, 0.015, 0.055);
      ctx.quadraticCurveTo(-0.18, -wing * 0.95, -0.54, -wing);
      ctx.fill();
      ctx.restore();
    }
    function sky(k) {
      const u = min(w, h * 1.92),
        breeze = sin(t * 0.22) * 0.009 * w;
      const z = ease(k);
      // The banks part as we pass between them. Even the furthest cloud
      // crosses the edge of the viewport before this panorama ends.
      const lift = k * k * h * 0.15,
        slip = w * (k + 1.2 * ease((k - 0.23) / 0.77));
      ctx.save();
      streak(w * 0.29 - slip * 0.48 + breeze, h * 0.122 - lift, 0.23 * u, 0.57, day.cloud);
      streak(
        w * 0.76 + slip * 0.42 + breeze,
        h * (mobile ? 0.448 : 0.272) - lift,
        0.21 * u,
        0.54,
        day.cloud,
      );
      streak(
        -w * 0.031 - slip * 0.28 + breeze,
        h * (mobile ? 0.499 : 0.194) - lift,
        0.177 * u,
        0.86,
        day.cloud,
      );
      if (!mobile) {
        streak(w * 0.508 + slip * 0.25 + breeze, h * 0.56 - lift * 0.4, 0.122 * u, 0.57, day.cloud);
        cloud(
          w * 0.995 + slip * 0.46 + breeze,
          h * 0.252 - lift * 1.4,
          u * 0.292,
          h * 0.119,
          false,
          day,
          0.95,
        );
      }
      // Distant cloud bank drifts slowly, the near edges race past on scroll.
      cloud(
        w * 0.36 - slip * 0.27 + breeze,
        h * (mobile ? 0.844 : 0.817) - lift * 0.35,
        u * 0.39,
        h * (mobile ? 0.064 : 0.088),
        false,
        day,
        0.89,
      );
      cloud(
        w * 0.707 + slip * 0.27 + breeze,
        h * 0.83 - lift * 0.32,
        u * 0.49,
        h * 0.101,
        true,
        day,
        0.91,
      );
      cloud(
        w * 0.161 - slip * 0.43 + breeze,
        h * (mobile ? 0.846 : 0.815) - lift * 0.4,
        u * 0.401,
        h * (mobile ? 0.101 : 0.096),
        true,
        day,
        1,
      );
      cloud(
        w * 0.898 + slip * 0.61 - breeze,
        h * (mobile ? 0.827 : 0.81) - lift * 0.7,
        u * 0.465,
        h * (mobile ? 0.137 : 0.198),
        true,
        day,
        1,
      );
      cloud(
        w * 1.039 + slip * 0.87 - breeze,
        h * (mobile ? 0.773 : 0.747) - lift * 0.69,
        u * (mobile ? 0.58 : 0.46),
        h * (mobile ? 0.168 : 0.271),
        false,
        day,
        1,
      );
      cloud(
        w * (mobile ? 0.0 : -0.07) - slip * 0.91 + breeze,
        h * (mobile ? 0.807 : 0.8) - lift * 0.75,
        u * (mobile ? 0.62 : 0.44),
        h * (mobile ? 0.187 : 0.168),
        true,
        day,
        1,
      );
      if (mobile) {
        cloud(
          -0.062 * w - slip * 0.59 - breeze,
          h * 0.644 - lift,
          u * 0.39,
          h * 0.071,
          true,
          day,
          0.97,
        );
        cloud(
          1.05 * w + slip * 0.59 + breeze,
          h * 0.568 - lift,
          u * 0.46,
          h * 0.086,
          true,
          day,
          0.97,
        );
      }
      const f = (mobile ? 0.054 : 0.032) * u,
        drift = sin(t * 0.37) * 0.009 * w;
      const cx = w * (mobile ? 0.135 : 0.51) - w * (0.13 * k + 0.48 * z) + drift,
        cy = h * (mobile ? 0.52 : 0.29) - lift;
      gull(cx, cy + sin(t * 0.54) * 0.005 * h, f, 1.6, day.ink, false);
      gull(
        cx + 0.048 * w,
        cy - 0.056 * h + cos(t * 0.46) * 0.006 * h,
        f * 0.67,
        0.48,
        day.ink,
        true,
      );
      gull(
        cx + 0.075 * w,
        cy - 0.014 * h + sin(t * 0.41) * 0.007 * h,
        f * 0.43,
        0.2,
        day.ink,
        true,
      );
      gull(
        w * (mobile ? 0.866 : 0.92) + slip * 0.72 - drift,
        h * (mobile ? 0.483 : 0.37) - lift + sin(t * 0.67) * 0.004 * h,
        f * 0.7,
        4,
        day.ink,
        true,
      );
      if (!mobile)
        gull(
          w * 0.951 + slip * 0.7 - drift,
          h * 0.338 - lift + sin(t * 0.62) * 0.008 * h,
          f * 0.46,
          5.1,
          day.ink,
          true,
        );
      ctx.restore();
    }
    function lighthouse(x, y, size, c) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      ctx.fillStyle = c.ink;
      ctx.strokeStyle = c.ink;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.3;
      const block = (d, color) => {
        ink(d, color);
        ctx.stroke(path(d));
      };
      block('M-15 1L-8 -68H8L15 1Z', c.paper);
      ink('M3 -67H7L13 0H6Z', '#b4cfd5');
      ink('M-9 -55H9L10 -42H-10Z M-12 -28H12L13 -15H-13Z', c.roof);
      ink('M-3 0V-9Q0 -14 3 -9V0Z M-2 -38H2V-32H-2Z M-2 -64H2V-59H-2Z', c.ink);
      block('M-13 -71H13L10 -66H-10Z', c.ink);
      block('M-8 -72V-86H8V-72Z', c.bright);
      ink('M-6 -84H0V-74H-6Z', '#ffc54f');
      block('M-12 -86Q-9 -93 0 -95Q8 -93 12 -86Z', c.roof);
      line(-14, -79, 14, -79, c.ink, 1, 1.45);
      line(0, -95, 0, -103, c.ink, 1, 1.6);
      for (let i = -14; i <= 14; i += 7) line(i, -71, i, -79, c.ink, 1, 1.2);
      oval(0, -103, 1.9, 1.9, c.ink);
      block('M12 1V-13H37V1Z', c.paper);
      block('M9 -12L15 -19H31L40 -12Z', c.roof);
      ink('M20 -7H24V-2H20Z M29 -7H33V-2H29Z', c.ink);
      ctx.restore();
    }
    function coast(y, k, c, scene) {
      ctx.save();
      ctx.translate(0, y);
      const farScale = min(w / 1280, h / 740) * (mobile ? 1.15 : 1) * (scene === 0 ? 1 : 0.7);
      ctx.save();
      ctx.scale(w / 1280, farScale);
      ctx.translate(640, 0);
      ctx.scale(1 + k * 0.45, 1 + k * 0.23);
      ctx.translate(-640, 0);
      ink(ridgeFar, c.hill);
      ctx.translate(640, 0);
      ctx.scale(1 + k * 0.83, 1);
      ctx.translate(-640, 0);
      ink(ridgeNear, c.hill2);
      ctx.restore();
      if (scene === 0) {
        const s = min(w / (mobile ? 1000 : 1230), h / (mobile ? 665 : 910)) * (1 + k * 0.86);
        ctx.translate(-k * w * 0.71, 0);
        ctx.scale(s, s);
        // Small wind-shaped coastal pines.
        for (const i of [5, 23, 44, 63, 83, 97, 108, 127, 145, 219, 239, 252]) {
          const a = 14 + 6 * sin(i * 2.3),
            foot = -23 + 4 * cos(i * 0.07);
          line(i, foot, i + a * 0.13, foot - a, c.cliff, 1, 3.3);
          oval(i + 0.11 * a, foot - a, a * 0.74, a * 0.57, c.tree);
          oval(i + a * 0.4, foot - a * 1.3, a * 0.5, a * 0.45, c.tree);
        }
        lighthouse(mobile ? 165 : 49, -28, mobile ? 1 : 0.86, day);
        ink(cape, c.cliff);
        ink(cliffLight, c.grass);
        ink(
          'M0 -17L42 -10L35 1L20 3L26 -8L0 -6Z M102 -12L125 -13L114 8L92 7Z M203 -15L233 -12L217 -5L203 0L188 1Z M260 -4L291 -8L285 -1L268 2Z',
          c.cape,
        );
        line(32, 6, 109, 6, c.foam, 0.8, 2);
        line(258, 9, 343, 9, c.foam, 0.93, 2.5);
      }
      ctx.restore();
    }
    function sea(y, k, c, scene, focus) {
      const depth = h - y;
      if (depth < 1) return;
      const u = min(w / 1180, h / 680) * (mobile ? 1.64 : 1);
      ctx.save();
      ctx.translate(0, y);
      const grad = ctx.createLinearGradient(0, 0, 0, depth);
      grad.addColorStop(0, c.sea[0]);
      grad.addColorStop(0.36, c.sea[1]);
      grad.addColorStop(1, c.sea[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, depth + 1);
      line(0, 1, w, 1, c.glitter, 0.87, max(1, 1.95 * u));
      // Three broken wave crests; their wavelengths increase towards the viewer.
      for (let layer = 0; layer < 3; layer++) {
        const offset = depth * [0.19, 0.45, 0.81][layer];
        const swell = (0.028 + 0.018 * layer) * depth;
        const stretch = max(26 * u, w / (mobile ? 8 : 19)) * (1 + layer * 0.6);
        const phase = t * (0.31 + layer * 0.064) + k * (3.1 + layer * 0.8) + layer * 3.44;
        ctx.beginPath();
        ctx.moveTo(-1, depth + 1);
        for (let x = -stretch; x < w + stretch; x += stretch * 0.36) {
          const a = x / stretch;
          const b =
            offset +
            swell * (sin(a + phase) + 0.38 * cos(a * 2.34 - phase) + 0.3 * sin(a * 5 + phase));
          ctx.lineTo(x, b);
          ctx.quadraticCurveTo(
            x + 0.15 * stretch,
            b + 0.35 * swell,
            x + 0.28 * stretch,
            b + 0.2 * swell,
          );
        }
        ctx.lineTo(w + stretch, depth + 1);
        ctx.closePath();
        ctx.save();
        ctx.fillStyle = c.swell;
        ctx.globalAlpha *= 0.29;
        ctx.fill();
        ctx.globalAlpha *= 1.32;
        ctx.lineWidth = max(0.7, (layer + 1) * 0.69 * u);
        ctx.strokeStyle = c.foam;
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.lineCap = 'round';
      const count = mobile ? 77 : 140;
      // Reflections stretch with the moving water. The ink density is fixed.
      ctx.globalAlpha *= 0.42;
      for (let i = 0; i < count; i++) {
        const [a, b, l, v, z] = ripples[i];
        const r = mod(b * b + k * (0.45 * b + 0.19), 1);
        const x = mod(a + 0.012 * sin(t * 0.43 + z * TAU) + k * (a - 0.5) * 0.54, 1) * w;
        const dy = depth * r;
        const len = (0.36 + r) * (0.55 + l) * u;
        ctx.save();
        ctx.translate(x, dy);
        const stretch = 0.92 + 0.27 * sin(t * 1.31 + z * TAU);
        ctx.scale(len * stretch, max(0.36, len * (0.48 + 0.86 * v)));
        ink(reflection, v > 0.21 ? c.foam : c.swell);
        ctx.restore();
      }
      ctx.restore();
      // Broken path of light. The reflection is narrower near the horizon.
      for (let i = 0; i < (mobile ? 37 : 63); i++) {
        const [a, b, l, v, z] = ripples[i + 63];
        const r = mod(b + k * (0.13 + 0.44 * b), 1);
        const soft = 0.53 + 0.47 * sin(t * (1.6 + v) + z * TAU);
        const x =
          focus * w + (a - 0.5) * (0.07 + 0.36 * r) * w + 0.008 * w * cos(t * 0.44 + b * TAU);
        const len = (0.38 + 0.74 * l) * (0.74 + 0.69 * r) * u;
        ctx.save();
        ctx.translate(x, depth * r);
        ctx.scale(len * (0.36 + soft), max(0.5, (0.7 + 0.7 * v) * u));
        ctx.globalAlpha *= 0.7;
        ink(reflection, i % 3 ? c.glitter : c.warm);
        ctx.restore();
        if (z > 0.72 && soft > 0.48) {
          const radius = (3.5 + 8 * l) * u * ease((soft - 0.48) / 0.52);
          ctx.save();
          ctx.globalAlpha *= 0.92;
          ctx.translate(x, depth * r);
          ctx.scale(radius * 0.83, radius);
          ink(star, c.glitter);
          ctx.restore();
        }
      }
      ctx.restore();
    }
    // Also used by the hull painter, in CSS pixels on both canvases.
    function waterline(k, height, portrait) {
      const swell = sin(Math.PI * ease((k - 0.12) / 0.614));
      return (
        height *
        ((portrait ? 0.857 : 0.826) -
          (portrait ? 0.032 : 0.076) * swell +
          0.196 * ease((k - 0.552) / 0.44))
      );
    }
    function surf(c, scene, shift) {
      const k = abs(shift);
      // Lower the entire coast below the frame, including the tallest ridge.
      // The boat shares the unmodified waterline until it has sailed past.
      const y =
        scene === 0
          ? waterline(k, h, mobile) + h * 0.26 * ease((k - 0.61) / 0.39)
          : h * ((scene === 3 ? 0.883 : 0.912) + 0.385 * k * k);
      if (y > h * 1.22) return;
      ctx.save();
      if (scene === 3) {
        cloud((0.02 - shift * 0.24) * w, y + 4, 0.42 * w, h * 0.084, false, c, 0.73);
        cloud((1.023 + shift * 0.26) * w, y + 6, 0.44 * w, h * 0.116, true, c, 0.82);
        streak((0.65 - shift * 0.11) * w, y - h * 0.098, 0.31 * w, 0.29, c.paper);
      }
      sea(y, k, c, scene, scene === 0 ? (mobile ? 0.584 : 0.732) : scene === 3 ? 0.806 : 0.14);
      coast(y, k, c, scene);
      ctx.restore();
    }
    function shooting(x, y, distance, delay) {
      const s = quiet ? 0.48 : mod(t + delay, 9.6) / 1.62;
      if (s <= 0 || s >= 1) return;
      const head = x * w - s * distance * 0.78,
        top = y * h + s * distance * 0.38;
      const flare = sin(Math.PI * s);
      ctx.save();
      ctx.translate(head, top);
      ctx.scale(flare, flare);
      const lg = ctx.createLinearGradient(0, 0, 0.45 * distance, -0.218 * distance);
      lg.addColorStop(0, '#fff4c3');
      lg.addColorStop(0.25, 'rgba(196,223,254,.62)');
      lg.addColorStop(1, 'rgba(133,191,248,0)');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0.45 * distance, -0.218 * distance);
      ctx.strokeStyle = lg;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.scale(4, 6);
      ink(star, '#fffbe7');
      ctx.restore();
    }
    function flecks(scene, shift) {
      const inky = scene === 8 || scene === 3,
        count = inky ? (mobile ? 46 : 76) : mobile ? 19 : 33;
      const step = min(h / 740, w / (mobile ? 458 : 1050)),
        colors = starInk[scene];
      ctx.save();
      // The star fields are adjacent pieces of sky, sliding past together.
      // Their shared boundary never mixes the two palettes.
      const displacement = shift * 1.08;
      ctx.translate(0, -displacement * h);
      ctx.globalAlpha *= inky ? 0.63 : 0.5;
      for (let i = 0; i < count; i++) {
        const [a, b, c, d, e] = stars[i];
        const x = mod(
          a +
            0.331 * scene +
            0.011 * cos(t * (0.24 + c * 0.12) + d * TAU) +
            shift * (d - 0.5) * 0.23,
          1,
        );
        const y = mod(b + 0.428 * scene + 0.013 * sin(t * 0.21 + e * TAU), 1);
        if (y - displacement < -0.04 || y - displacement > 1.04) continue;
        const edge = mobile
          ? max(abs(x - 0.5) * 2, abs(y - 0.5) * 1.93)
          : max(abs(x - 0.5) * 2, abs(y - 0.5) * 2);
        const inside = ease((edge - 0.59) * 2.6);
        if (scene === 0 && (y > 0.75 || (mobile ? y < 0.438 && x < 0.93 : x < 0.49 && y > 0.18)))
          continue;
        if (!inky && edge < 0.62 && scene !== 0) continue;
        if (inky && y > 0.855) continue;
        const beat = 0.5 + 0.5 * sin(t * (0.67 + c) + e * TAU);
        const large = (i % 5 === 0 || i % 11 === 0) && (inside > 0.175 || scene === 0);
        const size = step * (large ? 5 + 9 * e : 0.7 + c * 1.65) * (0.49 + 0.6 * beat);
        const color = colors[i % 2];
        if (large) {
          ctx.save();
          ctx.translate(x * w, y * h);
          ctx.rotate(0.2 * sin(t * 0.65 + d * TAU) + shift * 0.69);
          ctx.scale(size, size);
          ink(star, color);
          ctx.restore();
        } else oval(x * w, y * h, size, size, color);
      }
      if (scene === 8) {
        shooting(0.98, 0.092, min(w, h) * 0.44, 0.72);
        if (!quiet) shooting(0.29, 0.113, min(w, h) * 0.32, 5.21);
      }
      ctx.restore();
    }
    function draw(progress, seconds, width, height, portrait, reduce) {
      if (!(width > 0 && height > 0)) return;
      w = width;
      h = height;
      mobile = !!portrait;
      quiet = !!reduce;
      t = quiet ? 0 : seconds || 0;
      p = max(0, min(9, progress || 0));
      const scale = min(1.6, global.devicePixelRatio || 1);
      const pw = Math.round(w * scale),
        ph = Math.round(h * scale);
      if (canvas.width !== pw) canvas.width = pw;
      if (canvas.height !== ph) canvas.height = ph;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pw, ph);
      ctx.save();
      ctx.setTransform(pw / w, 0, 0, ph / h, 0, 0);
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (p < 1) {
        sky(p);
        surf(day, 0, p);
      }
      if (abs(p - 3) < 1) surf(dusk, 3, p - 3);
      if (abs(p - 8) < 1) surf(night, 8, p - 8);
      const i = floor(p);
      flecks(i, p - i);
      if (p > i) flecks(i + 1, p - i - 1);
      ctx.restore();
    }
    return { draw, waterline };
  };
})(window);
