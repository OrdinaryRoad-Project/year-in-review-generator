function storyPathsText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// Author-selected links point only into this report. Missing months stay unlinked.
function wireStoryCue(button, cue, backLabel) {
  const targets = {
    calendar: [2, storyPathsText('翻开日历', 'Calendar')],
    song: [4, storyPathsText('点播单曲', 'Play track')],
    playlist: [5, storyPathsText('回到歌单', 'Playlist')],
    signal: [
      10,
      DATA.activity
        ? storyPathsText('看看平均值', 'Averages')
        : storyPathsText('看看采样点', 'Samples'),
    ],
    details: [11, storyPathsText('看那两句话', 'Revisit both lines')],
    tokens: [9, storyPathsText('看用量', 'Usage')],
    letter: [12, storyPathsText('去收信', 'Read letter')],
  };
  const month = typeof cue === 'string' && cue.startsWith('month:') ? Number(cue.slice(6)) : 0;
  const index = month ? months.findIndex((m) => m.month === month) : -1;
  const target =
    index >= 0
      ? [
          1,
          storyPathsText('翻到 ', 'Go to ') +
            (globalThis.YRLocale?.en
              ? [
                  'Jan',
                  'Feb',
                  'Mar',
                  'Apr',
                  'May',
                  'Jun',
                  'Jul',
                  'Aug',
                  'Sep',
                  'Oct',
                  'Nov',
                  'Dec',
                ][month - 1]
              : month + ' 月'),
        ]
      : Object.hasOwn(targets, cue)
        ? targets[cue]
        : null;
  button.hidden = !target || pageOf(target[0]) < 0;
  button.onclick = null;
  if (button.hidden) return;
  button.textContent = target[1] + ' ↗';
  button.onclick = () => {
    if (index >= 0) setMon(index);
    storyPaths.visit(target[0], backLabel, button);
  };
}

function createStoryPaths() {
  const back = $('#storyReturn');
  const trail = [];
  function backLabel() {
    const previous = trail.at(-1);
    back.hidden = !previous;
    header.classList.toggle('onStoryPath', !!previous);
    back.textContent = previous ? '↶ ' + previous.label : '';
  }
  function clear() {
    if (!trail.length) return;
    trail.length = 0;
    backLabel();
  }
  function arrive(raw, focus, toCabinet = false) {
    function restoreFocus() {
      if (focus?.isConnected && !focus.closest('[inert]') && focus.offsetWidth)
        focus.focus({ preventScroll: true });
    }
    if (toCabinet !== (gallery.view === 'cabinet'))
      return gallery.unfold(raw, toCabinet, restoreFocus);
    go(raw, true);
    restoreFocus();
    if (!quiet) {
      const surface = gallery.view
        ? document.getElementById(gallery.view)
        : replay.reading
          ? $('#post')
          : sections[page].story;
      surface.animate([{ translate: '0 14px' }, { translate: '0 0' }], {
        duration: 290,
        easing: 'ease-out',
      });
    }
  }
  function visit(scene, label, origin) {
    const index = pageOf(scene);
    if (index < 0) return;
    if (opened()) closeInset();
    // A side trip from a shelf also remembers the reader's place before they opened it.
    const restoreShelf = gallery.view ? gallery.bookmark() : null;
    const location = paperTrack.remember(at);
    const selectedMonth =
      page === 1
        ? $$('.months button').findIndex((el) => el.getAttribute('aria-pressed') === 'true')
        : -1;
    if (trail.length === 4) trail.shift();
    const cabinet = gallery.view === 'cabinet';
    trail.push({ location, label, origin, restoreShelf, selectedMonth, cabinet });
    backLabel();
    arrive(paperTrack.physical(index), back);
  }
  back.onclick = () => {
    if (opened()) closeInset();
    const previous = trail.pop();
    if (!previous) return;
    backLabel();
    previous.restoreShelf?.();
    if (previous.selectedMonth >= 0) setMon(previous.selectedMonth);
    arrive(paperTrack.restore(previous.location), previous.origin, previous.cabinet);
  };
  $('#progress').addEventListener('click', clear);
  $('#tocbody').addEventListener('click', clear);
  window.addEventListener('hashchange', clear);
  return { visit, clear };
}

// Keep one monthly memory on the paper, never in local storage or on a shared card.
function createLetterBookmark() {
  const button = $('#keepMemory');
  const toLetter = $('#toLetter');
  toLetter.onclick = () => storyPaths.visit(12, storyPathsText('回日历', 'Calendar'), toLetter);
  const paper = $('#post');
  const citation = paper.querySelector('blockquote');
  const slip = document.createElement('aside');
  slip.id = 'savedMemory';
  const stamp = document.createElement('strong'),
    quote = document.createElement('q');
  slip.append(stamp, quote);
  const marker = document.createElement('button');
  marker.className = 'memoryLink';
  marker.type = 'button';
  let kept = null;
  function monthIndex() {
    return $$('.months button').findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  }
  function refresh() {
    const index = monthIndex(),
      item = months[index];
    const marked = !!kept && item === kept;
    button.hidden = !item?.memory?.text;
    toLetter.hidden = !marked;
    $('#monthPrompt').hidden = marked;
    button.setAttribute('aria-pressed', String(marked));
    button.querySelector('span').textContent = marked
      ? storyPathsText('已夹入 · 取下', 'Unpin')
      : kept
        ? storyPathsText('换成这句', 'Replace')
        : storyPathsText('夹进回信', 'Pin to letter');
    $$('.months button').forEach((b, i) => b.classList.toggle('hasMemory', months[i] === kept));
  }
  function returnToDate(item, from) {
    const index = months.indexOf(item);
    if (index < 0) return;
    setMon(index);
    storyPaths.visit(1, storyPathsText('接着读信', 'Read on'), from);
  }
  const match = citation && months.find((m) => m.memory?.text === citation.textContent);
  const ink = document.createElement('button');
  if (match) {
    ink.type = 'button';
    ink.className = 'memoryLink';
    ink.textContent = match.memory.date + storyPathsText(' · 翻回这天 ↗', ' · Revisit ↗');
    ink.onclick = () => returnToDate(match, ink);
    citation.after(ink);
  }
  button.onclick = () => {
    const selected = months[monthIndex()];
    if (!selected?.memory?.text) return;
    kept = kept === selected ? null : selected;
    slip.remove();
    if (match) {
      citation.toggleAttribute('data-kept', kept === match);
      ink.textContent =
        match.memory.date +
        (kept === match
          ? storyPathsText(' · 你夹进来的那一句 ↗', ' · Your pinned line ↗')
          : storyPathsText(' · 翻回这天 ↗', ' · Revisit ↗'));
    }
    if (kept && kept !== match) {
      stamp.textContent = storyPathsText('你夹进信里的那一天', 'Your pinned day');
      quote.textContent = kept.memory.text;
      marker.textContent = kept.memory.date + storyPathsText(' · 翻回这天 ↗', ' · Revisit ↗');
      marker.onclick = () => returnToDate(kept, marker);
      slip.append(marker);
      paper.querySelector('.sign').after(slip);
    }
    refresh();
    if (!quiet && kept)
      button
        .querySelector('svg')
        .animate(
          [
            { transform: 'translateY(-5px) rotate(-14deg)' },
            { transform: 'translateY(2px) rotate(9deg)' },
            { transform: 'none' },
          ],
          { duration: 400, easing: 'ease-out' },
        );
    resize();
  };
  $('.months').addEventListener('change-month', refresh);
  refresh();
}
