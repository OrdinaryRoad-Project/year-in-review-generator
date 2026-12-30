// One moving window post separates the opaque canvas and the live view.
// Leave a little room at both ends for the paper border and its shadow.
const railCut = (f) => mix(1.04, -0.04, cue(f, 0.629, 0.771));

// An iris around the actual selected date opens into a coastal station.
// Distances are measured in carriage space. As the camera follows the tram,
// the sleepers, trees, hills and sun recede at different rates.
function railJourney(f, frame, kit) {
  if (f >= 0.771) return;
  const { c, ink, paper, red, yellow, path, oval, line, box, place, star } = kit;
  const { width: w, height: h, x, y, day } = frame;
  const unit = Math.min(w, h) / 505;
  const depart = cue(f, 0.219, 0.312),
    run = cue(f, 0.278, 0.736),
    sunset = cue(f, 0.546, 0.697);
  const half = w / (2 * unit),
    base = h / (2 * unit);
  const lampX = half * (0.54 - run * 2.12);
  const lampY = -63;
  const px = mix(day?.x ?? x, x + lampX * unit, depart);
  const py = mix(day?.y ?? y, y + lampY * unit, depart);
  const radius = mix((day?.height || 29) * 0.54, 22 * unit, depart);
  const speed = run * half;
  // Keep the lamp as a single, unbroken point of light during the push in.
  if (f > 0.255) {
    c.save();
    c.translate(x, y);
    c.scale(unit, unit);
    const reveal = cue(f, 0.256, 0.398);
    const mask = new Path2D();
    mask.roundRect(-half, -base, half * 2, base * 2, frame.corner / unit);
    const post = half * (2 * railCut(f) - 1);
    if (post < half) {
      c.beginPath();
      c.rect(-half, -base, Math.max(0, post + half), base * 2);
      c.clip();
    }
    if (reveal < 1) {
      c.beginPath();
      c.arc(
        (px - x) / unit,
        (py - y) / unit,
        18 + Math.hypot(half * 1.68, base + 84) * reveal,
        0,
        2 * Math.PI,
      );
      c.clip();
    }
    c.clip(mask);
    const sky = c.createLinearGradient(0, -base, 0, base * 0.51);
    sky.addColorStop(0, '#364d94');
    sky.addColorStop(0.73, '#e57959');
    sky.addColorStop(1, '#ffcf85');
    c.fillStyle = sky;
    c.fillRect(-half, -base, half * 2, base * 2);
    const sx = half * 0.21 - speed * 0.25;
    const sy = -112 + 164 * sunset + 125 * (1 - cue(f, 0.266, 0.408));
    oval(sx, sy, 109, 109, '#fff2c739', null);
    oval(sx, sy, 90, 90, '#fff2c74f', null);
    oval(sx, sy, 74, 74, paper, null);
    if (sunset > 0) {
      for (let i = 0; i < 20; i++) {
        const x = half * (((i * 0.43 - run * 0.036 + 1) % 1) * 2 - 1);
        star(x, -base + 22 + ((i * 37) % 126), (i % 3 === 0 ? 6 : 3) * sunset, paper, null);
      }
    }
    for (let i = -2; i < 6; i++) {
      const cx = half * (i * 0.61) - speed * 0.28;
      const cy = -120 - Math.sin(i * 31) * 60;
      place(cx, cy, 0, 0.84, 0.84, () =>
        path(
          'M-102 0Q-88 -13 -67 -9Q-54 -28 -28 -23Q-7 -77 35 -26Q65 -29 72 -7L121 0Z',
          '#fffddd92',
          null,
        ),
      );
    }
    for (let i = 0; i < 2; i++) {
      const shift = (i ? 0.38 : 0.153) * speed;
      const fill = i ? '#2d5377' : '#80749b';
      for (let pos = -half - 420 - (shift % 420); pos < half + 100; pos += 420)
        place(pos, 10 + i * 37, 0, 1, 1, () =>
          path(
            'M-1 11Q40 -33 75 -31Q112 -32 167 -82Q213 -110 263 -61Q306 -30 340 -29Q370 -31 421 11V119H-1Z',
            fill,
            null,
          ),
        );
    }
    c.fillStyle = '#22668c';
    c.fillRect(-half, 49, half * 2, base);
    for (let i = 0; i < 26; i++) {
      const tx = -half + ((i * 109 + half * 2 - speed * 0.56) % (half * 2));
      line(tx, 53 + ((i * 29) % 82), tx + 6 + (i % 7) * 3, 53 + ((i * 29) % 82), '#fff1d294', 2);
    }
    // Each tree keeps its colour as it travels past the window.
    const grove = [
      ['#ffbeba', '#d88293'],
      ['#68c06f', '#3d9861'],
      ['#ed7434', '#b3432f'],
      ['#d5ebf8', '#7290ba'],
    ];
    for (let m = 0; m * 173 < half * 3.4 + 80; m++) {
      const [blossom, foliage] = grove[Math.min(3, Math.floor((m * 173) / (half * 0.85)))];
      const tx = -half + 45 + m * 173 - speed * 1.4;
      if (tx < -half - 120 || tx > half + 120) continue;
      const z = 0.73 + 0.26 * Math.cos(m * 2.3);
      place(tx, 140, 0, z, z, () => {
        path('M-12 12L-7 -101L-50 -148L-6 -118L0 -158L7 -86L42 -125L8 -71L15 12Z', ink, null);
        for (const [dx, dy, r] of [
          [-42, -149, 36],
          [37, -136, 44],
          [5, -181, 54],
        ]) {
          oval(dx, dy, r, r, foliage, ink, 3);
          oval(dx, dy - r * 0.19, r * 0.94, r * 0.77, blossom, null);
          path('M' + (dx - 24) + ' ' + (dy - 11) + 'l16 -10l8 14l12 -6', null, '#fff5cbba', 4);
        }
      });
    }
    box(-half, 148, half * 2, base, 0, ink, null);
    for (let i = 0; i < 12; i++) {
      const tx = -half + ((i * 137 + half * 3 - speed * 1.18) % (half * 2));
      place(tx, 175 + (i % 3) * 16, 0, 1, 1, () =>
        path(
          'M-19 0Q-25 -16 -39 -21Q-5 -25 0 -9Q5 -30 29 -34L17 -7L43 -16L21 1Z',
          grove[i % 4][1],
          null,
        ),
      );
    }
    // Lamp base follows the platform. Hide it behind the moving carriage.
    if (f >= 0.293) {
      line(lampX - 32, 136, lampX - 32, lampY - 17, ink, 10);
      line(lampX - 32, lampY - 17, lampX + 2, lampY - 17, ink, 8);
      box(lampX - 43, 110, 22, 28, 3, '#827780', ink, 3);
      oval(lampX, lampY, 25, 25, ink, null);
      oval(lampX, lampY, 20, 20, yellow, null);
      oval(lampX, lampY, 14, 14, paper, null);
      oval(lampX, lampY, 41, 41, '#fff6b564', null);
    }
    // Wheel rotation uses actual distance on the track, including camera pan.
    const tramX = half * (-1.51 + 3.08 * run),
      z = 0.85;
    place(tramX, 11, 0, z, z, () => voyageArt(2, run, 0, kit, ((3.08 + 2.12) * speed) / z));
    for (let i = 0; i < 23; i++) {
      const dx = (((i * 1.73 + 4 - run * 1.1) % 1) * 2 - 1) * half;
      const dy = (((i * 0.367 + 0.96 * run) % 1) * 2 - 1) * base;
      const size = 2 + (i % 5);
      place(dx, dy, i + run * 6, 1, 1, () =>
        oval(0, 0, size, size * (0.49 + 0.4 * sunset), grove[i % 4][0], null),
      );
    }
    path('M-123 -260L-18 -260L-303 260H-408ZM7 -260L25 -260L-260 260H-278Z', '#ffffff1a', null);
    c.strokeStyle = ink;
    c.lineWidth = 13;
    c.stroke(mask);
    if (post < half) {
      line(post, -base, post, base, ink, 40);
      line(post - 10, -base, post - 10, base, yellow, 7);
    }
    c.restore();
  }
  if (f < 0.34) {
    const r = radius * cue(f, 0.175, 0.227) * (1 - cue(f, 0.308, 0.34));
    oval(px, py, r, r, red, ink, Math.max(1.5, r * 0.17));
    oval(px, py, r * 0.8, r * 0.8, yellow, null);
    oval(px, py, r * 0.62, r * 0.62, paper, null);
    const flare = 1 - cue(f, 0.258, 0.34);
    oval(px, py, r * 2.02 * flare, r * 2.02 * flare, '#fff1ae55', null);
    star(px, py, r * 2.3 * flare, paper, null);
  }
}

// Each illustration is drawn in the moving camera's local coordinates.
function voyageArt(j, k, a, kit, travel = 0) {
  const { c, ink, paper, red, yellow, blue, mint, path, oval, box, line, star, place } = kit;
  const foam = '#b4f0ed',
    sky = '#70c3ef',
    azure = '#3179d7',
    rust = '#be3c33',
    amber = '#ff993d',
    butter = '#ffe5a4',
    dusk = '#355481';
  const sin = Math.sin;
  const ramp = (from, to) => {
    const x = Math.max(0, Math.min(1, (k - from) / (to - from)));
    return x * x * (3 - 2 * x);
  };
  const dots = (x, y, n, gap, r, colour) => {
    for (let i = 0; i < n; i++) oval(x + i * gap, y, r, r, colour, null);
  };
  if (j === 0) {
    // The boom stays at deck height as the canvas is hoisted.
    const wind = sin(a * 2.4 + k * 7),
      swell = sin(a * 2.1 + k * 9);
    const hoist = 0.16 + 0.84 * ramp(0.03, 0.46),
      jib = 0.19 + 0.81 * ramp(0.11, 0.5);
    path('M-218 93Q-180 50 -146 85T-81 84L122 70Q162 32 202 54Q172 59 184 91L-110 121Z', sky);
    place(0, swell * 4, swell * 0.035, 1, 1, () => {
      line(-16, -153, -16, 52, ink, 10);
      line(-16, -153, -16, 52, amber, 4);
      line(-17, -135, -163, 56, ink, 2.6);
      line(-15, -131, 169, 44, ink, 2.6);
      place(-17, -151, wind * 0.08, 1, 1, () => {
        path('M0 0Q18 -13 39 -6Q56 1 74 -7L59 11L71 25Q53 32 34 24Q13 18 0 27Z', yellow);
        path('M15 2Q26 -3 37 1L35 17Q24 13 14 17Z', red, null);
      });
      oval(-16, -153, 5, 5, paper);
      place(-22, 24, 0, 1, hoist, () => {
        path('M0 0L-150 10Q-94 -26 -3 -154Q-15 -78 0 0Z', paper);
        path('M-53 -86Q-28 -119 -3 -154Q-8 -120 -8 -91Z', red, ink, 3);
        path('M-117 -15Q-97 -34 -75 -59L-8 -65L-5 -24Z', red, ink, 3);
        path('M-138 6Q-116 -5 -96 -22L-7 -29L-4 -4Z', '#d09b602e', null);
        line(-69, -48, -22, -52, paper, 3);
        line(-42, -76, -24, -77, butter, 5);
      });
      place(-8, 19, 0, 1, jib, () => {
        path('M0 0Q80 -15 160 4Q132 -85 0 -148Q17 -75 0 0Z', paper);
        path('M0 -148Q63 -118 106 -76Q64 -95 8 -94Q6 -120 0 -148Z', red, ink, 3);
        path('M9 -65Q81 -70 136 -43Q145 -32 154 -12Q83 -32 6 -24Z', red, ink, 3);
        path('M4 -142Q48 -106 49 -10L6 -5Q20 -71 4 -142Z', '#8b462730', null);
        path('M27 -84Q56 -86 89 -77', null, butter, 5);
        path('M113 -39L128 -34', null, paper, 4);
        path('M71 -92Q123 -52 138 -6', null, ink, 1.6);
      });
      line(-166, 36, 3, 23, ink, 7);
      line(-6, 20, 154, 26, ink, 7);
      path('M-124 68L-106 40L-15 33L2 55L50 52L57 70Z', yellow);
      for (let i = 0; i < 3; i++) box(-101 + 27 * i, 46 - 2 * i, 16, 10, 3, blue, ink, 2.6);
      path('M-168 59L-171 45L-125 42L-125 65M94 50L89 31L166 27L171 39', null, ink, 3);
      line(123, 30, 127, 47, ink, 3);
      path('M-181 58Q20 65 190 32Q160 73 107 106Q-59 130 -144 105Z', red);
      path('M-165 80Q1 92 166 59L142 82Q10 110 -153 94Z', rust, null);
      path('M-180 58Q24 65 190 32L176 50Q-5 83 -170 72Z', paper, ink, 3);
      path('M-119 107Q34 110 131 88L110 106Q-24 127 -119 107Z', blue, ink, 3);
      for (const [x, y] of [
        [-95, 89],
        [-56, 89],
        [-17, 88],
        [22, 85],
      ])
        oval(x, y, 6, 6, sky, ink, 3);
      line(55, 84, 91, 79, yellow, 4);
      oval(-135, 70, 18, 18, paper);
      oval(-135, 70, 8, 8, red);
      for (let h = 0; h < 4; h++)
        place(-135, 70, (h * Math.PI) / 2, 1, 1, () => line(-3, -13, 3, -13, red, 6));
    });
    place(-swell * 5, 1 + wind * 3, 0, 1, 1, () => {
      path(
        'M-214 111Q-194 87 -155 97Q-167 85 -182 84Q-137 72 -111 103Q-83 122 -36 105Q-49 115 -44 123Q25 128 86 91Q85 101 100 103Q140 99 148 77Q161 84 181 66Q188 92 163 107Q179 103 210 108Q182 139 112 126Q60 149 3 138Q-62 153 -101 129Q-149 136 -168 115Z',
        foam,
      );
      path(
        'M-162 103Q-112 114 -92 119Q-46 140 23 125Q84 111 104 114Q150 116 171 86Q169 106 141 117L181 115Q149 130 112 121Q52 143 9 132Q-51 149 -97 124Z',
        azure,
        null,
      );
      path('M-108 152Q-52 163 -3 149M21 146Q82 155 125 139M-202 123L-158 132', null, ink, 3);
      path('M-86 136Q-69 143 -49 141M126 100Q141 97 146 91', null, paper, 5);
    });
    for (let i = 0; i < 9; i++) {
      const t = (a * 0.45 + k * 1.6 + i * 0.31) % 1;
      const s = i % 2 ? 1 : -1,
        r = (3 + (i % 4)) * sin(Math.PI * t);
      if (r > 0.6)
        oval(
          s * (151 + i * 3 + t * 48),
          86 - (22 + (i % 3) * 13) * 4 * t * (1 - t),
          r,
          r * 1.25,
          paper,
          ink,
          2,
        );
    }
    star(-155, -77, 12, yellow);
    star(147, -105, 9, paper);
    return;
  }

  if (j === 1) {
    // A stiff backing, layered leaves and a sheet curling up from its free edge.
    const turn = ramp(0.09, 0.53),
      flap = sin(a * 2 + k * 10);
    const fly = (x, y, rot, scale) =>
      place(x, y, rot, scale, scale, () => {
        path('M-29 -24Q-11 -21 18 -35L34 13Q11 16 -9 34Z', paper, ink, 3);
        path('M-9 34L-15 16L1 26Z', butter, ink, 2.5);
        for (let i = 0; i < 3; i++)
          line(-14 + 3 * i, -11 + i * 8, 9 + i * 3, -18 + i * 8, blue, 2.5);
      });
    fly(-118 - 95 * turn, -20 - 68 * turn, turn * -1.2 + 0.12 * flap, 0.85);
    fly(130 + 76 * turn, 40 - 150 * turn, turn * 0.9 + 0.14 * flap, 0.72);
    place(0, 0, -0.06, 1, 1, () => {
      path('M-151 -100L158 -100Q173 -100 175 -78L198 125Q202 145 177 145L-143 145Z', blue);
      path('M-161 -86L154 -85L153 144H-174Q-190 144 -188 125L-175 -72Z', azure);
      path('M176 78L183 132H162Z', ink);
      box(-172, -116, 335, 246, 15, butter);
      box(-170, -118, 335, 240, 13, paper);
      box(-168, -120, 335, 235, 13, butter);
      box(-166, -123, 335, 231, 14, paper);
      path('M-166 -63V-109Q-166 -123 -149 -123H152Q169 -123 169 -106V-63Z', red);
      line(-160, -69, 163, -69, rust, 6);
      line(-151, -78, -111, -78, butter, 4);
      dots(106, -79, 5, 10, 2.8, paper);
      for (let i = 0; i < 7; i++)
        for (let r = 0; r < 4; r++)
          box(-140 + i * 41, -42 + r * 34, 31, 23, 4, i > 4 ? '#ffd1b4' : '#c8e1e4', null);
      place(
        2,
        23,
        -0.16,
        1 + 0.085 * Math.sin(turn * Math.PI),
        1 + 0.085 * Math.sin(turn * Math.PI),
        () => {
          oval(2, 4, 75, 75, ink);
          oval(0, 0, 74, 74, red);
          oval(0, 0, 64, 64, paper, ink, 3);
          oval(0, 0, 57, 57, butter, red, 3);
          for (let i = 0; i < 20; i++)
            place(0, 0, (i * Math.PI) / 10, 1, 1, () => oval(0, -69, 1.8, 1.8, paper, null));
          const stamp = 'M0 -47L14 -16L48 -14L23 10L30 44L0 26L-32 43L-24 10L-49 -14L-15 -17Z';
          place(0, 5, 0, 1, 1, () => path(stamp, rust));
          path(stamp, yellow);
          path('M-32 -8L-9 -10L-2 -25', null, paper, 5);
        },
      );
      if (turn < 0.97) {
        const h = 1 - turn,
          y = 107 - 199 * turn,
          corner = 166 - turn * 210;
        c.save();
        // The loose leaf folds up against the binding before it disappears.
        c.translate(0, -61);
        c.scale(1, 1 - ramp(0.38, 0.48));
        c.translate(0, 61);
        path(
          `M-165 -61H167L167 ${y - 30 * h - 18 * turn}Q${corner + 38} ${y + 10} ${corner - 34} ${y + 3}L-163 ${y}Z`,
          paper,
        );
        if (turn < 0.67)
          place(-125, -49, 0, 1, 1 - turn * 1.45, () => {
            for (let i = 0; i < 6; i++)
              for (let r = 0; r < 4; r++)
                box(i * 42, r * 30, 31, 21, 4, i === 4 ? mint : foam, null);
          });
        path(
          `M-165 ${y}Q-64 ${y - 79 * turn} ${corner - 34} ${y - 49}Q${corner + 40} ${y - 36} 167 ${y - 46}Q${corner + 12} ${y + 23} -165 ${y}Z`,
          butter,
          ink,
          3,
        );
        c.restore();
      }
      for (let i = 0; i < 7; i++) {
        const x = -128 + i * 43;
        oval(x, -97, 8, 8, ink, null);
        box(x - 5, -140, 10, 47, 5, paper, ink, 3);
        line(x + 2, -130, x + 2, -108, sky, 2);
      }
    });
    star(204, 16 + flap * 5, 16);
    star(-207, 63 - flap * 5, 12, paper);
    path('M-160 -122L-179 -143M-146 -131L-152 -154M180 92L208 85M184 108L210 112', null, ink, 4);
    return;
  }

  // The canvas follows the tram. Cancel its displacement for trackside objects.
  const rail = 140,
    wire = -155,
    radius = 24,
    axle = rail - radius,
    pitch = 48,
    span = pitch * 32;
  c.beginPath();
  for (let x = -span - (travel % pitch); x <= span; x += pitch) {
    c.moveTo(x + 29, rail - 17);
    c.lineTo(x - 6, rail + 13);
  }
  c.lineWidth = 8;
  c.strokeStyle = dusk;
  c.stroke();
  line(-span, rail - 14, span, rail - 14, ink, 5);
  line(-span, rail + 4, span, rail + 4, ink, 8);
  line(-span, rail + 3, span, rail + 3, sky, 2);
  for (let x = -1440 - (travel % 360); x < 1440; x += 360) {
    place(x, wire, 0, 1, 1, () => {
      path('M0 -29Q180 3 360 -29M0 -29V0M90 -17V0M180 -13V0M270 -17V0', null, dusk, 2.5);
      line(-4, -27, 4, -27, ink, 5);
    });
  }
  line(-span, wire, span, wire, ink, 4);

  // Only the sprung body moves vertically. The tread radius includes the rim.
  const phase = (travel * Math.PI * 2) / (pitch * 3);
  const bounce = 1.1 * sin(phase) + 0.35 * sin(2 * phase);
  path('M-172 79L162 82L158 112L-171 107Z', ink);
  for (const x of [-138, -84, -8, 46]) {
    oval(x, axle, radius, radius, ink, null);
    oval(x, axle, 20, 20, dusk, null);
    place(x, axle, travel / radius, 1, 1, () => {
      oval(0, 0, 16, 16, sky, ink, 3);
      path('M0 -14V14M-12 -7L12 7M-12 7L12 -7', null, ink, 3);
      oval(0, 0, 6, 6, paper, ink, 2.5);
      oval(0, 12, 2.7, 2.7, yellow, null);
    });
  }

  // The pickup shoe touches the underside of the wire. Both arms keep their length.
  const shoe = wire + 2 + 4,
    base = -105 + bounce,
    half = (base - shoe) / 2,
    reach = Math.sqrt(54 ** 2 - half ** 2);
  for (const side of [-1, 1]) {
    const elbow = 6 + side * reach;
    line(6, shoe, elbow, shoe + half, ink, 5);
    line(elbow, shoe + half, 6, base, ink, 6);
    oval(elbow, shoe + half, 4, 4, yellow, ink, 2.5);
  }
  line(-25, shoe, 37, shoe, ink, 8);
  line(-21, shoe, 33, shoe, amber, 3);
  place(0, bounce, 0, 1, 1, () => {
    box(-46, -105, 107, 21, 6, dusk);
    for (let i = 0; i < 6; i++) line(-33 + i * 16, -98, -33 + i * 16, -87, sky, 3);
    path('M-181 -51Q-181 -73 -159 -74L85 -89L181 -76L190 81L69 113L-177 90Z', amber);
    path('M-181 -50Q-181 -70 -159 -74L81 -90L77 40L-180 39Z', butter);
    path('M-177 76L85 90L73 104L-177 87Z', rust, null);
    line(-177, 55, 79, 61, paper, 5);
    line(-178, 64, 76, 72, red, 5);
    for (let i = 0; i < 5; i++) {
      const x = -167 + i * 47,
        y = -43 - i * 1.8;
      place(x, y, 0, 1, 1 + i * 0.028, () => {
        box(0, 0, 37, 67, 6, azure, ink, 3.5);
        path('M3 29L34 15L34 38L3 53Z', sky, null);
        line(1, 15, 36, 15, ink, 3);
        line(17, 15, 17, 25, ink, 2);
        oval(17, 29, 4, 4, null, paper, 2);
        path('M4 60Q8 49 14 53Q22 45 33 49V63H4Z', dusk, null);
        line(7, 8, 21, 8, foam, 2);
      });
    }
    path('M-125 -58L-125 93M-78 -59L-78 96', null, ink, 3);
    box(-120, 36, 37, 45, 3, yellow, ink, 2);
    line(-102, 40, -102, 78, ink, 2);
    line(-92, 46, -92, 55, ink, 3);
    path(
      'M69 -69Q81 -92 126 -90Q179 -91 186 -63L194 75Q193 106 166 111L96 116Q72 118 66 94Z',
      yellow,
    );
    path('M69 -62Q70 -85 128 -84Q180 -85 186 -61L189 29L67 34Z', paper);
    path(
      'M-190 -55Q-189 -75 -168 -79L87 -96Q163 -103 185 -84Q198 -78 193 -64Q134 -80 65 -68L-181 -53Z',
      red,
    );
    path('M-173 -69L52 -85M91 -87Q135 -94 167 -83', null, butter, 4);
    for (const x of [77, 133]) {
      place(x, -49, -0.028, 1, 1, () => {
        box(0, 0, 47, 70, 8, blue);
        path('M4 14L43 9V46L4 60Z', azure, null);
        path('M3 29L42 12V24L3 42ZM3 49L42 31V35L3 54Z', sky, null);
        line(6, 59, 29, 42, ink, 3);
        line(7, 10, 34, 10, foam, 3);
      });
    }
    box(101, -68, 52, 15, 7, ink, ink, 2);
    dots(113, -61, 4, 10, 3, yellow);
    path('M68 64Q125 76 191 58L193 88Q190 100 181 103L80 111L68 95Z', red, ink, 3);
    line(112, 45, 145, 44, rust, 3);
    line(112, 52, 145, 51, rust, 3);
    for (const x of [89, 173]) {
      const y = x < 100 ? 70 : 65;
      oval(x, y, 14, 14, paper);
      oval(x, y, 8, 8, yellow, ink, 2);
      oval(x - 2, y - 2, 3, 3, paper, null);
    }
    star(130, 75, 14, paper, ink, 2);
    path('M64 95Q115 103 194 87L201 101Q144 120 68 111Z', dusk);
    line(94, 104, 150, 101, sky, 4);
    box(122, 103, 22, 18, 5, ink);
    line(126, 109, 140, 109, sky, 3);
  });
  // A few reeds pass in front of the sleepers, closer than the rails.
  for (let x = -1690 - ((travel * 1.18) % 380); x < 1520; x += 380) {
    place(x, rail + 22, 0, 1, 1, () => {
      path(
        'M-14 0Q-21 -15 -35 -19Q-12 -21 -7 -7Q-8 -28 2 -36L4 -9Q13 -22 26 -21L13 0Z',
        mint,
        ink,
        3,
      );
      path('M13 0H34M-27 0H-14M-46 0H-39', null, ink, 3);
    });
  }
  star(200, -101, 13, paper);
  star(-145, -111, 10, yellow);
}
