function interactionsText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
('use strict');
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const albums = selectPlaylist(DATA);
// Artwork and authored links use stable scene IDs. Navigation uses the
// contiguous page numbers of this particular report.
const sceneIds = [];
const chapters = selectChapters(DATA, albums);
const slides = $$('#book > .slide').filter((node, id) => {
  if (Object.entries(chapters).some(([name, show]) => !show && node.classList.contains(name))) {
    // Some poster illustrations are sourced from these templates.
    node.classList.remove('slide');
    node.hidden = node.inert = true;
    node.style.display = 'none';
    return false;
  }
  sceneIds.push(id);
  return true;
});
const n = slides.length;
const pageOf = (scene) => sceneIds.indexOf(scene);
const bridgeAt = (i) => (sceneIds[i + 1] === sceneIds[i] + 1 ? sceneIds[i] : -1);
$('#signalNote').hidden = !chapters.signal;
const num = (i) => String(i).padStart(2, '0'),
  pageLabel = (index, side = '') => num(index + 1) + side + ' / ' + num(n),
  fmt = (x) => x.toLocaleString('en-US');
const btn = (p, l, act, html = '') => {
  let b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = html;
  b.setAttribute('aria-label', l);
  b.title = l;
  b.onclick = act;
  $(p).append(b);
  return b;
};
const press = (box, idx) =>
  $$(box + ' button').forEach((b, i) => b.setAttribute('aria-pressed', i === idx));
let page = 0;
// A horizontal drag can still synthesize a click on the same button. Never
// capture the pointer or prevent native vertical panning or pinch zoom.
let pressOrigin,
  dragged = false;
window.addEventListener(
  'pointerdown',
  (e) => {
    if (!e.isPrimary) return;
    pressOrigin = e;
    dragged = false;
  },
  true,
);
function checkDrag(e) {
  if (pressOrigin?.pointerId !== e.pointerId) return;
  if (Math.hypot(e.clientX - pressOrigin.clientX, e.clientY - pressOrigin.clientY) > 10)
    dragged = true;
  if (dragged || e.type !== 'pointermove') pressOrigin = null;
}
for (const event of ['pointermove', 'pointerup', 'pointercancel']) {
  window.addEventListener(event, checkDrag, { capture: true, passive: true });
}
window.addEventListener(
  'click',
  (e) => {
    if (!dragged || !e.detail || !e.target.closest('button, a, #printCard')) return;
    dragged = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  },
  true,
);

const sound = $('#bg');
sound.volume = 0.48;
function paintMusic() {
  let on = !sound.paused;
  $('#music').setAttribute('aria-pressed', on);
  $('#music').setAttribute(
    'aria-label',
    on
      ? interactionsText('暂停背景音乐', 'Pause music')
      : interactionsText('播放背景音乐', 'Play music'),
  );
  $('#mtext').textContent = on
    ? interactionsText('音乐开', 'On')
    : interactionsText('音乐关', 'Off');
}
function notify(s) {
  $('#toast').textContent = s;
  $('#toast').style.display = 'block';
  setTimeout(() => ($('#toast').style.display = 'none'), 3000);
}
$('#music').onclick = async () => {
  if (sound.paused) {
    try {
      await sound.play();
    } catch {
      notify(interactionsText('当前浏览器未能播放音乐', 'This browser could not play music'));
    }
  } else sound.pause();
};
sound.onplay = sound.onpause = paintMusic;
const { months, daily } = DATA;
const song = DATA.song;
if (albums.length === 2) {
  $('.mixes').dataset.name = interactionsText('两张主题歌单', 'Your two playlists');
  $('.mixes h2').innerHTML = interactionsText(
    '你的年度歌单，<br>有两种曲风。',
    'Your year,<br>two moods.',
  );
}
const esc = (s) =>
  String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
function setMon(i) {
  press('.months', i);
  const m = months[i];
  $('#monmeta').textContent =
    (m.memory?.date ||
      (globalThis.YRLocale?.en
        ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
            m.month - 1
          ]
        : m.month + ' 月')) +
    interactionsText('　/　活跃 ', ' / ') +
    m.days +
    interactionsText(' 天 · ', ' days · ') +
    fmt(m.total) +
    interactionsText(' 条', ' msgs');
  $('#monquote').textContent =
    m.memory?.text ||
    interactionsText('这个月有 ', 'You were active on ') +
      m.days +
      interactionsText(' 天留下了记录。', ' days this month.');
  $('.months').dispatchEvent(new Event('change-month'));
}
const maxMonth = Math.max(...months.map((m) => m.total));
$('.months').style.setProperty('--columns', months.length);
$('.months').classList.toggle('compact', months.length > 8);
months.forEach((m, i) => {
  const b = btn(
    '.months',
    m.month + interactionsText('月 ', ' · ') + fmt(m.total) + interactionsText(' 条', ' msgs'),
    () => setMon(i),
    '<b>' + fmt(m.total) + '</b><i></i><span>' + m.month + interactionsText('月</span>', '</span>'),
  );
  b.style.setProperty('--h', (m.total / maxMonth) * 68 + '%');
});
setMon(0);
function setDay(i, idx) {
  press('.dates', i);
  let [k, v] = daily[idx];
  $('#dateRead').innerHTML =
    '<span>' +
    Number(k.slice(5, 7)) +
    interactionsText(' 月 ', '/') +
    Number(k.slice(-2)) +
    interactionsText(' 日</span><b>', '</span><b>') +
    fmt(v) +
    interactionsText(' 条消息', ' messages') +
    (v === DATA.peak ? interactionsText('　★ 单日最多', ' ★ Peak day') : '') +
    '</b>';
}
const short = (k) => k.slice(5).replace('-', '.');
let startDay = 0;
function calendar(start) {
  startDay = start;
  const group = daily.slice(start, start + 35);
  const weekday = new Date(group[0][0] + 'T00:00:00Z').getUTCDay();
  $('.dates').replaceChildren();
  $('#range').textContent = short(group[0][0]) + ' — ' + short(group.at(-1)[0]);
  $('#calBack').disabled = !start;
  $('#calNext').disabled = start + 35 >= daily.length;
  group.forEach(([k, v], i) => {
    const b = btn(
      '.dates',
      k + ' · ' + v + interactionsText(' 条消息', ' messages'),
      () => setDay(i, start + i),
      String(Number(k.slice(-2))),
    );
    if (!i) b.style.gridColumnStart = weekday + 1;
    b.style.setProperty('--tone', 'rgba(25,93,255,' + (0.055 + 0.23 * (v / DATA.peak)) + ')');
  });
  const idx = Math.max(
    0,
    group.findIndex((x) => x[1] === DATA.peak),
  );
  setDay(idx, start + idx);
}
$('#calBack').onclick = () => calendar(startDay - 35);
$('#calNext').onclick = () => calendar(startDay + 35);
calendar(0);
const setHour = mountDaypart($('.dusk'), DATA.hr);
function setMix(i) {
  press('#tracks', i);
  wireStoryCue($('#playlistCue'), albums[i].cue, interactionsText('回歌单', 'Playlist'));
  const { title: label, rows, date: day, quote: line } = albums[i],
    hue = ['#ffda55', '#ff7757', '#a7e6c2'][i];
  $('.lp').style.setProperty('--sleeve', hue);
  $('.lphead').innerHTML = 'VOL. 0' + (i + 1) + '<svg><use href="#star"/></svg>';
  $('#lpterms').innerHTML = rows
    .map(([t, count]) => '<div><span>' + esc(t) + '</span><b>' + count + '</b></div>')
    .join('');
  $('.lpquote').innerHTML =
    '<b>' + esc(day) + '　/　' + esc(label) + '</b><q>' + esc(line) + '</q>';
}
albums.forEach(({ title: name }, i) =>
  btn(
    '#tracks',
    name,
    () => go(gallery.albumStop(i), true),
    '<b>0' + (i + 1) + '</b>' + esc(name) + '<span>▶</span>',
  ),
);
if (albums.length >= 2) setMix(0);
let tick = 0,
  done = 0;
function resetLoop() {
  clearInterval(tick);
  clearTimeout(done);
  $('.tapeBox').classList.remove('play12');
  $('#shouts').replaceChildren();
  $('#loopTxt').textContent =
    interactionsText('点播 12 连「', 'Play 12× “') + song + interactionsText('」', '”');
}
$('#loop12').onclick = () => {
  resetLoop();
  $('.tapeBox').classList.add('play12');
  const where = [
    [5, 6],
    [38, 9],
    [70, 5],
    [2, 27],
    [82, 24],
    [12, 43],
    [70, 39],
    [2, 63],
    [80, 60],
    [25, 59],
    [55, 55],
    [45, 28],
  ];
  let k = 0;
  function pulse() {
    const i = document.createElement('i');
    i.textContent = song;
    i.style.left = where[k][0] + '%';
    i.style.top = where[k][1] + '%';
    i.style.setProperty('--r', ((k * 13) % 36) - 18 + 'deg');
    $('#shouts').append(i);
    k++;
    $('#loopTxt').textContent = song + ' × ' + k;
    if (k === 12) {
      clearInterval(tick);
      done = setTimeout(() => {
        $('#loopTxt').textContent = interactionsText('再来 12 遍？', 'Play 12 more?');
        $('.tapeBox').classList.remove('play12');
        $('#shouts').replaceChildren();
      }, 2200);
    }
  }
  pulse();
  tick = setInterval(pulse, 145);
};
$('.scope-switch').addEventListener('click', () => {
  const lines = $('.scope-demo').classList.contains('scope-full') ? DATA.answer : DATA.prompt;
  $('#sigmsg').replaceChildren(
    document.createTextNode(lines[0]),
    document.createElement('br'),
    document.createTextNode(lines[1]),
  );
});
$('#portrait').style.backgroundImage = 'url("' + $('.details img').src + '")';
