function crewArtText(zh, en, tw, ja, ko) {
  return globalThis.YRLocale?.t?.(zh, en, tw, ja, ko) ?? (globalThis.YRLocale?.en ? en : zh);
}
// Original 4:3 postcard shared by the offline report and the standalone site.
// Synchronous and local: draw only the fields supplied for the postcard.
function drawCrewCard(canvas, { year, people, score, caption, demo = false, illustrationOnly = false }) {
  canvas.width = 1080;
  canvas.height = 810;
  const c = canvas.getContext('2d');
  const ink = '#102643',
    paper = '#fff1cf',
    snow = '#fff9e3',
    sun = '#ffd45f',
    mint = '#8ce3ce',
    red = '#ff603e',
    orange = '#ffae48',
    sea = '#247e95';
  const face = 'Rewind,"PingFang SC","Microsoft YaHei",sans-serif';
  const crew = people.slice(0, 6);
  const n = crew.length;
  const turn = Math.PI * 2;
  c.lineJoin = c.lineCap = 'round';
  const path = (shape, fill, stroke, width = 4) => {
    const p = typeof shape === 'string' ? new Path2D(shape) : shape;
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke(p);
    }
    return p;
  };
  const outline = (shape, fill, width) => path(shape, fill, ink, width);
  const line = (s, color = ink, width = 4) => path(s, null, color, width);
  function oval(x, y, rx, ry, fill, stroke, width, rotation = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, rotation, 0, turn);
    return path(p, fill, stroke, width);
  }
  function box(x, y, w, h, r, fill, stroke, width) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    return path(p, fill, stroke, width);
  }
  function at(x, y, angle, scale, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    draw();
    c.restore();
  }
  function fade(top, bottom, ...colors) {
    const g = c.createLinearGradient(0, top, 0, bottom);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function spark(x, y, r, color, angle = 0) {
    at(x, y, angle, r / 10, () =>
      path('M0 -14 Q1 -2 10 0 Q1 2 0 14 Q-1 2 -10 0 Q-1 -2 0 -14Z', color),
    );
  }
  const split =
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter('zh', { granularity: 'grapheme' })
      : null;
  function text(s, x, y, size, max, color, align = 'center', truncate = false) {
    let value = String(s ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    c.font = '900 ' + size + 'px ' + face;
    c.textBaseline = 'alphabetic';
    c.textAlign = align;
    c.fillStyle = color;
    if (truncate && c.measureText(value).width > max) {
      const letters = split
        ? Array.from(split.segment(value), (v) => v.segment)
        : Array.from(value);
      do {
        letters.pop();
        value = letters.join('') + '…';
      } while (letters.length > 1 && c.measureText(value).width > max);
    }
    const m = c.measureText(value);
    c.fillText(value, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, max);
  }

  function meteor(x, y, size) {
    at(x, y, -0.69, size, () => {
      const trail = c.createLinearGradient(0, 0, 260, 0);
      trail.addColorStop(0, '#ffcb62');
      trail.addColorStop(1, '#ff764a00');
      path('M-3 1 Q49 -16 260 -5 Q172 -3 0 9Z', trail);
      line('M13 1 Q73 -3 192 -4', paper, 3);
      line('M44 11 L132 9M73 -14L167 -14', sun, 2);
      spark(0, 0, 24, sun, 0.8);
      spark(0, 0, 15, snow, 0.8);
      spark(45, -16, 6, mint, 0.8);
    });
  }

  function night() {
    box(0, 0, 1080, 810, 0, paper);
    c.save();
    c.clip(box(19, 19, 1042, 690, 36, fade(25, 464, '#101f40', '#174473', '#35a6af', '#ffb076')));
    // A fixed scattering keeps the print identical from one export to the next.
    for (let i = 1; i <= 186; i++) {
      const x = 30 + ((i * 337) % 1020),
        y = 30 + ((i * i * 13 + i * 43) % 349);
      if (x < 553 && y < 211) continue;
      const r = 1.2 + (i % 8) * 0.25;
      oval(x, y, r, r, i % 2 ? '#ecffea99' : '#ffdf90aa');
    }
    for (const [x, y, size] of [
      [75, 265, 10],
      [229, 238, 6],
      [315, 307, 16],
      [981, 301, 8],
      [798, 289, 12],
      [505, 282, 10],
      [456, 60, 8],
      [577, 78, 10],
    ])
      spark(x, y, size, paper);
    path(
      'M0 400 Q54 396 98 376 Q147 347 193 375 L290 405 L345 370 Q385 341 445 386 L487 397 L719 395 Q811 342 851 359 L924 378 L1005 349 L1080 380 V486H0Z',
      '#276184',
    );
    path(
      'M0 363 Q70 367 133 406 L193 396 Q257 393 314 441 H0Z M741 440Q847 398 921 400L987 359L1030 370L1080 337V441Z',
      '#18385b',
    );
    if (n === 2) meteor(559, 237, 1.18);
    else if (n === 3) meteor(628, 210, 1.18);
    else meteor(584, 253, 1.18);
    meteor(238, 285, 0.39);
    if (n > 2) meteor(680, 294, 0.47);
    // The far beacon is small enough to show even beside a full boat.
    at(101, 380, -0.055, 1, () => {
      path('M-6 -67L155 -98L165 -54L-6 -60Z', fade(-91, -52, '#ffdf7226', '#fffbb467'));
      outline('M-16 2L-10 -55H10L16 2Z', paper);
      path('M-11 -36L9 -46L11 -34L-12 -22Z', red);
      box(-10, -73, 20, 19, 2, sun, ink, 3);
      outline('M-17 -73L0 -87L17 -73Z', red, 3);
      line('M-16 -55H16M0 -86V-93');
      path('M-31 -6Q-13 -19 7 -8L37 1L43 14L-39 6Z', ink);
    });
    path(
      'M0 421Q120 407 256 419T552 415T833 415T1080 410V727H0Z',
      fade(424, 700, '#52cfbf', sea, '#14406b'),
    );
    for (let i = 0; i < 50; i++) {
      const x = (i * 167) % 1065,
        y = 435 + ((i * i * 7 + i * 17) % 257);
      line('M' + x + ' ' + y + 'q15 -4 31 -1t26 -2', i % 3 ? '#9ae3dba9' : '#ffe6a2b0', 3);
    }
    line('M41 444q10 -6 24 -2t14 2m-26 16h43M964 441h58m-90 16h81m-32 14h39', sun, 4);
    c.restore();
  }

  function heading() {
    text(year + '  /  ' + n + crewArtText(' 人同行', ' aboard', ' 人同行', '人乗船', '명 승선'), 76, 77, 37, 281, mint, 'left');
    if (demo)
      at(439, 71, -0.065, 1, () => {
        box(-65, -30, 130, 60, 10, red, paper, 3);
        text(crewArtText('示例', 'Demo', '範例', 'デモ', '예시'), 0, 0, 37, 108, snow);
      });
    const title = crewArtText('一起看流星', 'Meteor night', '一起看流星', '流れ星の夜', '별똥별의 밤');
    text(title, 75, 167, 88, 450, ink, 'left');
    text(title, 75, 160, 88, 450, paper, 'left');
    at(900, 164, -0.065, 1, () => {
      oval(0, 0, 118, 118, '#ffd05c', ink, 5);
      for (const [x, y, r] of [
        [-53, -78, 13],
        [-76, -59, 6],
        [73, 64, 11],
        [58, 79, 5],
        [85, -35, 9],
      ])
        oval(x, y, r, r, '#edaa45');
      oval(0, 0, 130, 130, null, '#ffe7af88', 2);
      spark(-99, 85, 13, paper);
      spark(92, -90, 17, paper);
      const known = Number.isFinite(score);
      text(known ? score + '%' : crewArtText('同行', 'Crew', '同行', '仲間', '동행'), 0, -20, known ? 85 : 65, 183, ink);
      text(
        known ? crewArtText('节奏重合', 'in sync', '節奏重合', '一致度', '일치도')
          : crewArtText('海风作伴', 'at sea', '海風作伴', '潮風と', '바닷바람'),
        0,
        54,
        31,
        157,
        ink,
      );
    });
  }
  const fur = [orange, snow, '#26466a', '#82da98', paper, '#f47843'];
  const scarf = [red, mint, red, sun, '#66b7f6', mint];
  function faceShape(i) {
    if (i === 0) {
      outline(
        'M-59 -8Q-64 -44 -56 -63Q-53 -70 -44 -65L-20 -44Q-3 -49 19 -46L48 -66Q55 -70 57 -61L58 -15C72 14 52 45 3 47C-43 48 -74 28 -59 -8Z',
        fur[i],
      );
      path('M-51 -31L-50 -55L-31 -40ZM32 -40L49 -57L50 -31Z', '#ec6b48');
      path(
        'M-18 -42L-10 -43Q-8 -25 -13 -24ZM-4 -44H5Q3 -19 0 -20ZM10 -43L20 -42Q15 -21 12 -24Z',
        '#cf673d',
      );
      path('M-37 30Q-37 13 -11 6Q3 0 16 8Q40 14 34 32Q22 46 0 45Q-28 45 -37 30Z', paper);
      line('M-40 13L-68 8M-43 22L-64 26M40 12L65 5M43 22L65 25', ink, 3);
    } else if (i === 1) {
      outline(
        'M-36 -32C-63 -71 -55 -105 -40 -104C-22 -106 -13 -73 -11 -44L7 -45C13 -74 31 -111 49 -101C65 -89 49 -55 35 -36C76 -10 65 44 2 46C-60 49 -79 2 -36 -32Z',
        snow,
      );
      oval(-33, -69, 7, 22, '#ffae93', null, 0, -0.25);
      oval(32, -69, 7, 22, '#ffae93', null, 0, 0.42);
      line('M-28 -38L-20 -33', ink, 3);
      for (let k = 0; k < 5; k++)
        oval(
          40 + Math.cos((turn * k) / 5) * 8,
          -34 + Math.sin((turn * k) / 5) * 8,
          6,
          6,
          sun,
          ink,
          2,
        );
      oval(40, -34, 5, 5, red, ink, 2);
    } else if (i === 2) {
      outline('M-55 12C-61 -69 57 -69 55 12C54 59 -50 61 -55 12Z', fur[i]);
      path('M-43 14C-48 -27 -15 -42 0 -18C30 -47 53 -7 40 20C25 51 -35 49 -43 14Z', paper);
      outline('M-46 -35Q-24 -98 37 -58L50 -34Z', red);
      oval(7, -70, 12, 12, snow, ink, 4);
      outline('M-50 -38Q-1 -55 50 -35L48 -19Q3 -37 -49 -22Z', red);
      line('M-38 -38L-36 -31M-21 -42L-20 -34M-4 -43V-36M15 -43L14 -35M32 -39L30 -32', sun, 3);
    } else if (i === 3) {
      outline(
        'M-51 -15C-68 -51 -22 -72 -9 -41L12 -42C29 -74 68 -51 53 -14C80 24 39 47 1 46C-42 49 -80 23 -51 -15Z',
        fur[i],
      );
      oval(-29, -30, 16, 16, paper);
      oval(30, -30, 16, 16, paper);
      path('M-41 24Q2 6 44 24Q18 43 0 44Q-32 40 -41 24Z', '#fff6b4');
      line('M-4 -10v3M5 -10v3', ink, 3);
      outline('M-27 7Q-6 14 25 5Q15 34 -9 25Z', ink, 3);
      path('M-14 20Q0 11 12 20Q-3 30 -14 20Z', '#ff9771');
    } else if (i === 4) {
      outline(
        'M-51 -8C-65 -57 -12 -54 3 -46C45 -55 61 -31 53 -5C69 36 27 47 1 47C-46 47 -61 27 -51 -8Z',
        paper,
      );
      outline('M-35 -41C-46 -56 -77 -16 -65 14Q-56 28 -41 3Q-27 -31 -35 -41Z', '#8b543e');
      outline('M36 -39C55 -45 80 -10 65 15Q45 24 36 -3Q25 -27 36 -39Z', '#8b543e');
      oval(-20, -8, 18, 23, '#b76a43', null, 0, 0.4);
      path('M-17 21Q2 10 16 21L11 36Q4 48 -4 40Z', '#ff8d79');
      line('M-16 21L-7 37Q2 46 10 37L17 19', ink, 3);
      outline('M-29 -40Q-12 -65 19 -59L38 -38Z', sun, 3);
      line('M-34 -39Q0 -45 43 -32', ink, 5);
      line('M3 -56V-69', ink, 3);
      oval(3, -72, 5, 5, red, ink, 2);
    } else {
      outline(
        'M-49 -10L-60 -67Q-61 -77 -51 -72L-20 -41Q-5 -46 18 -41L48 -69Q56 -77 59 -70L52 -7L63 10L46 14L55 22L5 48Q-2 51 -16 42L-55 20L-44 14L-62 11Z',
        fur[i],
      );
      path('M-56 -48L-58 -70L-39 -54ZM40 -52L56 -69L54 -44Z', ink);
      path('M-55 12Q-30 -3 -2 16Q24 -4 56 10L40 14L48 20L0 46L-47 20L-35 15Z', paper);
      line('M-32 -22L-21 -19M17 -19L29 -23', paper, 4);
    }
  }

  function expression(i) {
    const eyeX = i === 3 ? 30 : 22,
      eyeY = i === 3 ? -30 : -6;
    const gaze = i === 0 ? 4 : i === 1 && n === 2 ? -4 : i < 3 ? 2 : -3;
    for (const side of [-1, 1]) {
      const x = side * eyeX;
      if (i === 4 && side === 1) line('M14 -3 Q21 -14 29 -4', ink, 5);
      else {
        oval(x + gaze, eyeY - 1, 8, 11, ink);
        spark(x + gaze - 1, eyeY - 4, 3.8, snow);
        oval(x + gaze + 3, eyeY + 3, 1.7, 1.7, mint);
      }
      at(side * (i === 3 ? 38 : 34), i === 3 ? 2 : 10, 0, 1, () => {
        oval(0, 0, 8.5, 4.5, '#ff826b');
        line('M-4 1l2 -3M1 1l2 -3', '#ffbc87', 1.4);
      });
    }
    if (i === 3) return;
    if (i === 2) {
      outline('M-17 9Q-4 -2 16 7Q7 26 -2 23Q-11 21 -17 9Z', orange, 3);
      line('M-12 10L12 10', ink, 2.5);
    } else if (i === 1) {
      outline('M-9 13Q-1 17 9 11Q6 31 -3 27Z', '#ff896d', 3);
      oval(0, 5, 4, 3, ink);
    } else {
      oval(0, 8, i === 4 ? 10 : 6.5, i === 4 ? 7 : 4, ink);
      line('M0 11V16Q-7 26 -15 17M0 16Q6 26 15 17', ink, 3.3);
    }
  }

  function passenger(i, x, y, scale) {
    at(x, y, 0, scale, () => {
      if (i === 0) {
        const tail = 'M-26 80C-79 79 -83 64 -88 33Q-91 10 -107 16';
        line(tail, ink, 25);
        line(tail, orange, 17);
        line('M-95 38L-81 35M-92 51L-78 47', '#ce673d', 7);
        line('M-107 16Q-99 13 -95 17', paper, 16);
      }
      outline('M-45 95Q-51 48 -21 30H20Q49 51 44 95Z', fur[i]);
      if (i === 2) oval(0, 72, 23, 25, paper);
      if (i === 0 || i === 5) {
        const side = i === 0 ? -1 : 1;
        c.save();
        c.scale(side, 1);
        outline('M19 43Q50 51 68 33L67 48L76 57Q42 65 19 55Z', scarf[i], 3);
        c.restore();
      }
      outline('M-37 36Q-10 45 37 36L38 51Q10 63 -36 52Z', scarf[i]);
      outline('M15 53L-2 76L-20 52Z', scarf[i], 3);
      line('M-6 63L-1 68L5 61', snow, 2);
      at(0, 0, [-0.11, 0.1, -0.08, 0.1, -0.09, 0.085][i], 1, () => {
        faceShape(i);
        expression(i);
      });
    });
  }
  // A small fixed two-ink stipple recreates a printed-paper surface.
  function paperGrain() {
    if (typeof OffscreenCanvas === 'undefined') return;
    const tile = new OffscreenCanvas(97, 97);
    const brush = tile.getContext('2d');
    const grain = brush.createImageData(tile.width, tile.height);
    let state = 37;
    for (let i = 0; i < grain.data.length; i += 4) {
      state = (state * 16807) % 2147483647;
      const light = state % 2 === 0;
      grain.data[i] = light ? 255 : 26;
      grain.data[i + 1] = light ? 238 : 37;
      grain.data[i + 2] = light ? 201 : 71;
      grain.data[i + 3] = state % 18;
    }
    brush.putImageData(grain, 0, 0);
    c.fillStyle = c.createPattern(tile, 'repeat');
    c.fillRect(0, 0, 1080, 810);
  }
  function voyage() {
    const spacing = [0, 0, 286, 234, 196, 168, 146][n];
    const scale = [0, 0, 1.75, 1.52, 1.31, 1.12, 0.99][n];
    const point = (i) => 540 + (i - (n - 1) / 2) * spacing;
    const half = (spacing * n) / 2 + 57;
    const left = 540 - half,
      right = 540 + half;
    // The rail, paws and engraved passenger tags share the same stations.
    oval(540, 665, half - 15, 19, '#113558ad');
    for (let i = 0; i < n; i++)
      passenger(i, point(i), 532 - scale * [73, 83, 72, 79, 74, 81][i], scale);
    outline(
      'M' +
        left +
        ' 534 H' +
        right +
        ' Q' +
        (right - 37) +
        ' 643 ' +
        (right - 128) +
        ' 664 H' +
        (left + 128) +
        ' Q' +
        (left + 39) +
        ' 655 ' +
        left +
        ' 534Z',
      red,
      7,
    );
    outline(
      'M' +
        left +
        ' 526 H' +
        right +
        ' q14 0 8 15 l-7 11 H' +
        left +
        ' l-8 -12 Q' +
        (left - 13) +
        ' 526 ' +
        left +
        ' 526Z',
      sun,
      6,
    );
    line('M' + (left + 98) + ' 638H' + (right - 98), paper, 7);
    line('M' + (left + 119) + ' 653H' + (right - 125), '#bf4533', 6);
    for (let i = 0; i < n; i++) {
      const x = point(i);
      for (const side of [-1, 1]) {
        at(x + side * 28 * scale, 530, side * 0.07, scale, () => {
          oval(0, 0, 13, 10, fur[i], ink, 3.5);
          if (i !== 2) line('M-5 3V8M3 4V9', ink, 2);
        });
      }
      const w = Math.min(248, spacing - 9);
      box(x - w / 2, 566, w, 56, 12, ink);
      box(x - w / 2, 561, w, 56, 12, paper, ink, 4);
      text(crew[i], x, 589, Math.min(37, spacing * 0.222), w - 14, ink, 'center', true);
    }
    c.save();
    const p = new Path2D();
    p.roundRect(19, 19, 1042, 690, 36);
    c.clip(p);
    path('M0 661Q103 613 178 648T364 674T559 668T734 668T901 649T1080 646V719H0Z', '#227b95');
    line('M18 654 Q93 614 179 648 T362 673 M780 671 Q843 677 922 644 T1064 641', mint, 6);
    path('M0 697Q153 647 265 685T496 696T692 688T880 684T1080 661V715H0Z', '#173f67');
    line('M44 679Q95 662 158 677M236 667L259 672M909 665L951 656M966 680L1020 666', snow, 4);
    spark(155, 639, 13, paper);
    spark(939, 639, 12, paper);
    c.restore();
  }

  night();
  if (!illustrationOnly) heading();
  voyage();
  if (!illustrationOnly) {
    spark(64, 755, 14, red);
    spark(1016, 755, 14, red);
    text(caption, 540, 755, 40, 900, ink);
  }
  paperGrain();
}
