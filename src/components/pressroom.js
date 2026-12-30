function pressroomText(zh, en, tw, ja, ko) {
  if (tw && globalThis.YRLocale?.t) return globalThis.YRLocale.t(zh, en, tw, ja, ko);
  return globalThis.YRLocale?.en ? en : zh;
}
// The two live prints and both download links always use one PNG. Keep all
// choices in this report tab, separate from its source and the cabinet card.
function printPose(el) {
  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    width: el.offsetWidth,
    angle: parseFloat(getComputedStyle(el).rotate) || 0,
  };
}
function movePrint(from, el) {
  if (!from || reduced.matches) return;
  for (const a of el.getAnimations()) if (a.id === 'move-print') a.cancel();
  const to = printPose(el);
  if (!to.width || !from.width) return;
  el.animate(
    [
      {
        rotate: '0deg',
        transform: `translate(${from.x - to.x}px,${from.y - to.y}px) rotate(${from.angle}deg) scale(${from.width / to.width})`,
      },
      { rotate: '0deg', transform: `translate(0px,0px) rotate(${to.angle}deg) scale(1)` },
    ],
    { id: 'move-print', duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)' },
  );
}
// Only aggregate fields on this list can be printed. Omit missing metrics
// instead of turning missing conversation counts or usage into zeros.
function posterMetrics(data) {
  const { yearDays, total, daily, hr, months, threads, usage, writing } = data;
  const metrics = new Map();
  const add = (id, value, label, name) => {
    const printed =
      typeof value === 'number'
        ? value >= 1e6
          ? value.toLocaleString(globalThis.YRLocale?.lang || 'zh-CN', {
              notation: 'compact',
              maximumFractionDigits: 1,
            })
          : fmt(value)
        : value;
    metrics.set(id, { name, pair: [printed, globalThis.YRSiteLanguage?.exampleLabel?.(label) ?? label] });
  };
  const days = yearDays.length;
  add(
    'days',
    days,
    pressroomText('活跃日', 'Active days'),
    pressroomText('活跃天数', 'Active days'),
  );
  add('total', total, pressroomText('条消息', 'Messages'), pressroomText('消息总数', 'Messages'));
  add(
    'streak',
    daily.length,
    pressroomText('天连续记录', 'Day streak'),
    pressroomText('最长连续天数', 'Longest streak'),
  );
  if (days) {
    add(
      'average',
      Number((total / days).toFixed(1)),
      pressroomText('条 / 活跃日', 'Msgs / day'),
      pressroomText('活跃日均消息', 'Msgs / active day'),
    );
    const [date, peak] = yearDays.reduce((a, b) => (a[1] >= b[1] ? a : b));
    add(
      'peak',
      peak,
      pressroomText('单日最高条数', 'Peak daily msgs'),
      pressroomText('单日最高条数', 'Peak daily msgs'),
    );
    add(
      'date',
      date.slice(5).replace('-', '.'),
      pressroomText('消息最多的一天', 'Peak day'),
      pressroomText('消息峰值日', 'Peak date'),
    );
    const weekends = yearDays.filter(([key]) =>
      [0, 6].includes(new Date(key + 'T00:00:00Z').getUTCDay()),
    );
    add(
      'weekends',
      weekends.length,
      pressroomText('周末活跃日', 'Weekend days'),
      pressroomText('周末活跃天数', 'Active weekend days'),
    );
  }
  if (threads > 0) {
    add(
      'threads',
      threads,
      pressroomText('个会话', 'Chats'),
      pressroomText('会话总数', 'Total chats'),
    );
    add(
      'perThread',
      Number((total / threads).toFixed(1)),
      pressroomText('条 / 会话', 'Msgs / chat'),
      pressroomText('会话均消息', 'Msgs per chat'),
    );
  }
  if (months?.length) {
    add(
      'months',
      months.length,
      pressroomText('个活跃月', 'Active months'),
      pressroomText('活跃月份数', 'Active months'),
    );
    const top = months.reduce((a, b) => (a.total >= b.total ? a : b));
    add(
      'month',
      globalThis.YRLocale?.en
        ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][
            top.month - 1
          ]
        : top.month + (globalThis.YRLocale?.lang === 'ko' ? '월' : '月'),
      pressroomText('最活跃月份', 'Top month'),
      pressroomText('最活跃月份', 'Top month'),
    );
  }
  if (hr?.length === 24 && hr.some(Boolean)) {
    add(
      'hour',
      String(data.hour).padStart(2, '0') + ':00',
      pressroomText('高峰时段起点', 'Peak hour'),
      pressroomText('高峰时段起点', 'Peak hour'),
    );
    add(
      'late',
      hr.slice(0, 6).reduce((a, b) => a + b, 0),
      pressroomText('凌晨消息数', '00–06 msgs'),
      pressroomText('凌晨消息数', '00–06 msgs'),
    );
  }
  if (writing?.characters > 0)
    add(
      'characters',
      writing.characters,
      pressroomText('个字符', 'Characters'),
      pressroomText('输入字符数', 'Characters typed'),
    );
  if (writing?.questions != null)
    add(
      'questions',
      writing.questions,
      pressroomText('条带问号', 'With a ?'),
      pressroomText('带问号的消息', 'Messages with a ?'),
    );
  if (usage?.length) {
    const tokens = usage.reduce((n, row) => n + (row.total || 0), 0);
    if (tokens)
      add(
        'tokens',
        tokens,
        pressroomText('已记录 Token', 'Tokens logged'),
        pressroomText('已记录 Token', 'Tokens logged'),
      );
  }
  return metrics;
}
const preparePoster = (() => {
  const card = $('#printCard');
  const room = $('#pressroom');
  const zoom = $('#zoomProof');
  const save = [$('#save'), $('#posterSave')];
  const title = $('#posterTitle');
  const motto = $('#posterMotto');
  const sign = $('#posterSign');
  if (globalThis.YRLocale?.en) {
    title.maxLength = 24;
    motto.maxLength = 54;
    sign.maxLength = 24;
  }
  const stats = $('#posterStats');
  const metrics = posterMetrics(DATA);
  const defaults = ['days', 'total', 'streak'];
  let picked = [...defaults];
  const statButtons = [];
  for (const [id, metric] of metrics) {
    const [value] = metric.pair;
    const name = metric.name;
    const button = btn('#posterSlots', name, () => {
      if (!stats.checked) picked = [];
      const index = picked.indexOf(id);
      if (index >= 0) picked.splice(index, 1);
      else if (picked.length < defaults.length) picked.push(id);
      else {
        $('#statHint').textContent = pressroomText(
          '已选满，先取消一项再添加',
          'Remove one to add another',
        );
        return;
      }
      stats.checked = picked.length > 0;
      refresh();
    });
    button.value = id;
    button.title =
      name +
      ' · ' +
      value +
      (id === 'late' ? pressroomText('（00:00 至 05:59）', ' (00:00–05:59)') : '');
    const number = document.createElement('strong');
    number.textContent = value;
    if (String(value).length > 6) number.className = 'wideValue';
    button.append(number, document.createTextNode(name));
    statButtons.push(button);
  }
  // Translate presets before they become editable. Drafts always use the verbatim field values.
  const preset = window.YRSiteLanguage?.exampleLabel ?? ((value) => value);
  const award = preset($('.end h2').textContent.trim());
  const line = preset($('.cardline').textContent.trim());
  const { relics: items, night } = travelProfile(DATA);
  const relics = items.map((item) => ({ ...item, title: preset(item.title) }));
  const style = workStyle(DATA);
  const names = [
    ...new Set(
      [
        award,
        style.code && style.title,
        ...(DATA.roles || []).map((role) => role.name),
        night
          ? pressroomText('夜航领航员', 'Night navigator')
          : pressroomText('追光旅人', 'Light chaser'),
        pressroomText('海岸收藏家', 'Coast collector'),
        pressroomText('故事放映员', 'Story keeper'),
      ].filter(Boolean).map(preset),
    ),
  ].slice(0, 6);
  const art = {
    desk: pressroomText('工作台', 'Desk'),
    train: pressroomText('看海', 'Sea'),
    rider: pressroomText('骑行', 'Bike'),
    night: pressroomText('月夜', 'Moon'),
  };
  const paper = {
    cream: pressroomText('奶油', 'Cream'),
    mint: pressroomText('薄荷', 'Mint'),
    sunset: pressroomText('落日', 'Sunset'),
    midnight: pressroomText('深蓝', 'Navy'),
  };
  const positions = {
    corners: pressroomText('错落贴', 'Scatter'),
    row: pressroomText('排一行', 'Row'),
    stamp: pressroomText('贴在侧边', 'Edge'),
  };
  const selected = { art: 'desk', theme: 'cream', layout: 'corners' };
  const picks = [];
  const artImages = window.posterArt;
  let job, timer;
  const label = () => title.value.trim() || award;
  function prepare() {
    clearTimeout(timer);
    if (job) return job;
    const draft = {
      ...selected,
      title: label(),
      motto: motto.value.trim(),
      signature: sign.value.trim(),
      stats: stats.checked ? picked.map((id) => metrics.get(id).pair) : false,
      relics: picks.map(({ kind, title }) => ({ kind, title })),
    };
    const task = window
      .makePoster(card, draft)
      .then(async (url) => {
        if (job !== task) return false;
        // Do not assign a new src to the displayed print. While it decodes,
        // keep the previous sheet fully painted, at its original size.
        const prints = await Promise.all(
          [card, zoom].map(async (parent) => {
            const img = new Image();
            img.id = parent === card ? 'posterPrint' : 'posterProof';
            img.draggable = false;
            img.src = url;
            await img.decode();
            return { parent, img };
          }),
        );
        if (job !== task) return false;
        const separator = pressroomText('，', ', ', '，', '、', ', ');
        const caption = [
          DATA.year + pressroomText(' 年度海报', ' poster', ' 年度海報', '年のポスター', '년 포스터'),
          draft.title,
          draft.motto,
          draft.signature,
          ...draft.relics.map((item) => item.title),
          draft.stats &&
            draft.stats
              .map(([value, label]) => value + ' ' + label)
              .join(separator),
        ]
          .filter(Boolean)
          .join(separator);
        for (const { parent, img } of prints) {
          img.alt = caption;
          const previous = parent.querySelector('#' + img.id);
          if (previous) previous.replaceWith(img);
          else parent.append(img);
        }
        zoom.querySelector('span').hidden = true;
        card.classList.add('printed');
        room.setAttribute('aria-busy', 'false');
        for (const link of save) {
          link.href = url;
          link.download =
            pressroomText('我的', 'My-') +
            DATA.year +
            pressroomText('-年度海报.png', '-poster.png');
        }
        return true;
      })
      .catch(() => {
        if (job === task) {
          job = null;
          room.setAttribute('aria-busy', 'false');
          notify(pressroomText('海报生成失败，请再试一次', 'Could not create poster. Try again.'));
        }
        return false;
      });
    job = task;
    return task;
  }
  for (const link of save) {
    link.onclick = async (event) => {
      if (link.hasAttribute('href')) return;
      event.preventDefault();
      if (await prepare()) link.click();
    };
    link.onkeydown = (event) => {
      if (event.key === ' ' || (event.key === 'Enter' && !link.hasAttribute('href'))) {
        event.preventDefault();
        link.click();
      }
    };
  }
  function choose(button, value) {
    button.setAttribute('aria-pressed', String(value));
  }
  function drawChoices() {
    const shown = stats.checked ? picked : [];
    for (const button of statButtons) {
      const i = shown.indexOf(button.value);
      choose(button, i !== -1);
      button.dataset.order = i < 0 ? '' : String(i + 1);
      button.setAttribute(
        'aria-label',
        button.title +
          (i < 0 ? '' : pressroomText('，第', ', #') + (i + 1) + pressroomText('项', '')),
      );
    }
    $('#statHint').textContent =
      shown.length +
      pressroomText(' / 3　按点选顺序排列，再点取消', ' / 3 · Tap in order. Tap again to remove.');
    $('#clearStats').textContent = picked.length
      ? pressroomText('清空选择', 'Clear all')
      : pressroomText('暂未选择', 'None chosen');
    $('#clearStats').disabled = !picked.length;
    $('#chooseStats').textContent =
      pressroomText('自选数据 · ', 'Stats · ') + shown.length + pressroomText(' 项 ›', ' ›');
    $$('#posterTitles button').forEach((b, i) => choose(b, names[i] === label()));
    for (const b of $$('#pressroom button[data-setting]'))
      choose(b, b.value === selected[b.dataset.setting]);
    $$('#posterRelics button').forEach((b, i) => {
      const index = picks.indexOf(relics[i]);
      choose(b, index !== -1);
      b.dataset.order = index === -1 ? '' : String(index + 1);
    });
    $('#pressCount').textContent = pressroomText('已贴 ', 'Placed ') + picks.length + ' / 3';
    $('#posterClear').disabled = !picks.length;
  }
  function refresh(delay = 0) {
    job = null;
    clearTimeout(timer);
    for (const link of save) link.removeAttribute('href');
    room.setAttribute('aria-busy', 'true');
    drawChoices();
    timer = setTimeout(prepare, delay);
  }
  for (const input of [title, motto, sign]) input.oninput = () => refresh(125);
  $('#restoreStats').onclick = () => {
    picked = [...defaults];
    stats.checked = true;
    refresh();
  };
  $('#clearStats').onclick = () => {
    picked = [];
    stats.checked = false;
    refresh();
  };
  stats.onchange = () => {
    if (stats.checked && !picked.length) picked = [...defaults];
    refresh();
  };
  $('#chooseStats').onclick = () => {
    $('#posterTabs [aria-controls="pressNumbers"]').click();
    statButtons[0].focus({ preventScroll: true });
  };
  names.forEach((name) => {
    const choice = btn('#posterTitles', name, () => {
      title.value = name;
      refresh();
    });
    choice.textContent = name;
  });
  relics.forEach((item) => {
    const choice = btn(
      '#posterRelics',
      item.title,
      () => {
        const i = picks.indexOf(item);
        if (i !== -1) picks.splice(i, 1);
        else if (picks.length < 3) picks.push(item);
        else {
          $('#pressCount').textContent = pressroomText('先取下一件', 'Remove one first');
          return;
        }
        refresh();
      },
      relicArt(item.kind),
    );
    choice.append(document.createTextNode(item.title));
  });
  function buttons(id, setting, values) {
    for (const [key, name] of Object.entries(values)) {
      const b = btn(id, name, () => {
        selected[setting] = key;
        refresh();
      });
      b.dataset.setting = setting;
      b.value = key;
      if (setting === 'art') {
        const thumb = document.createElement('i');
        thumb.setAttribute('aria-hidden', 'true');
        const sample = document.createElement('canvas');
        sample.style.cssText =
          'display:block;width:100%;height:100%;border-radius:inherit;object-fit:cover';
        thumb.append(sample);
        artImages[key]
          .decode()
          .then(() => window.posterThumbnail(card, key, sample))
          .catch(() => thumb.remove());
        b.append(thumb);
      }
      b.append(document.createTextNode(name));
    }
  }
  buttons('#posterArts', 'art', art);
  buttons('#posterThemes', 'theme', paper);
  buttons('#posterLayouts', 'layout', positions);
  function fromShelf() {
    const wanted = gallery.posterPicks();
    const items = wanted.map((kind) => relics.find((item) => item.kind === kind)).filter(Boolean);
    picks.splice(0, picks.length, ...items.slice(0, 3));
    refresh();
    if (items.length > 3)
      $('#pressCount').textContent = pressroomText('已贴前 3 件', 'First 3 added');
  }
  $('#posterFromShelf').onclick = fromShelf;
  $('#posterClear').onclick = () => {
    picks.length = 0;
    refresh();
  };
  function reset() {
    title.value = award;
    motto.value = line;
    sign.value = '';
    stats.checked = true;
    picked = [...defaults];
    selected.art = 'desk';
    selected.theme = 'cream';
    selected.layout = 'corners';
    picks.length = 0;
    for (const kind of ['ticket', 'lamp', 'beacon', 'envelope']) {
      const found = relics.find((r) => r.kind === kind);
      if (found && picks.length < 3) picks.push(found);
    }
    drawChoices();
  }
  reset();
  $('#posterReset').onclick = () => {
    reset();
    refresh();
  };
  $('#posterShuffle').onclick = () => {
    const random = (array) => array[Math.floor(Math.random() * array.length)];
    const different = (values, key) =>
      random(Object.keys(values).filter((v) => v !== selected[key]));
    selected.art = different(art, 'art');
    selected.theme = different(paper, 'theme');
    selected.layout = different(positions, 'layout');
    picks.length = 0;
    while (picks.length < Math.min(3, relics.length))
      picks.push(random(relics.filter((r) => !picks.includes(r))));
    refresh();
  };
  $$('#posterTabs button').forEach((button, i) => {
    button.onclick = () => {
      press('#posterTabs', i);
      const dataTab = button.getAttribute('aria-controls') === 'pressNumbers';
      $('#chooseStats').hidden = dataTab;
      $('#clearStats').hidden = !dataTab;
      for (const group of $('#pressFields').children)
        group.hidden = group.id !== button.getAttribute('aria-controls');
      $('#pressFields').scrollTop = 0;
    };
  });
  function magnify(on) {
    room.classList.toggle('proofLarge', on);
    zoom.setAttribute('aria-pressed', String(on));
    zoom.setAttribute(
      'aria-label',
      on ? pressroomText('缩小海报预览', 'Zoom out') : pressroomText('放大海报预览', 'Zoom in'),
    );
    $('#pressDesk').inert = on;
  }
  function enlarge(on) {
    const start = printPose(zoom);
    magnify(on);
    movePrint(start, zoom);
  }
  zoom.onclick = () => enlarge(!room.classList.contains('proofLarge'));
  room.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && room.classList.contains('proofLarge')) {
      event.preventDefault();
      event.stopPropagation();
      enlarge(false);
    }
  });
  $('#decorate').onclick = (event) => {
    magnify(false);
    prepare();
    const start = printPose(card);
    openInset('pressroom', event.currentTarget);
    movePrint(start, zoom);
  };
  return prepare;
})();
