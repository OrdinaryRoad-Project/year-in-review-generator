// Shared by the canvas body and the real HTML sheet in print-motion.js.
const instantCamera = {
  from: 0.25,
  to: 0.708,
  scale: 0.91,
  offset: -0.09,
  ready: 0.12,
  feed: 0.48,
  clear: 0.8,
};
function printGate(t) {
  const ramp = (x) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  const { feed, clear } = instantCamera;
  return {
    feed: ramp((t - feed) / (clear - feed)),
    release: Math.max(0, Math.min(1, (t - clear) / 0.71)),
    slot: 58,
    width: 174,
  };
}

// Local coordinates only. All mechanical motion follows the reader's scroll.
function keepsakeArt(j, k, a, kit) {
  const { c, ink, paper, red, yellow, blue, mint, path, oval, box, line, star, place } = kit;
  const white = '#fffdf1',
    ochre = '#e89636',
    sand = '#efcea0';
  const shade = 'rgba(16,39,68,.19)';
  const ease = (start, end) => {
    const t = Math.min(1, Math.max(0, (k - start) / (end - start)));
    return t * t * (3 - 2 * t);
  };
  const sparkle = (x, y, r, color = yellow) =>
    star(x, y, r * (1 + 0.13 * Math.sin(a * 2 + x)), color, ink, 3);
  const dot = (x, y, r, fill) => oval(x, y, r, r, fill, null);

  if (j === 10) {
    // Draw the very same page again through the moving lens, centred on its focus.
    function page() {
      box(-138, -173, 277, 344, 13, paper, ink, 4);
      line(-101, -170, -101, 167, '#ffac86', 2);
      for (let i = -113; i <= 136; i += 25) line(-121, i, 126, i, '#afcfdb', 1.7);
      box(-86, -150, 83, 13, 6, yellow, null);
      path('M-82 -138 Q-53 -144 -12 -142 M-82 -123 L27 -125', null, ink, 5);
      place(90, -126, 0.14, 1, 1, () => {
        oval(0, 0, 30, 30, red, ink, 3);
        star(0, 0, 22, paper, ink, 2.5);
        dot(-16, -12, 3, white);
      });
      for (const [i, length] of [127, 168, 93].entries()) {
        const y = -95 + i * 23;
        box(-84, y - 6, 11, 11, 2, mint, ink, 2);
        line(-61, y, length - 61, y - 2, ink, 3.5);
      }
      for (const [i, h] of [27, 43, 32, 63, 54, 83, 68].entries())
        box(-83 + 27 * i, 89 - h, 17, h, 2, i === 5 ? yellow : mint, ink, 2.5);
      line(-90, 90, 112, 90);
      path('M-75 44 L-48 24 L-21 38 L6 5 L33 11 L60 -20 L87 -7', null, red, 5);
      for (const [x, y] of [
        [-75, 44],
        [-48, 24],
        [-21, 38],
        [6, 5],
        [33, 11],
        [60, -20],
        [87, -7],
      ])
        oval(x, y, 4, 4, paper, red, 3);
      path('M-80 112 Q-41 108 32 112 M-80 126 L-24 126 M-78 140 L15 139', null, ink, 4);
      path('M101 171 Q112 154 103 137 Q124 143 139 133Z', sand, ink, 3);
    }
    place(-30, -5, -0.105, 1, 1, () => {
      box(-139, -169, 296, 368, 20, ink, null);
      box(-145, -178, 298, 368, 19, blue, ink, 6);
      box(-138, -163, 281, 344, 13, sand);
      for (const [i, fill] of [red, yellow, mint].entries())
        box(121, -123 + i * 56, 51, 39, 8, fill);
      page();
      for (let i = -146; i < 157; i += 33) {
        dot(-118, i, 8, ink);
        box(-158, i - 6, 43, 12, 6, yellow, ink, 3.5);
        line(-152, i - 3, -123, i - 3, white, 2);
      }
      const sweep = ease(0.08, 0.88);
      const x = -57 + 151 * sweep,
        y = -24 + 48 * Math.sin(sweep * 2.4);
      place(x, y, 0, 1, 1, () => {
        oval(3, 12, 99, 99, shade, null);
        place(0, 0, -0.88 + 0.16 * sweep, 1, 1, () => {
          box(-14, 79, 28, 54, 5, ochre);
          box(-24, 114, 48, 116, 20, '#b9392f', ink, 6);
          box(-20, 117, 33, 106, 14, red, null);
          line(-11, 136, -11, 199, '#ffbe79', 6);
          box(-26, 109, 52, 22, 6, yellow, ink, 4);
          line(-17, 116, 11, 116, white, 3);
          for (let i = 0; i < 3; i++) line(1, 187 + i * 9, 16, 181 + i * 9, ink, 2.5);
        });
        oval(0, 0, 97, 97, ochre, ink, 6);
        oval(-2, -3, 93, 92, yellow, null);
        oval(0, 0, 84, 84, ink, ink, 5);
        c.save();
        c.beginPath();
        c.arc(0, 0, 79, 0, 2 * Math.PI);
        c.clip();
        place(-1.58 * x, -1.58 * y, 0, 1.58, 1.58, page);
        dot(0, 0, 80, '#3cc9ee33');
        path('M-91 -53 L-27 -95 L-90 49Z M-77 55 L-10 -92 L8 -91 L-65 69Z', '#ffffff8c', null);
        path('M-60 -28 Q-51 -53 -22 -62 M49 44 L55 36', null, white, 8);
        dot(-64, -12, 4, white);
        c.restore();
        path('M-77 -46 Q-63 -70 -38 -81', null, white, 4);
      });
    });
    sparkle(162, -131, 24);
    sparkle(187, -85, 10, paper);
    sparkle(-202, 105, 15, red);
  }

  if (j === 11) {
    const opened = Math.cos(Math.PI * ease(0.05, 0.31));
    const lift = ease(0.25, 0.51) + 0.08 * ease(0.68, 0.9);
    const flap = () =>
      place(0, -61, 0, 1, opened, () => {
        path('M-192 0 L-16 129 Q0 142 16 129 L192 0Z', opened < 0 ? sand : paper, ink, 5);
        path('M-167 6 L-10 118 Q0 126 10 118 L167 6Z', opened < 0 ? red : '#fce1b8', ink, 3);
        path('M-140 12 L-8 105 Q0 112 8 105 L140 12', null, white, 3);
      });
    const heart = (x, y, size) =>
      place(x, y, -0.1, size, size, () => {
        path(
          'M0 28 C-16 16 -40 -2 -27 -21 Q-15 -36 0 -17 Q14 -36 28 -21 C41 -3 17 17 0 28Z',
          red,
          ink,
          4,
        );
        path('M-20 -9 Q-20 -19 -12 -18', null, white, 4);
      });
    box(-191, -54, 397, 242, 14, ink, null);
    box(-198, -62, 397, 242, 13, ochre, ink, 6);
    if (opened < 0) flap();
    // The paper stays inside the pocket, even while the lid passes edge-on.
    c.save();
    c.beginPath();
    c.rect(-194, -240, 388, 407);
    c.clip();
    place(3 - 6 * lift, -9 - 193 * lift, -0.048 * lift, 1, 1, () => {
      box(-157, 6, 328, 279, 9, shade, null);
      box(-163, 0, 326, 282, 8, paper, ink, 5);
      box(-151, 11, 302, 259, 4, null, '#e1ad74', 2);
      heart(0, 51, 0.91);
      path(
        'M-92 44 Q-71 39 -53 44 M50 44 Q70 38 92 43 M-79 55 L-54 54 M54 54 L79 53',
        null,
        red,
        3,
      );
      path(
        'M-117 93 Q-43 90 121 93 M-117 112 L83 112 M-117 131 Q-4 127 108 131 M-117 150 L55 150',
        null,
        blue,
        4,
      );
      path('M-107 176 C-63 167 -50 190 -29 172 S-31 159 -24 177 Q-17 192 5 171', null, ink, 3);
      star(-116, 43, 11, yellow, ink, 2);
      star(116, 43, 11, yellow, ink, 2);
    });
    c.restore();
    path(
      'M-198 -54 L-12 75 L13 75 L198 -54 L198 168 Q198 180 187 180 H-187 Q-198 180 -198 168Z',
      '#ffe4b6',
      ink,
      5,
    );
    path('M-187 161 L-17 36 Q0 23 17 36 L187 161Z', shade, null);
    path(
      'M-194 171 L-16 47 Q0 36 16 47 L194 171 Q192 180 185 180 H-184 Q-193 180 -194 171Z',
      paper,
      ink,
      4,
    );
    // The repeating bands turn the corners of the envelope.
    for (const side of [-1, 1])
      place(183 * side, -25, 0, side, 1, () => {
        for (let i = 0; i < 5; i++)
          place(0, 38 * i, 0, 1, 1, () =>
            path('M-7 0 L7 -11 V11 L-7 22Z', i % 2 ? blue : red, null),
          );
      });
    for (let i = 0; i < 10; i++)
      place(-164 + 34 * i, 156, 0, 1, 1, () =>
        path('M0 0 H20 L10 15 H-10Z', i % 2 ? blue : red, null),
      );
    if (opened > 0) flap();
    // A stub turns over the spine of its crease. Its shadow stays on the
    // envelope as the near edge lifts, then lands before the ink appears.
    const turn = ease(0.11, 0.66),
      side = Math.cos(Math.PI * turn);
    const rise = 4 * turn * (1 - turn);
    const tx = -80 + 14 * turn,
      angle = 0.13 - 0.23 * turn - 0.24 * rise;
    const stub =
      'M-108 -40H40Q48 -29 56 -40H108V-12A12 12 0 0 0 108 12V40H56Q48 29 40 40H-108V12A12 12 0 0 0 -108 -12Z';
    const foreshorten = Math.max(0.034, Math.abs(side));
    place(tx + 5 + rise * 17, 105 + 18 * rise, angle, foreshorten, 1, () =>
      path(stub, shade, null),
    );
    place(tx, 99 - 95 * rise, angle, foreshorten * (1 + rise * 0.24), 1 + rise * 0.24, () => {
      path(stub, side > 0 ? '#f6c77e' : '#addded', ink, 4);
      const edge = side > 0 ? '#bd632e' : blue;
      for (let i = -3; i <= 3; i++) line(48, i * 9 - 2, 48, i * 9 + 2, edge, 2);
      // Shallow fold and a small punched hole in the counterfoil.
      path('M35 -38L45 -34V34L35 38Z', '#26335321', null);
      line(52, -32, 52, 32, white, 2);
      oval(74, 0, 13, 13, paper, ink, 2);
      if (side > 0) {
        for (let i = 0; i < 3; i++) line(-88, -19 + 17 * i, 19 - i * 13, -19 + 17 * i, edge, 3);
        heart(7, 11, 0.5);
      } else {
        c.fillStyle = ink;
        c.font = 'bold 44px monospace';
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.fillText(String(DATA.year), -31, -4);
        line(-86, 22, 20, 22, blue, 3);
        for (let i = 0; i < 4; i++) oval(-86 + i * 35, 22, 5, 5, i === 3 ? red : paper, blue, 2);
      }
    });
    const pressed = ease(0.648, 0.725);
    place(122, 103, -0.19, 1, 1, () => {
      // The postmark rolls onto the ticket from the circular seal to the waves.
      c.beginPath();
      c.rect(37 - 110 * pressed, -37, 110 * pressed, 74);
      c.clip();
      oval(0, 0, 33, 33, paper, blue, 3);
      oval(0, 0, 27, 27, paper, blue, 1.8);
      path('M-18 7 Q-6 -20 2 -2 Q8 -10 18 -4 M-14 9 Q-4 0 8 10', null, blue, 3);
      for (let i = -1; i <= 1; i++)
        place(-69, i * 8, 0, 1, 1, () => path('M0 0 Q9 -5 17 0 T35 0', null, blue, 2.5));
    });
    if (opened > 0) heart(0, -61 + 115 * opened, opened);
    sparkle(-196, -146, 23);
    sparkle(201, -102, 15, mint);
    sparkle(183, -157, 9, paper);
  }

  if (j === 12) {
    // The flash locks at the top of the rails before the shutter fires.
    // Keep the shutter open over a range of scroll positions, then stow the
    // lamp completely before engaging the rollers. Reverse uses the same path.
    const lift = ease(instantCamera.ready, 0.234) * (1 - ease(0.414, instantCamera.feed));
    const flash = ease(0.234, 0.273) * (1 - ease(0.36, 0.414));
    const shutter = ease(0.205, 0.24) * (1 - ease(0.359, 0.406));
    const lampY = -122 - 54 * lift;
    const gate = printGate(k);
    place(0, 11 * shutter, 0, 1, 1, () => {
      box(-149, -192, 72, 31, 9, '#be402e', ink, 5);
      box(-141, -189, 56, 12, 4, red, null);
    });
    box(-175, -164, 363, 254, 27, ink, null);
    box(-184, -174, 364, 254, 25, ochre, ink, 6);
    box(-180, -170, 347, 231, 21, yellow, null);
    path('M-171 -134 Q-172 -162 -150 -162 H-32', null, paper, 6);
    box(-188, -82, 372, 117, 15, red, ink, 5);
    box(-182, -75, 362, 97, 11, '#ff8842', null);
    for (let i = 0; i < 7; i++) {
      const x = -168 + i * 12;
      line(x, -55, x, 9, '#c94d32', 5);
      line(x - 2, -56, x - 2, 6, yellow, 2);
    }
    for (const [i, color] of [red, yellow, mint, blue].entries())
      box(95 + i * 12, -81, 12, 113, 0, color, null);
    box(91, -40, 56, 45, 9, paper, ink, 4);
    oval(119, -18, 13, 13, red, ink, 4);
    dot(114, -23, 4, white);
    box(-156, -145, 79, 43, 10, ink, ink, 3);
    box(-149, -138, 61, 25, 6, blue, null);
    path('M-146 -119 L-130 -137 H-107 L-126 -114 H-146Z', mint, null);
    box(51, -148, 103, 52, 9, ink, ink, 5);
    for (const x of [70, 122]) {
      box(x, lampY, 13, -103 - lampY, 3, '#7289a4', ink, 3);
      line(x + 4, lampY, x + 4, -107, paper, 2);
    }
    box(51, lampY - 26, 103, 52, 9, paper, ink, 5);
    box(57, lampY - 20, 91, 39, 4, white, '#ba946b', 2);
    for (let i = 0; i < 9; i++) line(65 + i * 9, lampY - 13, 65 + i * 9, lampY + 12, sand, 3);
    oval(-1, -40, 86, 86, shade, null);
    for (const [r, color] of [
      [83, paper],
      [73, ink],
      [56, '#456b88'],
      [46, ink],
      [32, blue],
    ])
      oval(-5, -50, r, r, color, ink, 4);
    for (let i = 0; i < 40; i++)
      place(-5, -50, (i * Math.PI) / 20, 1, 1, () => line(0, 62, 0, 68, '#69829a', 2.6));
    dot(-5, -50, 21, ink);
    dot(-21, -68, 13, mint);
    dot(-24, -72, 6, white);
    dot(11, -34, 5, white);
    path('M-43 -62 Q-38 -80 -17 -88', null, paper, 5);
    // Only the rollers live on canvas. The actual HTML card feeds through them.
    const half = gate.width / 2;
    box(-half - 21, gate.slot - 13, gate.width + 42, 26, 9, ink, ink, 4);
    line(-half - 9, gate.slot - 6, half + 9, gate.slot - 6, '#617388', 3);
    for (const side of [-1, 1]) {
      const x = side * (half + 11);
      box(x - 4, gate.slot - 2, 8, 11, 3, '#456b88', null);
      line(x - 2, gate.slot + 1, x + 2, gate.slot + 1, mint, 2);
    }
    if (flash > 0) {
      place(103, lampY, 0, flash, flash, () => {
        oval(0, 0, 76, 55, '#ffef9688', null);
        for (const side of [-1, 1]) {
          line(side * 54, -24, side * 79, -38, yellow, 7);
          line(side * 53, 22, side * 71, 37, paper, 7);
        }
        place(0, 0, 0, 1.66, 1, () => star(0, 0, 59, white, yellow, 4));
      });
    }
    sparkle(197, -168, 21, paper);
    sparkle(167, 145, 23);
    sparkle(-168, 134, 14, mint);
  }
}
