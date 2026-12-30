// Three gouache cutouts share the same ink, paper and hand-drawn contours as the coast.
function airwavesArt(j, k, a, kit) {
  const { c, ink, paper, red, yellow, blue, mint, path, oval, box, line, star, place } = kit;
  const { sin, cos, PI } = Math;
  const t = (k - 0.5) * 2;
  const orange = '#ff9038',
    rust = '#cf382a',
    sky = '#81ceff',
    navy = '#173d82',
    pine = '#18897c',
    foam = '#fffcf1',
    shade = '#badfee';
  const both = (draw) => {
    for (const side of [-1, 1]) place(0, 0, 0, side, 1, () => draw(side));
  };
  function cloud(x, y, scale, phase) {
    place(x + phase * (32 * t + 4 * sin(a * 0.7)), y, 0, scale, scale, () => {
      path(
        'M-68 13Q-66-4-47-4Q-46-24-24-19C-13-56 32-49 34-17Q62-22 62 4Q81 4 80 13Q46 21-68 13Z',
        paper,
        ink,
        3.3,
      );
      path('M-55 10Q-35 4-25 9Q-3-5 20 6Q45 0 64 10Q26 18-55 10Z', shade, null);
      path('M-14-26Q-3-41 14-32', null, foam, 5);
      line(-41, 24, -4, 24, paper, 5);
      line(6, 24, 17, 24, paper, 5);
    });
  }
  if (j === 3) {
    // A spring steel inner bridge, stitched leather headband and articulated ear cushions.
    const cable = 'M115 112C168 173 99 212 53 186C24 169 54 128 81 157C113 193 11 238-56 191';
    path(cable, null, ink, 12);
    path(cable, null, red, 5);
    place(-56, 191, 0.57, 1, 1, () => {
      box(-63, -5, 38, 10, 4, yellow, ink, 3);
      line(-53, -4, -53, 4, ink, 3);
      box(-33, -11, 31, 22, 6, blue);
      line(-26, -4, -13, -4, sky, 3);
      box(-6, -7, 12, 14, 3, paper, ink, 3);
    });
    const arch = 'M-170 55C-213-254 213-254 170 55';
    path(arch, null, ink, 26);
    path(arch, null, paper, 16);
    path(arch, null, sky, 7);
    const band = 'M-166-39C-127-212 127-212 166-39';
    c.save();
    c.lineCap = 'butt';
    path(band, null, ink, 52);
    path(band, null, orange, 42);
    path('M-149-34C-116-180 116-180 149-34', null, red, 12);
    path('M-143-34C-110-172 110-172 143-34', null, ink, 4);
    path('M-157-90C-99-204 81-208 149-104', null, yellow, 13);
    c.restore();
    path('M-124-142Q-87-177-42-181M-26-184L-11-185', null, foam, 6);
    c.save();
    c.setLineDash([4, 7]);
    path('M-159-49C-118-191 118-191 159-49', null, ink, 2);
    c.restore();
    both((side) => {
      place(164, -44, 0.27, 1, 1, () => {
        box(-27, -14, 54, 38, 9, blue);
        box(-20, -11, 37, 9, 4, sky, null);
        line(-19, 12, 18, 12, navy, 6);
        oval(1, 5, 6, 6, yellow, ink, 3);
      });
      place(146, 75, 0.25 + 0.14 * t + side * 0.018 * sin(a * 1.7), 1, 1, () => {
        box(-59, -76, 58, 154, 26, ink);
        box(-54, -71, 49, 138, 23, navy, null);
        box(-42, -69, 32, 133, 14, blue, null);
        path('M-44-51Q-42-64-28-64M-46-34L-46-1', null, sky, 5);
        for (let i = 0; i < 5; i++) line(-43, 22 + i * 7, -36, 20 + i * 7, ink, 2);
        box(-15, -70, 50, 140, 19, red);
        box(-9, -61, 23, 122, 11, rust, null);
        oval(23, 0, 42, 65, orange, ink, 5);
        oval(27, -2, 35, 57, yellow, null);
        oval(28, 0, 29, 45, blue, ink, 4);
        path('M4 13Q29 52 54-6C51 44 17 69 4 13', navy, null);
        path('M8-48Q28-75 47-46', null, foam, 5);
        place(28, -3, -0.3, 0.84, 1.2, () => star(0, 0, 20, paper, ink, 3));
        for (let i = 0; i < 3; i++) oval(14 + 9 * i, 53 - i * 1.6, 2, 2, ink, null);
        box(-11, -81, 29, 22, 6, paper);
        line(-6, -72, 11, -72, red, 4);
      });
    });
    function note(x, y, s, phase, color, double) {
      const beat = a * 1.6 + phase;
      place(
        x + 10 * sin(beat) + t * 20,
        y - 35 * t + 8 * cos(beat),
        0.1 + 0.26 * sin(phase + a * 0.85) + t * 0.38,
        s,
        s,
        () => {
          if (double) {
            path('M-16 16V-29L27-40V4L19 7V-21L-8-14V16Z', color, ink, 4);
            oval(13, 9, 14, 10, color, ink, 4);
            line(-9, -25, 19, -32, paper, 2.4);
          } else {
            path('M-16 16V-35Q1-28 11-11Q-2-14-8-16V14Z', color, ink, 4);
          }
          oval(-22, 17, 14, 10, color, ink, 4);
          line(-29, 15, -24, 13, foam, 3);
        },
      );
    }
    note(-19, 13, 1.28, 0, yellow, true);
    note(64, -49, 0.8, 1.6, red, false);
    note(-24, 93, 0.83, 3.7, mint, false);
    star(-72, -60, 13 + 2 * sin(a), paper);
    star(35, 62, 10 + 2 * cos(a), paper);
    star(182, -129, 17 + 3 * sin(a), yellow);
    star(-193, -101, 9, paper);
    return;
  }
  if (j === 5) {
    // Alternating broadcast rings drift outward with the scroll.
    both((side) => {
      for (let i = 0; i < 3; i++) {
        const r = 46 + i * 35 + (8 + i * 4) * t + 3 * sin(a * 2 - i * 0.7);
        place(0, -105, 0, r, r, () => {
          const arc = 'M.72-.69Q1.29-.04.72.69';
          path(arc, null, ink, 15 / r);
          path(arc, null, i === 1 ? yellow : paper, 8.5 / r);
        });
      }
      place(158, -32 + side * 22 + sin(a + side) * 4, 0.12 * side, 1, 1, () => {
        path('M-19-5Q-7-9 0 2Q6-9 18-6', null, ink, 4);
      });
    });
    oval(0, 155, 201, 32, blue, ink, 4);
    oval(0, 151, 184, 25, sky, null);
    path(
      'M-181 150Q-161 143-142 127Q-109 107-73 124C-44 107 22 97 66 118Q84 104 125 122Q148 137 177 146Q101 179-181 150Z',
      yellow,
      ink,
      4,
    );
    path('M-141 143Q-108 122-80 133L1 124L102 121L155 144Q59 164-141 143Z', orange, null);
    path(
      'M-139 128C-147 110-129 93-110 102Q-101 80-80 90Q-61 72-37 97C-11 74 12 73 31 86Q49 69 66 95Q88 80 99 104Q119 98 126 123Q88 139-139 128Z',
      pine,
      ink,
      4,
    );
    path('M-132 114Q-130 100-109 107M-100 97L-91 93M68 101Q75 92 85 96', null, mint, 5);
    function palm(x, y, s, tilt) {
      place(x, y, tilt, s, s, () => {
        path('M-9 2Q-10-36 6-76L13-74Q5-44 8 2Z', orange, ink, 4);
        for (let i = 0; i < 4; i++) line(-6 + i * 2, -11 - i * 13, 5 + i, -9 - i * 13, ink, 2.5);
        place(9, -73, 0.1 * sin(a + tilt * 7) + 0.17 * t, 1, 1, () => {
          both((side) => {
            path('M0 0Q34-26 61 4L43 2L47 9L32 5L33 11Q14 10 0 0Z', mint, ink, 3.5);
            path('M0 1Q35-3 40 36L27 24L26 31Q6 14 0 1Z', pine, ink, 3.5);
            path('M0 0Q-2-29 36-36L24-24L33-24Q20-6 0 0Z', side === 1 ? mint : pine, ink, 3.3);
          });
          oval(-2, 6, 6, 6, yellow, ink, 3);
          oval(7, 9, 5, 5, orange, ink, 3);
        });
      });
    }
    palm(-116, 129, 0.82, -0.29);
    palm(123, 134, 1, 0.18);
    palm(79, 138, 0.6, -0.25);
    // Guy wires pass behind the open lattice.
    both(() => {
      line(8, -47, 98, 130, ink, 2.3);
      line(14, -22, 121, 132, ink, 2);
      box(87, 129, 21, 9, 3, paper, ink, 3);
    });
    path('M-39 119L-9-75H9L39 119Z', paper, ink, 5);
    for (let i = 0; i < 5; i++) {
      const y = -68 + i * 36,
        w = 8 + i * 5.4;
      both(() => line(-w, y, w + 5, y + 36, i % 2 ? blue : red, 5));
      line(-w - 2, y, w + 2, y, ink, 3);
    }
    both(() => {
      const leg = 'M8-72L42 119';
      path(leg, null, ink, 15);
      path(leg, null, red, 8);
      for (let i = 0; i < 3; i++)
        line(13 + i * 12, -41 + i * 68, 16 + i * 12, -23 + i * 68, paper, 8);
      box(28, 113, 29, 17, 4, paper, ink, 3);
    });
    box(-32, 18, 64, 12, 4, red, ink, 3);
    box(-27, -72, 54, 13, 4, blue, ink, 3);
    line(0, -73, 0, -133, ink, 8);
    oval(0, -140, 6, 6, yellow, ink, 3);
    oval(0, -105, 23 + 2 * sin(3 * a), 23 + 2 * sin(3 * a), yellow, ink, 4);
    oval(0, -105, 14, 14, red, ink, 3);
    oval(-4, -110, 5, 5, foam, null);
    box(-29, 91, 58, 42, 4, paper, ink, 4);
    path('M-38 101L0 78L38 101Z', red, ink, 4);
    box(-18, 111, 13, 21, 2, blue, ink, 3);
    box(4, 111, 15, 10, 2, sky, ink, 3);
    for (let i = 0; i < 5; i++) {
      const x = -139 + i * 62 + 6 * sin(i + a * 1.4);
      line(x, 167 + 8 * (i % 2), x + 34, 167 + 8 * (i % 2), paper, 4);
    }
    line(-89, 195, -28, 195, ink, 3);
    line(38, 191, 79, 191, ink, 3);
    star(-154, -128, 11, yellow);
    star(149, -166, 16, paper);
    return;
  }
  if (j !== 6) return;
  cloud(-147, -42, 0.83, -1);
  cloud(138, 60, 0.91, 1);
  // Rounded balloon panels are curved individually around the envelope.
  path(
    'M0-219C-117-219-169-139-130-56C-113-19-72 5-42 30H42C72 5 113-19 130-56C169-139 117-219 0-219Z',
    red,
    ink,
    5,
  );
  both(() => {
    path('M0-218C102-217 127-122 89-48Q74-15 32 28H12Z', yellow, ink, 3.5);
    path('M0-217C65-202 63-62 19 28H0Z', paper, ink, 3);
    path('M127-55Q104-19 40 27H3V-2Q52 1 127-55Z', rust, null);
    path('M0-2Q34-1 74-24L30 25L0 28Z', orange, null);
    path('M0-2L29-6L16 26H0Z', shade, null);
    path('M0-78Q35-29 80-83Q113-48 140-98', null, ink, 3.5);
    path('M21-63L31-41L43-61Z', blue, ink, 3);
    path('M50-64L67-48L69-75Z', mint, ink, 3);
    path('M89-74L102-54L111-73Z', paper, ink, 3);
    line(31, 24, 62, 140, ink, 4);
    line(26, 24, 50, 143, orange, 3);
  });
  path('M-120-143Q-104-186-59-196M-124-122L-125-114', null, foam, 7);
  box(-43, 18, 86, 20, 7, blue);
  line(-33, 24, 27, 24, sky, 4);
  star(0, -111, 18, orange, ink, 3);
  // A passenger peeks above the woven wicker basket.
  place(0, 102 + 3 * cos(a * 1.4), 0.055 * sin(a) + 0.14 * t, 1, 1, () => {
    path('M-58 5C-70-78 70-78 58 5', null, ink, 17);
    path('M-58 5C-70-78 70-78 58 5', null, orange, 9);
    path(
      'M-48-9L-43-51Q-39-57-19-33Q0-40 20-33Q38-57 43-51L48-8C72 49-70 52-48-9Z',
      paper,
      ink,
      4.5,
    );
    both(() => {
      path('M29-32L39-44L41-24Z', '#ff977d', null);
      box(43, -14, 21, 40, 9, red, ink, 4);
      box(51, -10, 17, 32, 8, blue, ink, 3);
      oval(23, 7, 10, 5, '#ffad8f', null);
      path('M11 0Q16-8 21-1', null, ink, 3.7);
      path('M0 6Q5 15 10 8', null, ink, 2.7);
      line(32, 1, 47, -2, ink, 2.5);
      line(32, 8, 47, 12, ink, 2.5);
    });
    oval(0, 4, 4, 2.7, ink, null);
    path('M-12-32L-8-20M-1-33V-18M10-32L7-22', null, orange, 5);
  });
  path('M-61 139L-49 193Q-1 208 49 193L61 139Z', orange, ink, 4);
  for (let i = 0; i < 5; i++) line(-47 + i * 24, 150, -39 + i * 20, 193, rust, 4);
  line(-51, 164, 51, 164, yellow, 5);
  line(-48, 181, 49, 181, yellow, 5);
  box(-67, 131, 134, 20, 8, yellow);
  both(() => {
    oval(30, 134, 14, 11, paper, ink, 3.5);
    line(27, 137, 27, 143, ink, 2);
    line(33, 137, 33, 143, ink, 2);
  });
  star(0, 174, 14, blue, ink, 3);
  cloud(-130, 173, 0.91, 1);
  cloud(144, -134, 0.64, -1);
  star(-156, 82, 14 + sin(a), yellow);
  star(174, 114, 11, paper);
}
