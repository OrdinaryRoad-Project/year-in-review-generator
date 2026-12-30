function daypartText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// Local clock hours from the report. These are illustration slots, not sunrise estimates.
function daypartFor(hour) {
  const variants = {
    dawn: [
      daypartText('清晨', 'Dawn'),
      daypartText('海雾散开了', 'The mist lifts'),
      daypartText('初升的太阳和掠过海雾的燕子', 'sunrise and swallows in the mist'),
      '#597bce',
      '#ffb38e',
      '#267cb0',
      '#ffe6ab',
      355,
      268,
    ],
    morning: [
      daypartText('上午', 'Morning'),
      daypartText('风筝起飞了', 'A kite takes flight'),
      daypartText('金色的风筝飞过云层', 'a golden kite above the clouds'),
      '#1386e0',
      '#a1e4e1',
      '#11689e',
      '#ffe479',
      398,
      153,
    ],
    noon: [
      daypartText('中午', 'Noon'),
      daypartText('白帆正过海', 'White sails'),
      daypartText('白帆驶过碧绿的海湾', 'a white sail crossing a green bay'),
      '#148eb6',
      '#8bebe0',
      '#167e91',
      '#fff0a9',
      469,
      125,
    ],
    afternoon: [
      daypartText('下午', 'Afternoon'),
      daypartText('气球越过山', 'Over the hills'),
      daypartText('橘色热气球飘过远山', 'an orange balloon above distant hills'),
      '#4985d3',
      '#f7dba5',
      '#226ca7',
      '#ffdb71',
      519,
      183,
    ],
    sunset: [
      daypartText('傍晚', 'Dusk'),
      daypartText('落日贴着海', 'The sun dips low'),
      daypartText('落日和成双的飞燕', 'two swallows at sunset'),
      '#d2383d',
      '#ff862a',
      '#1f559c',
      '#ffdb62',
      386,
      270,
    ],
    evening: [
      daypartText('夜晚', 'Night'),
      daypartText('渡轮亮灯了', 'Ferry lights'),
      daypartText('满月和亮着舷窗的渡轮', 'a full moon and a brightly lit ferry'),
      '#192c76',
      '#90649a',
      '#193c79',
      '#ffe3a1',
      383,
      145,
    ],
    midnight: [
      daypartText('深夜', 'Late night'),
      daypartText('灯塔还醒着', 'The beacon glows'),
      daypartText('弯月下，灯塔向海面投出一道光', 'a lighthouse under a crescent moon'),
      '#081e4a',
      '#295b97',
      '#102e5e',
      '#91efdc',
      485,
      138,
    ],
    unknown: [
      daypartText('沿海列车', 'Coastal train'),
      daypartText('窗外是海', 'A sea view'),
      daypartText('海岸线和车窗', 'the coastline through a train window'),
      '#577d99',
      '#bbded9',
      '#396b88',
      '#ffe3ab',
    ],
  };
  let key = 'unknown';
  if (Number.isInteger(hour) && hour >= 0 && hour < 24) {
    key =
      hour < 5 || hour >= 22
        ? 'midnight'
        : hour < 8
          ? 'dawn'
          : hour < 12
            ? 'morning'
            : hour < 14
              ? 'noon'
              : hour < 17
                ? 'afternoon'
                : hour < 19
                  ? 'sunset'
                  : 'evening';
  }
  const [label, line, object, sky, horizon, sea, accent, x, y] = variants[key];
  return { key, label, line, object, sky, horizon, sea, accent, x, y };
}

// A self-contained view from the same train seat. All geometry uses a fixed horizon.
// No user text enters the image, even when used independently of the report template.
function daypartWindow(scene) {
  const { key, sky, horizon, sea, accent, x, y } = scene;
  const dark = key === 'evening' || key === 'midnight';
  const ink = '#102b51',
    gold = '#ffc355',
    paper = '#fff1ca',
    red = '#ff5c29';
  const dot = (cx, cy, r, fill) =>
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/>';
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const elements = {
    dawn: '<path d="M0 264h350l-135 6H0M120 284h550l-255 7H120M400 255h420l-150 4H400" fill="#fff0cd" opacity=".72"/><use href="#birds" transform="translate(505 180)"/>',
    morning:
      '<g class="float" stroke="' +
      ink +
      '" stroke-width="4"><path d="M581 185Q548 212 574 235T550 269" fill="none"/><path d="M559 235l26-20 7 16-34-10M574 269l-34-20-4 19 30-12" fill="' +
      red +
      '"/><path d="M527 119l50-45 48 29-44 86Z" fill="' +
      gold +
      '"/><path d="M527 119l98-16M577 74l4 115" fill="none"/><path d="M577 74l48 29-46 6ZM527 119l52-10 2 80Z" fill="' +
      red +
      '"/></g>',
    noon:
      '<g class="float" stroke="' +
      ink +
      '" stroke-width="5"><path fill="' +
      paper +
      '" d="M314 193v135h-99Q279 253 314 193Z"/><path d="M327 228q52 61 79 95h-79Z" fill="' +
      red +
      '"/><path d="M315 183v157m1-155 40 9-41 9" fill="' +
      gold +
      '"/><path d="M195 336h221l-27 21H221Z" fill="' +
      ink +
      '"/><path d="M216 343h172" stroke="' +
      gold +
      '"/></g>',
    afternoon:
      '<g class="float" stroke="' +
      ink +
      '" stroke-width="4"><path d="M319 199l15 38h22l16-38" fill="none"/><path d="M328 217q-77-85 16-112 98 19 19 112Z" fill="' +
      red +
      '"/><path d="M339 217q-38-91 5-112 49 27 8 112Z" fill="' +
      paper +
      '"/><rect x="331" y="235" width="28" height="21" rx="5" fill="' +
      gold +
      '"/></g>',
    sunset:
      '<use href="#birds" transform="translate(567 151) scale(1.3)"/><use href="#birds" transform="translate(198 200) scale(.65)"/>',
    evening:
      '<g class="float" stroke="' +
      ink +
      '" stroke-width="5"><path d="M219 322h209l-24 30H249Z" fill="' +
      red +
      '"/><path d="M261 322v-40h84l33 19h25v21Z" fill="' +
      ink +
      '"/><path d="M285 282v-26h17v26" fill="' +
      gold +
      '"/>' +
      repeat(8, (i) => dot(273 + i * 16, 311, 7, gold)) +
      '<path d="M319 291h27" stroke="' +
      gold +
      '"/></g>',
    midnight:
      '<path d="M122 318q154-61 276 0" fill="' +
      ink +
      '"/><g stroke="' +
      ink +
      '" stroke-width="5"><path d="M241 306l17-115h41l16 115Z" fill="' +
      paper +
      '"/><path d="M250 241l55-14 4 29-63 13" fill="' +
      red +
      '"/><path d="M257 192v-30h42v30M246 160l32-27 32 27Z" fill="' +
      gold +
      '"/><path d="M237 192h82m-41-62v-13"/></g><path class="beam" d="M278 172L870 107v115Z" fill="url(#light)"/>' +
      dot(277, 173, 12, paper),
  };
  const stars = repeat(38, (i) =>
    dot(72 + ((i * 173) % 778), 49 + ((i * i * 23) % 197), 1 + (i % 3), paper),
  );
  const clouds =
    '<g class="drift" fill="' +
    paper +
    '" opacity=".81"><path d="M-40 179q43-44 74-34 48-47 98-10 33-8 63 24 52-4 114 20ZM573 245q24-12 67-18 12-46 62-45 49-70 107-2 50-2 90 65Z"/><path d="M106 202l326 1-157 5ZM489 265l351 1-182 5Z"/></g>';
  const sun = x
    ? dot(x, y, key === 'sunset' ? 104 : dark ? 51 : 73, key === 'midnight' ? paper : accent) +
      (key === 'midnight' ? '<circle cx="505" cy="122" r="47" fill="url(#sky)"/>' : '')
    : '';
  const water = repeat(
    56,
    (i) =>
      '<path d="M' +
      ((i * 139) % 858) +
      ' ' +
      (318 + ((i * 23) % 161)) +
      'h' +
      (12 + ((i * 47) % 83)) +
      '" stroke="' +
      (i % 3 === 0 ? ink : '#7cd9dc') +
      '" stroke-width="' +
      (1 + (i % 4)) +
      '" opacity=".6"/>',
  );
  const mirror = x
    ? repeat(
        18,
        (i) =>
          '<path d="M' +
          (x - 55 + ((i * 41) % 59)) +
          ' ' +
          (315 + i * 8) +
          'h' +
          (26 + ((i * 137) % 77)) +
          '" stroke="' +
          accent +
          '" stroke-width="4" opacity="' +
          (1 - i * 0.037) +
          '"/>',
      )
    : '';
  const landscape =
    '<rect width="960" height="560" fill="url(#sky)"/>' +
    (dark ? stars : '') +
    sun +
    (!dark ? clouds : '') +
    '<path d="M449 314l97-41 61-4 82-45 67 13 71-28 133 21v84" fill="' +
    ink +
    '" opacity=".74"/><path d="M0 310V218l91 20 64 46 37-4 52 30m278 5 103-34 32 4 84-27 105 14 114-47v90Z" fill="' +
    ink +
    '"/>' +
    '<path d="M0 311H960V560H0Z" fill="' +
    sea +
    '"/><g class="glint">' +
    water +
    mirror +
    '</g>' +
    (elements[key] || '');
  const frame =
    '<g fill="none" stroke="' +
    ink +
    '"><path d="M-10 10L878 39q43 0 43 44v296q0 40-44 45L-10 506" stroke-width="69"/><path d="M-10 10L878 39q43 0 43 44v296q0 40-44 45L-10 506" stroke="' +
    gold +
    '" stroke-width="39"/><path d="M-10 102L895 77M-10 119L896 95" stroke-width="3" opacity=".74"/></g>' +
    '<path fill="' +
    ink +
    '" d="M0 526l960-86v120H0Z"/>' +
    repeat(
      8,
      (i) => dot(41 + i * 102, 12 + i * 3.3, 5, ink) + dot(41 + i * 102, 501 - i * 9.4, 5, ink),
    ) +
    '<g stroke="' +
    ink +
    '" stroke-width="7"><path d="M783-12q5 152 75 206l-59 224 161-17V-12Z" fill="' +
    gold +
    '"/><path d="M830-12q16 133 54 201m34-201-19 201m2 41-38 175m62-182-7 158" fill="none"/><path d="M845 194l120-24v40l-123 25Z" fill="' +
    red +
    '"/></g>';
  const passenger =
    '<g fill="' +
    paper +
    '" stroke="' +
    ink +
    '" stroke-width="7" stroke-linejoin="round"><path d="M612 560q-8-74 22-146-89-36-38-117l11-68 52 39 63-2 49-46 8 78q34 57-16 100 29 71 45 162"/><path d="M605 290l7-43 29 29Z" fill="' +
    red +
    '" stroke="none"/><path d="M617 351q-57-27-82-13m78 19q-41-10-71 0m71 11-50 11" fill="none" stroke="' +
    paper +
    '" stroke-width="5"/><path d="M634 439q22-28 85-24m-83 61q-28 10-35 50" fill="none"/><path d="M635 347a86 86 0 0 1 170-18" fill="none" stroke-width="24"/><path d="M635 347a86 86 0 0 1 170-18" fill="none" stroke="#2767b5" stroke-width="8"/><ellipse cx="792" cy="345" rx="23" ry="38" fill="' +
    red +
    '"/><path d="M622 357q4 44-36 84t-95 82" fill="none"/><ellipse cx="630" cy="337" rx="45" ry="46" fill="#2862ac"/><circle cx="615" cy="338" r="36" fill="' +
    red +
    '"/><path d="M592 342q-1-17 13-22" fill="none" stroke="' +
    gold +
    '"/><g transform="rotate(-5 470 500)"><rect x="425" y="476" width="111" height="80" rx="13" fill="' +
    red +
    '"/><rect x="437" y="493" width="77" height="37" rx="8" fill="' +
    gold +
    '"/><path d="M522 488v57M453 475v-9m20 9v-9"/>' +
    dot(458, 511, 8, ink) +
    dot(494, 511, 8, ink) +
    '</g></g>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 560" width="960" height="560" stroke-linecap="round" stroke-linejoin="round">' +
    '<defs><linearGradient id="sky" gradientUnits="userSpaceOnUse" x2="0" y2="313"><stop stop-color="' +
    sky +
    '"/><stop offset="1" stop-color="' +
    horizon +
    '"/></linearGradient><linearGradient id="light"><stop stop-color="#fff7a6"/><stop offset="1" stop-color="#fff7a6" stop-opacity="0"/></linearGradient><g id="birds" fill="' +
    ink +
    '"><path d="M-13 0Q2-17 40-23L8-4l38 3-36 5 15 18Q-6 11-13 0"/><path d="M47 37q17-19 40-18L64 33l28 4-26 2 13 11Q58 50 47 37"/></g></defs>' +
    '<style>@media(prefers-reduced-motion:no-preference){.drift{animation:wind 21s ease-in-out infinite alternate}.float{animation:heave 3.6s ease-in-out infinite alternate}.glint{animation:shimmer 4.5s ease-in-out infinite alternate}.beam{transform-origin:278px 172px;animation:sweep 6s ease-in-out infinite alternate}@keyframes wind{to{transform:translateX(-42px)}}@keyframes heave{to{transform:translateY(-6px)}}@keyframes shimmer{to{transform:translateX(9px)}}@keyframes sweep{to{transform:scaleX(.44) scaleY(.63)}}}</style>' +
    landscape +
    frame +
    passenger +
    '</svg>'
  );
}

function daypartSeries(hours) {
  const valid =
    Array.isArray(hours) &&
    hours.length === 24 &&
    Array.from(hours).every((v) => Number.isSafeInteger(v) && v >= 0);
  const rows = valid ? hours : Array(24).fill(0);
  const count = Math.max(...rows);
  return {
    rows,
    count,
    peak: count ? rows.indexOf(count) : -1,
    ties: count ? rows.filter((x) => x === count).length : 0,
  };
}

function mountDaypart(root, hours) {
  const { rows, count, peak, ties } = daypartSeries(hours);
  const get = (s) => root.querySelector(s);
  const image = get('.edge img'),
    heading = get('h2'),
    description = get('.story p');
  const interval = (hour) => num(hour) + ':00 – ' + num(hour) + ':59';
  description.innerHTML =
    peak < 0
      ? daypartText('还没有可用的小时记录。', 'No hourly data.')
      : ties > 1
        ? daypartText('有 <strong>', '<strong>') +
          ties +
          daypartText(
            ' 个小时段</strong>并列最多，<br>每个时段各有 <strong>',
            ' hours</strong> tied for first,<br>each with <strong>',
          ) +
          fmt(count) +
          daypartText(' 条</strong>消息。', '</strong> messages.')
        : daypartText('这一年，最常见你的时段是<br><strong>', 'Your busiest hour was<br><strong>') +
          interval(peak) +
          daypartText('</strong>，共 <strong>', '</strong> with <strong>') +
          fmt(count) +
          daypartText(' 条</strong>消息。', '</strong> messages.');
  function select(hour) {
    const selected = peak >= 0 && Number.isInteger(hour) && hour >= 0 && hour < 24 ? hour : peak;
    const scene = daypartFor(selected);
    press('#hours', selected);
    const time =
      selected < 0
        ? ''
        : ' ' +
          (globalThis.YRLocale?.en ? num(selected) : selected > 12 ? selected - 12 : selected) +
          daypartText(' 点', ':00');
    heading.innerHTML =
      scene.label + time + daypartText('，<br>', '<br>') + scene.line + daypartText('。', '.');
    get('#hourRead').innerHTML =
      selected < 0
        ? daypartText('暂无小时分布', 'No hourly data')
        : '<span>' +
          interval(selected) +
          daypartText(
            '</span><small>点选小时，换一扇窗</small><span>',
            '</span><small>Pick an hour</small><span>',
          ) +
          fmt(rows[selected]) +
          daypartText(' 条消息</span>', ' messages</span>');
    if (root.dataset.daypart === scene.key) return;
    // Use one opaque view of the landscape even on rapid, successive taps.
    root.dataset.daypart = scene.key;
    root.style.setProperty('--accent', scene.accent);
    image.alt =
      daypartText('耳机小猫望向沿海列车窗外的', 'A cat in headphones looks out of the train at ') +
      scene.object;
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(daypartWindow(scene));
  }
  rows.forEach((v, i) => {
    const b = btn(
      '#hours',
      num(i) + daypartText(' 时 ', ':00 · ') + v + daypartText(' 条消息', ' messages'),
      () => select(i),
      '<i></i>',
    );
    b.style.setProperty('--h', (count ? v / count : 0) * 100 + '%');
    if (!v) b.dataset.empty = '';
    b.disabled = peak < 0;
  });
  select(peak);
  return select;
}
