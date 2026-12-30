// Enamel souvenirs. An instance may appear in the cabinet, on the journey and
// in its own close-up, so even the local paint servers need unique IDs.
function relicArt(kind) {
  const id = 'souvenir-' + (relicArt.serial = (relicArt.serial || 0) + 1) + '-';
  const ink = '#142844',
    ivory = '#fff6d6',
    sun = '#ffd35a';
  const paints = [];
  const enamel = (name, colors, angle = 25) => {
    const stops = colors
      .map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`)
      .join('');
    paints.push(
      `<linearGradient id="${id + name}" x2="${angle}%" y2="100%">${stops}</linearGradient>`,
    );
    return 'url(#' + id + name + ')';
  };
  const brass = enamel(
    'brass',
    ['#ce8236', '#ffdf89', '#ffefb3', '#d89540', '#ffce6a', '#ae6122'],
    75,
  );
  const paper = enamel('paper', ['#fffef0', '#fff2c8', '#e9aa54']);
  const midnight = enamel('midnight', ['#385b85', '#1b395e', '#0d2340']);
  const blue = enamel('blue', ['#84d2ff', '#2972d4', '#173a91']);
  const jade = enamel('jade', ['#b8ffdb', '#54c7b8', '#16838d']);
  const red = enamel('red', ['#ffac73', '#ff603a', '#c32d22']);
  const lemon = enamel('lemon', ['#ffffa8', '#ffca47', '#ee8a1f']);
  const path = (d, fill = 'none', stroke = ink, w = 3) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const box = (x, y, w, h, r, fill, stroke = ink, sw = 3) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const dot = (x, y, r, fill, stroke = 'none', sw = 3) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
  const detail = (x, y, content) =>
    `<g class="relic-detail" style="transform-box:view-box;transform-origin:${x}px ${y}px">${content}</g>`;
  const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const gleam = (d, w = 2.5) => path(d, 'none', '#fff9dc', w);
  const flash = (x, y, scale = 1, color = ivory) =>
    group(
      `translate(${x} ${y}) scale(${scale})`,
      path('M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z', color, 'none'),
    );
  const paw = (x, y, s, fill) =>
    group(
      `translate(${x} ${y}) scale(${s})`,
      path('M-12 6C-11 2 -5 -4 0 -4S13 4 12 9C10 16 3 11 0 11S-15 16 -12 6Z', fill, 'none') +
        dot(-13, -4, 4, fill) +
        dot(-5, -11, 4.5, fill) +
        dot(5, -11, 4.5, fill) +
        dot(13, -4, 4, fill),
    );
  const screw = (x, y) =>
    dot(x, y, 4, brass, ink, 1.7) + path(`M${x - 1.5} ${y + 1.5}l3 -3`, 'none', ink, 1.4);
  const foot =
    box(57, 149, 86, 14, 7, midnight) + box(48, 155, 104, 12, 6, brass) + gleam('M55 159H91');
  const shadow =
    '<ellipse cx="100" cy="167" rx="70" ry="6" fill="#081a38" opacity=".18"/><ellipse cx="100" cy="167" rx="49" ry="4" fill="#091937" opacity=".2"/>';

  function ticket() {
    const blank =
      'M32 46H166Q173 46 173 53V79C161 79 161 97 173 97V123Q173 130 166 130H32Q25 130 25 123V97C37 97 37 79 25 79V53Q25 46 32 46Z';
    const front =
      path(blank, brass, ink, 8) +
      path(blank, paper, brass, 3) +
      box(37, 57, 86, 61, 6, blue, ink, 2) +
      dot(96, 82, 14, lemon) +
      path('M38 89Q57 85 76 92T122 87V112Q122 117 117 117H43Q38 117 38 112Z', jade, ink, 2) +
      path('M51 95H91L84 103H59Z', red, ink, 2) +
      path('M70 66V91H52ZM75 72V90H88Z', ivory, ink, 1.8) +
      gleam('M44 110H68M73 110H84M93 100H112', 2) +
      path('M132 52v4m0 6v4m0 6v4m0 6v4m0 6v4m0 6v4m0 6v4m0 6v3', 'none', '#97541c', 2.5) +
      series(6, (i) => box(140, 60 + i * 9, 17, i % 2 ? 5 : 3, 1, ink, 'none')) +
      gleam('M31 51H151');
    const stamp =
      dot(123, 111, 27, '#a9231c', 'none') +
      dot(123, 109, 26, red, ink, 2.5) +
      dot(123, 109, 21, 'none', ivory, 2) +
      paw(123, 110, 0.86, ivory) +
      gleam('M102 100Q104 92 117 87');
    return (
      group(
        'rotate(-19 100 90) translate(0 -11)',
        path(blank, midnight, ink, 4) +
          box(35, 57, 128, 62, 5, jade, brass, 3) +
          series(7, (i) => dot(46 + i * 16, 67, 3, ivory)),
      ) +
      group(
        'rotate(12 100 90) translate(0 12)',
        group('translate(0 5)', path(blank, midnight, ink, 3)) + front + detail(123, 109, stamp),
      )
    );
  }

  function prism() {
    const sails = [red, lemon, jade, blue]
      .map((color, i) =>
        group(
          `rotate(${i * 90} 100 78)`,
          path('M100 78L40 46Q43 14 107 12Q120 46 100 78Z', color) +
            path('M40 46Q69 29 100 78Q58 93 40 46Z', brass, ink, 2.5) +
            path('M49 48Q71 42 91 74Q61 76 49 48Z', color, 'none') +
            gleam('M54 31Q68 20 96 18', 3) +
            flash(91, 33, 0.72),
        ),
      )
      .join('');
    return (
      foot +
      box(94, 71, 12, 82, 5, brass) +
      box(85, 141, 30, 13, 5, jade) +
      detail(
        100,
        78,
        sails +
          dot(100, 78, 17, brass, ink) +
          dot(100, 78, 11, midnight, ink, 2) +
          paw(100, 79, 0.47, ivory),
      )
    );
  }

  function radio() {
    const speaker =
      dot(70, 111, 36, midnight, ink) +
      dot(70, 111, 32, ink, brass, 3) +
      series(8, (i) => {
        const r = Math.sqrt(26 ** 2 - (i * 7 - 24.5) ** 2);
        return box(70 - r, 85 + i * 7, 2 * r, 4, 2, paper, 'none');
      });
    const dial =
      dot(136, 128, 17, brass, ink, 2.5) +
      dot(136, 128, 12, midnight, ink, 1.5) +
      path('M136 121V116', 'none', sun, 3);
    return (
      group(
        'rotate(105 150 53)',
        box(109, 50, 44, 6, 3, brass, ink, 2.5) + dot(108, 53, 5, red, ink, 2),
      ) +
      path(
        'M46 61V42Q46 30 59 30H123Q136 30 136 42V61H126V45Q126 40 121 40H61Q56 40 56 45V61Z',
        brass,
      ) +
      box(63, 26, 55, 17, 8, midnight) +
      gleam('M70 31H90') +
      box(140, 48, 19, 16, 3, lemon) +
      box(33, 150, 30, 16, 7, midnight) +
      box(137, 150, 30, 16, 7, midnight) +
      box(17, 56, 166, 102, 24, midnight, ink, 4) +
      box(17, 52, 166, 102, 24, red, ink, 4) +
      box(23, 58, 154, 90, 20, 'none', brass, 2) +
      gleam('M28 75Q30 59 48 59H88', 3) +
      speaker +
      box(111, 74, 54, 31, 5, midnight, ink, 2.5) +
      box(114, 77, 48, 24, 3, jade, 'none') +
      series(9, (i) => path(`M${118 + i * 5} 78v${i % 2 ? 4 : 8}`, 'none', ink, 1.8)) +
      path('M145 82V99', 'none', '#c32d22', 3) +
      gleam('M117 95H135', 2) +
      detail(136, 128, dial) +
      dot(163, 122, 5, lemon, ink, 1.7) +
      dot(163, 135, 5, jade, ink, 1.7)
    );
  }

  function lamp() {
    const moon =
      path(
        'M104 34C68 52 85 113 139 93C121 134 55 121 55 77C55 53 77 31 104 34Z',
        lemon,
        ink,
        2.8,
      ) +
      gleam('M64 74Q67 53 83 47', 3.5) +
      dot(68, 86, 4, '#db8a30') +
      dot(76, 93, 2, '#db8a30');
    const cat =
      path(
        'M86 124Q76 112 84 102L82 87L96 95Q101 93 108 95L121 87L119 103Q125 112 114 123Q102 129 86 124Z',
        paper,
        ink,
        2.6,
      ) +
      path('M88 108q3 5 6 0M107 108q3 5 6 0M98 113q2 3 5 0', 'none', ink, 1.9) +
      path('M98 94L99 101M104 94V99', 'none', '#ad6830', 2.8);
    return (
      dot(100, 81, 68, brass, ink, 4) +
      dot(100, 81, 61, midnight, ink, 2.5) +
      dot(100, 81, 56, 'none', '#7093b2', 1.7) +
      detail(
        100,
        82,
        moon +
          flash(114, 57, 1.38, sun) +
          flash(135, 72, 0.65) +
          flash(76, 118, 0.55) +
          dot(96, 73, 2.4, sun) +
          dot(133, 49, 2, ivory) +
          dot(120, 82, 2, ivory) +
          dot(51, 94, 1.8, ivory),
      ) +
      cat +
      gleam('M45 60Q55 35 78 28', 3.3) +
      gleam('M41 73L42 69', 3.3) +
      box(67, 133, 66, 22, 9, blue) +
      box(59, 141, 82, 14, 7, midnight) +
      foot +
      dot(100, 149, 9, brass, ink, 2.2) +
      dot(100, 149, 4, red)
    );
  }

  function meter() {
    const ticks = series(19, (i) =>
      group(
        `rotate(${-72 + i * 8} 100 100)`,
        path(
          `M100 43v${i % 3 === 0 ? 12 : 6}`,
          'none',
          i >= 15 ? '#bf3026' : ink,
          i % 3 === 0 ? 4 : 2.2,
        ),
      ),
    );
    const pointer = path('M92 110L123 54L101 115Z', red, ink, 2.2);
    return (
      foot +
      box(40, 140, 120, 15, 7, midnight) +
      path(
        'M27 119L20 91C16 54 51 15 100 15S184 54 180 91L173 119Q168 147 141 147H59Q32 147 27 119Z',
        blue,
        ink,
        4,
      ) +
      path('M39 107L31 87C31 56 60 26 100 26S169 56 169 87L161 107Z', brass, ink, 3) +
      path('M44 101L37 85C40 54 68 32 100 32S160 54 163 85L156 101Z', paper, ink, 2.5) +
      path('M59 87Q68 62 95 62', 'none', '#49b2a6', 4) +
      path('M105 62Q130 62 141 87', 'none', '#eb643a', 4) +
      ticks +
      gleam('M31 65Q41 40 62 31') +
      gleam('M48 79L80 45', 4) +
      detail(100, 100, pointer) +
      dot(100, 100, 14, brass, ink) +
      dot(100, 100, 7, red, ink, 2) +
      screw(46, 122) +
      screw(154, 122) +
      box(62, 118, 76, 21, 7, midnight, ink, 2) +
      series(6, (i) => box(68 + 11 * i, 122, 9, 12, 2, i === 5 ? red : brass, 'none')) +
      path('M68 128H132', 'none', ink, 1.5)
    );
  }

  function press() {
    const paperRoll =
      path('M60 76L52 18Q95 11 146 18L140 76Z', paper, ink, 3) +
      paw(100, 39, 0.96, midnight) +
      path('M75 59H125M64 28H70M128 46H136', 'none', '#be8436', 2.2);
    const keys = series(3, (row) =>
      series(9 - row, (col) => {
        const x = 44 + row * 7 + col * 14,
          y = 109 + row * 13;
        return dot(x, y + 2, 6, ink) + dot(x, y, 5, row === 1 && col === 7 ? red : paper, ink, 1.3);
      }),
    );
    return (
      box(42, 148, 116, 18, 7, midnight) +
      box(27, 49, 146, 32, 9, midnight) +
      box(15, 56, 11, 20, 5, brass) +
      box(174, 56, 11, 20, 5, brass) +
      detail(100, 62, paperRoll) +
      box(42, 65, 116, 13, 6, brass, ink, 2.5) +
      box(33, 70, 134, 51, 13, jade) +
      gleam('M41 84Q41 75 52 75H67') +
      path('M73 72H127Q124 94 100 94T73 72Z', midnight, ink, 2) +
      series(7, (i) => group(`rotate(${i * 18 - 54} 100 70)`, path('M100 74V89', 'none', sun, 2))) +
      box(22, 119, 156, 40, 12, midnight) +
      path(
        'M22 135L33 105Q36 97 46 97H154Q164 97 167 105L178 135Q180 151 165 151H35Q20 151 22 135Z',
        jade,
        ink,
        3.5,
      ) +
      keys +
      box(62, 142, 76, 7, 3.5, brass, ink, 2) +
      gleam('M28 132L35 113')
    );
  }

  function beacon() {
    const beam =
      path('M97 45L16 22Q6 43 14 77Z', lemon, brass, 1.6) +
      path('M103 45L184 22Q194 43 186 77Z', lemon, brass, 1.6) +
      gleam('M22 37L75 45L21 53M178 37L125 45L179 53', 2.2);
    const tower =
      path('M79 64L121 64L135 147H65Z', paper, ink, 3.5) +
      path('M78 73L124 85L128 107L74 93ZM71 111L131 127L134 146L68 130Z', red, ink, 2) +
      path('M106 71L120 71L132 145H114Z', '#87331233', 'none') +
      box(94, 84, 12, 17, 6, midnight, brass, 2) +
      box(89, 121, 22, 28, 11, midnight, brass, 2.5) +
      box(76, 34, 48, 30, 3, midnight) +
      box(84, 34, 32, 27, 3, lemon, ink, 2.3) +
      flash(100, 47, 1.5) +
      path('M71 34L93 15Q100 10 107 15L129 34Z', red, ink, 3) +
      dot(100, 12, 5, brass, ink, 2.4) +
      box(64, 58, 72, 12, 5, brass) +
      gleam('M72 62H101', 2.2) +
      gleam('M84 29L93 21', 2.3);
    const tide =
      path(
        'M28 151Q45 126 67 142Q82 151 98 141Q111 132 130 140Q149 149 164 138Q168 161 144 164H52Q38 164 28 151Z',
        blue,
      ) +
      path('M38 144Q50 135 64 143T92 145M103 148Q116 137 131 148T156 148', 'none', ivory, 3.5) +
      gleam('M51 156H70M83 156H103', 2.3);
    return (
      detail(100, 45, beam) +
      tower +
      tide +
      path('M30 91Q40 87 46 96Q50 85 63 86M137 108Q146 103 151 110Q155 102 162 103', 'none', ink, 3)
    );
  }

  function envelope() {
    const seal =
      path(
        'M78 85Q79 74 89 74Q99 64 112 73Q127 74 126 89Q136 100 126 111Q125 126 110 125Q99 134 89 125Q74 124 74 110Q63 101 74 89Z',
        red,
        ink,
        2.7,
      ) +
      dot(100, 99, 23, '#b02a25', '#ff9063', 2.7) +
      dot(100, 100, 20, red, '#b72e23', 2) +
      paw(100, 100, 0.92, brass) +
      gleam('M77 90Q80 81 89 79', 2.8) +
      dot(120, 116, 2, ivory);
    const edge = series(12, (i) =>
      path(`M${27 + 12 * i} 0l6 -6`, 'none', i % 2 ? '#f6553e' : '#214c90', 5),
    );
    return group(
      'rotate(-9 100 90)',
      box(18, 45, 164, 108, 11, midnight, ink, 3.5) +
        box(18, 39, 164, 108, 11, brass, ink, 3.5) +
        box(23, 44, 154, 98, 7, paper, '#ad6021', 1.5) +
        path('M26 134L100 81L174 134', 'none', '#ae6c28', 2.2) +
        path('M24 51L94 113Q100 118 106 113L176 51Z', '#ab643638', 'none') +
        path(
          'M24 49L94 102Q100 106 106 102L176 49Q174 44 168 44H32Q26 44 24 49Z',
          paper,
          '#ad6021',
          2.2,
        ) +
        group('translate(4 55)', edge) +
        group('translate(4 137)', edge) +
        gleam('M36 61L71 88', 3.4) +
        path(
          'M84 111L70 133L81 130L88 136L96 115M115 111L131 133L120 130L113 136L105 115',
          red,
          ink,
          2.5,
        ) +
        detail(100, 100, seal),
    );
  }
  const items = { ticket, prism, radio, lamp, meter, press, beacon, envelope };
  const key = Object.hasOwn(items, kind) ? kind : 'envelope';
  return `<svg class="relic-art relic-${key}" viewBox="0 0 200 180" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round"><defs>${paints.join('')}</defs>${shadow}${items[key]()}</svg>`;
}
