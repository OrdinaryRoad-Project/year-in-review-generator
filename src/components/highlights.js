function highlightsText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
let releaseHighlights;
function renderHighlights(DATA) {
  releaseHighlights?.();
  // Exported files do not carry an account identity or contact a server.
  const host = document.querySelector('meta[name="yr-account"]');
  const account = host?.content;
  const link = $('#bAccount');
  if (
    ['login', 'signed', 'rehearsal', 'offline'].includes(account) &&
    /^https?:$/.test(location.protocol) &&
    window === window.top
  ) {
    const login = account === 'login' || account === 'rehearsal';
    link.href = login
      ? '/auth/login?next=upload-report'
      : host.dataset.saved === '1' ? '/year-in-review/reports' : '/year-in-review/reports#upload-report';
    link.textContent = login
      ? account === 'rehearsal'
        ? highlightsText('模拟登录 ↗', 'Demo sign-in ↗')
        : highlightsText('登录回看 ↗', 'Sign in ↗')
      : highlightsText('个人中心 ↗', 'My account ↗');
    if (account === 'login')
      link.title = highlightsText('登录后选择年报和要保存的统计', 'Sign in to choose a report and the stats to save');
    link.hidden = false;
    $('#bLocal').hidden = true;
  }
  // Only fixed SVG fragments and numbers enter the illustration. All copy,
  // including names from a user's export, goes through textContent.
  const blue = '#2156ce',
    cream = '#fff4d9',
    red = '#ff613c',
    gold = '#ffcf48',
    mint = '#83dfc6';
  const palette = [red, gold, mint, blue];
  const share = (x, y) => {
    const value = (x / y) * 100;
    if (x && value < 0.1) return highlightsText('不到 0.1%', 'Under 0.1%');
    if (x < y && value > 99.9) return highlightsText('超过 99.9%', 'Over 99.9%');
    return Number(value.toFixed(1)) + '%';
  };
  const dateLabel = (key) =>
    +key.slice(5, 7) + highlightsText(' 月 ', '/') + +key.slice(-2) + highlightsText(' 日', '');
  const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const sparkle = (x, y, size = 20) =>
    `<use href="#star" width="${size}" height="${size}" x="${x}" y="${y}" stroke="none"/>`;
  const wave =
    '<path d="M12 100q10 -7 20 0t20 0 20 0 20 0 20 0 20 0M22 110q10 -7 20 0t20 0 20 0 20 0"/>';
  const strip = (labels, counts, unit = highlightsText(' 条', ' msgs')) =>
    labels.map((label, i) => label + ' ' + fmt(counts[i]) + unit).join('　');
  const leading = (counts) => counts.indexOf(Math.max(...counts));
  const cuts = {
    overview({ days, total }) {
      const average = fmt(+(total / days).toFixed(1));
      return {
        title: highlightsText('全年足迹', 'Your year'),
        value: fmt(total) + highlightsText(' 条消息', total === 1 ? ' message' : ' messages'),
        note: globalThis.YRLocale?.en
          ? `${fmt(days)} active ${days === 1 ? 'day' : 'days'} · ${average} messages per active day.`
          : `活跃 ${fmt(days)} 天，每个活跃日平均 ${average} 条消息。`,
        legend: DATA.agents.map((a) => a.name + ' · ' + fmt(a.total)).join('　'),
        art: `${dot(80, 50, 34, gold)}${sparkle(14, 18)}${sparkle(106, 9, 17)}${wave}`,
      };
    },
    dates({ first, last, days }) {
      const span = 1 + (Date.parse(last) - Date.parse(first)) / 86400000;
      return {
        title:
          days === 1
            ? highlightsText('这一天', 'One day')
            : highlightsText('始发港 · 终点港', 'First and last ports'),
        value:
          days === 1
            ? dateLabel(first)
            : `${first.slice(5).replace('-', '.')} → ${last.slice(5).replace('-', '.')}`,
        note:
          days === 1
            ? globalThis.YRLocale?.en
              ? `${fmt(DATA.total)} ${DATA.total === 1 ? 'message' : 'messages'} on this day.`
              : `当天共 ${fmt(DATA.total)} 条消息。`
            : globalThis.YRLocale?.en
              ? `${fmt(DATA.total)} messages on ${days} active days over ${fmt(span)} days.`
              : `从首日到末日共 ${fmt(span)} 天，${days} 个活跃日共 ${fmt(DATA.total)} 条消息。`,
        legend: [
          days === 1
            ? highlightsText('所选记录仅覆盖这一天。', 'The selected records cover only this day.')
            : globalThis.YRLocale?.en
              ? `You averaged ${fmt(+(DATA.total / days).toFixed(1))} messages per active day.`
              : `每个活跃日平均 ${fmt(+(DATA.total / days).toFixed(1))} 条消息。`,
          DATA.threads > 0
            ? globalThis.YRLocale?.en
              ? ` Across ${fmt(DATA.threads)} chats, you averaged ${fmt(+(DATA.total / DATA.threads).toFixed(1))} messages per chat.`
              : `共 ${fmt(DATA.threads)} 个会话，平均每个会话 ${fmt(+(DATA.total / DATA.threads).toFixed(1))} 条消息。`
            : '',
        ].join(''),
        art: `<path d="M15 79Q47 3 126 51" stroke-dasharray="3 6" class="bRoute"/>
        ${dot(17, 80, 6, gold)}${dot(126, 51, 6, red)}
        <g class="bShip"><path d="M37 79H109L95 94H50Z" fill="${red}"/><path d="M74 78V28L43 71H74" fill="${cream}"/><path d="M81 42L102 71H81Z" fill="${gold}"/></g>${wave}`,
      };
    },
    week({ counts }) {
      const weekend = counts[5] + counts[6];
      const fridays = DATA.yearDays.filter(
        ([date]) => new Date(date + 'T00:00:00Z').getUTCDay() === 5,
      );
      const friday = fridays.reduce((best, row) => (!best || row[1] > best[1] ? row : best), null);
      const bars = counts.map((n, i) => {
        const h = (59 * n) / Math.max(...counts);
        return `<g class="bBuoy" style="--i:${i}"><path d="M${18 + 18 * i} 94v-${h}"/><circle cx="${18 + 18 * i}" cy="${90 - h}" r="7" fill="${i >= 5 ? red : cream}"/></g>`;
      });
      return {
        title: highlightsText('周末浮标', 'Weekend buoy'),
        value: share(weekend, DATA.total) + highlightsText(' 在周末', ' on weekends'),
        note: globalThis.YRLocale?.en
          ? `${fmt(weekend)} messages on weekends and ${fmt(DATA.total - weekend)} on weekdays.`
          : `周六和周日合计 ${fmt(weekend)} 条，周一到周五 ${fmt(DATA.total - weekend)} 条。`,
        art: bars.join('') + wave,
        legend:
          strip(
            globalThis.YRLocale?.en
              ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
              : [...'一二三四五六日'].map((x) => '周' + x),
            counts,
          ) +
          (friday
            ? globalThis.YRLocale?.en
              ? `. Of ${fridays.length} active Fridays, ${dateLabel(friday[0])} led with ${fmt(friday[1])} messages.`
              : `。有消息的周五共 ${fridays.length} 天，其中 ${dateLabel(friday[0])} 最多，发了 ${fmt(friday[1])} 条。`
            : ''),
      };
    },
    season({ counts }) {
      const ids = [
        highlightsText('第一', 'Q1'),
        highlightsText('第二', 'Q2'),
        highlightsText('第三', 'Q3'),
        highlightsText('第四', 'Q4'),
      ];
      const best = leading(counts);
      const vanes = counts
        .map(
          (n, i) =>
            `<g transform="rotate(${90 * i} 72 60)"><path fill="${palette[i]}" opacity="${n ? 1 : 0.3}" d="M72 60L72 ${48 - (40 * n) / counts[best]}Q104 23 72 60Z"/></g>`,
        )
        .join('');
      return {
        title: highlightsText('四季风车', 'Four seasons'),
        value: ids[best] + highlightsText('季度', ''),
        note: globalThis.YRLocale?.en
          ? `You sent ${fmt(counts[best])} messages this quarter, ${share(counts[best], DATA.total)} of the total.`
          : `这个季度有 ${fmt(counts[best])} 条消息，占全部记录的 ${share(counts[best], DATA.total)}。`,
        art: `<path d="M72 60V113" stroke-width="6"/><g class="bFan">${vanes}${dot(72, 60, 7, cream)}</g>${sparkle(15, 29)}${sparkle(110, 82, 14)}`,
        legend: strip(
          [
            highlightsText('1–3 月', 'Jan–Mar'),
            highlightsText('4–6 月', 'Apr–Jun'),
            highlightsText('7–9 月', 'Jul–Sep'),
            highlightsText('10–12 月', 'Oct–Dec'),
          ],
          counts,
        ),
      };
    },
    peak({ date, count, average }) {
      return {
        title: dateLabel(date) + highlightsText(' · 涨潮', ' · High tide'),
        value: fmt(count) + highlightsText(' 条消息', ' messages'),
        note:
          (globalThis.YRLocale?.en
            ? `Your daily high. You averaged ${fmt(Number(average.toFixed(1)))} messages per active day.`
            : `这是单日最高记录。活跃日平均每天 ${fmt(Number(average.toFixed(1)))} 条。`) +
          (count / average >= 1.1
            ? globalThis.YRLocale?.en
              ? ` That is ${fmt(+(count / average).toFixed(1))} times your average.`
              : `这一天是平均值的 ${fmt(+(count / average).toFixed(1))} 倍。`
            : ''),
        art: `${dot(39, 39, 21, gold)}<path d="M9 94L48 45L84 94Z" fill="${mint}"/><path d="M94 15V49M94 15L122 24L94 32Z" fill="${red}" class="bFlag"/><path d="M46 94L94 41L137 94Z" fill="${blue}"/><path d="M74 63L94 41L111 62L97 58L87 66Z" fill="${cream}"/>${wave}`,
      };
    },
    hours({ counts }) {
      const labels = ['00–06', '06–12', '12–18', '18–24'];
      const best = leading(counts);
      const hand = -90 + best * 90 + 45;
      return {
        title: highlightsText('六小时日晷', 'Six-hour sundial'),
        value: labels[best] + highlightsText(' 时', ' hrs'),
        note: globalThis.YRLocale?.en
          ? `From ${best * 6}:00 to ${best * 6 + 5}:59, you sent ${fmt(counts[best])} messages.`
          : `从 ${best * 6} 点到 ${best * 6 + 5} 点 59 分，有 ${fmt(counts[best])} 条消息。`,
        art: `${dot(72, 60, 48, cream)}${[0, 1, 2, 3].map((i) => `<path transform="rotate(${i * 90} 72 60)" fill="${[blue, gold, red, mint][i]}" d="M72 60V18A42 42 0 0 1 114 60Z"/>`).join('')}<g transform="rotate(${hand} 72 60)"><path class="bHand" d="M63 60H108" stroke-width="5"/></g>${dot(72, 60, 6, cream)}${sparkle(10, 12, 16)}${sparkle(116, 89, 22)}`,
        legend: strip(labels, counts),
      };
    },
    writing({ questions, total, characters }) {
      return {
        title: highlightsText('问号手记', 'Question marks'),
        value: share(questions, total) + highlightsText(' 带问号', ' with a ?'),
        note: globalThis.YRLocale?.en
          ? `${fmt(questions)} messages contained a question mark. You wrote ${fmt(characters)} characters in all.`
          : `${fmt(questions)} 条消息带有问号。全部消息共 ${fmt(characters)} 个字符。`,
        art: `<g transform="rotate(-8 67 60)"><rect x="25" y="15" width="80" height="91" rx="5" fill="${cream}"/><path stroke="${blue}" d="M39 42h50M39 55h50M39 68h37M39 81h25"/><path stroke-width="5" d="M43 9v13M65 9v13M87 9v13"/></g><g class="bPencil"><path d="M72 91L112 23L128 33L88 100L69 111Z" fill="${gold}"/><path d="M72 91L88 100L69 111Z" fill="${cream}"/><path d="M112 23L128 33L122 43L106 33Z" fill="${red}"/></g>`,
      };
    },
    agents({ entries }) {
      const main = entries[0];
      let offset = 0;
      const arcs = entries.map(({ total }, i) => {
        const part = (100 * total) / DATA.total;
        const path = `<circle cx="72" cy="60" r="38" stroke="${palette[i % 4]}" stroke-width="17" stroke-linecap="butt" pathLength="100" stroke-dasharray="${part} ${100 - part}" stroke-dashoffset="${-offset}"/>`;
        offset += part;
        return path;
      });
      return {
        title: entries.length + highlightsText(' 路信号', ' channels'),
        value: main.name,
        note: globalThis.YRLocale?.en
          ? `This source recorded ${fmt(main.total)} messages, ${share(main.total, DATA.total)} of your total.`
          : `这个来源收录了 ${fmt(main.total)} 条消息，占总数的 ${share(main.total, DATA.total)}。`,
        art: `<g class="bRing">${dot(72, 60, 48, cream)}${arcs.join('')}${dot(72, 60, 28, mint)}${sparkle(55, 43, 34)}</g>`,
        legend: entries
          .map(({ name, total }) => name + ' ' + fmt(total) + highlightsText(' 条', ' msgs'))
          .join('　'),
      };
    },
    tokens({ total, monthly }) {
      const best = leading(monthly);
      const points = monthly.map((v, i) => [12 + 11 * i, 95 - (68 * v) / monthly[best]]);
      return {
        title: highlightsText('用量航线 · 已记录 Token', 'Recorded tokens'),
        value: reportMonth(best) + highlightsText(' 月占 ', ' · ') + share(monthly[best], total),
        note: globalThis.YRLocale?.en
          ? `${fmt(monthly[best])} this month out of ${fmt(total)} this year. Only sources with recorded usage count.`
          : `当月记录 ${fmt(monthly[best])}，全年已记录 ${fmt(total)}。未提供用量的来源不计入。`,
        art: `<path d="M11 95H134M11 66H134M11 37H134" opacity=".33" stroke-dasharray="2 6"/><polyline class="bRoute" pathLength="150" stroke-dasharray="150" points="${points.join(' ')}" stroke="${blue}" stroke-width="4"/>${points.map(([x, y], i) => dot(x, y, i === best ? 7 : 3, i === best ? red : cream)).join('')}${sparkle(14, 8, 16)}`,
        legend: strip(
          monthly.map((_, i) =>
            globalThis.YRLocale?.en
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
                ][i + 1 - 1]
              : i + 1 + ' 月',
          ),
          monthly,
          '',
        ),
      };
    },
  };
  const node = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const scrollport = $('#cuts');
  const list = $('#bStations');
  const turning = () => $('#player').classList.contains('turningPrint');
  const deck = $('#bDeck');
  const dial = $('#bFrequencies');
  dial.replaceChildren();
  list.replaceChildren();
  scrollport.scrollTop = 0;
  const stations = selectHighlights(DATA).map((item) => ({
    kind: item.kind,
    ...cuts[item.kind](item),
  }));
  const size = stations.length;
  deck.hidden = !size;
  $('.bCall small').hidden = size < 2;
  deck.setAttribute(
    'aria-label',
    size < 2
      ? highlightsText('夜航电台', 'Night radio')
      : highlightsText(
          '夜航电台，上下滚动或点选频率切换特写',
          'Night radio. Scroll or pick a frequency for highlights.',
        ),
  );
  if (!size) {
    list.prepend(highlightsText('还没有可回放的记录。', 'No records yet.'));
    return;
  }
  const serial = (i) => String(i + 1).padStart(2, '0');
  const horizons = {
    overview: [255, 183, 107],
    dates: [250, 137, 97],
    week: [73, 201, 188],
    season: [248, 191, 84],
    peak: [215, 136, 190],
    hours: [244, 143, 91],
    writing: [73, 201, 188],
    agents: [215, 136, 190],
    tokens: [255, 183, 107],
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let index = -1;
  function broadcast(channel) {
    const nearest = Math.round(channel);
    if (still.matches) channel = nearest;
    const position = size === 1 ? 0.5 : channel / (size - 1);
    const i = Math.floor(channel);
    const a = horizons[stations[i].kind],
      b = horizons[stations[Math.ceil(channel)].kind];
    const sky = a.map((c, k) => Math.round(c + (b[k] - c) * (channel - i)));
    deck.style.setProperty('--course', position);
    deck.style.setProperty('--horizon', 'rgb(' + sky.join(',') + ')');
    $('#bBeam').style.transform = 'rotate(' + (position * 16 - 9) + 'deg)';
    dial.style.setProperty('--needle', ((channel + 0.5) * 100) / size + '%');
    if (index === nearest) return;
    index = nearest;
    const { kind, title, value } = stations[index];
    deck.dataset.kind = kind;
    $('#bChannel').textContent = 'CH ' + serial(index) + ' / ' + serial(size - 1);
    $('#bTitle').textContent = title;
    $('#bValue').textContent = value;
    for (let i = 0; i < size; i++) {
      dial.children[i].setAttribute('aria-pressed', String(i === index));
      list.children[i].querySelector('button').setAttribute('aria-pressed', String(i === index));
    }
  }
  // Map actual row heights, including expanded details, onto one scroll track.
  // The first and last channels must be reachable even when several rows fit.
  function stops() {
    const rows = Array.from(list.querySelectorAll('article'), (row) => row.offsetTop);
    const travel = scrollport.scrollHeight - scrollport.clientHeight;
    const factor = Math.min(1, travel / (rows.at(-1) || 1));
    return rows.map((y) => Math.round(y * factor));
  }
  let slide;
  function stopSlide() {
    if (!slide) return;
    cancelAnimationFrame(slide.frame);
    slide = null;
    list.classList.remove('tuning');
  }
  function follow() {
    if (slide && slide.scroll === scrollport.scrollTop && !still.matches && scrollport.clientHeight)
      return;
    stopSlide();
    if (!scrollport.clientHeight) return;
    if (size === 1 || scrollport.scrollHeight <= scrollport.clientHeight)
      return broadcast(Math.max(0, index));
    const points = stops();
    const y = Math.max(0, scrollport.scrollTop);
    const end = points.findIndex((pos) => pos > y);
    if (end < 0) return broadcast(size - 1);
    const start = points[end - 1];
    broadcast(end - 1 + (y - start) / (points[end] - start));
  }
  function tune(target) {
    const next = (target + size) % size;
    const from = scrollport.scrollTop;
    const to = stops()[next];
    const row = list.children[index];
    const dest = list.children[next];
    // A second click continues from the painted position, even mid-row.
    const y = slide?.y ?? row.offsetTop;
    const height = slide?.height ?? row.offsetHeight;
    stopSlide();
    broadcast(next);
    if (still.matches || !scrollport.clientHeight || (from === to && y === dest.offsetTop)) {
      scrollport.scrollTop = to;
      return;
    }
    const start = performance.now();
    const duration = 380 + Math.min(180, Math.abs(to - from) / 6);
    const endY = dest.offsetTop;
    const endHeight = dest.offsetHeight;
    slide = { scroll: from };
    list.classList.add('tuning');
    function step(now) {
      // The return turn clips the queue at the current scroll offset. Keep both
      // the rows and the sliding highlight there until the hidden observer resets them.
      if (turning()) return;
      // Native scrolling (touch, wheel, keyboard) takes over immediately.
      if (scrollport.scrollTop !== slide.scroll) return follow();
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const progress = t * t * (3 - 2 * t);
      scrollport.scrollTop = from + (to - from) * progress;
      slide.scroll = scrollport.scrollTop;
      if (t === 1) return stopSlide();
      slide.y = y + (endY - y) * progress;
      slide.height = height + (endHeight - height) * progress;
      list.style.setProperty('--tune-y', slide.y + 'px');
      list.style.setProperty('--tune-height', slide.height + 'px');
      slide.frame = requestAnimationFrame(step);
    }
    step(start);
  }
  // Reveal only the part that grows past the viewport. Re-tuning here would
  // jump to a new scroll stop every time an expanded row changed height.
  function reveal(detail) {
    if (turning()) return;
    const rect = detail.getBoundingClientRect();
    const view = scrollport.getBoundingClientRect();
    if (rect.bottom <= view.bottom) return;
    const dock = $('#bDock').getBoundingClientRect();
    const top = dock.right > rect.left ? dock.bottom : view.top;
    scrollport.scrollTop += Math.max(0, Math.min(rect.top - top, rect.bottom - view.bottom));
  }
  const reflowDetails = new ResizeObserver((entries) => {
    for (const { target } of entries) reveal(target);
  });
  stations.forEach(({ kind, title, value, note, art, legend }, i) => {
    const tick = node('button', serial(i));
    tick.setAttribute('aria-label', highlightsText('调到', 'Tune to ') + title);
    tick.onclick = () => tune(i);
    dial.append(tick);

    const el = document.createElement('article');
    el.dataset.kind = kind;
    const picture = document.createElement('div');
    picture.className = 'bArt';
    picture.innerHTML = `<svg viewBox="0 0 144 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
    const copy = document.createElement('div');
    const heading = document.createElement('h3');
    const pick = node('button', title);
    pick.dataset.number = serial(i);
    pick.onclick = () => tune(i);
    heading.append(pick);
    copy.append(heading, node('strong', value), node('p', note));
    el.append(picture, copy);
    if (legend) {
      const detail = document.createElement('details');
      detail.append(node('summary', highlightsText('看明细', 'Details')), node('p', legend));
      const summary = detail.querySelector('summary');
      let fold;
      let expanding = false;
      summary.onclick = (event) => {
        event.preventDefault();
        stopSlide();
        const from = detail.getBoundingClientRect().height;
        expanding = fold ? !expanding : !detail.open;
        fold?.cancel();
        reflowDetails.unobserve(detail);
        detail.open = expanding;
        const to = detail.getBoundingClientRect().height;
        fold = null;
        if (still.matches || from === to) {
          if (expanding) reveal(detail);
          return;
        }
        detail.open = true;
        if (expanding) reflowDetails.observe(detail);
        fold = detail.animate(
          [{ height: from + 'px' }, { height: to + 'px' }],
          { duration: 320, easing: 'ease-in-out', fill: 'both' },
        );
        fold.onfinish = (event) => {
          if (event.target !== fold) return;
          reflowDetails.unobserve(detail);
          detail.open = expanding;
          fold.cancel();
          fold = null;
          if (expanding) reveal(detail);
        };
      };
      el.append(detail);
    }
    list.append(el);
  });
  $('#bPrev').onclick = () => tune(index - 1);
  $('#bNext').onclick = () => tune(index + 1);
  $('#bPrev').disabled = $('#bNext').disabled = size === 1;
  broadcast(0);
  scrollport.addEventListener('scroll', follow, { passive: true });
  still.addEventListener('change', follow);
  const reflow = new ResizeObserver(follow);
  reflow.observe(list);
  reflow.observe(scrollport);
  // Recompute on the first visible frame. A trip to friends keeps the
  // current frequency, so the boat and needle never rewind while hidden.
  const resume = new MutationObserver(follow);
  resume.observe($('#highlights'), { attributes: true, attributeFilter: ['hidden'] });
  const draw = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        target.classList.toggle('playing', isIntersecting);
    },
    { root: scrollport },
  );
  for (const article of list.children) draw.observe(article);
  releaseHighlights = () => {
    stopSlide();
    reflowDetails.disconnect();
    scrollport.removeEventListener('scroll', follow);
    still.removeEventListener('change', follow);
    reflow.disconnect();
    resume.disconnect();
    draw.disconnect();
  };
}
renderHighlights(DATA);
