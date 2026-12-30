// The window and compass share the same local-hour palette. Only the
// illustration follows the reader's choice, never the underlying statistics.
function lightAstrolabe(dial) {
  const hour = $$('#hours button').findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  const scene = daypartFor(hour);
  if (dial.dataset.daypart === scene.key) return;
  dial.dataset.daypart = scene.key;
  const dark = scene.key === 'midnight' || scene.key === 'evening';
  const stops = $$('#dialSky stop');
  stops[0].setAttribute('stop-color', scene.sky);
  stops[1].setAttribute('stop-color', scene.horizon);
  stops[2].setAttribute('stop-color', dark ? '#f28f83' : scene.accent);
  $('#dialSea stop:last-child').setAttribute('stop-color', scene.sea);
  $('#dialLights').style.opacity = dark ? 1 : 0;
  $('#dialCrescent').style.opacity = scene.key === 'midnight' ? 1 : 0;
  const sun = $('#dialSun');
  sun.style.opacity = hour < 0 || scene.key === 'midnight' ? 0 : 1;
  sun.setAttribute('fill', dark ? '#fff1bc' : scene.accent);
  sun.setAttribute('cy', scene.key === 'dawn' || scene.key === 'sunset' ? 186 : 134);
}
function astrolabe() {
  const steps = (n, paint) => Array.from({ length: n }, (_, i) => paint(i)).join('');
  const ticks = steps(
    120,
    (i) =>
      '<path transform="rotate(' +
      i * 3 +
      ' 200 200)" stroke-width="' +
      (i % 5 ? 1.3 : 2.7) +
      '" d="M200 32v' +
      (i % 5 ? 6 : 14) +
      '"/>',
  );
  const lights = steps(
    18,
    (i) =>
      '<circle fill="#fff9cd" cx="' +
      (72 + ((i * 101) % 252)) +
      '" cy="' +
      (73 + ((i * 97) % 99)) +
      '" r="' +
      (0.8 + (i % 4) * 0.47) +
      '"/>',
  );
  const surf = steps(
    31,
    (i) =>
      '<path d="M' +
      (52 + ((i * 101) % 272)) +
      ' ' +
      (220 + ((i * 47) % 113)) +
      ' l' +
      (6 + (i % 6) * 4) +
      ' -1"/>',
  );
  return `<svg viewBox="0 0 400 400" width="100%" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="dialBrass" x2="42%" y2="100%">
      <stop stop-color="#b86c38"/><stop offset=".22" stop-color="#ffe898"/><stop offset=".46" stop-color="#ffeabd"/>
      <stop offset=".71" stop-color="#d98942"/><stop offset=".9" stop-color="#ffc667"/><stop offset="1" stop-color="#ffe3a0"/>
    </linearGradient>
    <linearGradient id="dialSky" x2="0%" y2="100%">
      <stop stop-color="#248cce"/><stop offset=".42" stop-color="#85dad6"/>
      <stop offset=".67" stop-color="#ffcd7e"/><stop offset="1" stop-color="#ff8743"/>
    </linearGradient>
    <linearGradient id="dialSea" x2="0%" y2="100%"><stop stop-color="#45cec4"/><stop offset="1" stop-color="#0b3972"/></linearGradient>
    <clipPath id="dialLens"><circle cx="200" cy="200" r="143"/></clipPath>
  </defs>
  <circle cx="200" cy="203" r="188" fill="#0e1d3c" stroke="#0d1a32" stroke-width="10"/>
  <circle cx="200" cy="200" r="182" fill="#143055" stroke="url(#dialBrass)" stroke-width="12"/>
  <circle cx="200" cy="200" r="174" fill="none" stroke="#cc7c36" stroke-width="2"/>
  <g id="compassMarks" stroke="#ffd990">${ticks}</g>
  <g clip-path="url(#dialLens)">
    <path fill="url(#dialSky)" d="M44 52h312v184H44z"/>
    <g id="dialLights">${lights}</g>
    <path id="dialCrescent" fill="#fff1b7" d="M226 85a39 39 0 1 0 43 54Q215 146 226 85"/>
    <circle id="dialSun" cx="251" cy="146" r="44" fill="#fff2ad"/>
    <path fill="#ffecd6" opacity=".78" d="M50 161q9-22 32-16q12-24 39-5q23-2 37 8l38 7zm215-39q10-14 23-10q21-23 43-4l25 11Z"/>
    <path d="m54 207 54-21 38 10 32-16 36 19 46-8 45-22 58 21v50H55z" fill="#525f97"/>
    <path d="M38 216q92-29 157-4t162-22v188H38Z" fill="url(#dialSea)"/>
    <path d="M171 214h137l-81 7 52 4-71 6 47 3-59 8 13 6-40 2 44-21-36-1 35-6z" fill="#ffe4a4" opacity=".8"/>
    <g fill="none" stroke="#a8f6dc" stroke-width="1.8" stroke-linecap="round">${surf}</g>
    <g fill="#17365a"><path d="M23 218Q88 195 99 194L112 189H134L161 204 201 214z"/>
    <path d="M95 202l9-44h25l7 44"/><path d="M101 157v-17l15-11 15 11v17"/><path d="M116 134v-13" stroke="#1c3358" stroke-width="2"/></g>
    <path fill="#ffe7bd" d="M99 197l7-40h21l5 40z"/><path fill="#e34e32" d="M105 165h23l1 9h-26zm-3 17h28l1 8h-31z"/>
    <path fill="#ffcf54" d="M106 144h21v11h-21z"/>
    <path d="M116 147l99-21v33z" opacity=".32" fill="#fff2bd"/>
    <g class="dialBoat" stroke="#182948" stroke-linejoin="round" stroke-width="3">
      <path d="M197 261h104l-19 18h-64z" fill="#ff5637"/>
      <path d="M251 177v86m-6-69-37 60 37-2zm12 13v45l33 3z" fill="#fff5d6"/>
      <path d="M251 177l-24 6 24 6z" fill="#ff693e"/>
    </g>
    <path d="M49 278q87 12 120 16t192-16v72H40Z" fill="#152e5d" opacity=".6"/>
    <path d="M83 262q31 7 72 29L193 358H43z" fill="#152748"/>
    <g fill="#fff2d7" stroke="#152344" stroke-width="3.4" stroke-linejoin="round">
      <path d="M101 315q1-39 18-55-13-5-9-25l-2-19 17 11q12-4 24 1l19-9-4 20q2 16-14 23 19 39 14 61z"/>
      <path d="M124 304q-29 6-37-13" fill="none" stroke-width="10"/>
      <path d="M114 263q31 8 43 0l-3 9q-32 4-41-2z" fill="#ff643f"/>
      <path d="M116 265q-36 11-57-4l11 14-9 5q18 8 55-8" fill="#ff6547"/>
      <path d="M107 243q32-50 61 0" fill="none" stroke="#23395d" stroke-width="6"/>
      <rect x="102" y="233" width="15" height="21" rx="6" fill="#498ff5"/><rect x="157" y="234" width="15" height="21" rx="6" fill="#498ff5"/>
    </g>
  </g>
  <circle cx="200" cy="200" r="144" stroke="url(#dialBrass)" stroke-width="4" fill="none"/>
  <path d="M68 185q8-111 148-126Q99 101 68 185Z" fill="#fff9d3" opacity=".35"/>
  ${steps(4, (i) => '<g transform="rotate(' + (45 + i * 90) + ' 200 200)"><circle cx="200" cy="18" r="8" fill="#fce3a2" stroke="#5c402e" stroke-width="2"/><path d="M196 16l8 4" stroke="#8b5736" stroke-width="2"/></g>')}
  <circle id="dialTrail" transform="rotate(-135 200 200)" cx="200" cy="200" r="172" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" fill="none" stroke="#ffac53" stroke-width="4.8" stroke-linecap="round"/>
  <g id="dialNeedle"><path fill="#ffba4c" opacity=".3" d="M200 200L167 56Q200 49 233 56Z"/><path d="M183 15l17-13 17 13-17 45Z" fill="#ff5e3c" stroke="#132546" stroke-width="4" stroke-linejoin="round"/><path d="M200 6v42l-13-32z" fill="#ffb06d"/><circle cx="200" cy="18" r="4" fill="#fff0c9"/></g>
  </svg>`;
}

// Decorative lines are regenerated deterministically so backtracking is exact.
function gallerySky() {
  const marks = Array.from({ length: 138 }, (_, i) => {
    const x = (i * 151 + 69) % 1597,
      y = (i * i * 23 + 81 * i + 19) % 870;
    const scale = 0.38 + (i % 7) * 0.13;
    return i % 7 === 0
      ? `<path transform="translate(${x} ${y}) scale(${scale})" d="M0 -10Q1 0 7 0Q1 0 0 10Q-1 0-7 0Q-1 0 0-10" fill="#ffdf8e"/>`
      : `<circle cx="${x}" cy="${y}" r="${scale * 1.7}" fill="#fff0c9" opacity="${0.3 + (i % 5) * 0.16}"/>`;
  }).join('');
  const tides = Array.from(
    { length: 11 },
    (_, i) =>
      `<path d="M-40 ${694 + i * 17}Q220 ${614 + i * 19} 470 ${716 + i * 21}T1050 ${726 + i * 18}T1710 ${733 + i * 19}"/>`,
  ).join('');
  return `<svg width="100%" height="100%" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${marks}
    <g fill="none" stroke="#f8cf8b" opacity=".21"><circle cx="800" cy="453" r="330" stroke-dasharray="1 9" stroke-width="3"/><ellipse cx="800" cy="453" rx="686" ry="310" transform="rotate(-18 800 453)"/><ellipse cx="800" cy="453" rx="678" ry="305" transform="rotate(-18 800 453)"/></g>
    <g fill="none" stroke="#9ce1cf" stroke-width="1.4" opacity=".26">${tides}</g></svg>`;
}
