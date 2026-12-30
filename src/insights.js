function insightsText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
(() => {
  const { year, yearDays, total, threads, writing } = DATA;
  const percent = (n, d) => (n && n * 1000 < d ? '<0.1%' : +((100 * n) / d).toFixed(1) + '%');
  const monthTotals = Array(12).fill(0);
  const highs = Array(12).fill(0);
  for (const [date, value] of yearDays) {
    const month = Number(date.slice(5, 7)) - 1;
    monthTotals[month] += value;
    highs[month] = Math.max(highs[month], value);
  }
  const all = {
    name: insightsText('全部来源', 'All sources'),
    total,
    days: yearDays.length,
    threads,
    monthly: monthTotals,
  };
  const bands = DATA.agents?.length ? DATA.agents.slice() : [all];
  if (bands.length > 1) bands.unshift(all);
  else if (bands[0].name === '未标注')
    bands[0] = { ...bands[0], name: insightsText('全部记录', 'All records') };
  const selector = $('#bandList');
  const multi = bands.length > 1;
  const summary = multi
    ? insightsText('共 ', 'Total · ') + (bands.length - 1) + insightsText(' 个来源分组', ' sources')
    : insightsText('按月回看全部记录', 'Monthly history');
  let bandCue, memoryLine, memoryHeading;
  const hasMemories = DATA.months.some((m) => m.memory?.text);
  if (!multi) {
    $('#bandTitle').replaceChildren(
      insightsText('一年里的你，', 'Which month'),
      document.createElement('br'),
      insightsText('哪月最健谈？', 'was busiest?'),
    );
    $('.bandNav').hidden = true;
    const hint = document.createElement('small');
    hint.textContent = hasMemories
      ? insightsText('点月份，换一段回忆。', 'Pick a month to revisit it.')
      : insightsText('点选月份，查看当月消息量。', 'Pick a month for details.');
    bandCue = document.createElement('button');
    bandCue.id = 'bandCue';
    bandCue.className = 'storyCue';
    hint.append(bandCue);
    $('.channelPage .story').append(hint);
  }
  bands.forEach(({ name }, i) => selector.add(new Option(name, String(i))));
  let selected = 0;
  function readMonth(index) {
    const band = bands[selected],
      count = band.monthly[index];
    press('.bandBars', index);
    if (bandCue) {
      const entry = DATA.months.find((m) => m.month === index + 1);
      wireStoryCue(bandCue, 'month:' + (index + 1), insightsText('回电台', 'Radio'));
      if (memoryLine) {
        const item = entry?.memory;
        const peak = band.monthly.indexOf(Math.max(...band.monthly)) === index;
        memoryHeading.textContent =
          (peak ? reportMonth(index) + insightsText(' 月最多 · ', ' leads · ') : '') +
          (item
            ? item.date + insightsText(' 留声', ' memory')
            : globalThis.YRLocale?.en
              ? new Date(2000, index, 1).toLocaleString('en', { month: 'short' })
              : index + 1 + ' 月');
        memoryLine.textContent = item
          ? item.text
          : count
            ? insightsText('这个月留下 ', 'This month had ') +
              fmt(count) +
              insightsText(' 条消息。', ' messages.')
            : insightsText('这个月没有记录。', 'No records this month.');
        if (item) bandCue.textContent = insightsText('去日历里看 ↗', 'Calendar ↗');
      }
    }
    $('#bandMonth').textContent =
      reportMonth(index) +
      insightsText(' 月 · ', ' · ') +
      fmt(count) +
      insightsText(' 条', ' msgs') +
      (monthTotals[index] && selected
        ? insightsText(' · 占当月 ', ' · Monthly share ') + percent(count, monthTotals[index])
        : count
          ? insightsText(' · 占全年该组 ', ' · Annual share ') + percent(count, band.total)
          : insightsText(' · 无记录', ' · No data'));
  }
  for (let k = 0; k < 12; k++)
    btn(
      '.bandBars',
      globalThis.YRLocale?.en
        ? new Date(2000, k, 1).toLocaleString('en', { month: 'short' })
        : k + 1 + ' 月',
      () => readMonth(k),
      '<i></i><span>' + (k + 1) + '</span>',
    );
  function tune(index) {
    selected = (index + bands.length) % bands.length;
    selector.selectedIndex = selected;
    const band = bands[selected];
    const peak = Math.max(...band.monthly);
    const m = band.monthly.indexOf(peak);
    const title = multi && selected === 0 ? summary : band.name;
    const line =
      band.days +
      insightsText(' 个活跃日', ' active days') +
      (band.threads ? ' · ' + fmt(band.threads) + insightsText(' 个对话', ' chats') : '');
    const name = document.createElement('strong');
    name.textContent = title;
    name.title = title;
    $('#bandRead').replaceChildren(
      name,
      document.createElement('br'),
      line,
      document.createElement('br'),
      reportMonth(m) +
        insightsText(' 月最多，留下 ', ' leads with ') +
        fmt(peak) +
        insightsText(' 条。', ' msgs.'),
    );
    if (!multi && hasMemories) {
      memoryLine = document.createElement('span');
      memoryLine.id = 'bandEcho';
      memoryLine.setAttribute('aria-live', 'polite');
      memoryHeading = document.createElement('span');
      $('#bandRead').replaceChildren(name, memoryHeading, memoryLine);
    }
    $('#bandNo').textContent = selected ? num(selected) : 'ALL';
    $('#bandTotal').textContent = fmt(band.total) + insightsText(' 条', ' msgs');
    $('#bandPct').textContent = selected
      ? insightsText('占全年 ', 'Annual share ') + percent(band.total, total)
      : insightsText('1 月 — 12 月', 'Jan — Dec');
    $$('.bandBars button').forEach((node, i) => {
      const value = band.monthly[i];
      node.style.setProperty('--level', (value / peak) * 100 + '%');
      node.setAttribute(
        'aria-label',
        reportMonth(i) + insightsText(' 月 ', '/') + value + insightsText(' 条', ' msgs'),
      );
    });
    readMonth(m);
  }
  selector.onchange = () => tune(selector.selectedIndex);
  selector.onkeydown = (e) => e.stopPropagation();
  $('#prevBand').onclick = () => tune(selected - 1);
  $('#nextBand').onclick = () => tune(selected + 1);
  tune(0);
  const n = writing ? total : yearDays.length;
  const unit = writing ? insightsText('条', 'msgs') : insightsText('天', 'days');
  const amounts = writing ? writing.lengths : [0, 0, 0, 0];
  const labels = writing
    ? [
        insightsText('1–10 字', '1–10 chars'),
        insightsText('11–50 字', '11–50 chars'),
        insightsText('51–200 字', '51–200 chars'),
        insightsText('201 字以上', '201+ chars'),
      ]
    : [
        insightsText('1–5 条', '1–5 msgs'),
        insightsText('6–20 条', '6–20 msgs'),
        insightsText('21–50 条', '21–50 msgs'),
        insightsText('51 条以上', '51+ msgs'),
      ];
  const headline = $('#writingHeadline');
  if (writing) {
    $('#writingStory').replaceChildren(
      insightsText('你一共写了 ', 'You wrote ') +
        fmt(writing.characters) +
        insightsText(' 个字符。', ' characters.'),
      document.createElement('br'),
      insightsText('平均每条 ', 'Average length · ') +
        Number((writing.characters / total).toFixed(1)) +
        insightsText(' 个字符，', ' characters'),
      document.createElement('br'),
      insightsText('其中 ', 'And ') +
        fmt(writing.questions) +
        insightsText(' 条带着问号。', ' included a question mark.'),
    );
    $('#writingNote').textContent = insightsText(
      '按字符计数，包含标点，略去空白。',
      'Includes punctuation and excludes spaces.',
    );
  } else {
    for (const [, count] of yearDays)
      amounts[count <= 5 ? 0 : count <= 20 ? 1 : count <= 50 ? 2 : 3]++;
    $('.lengthPage').dataset.name = insightsText('消息密度', 'Daily volume');
    $('#writingLabel').textContent = insightsText('08　/　消息密度', '08　/　Daily volume');
    headline.replaceChildren(
      insightsText('有记录的日子，', 'How much'),
      document.createElement('br'),
      insightsText('都聊了几句？', 'did you chat?'),
    );
    const ordered = yearDays.map((row) => row[1]).sort((a, b) => a - b);
    const median = (ordered[Math.floor((n - 1) / 2)] + ordered[Math.floor(n / 2)]) / 2;
    $('#writingStory').replaceChildren(
      insightsText('每个活跃日平均写下 ', 'Average per active day · ') +
        Number((total / n).toFixed(1)) +
        insightsText(' 条。', ' msgs.'),
      document.createElement('br'),
      insightsText('把这些日子按条数排好，', 'Sorted by message count,'),
      document.createElement('br'),
      insightsText('正中间的数是 ', 'the median is ') + fmt(median) + insightsText('。', '.'),
    );
    $('#writingNote').textContent = insightsText(
      '按每天的消息数分组，空白日不计。',
      'Grouped by daily messages, excluding inactive days.',
    );
  }
  $('#lengthName').textContent = writing
    ? insightsText('一条消息有多长', 'Message length')
    : insightsText('一天里的消息量', 'Daily volume');
  $('#lengthYear').textContent = year;
  const max = Math.max(...amounts);
  const pick = (i) => {
    press('#lengthRows', i);
    $('#lengthRead').textContent =
      labels[i] +
      insightsText(' · 占', ' · ') +
      (writing ? insightsText('全部消息', 'all messages') : insightsText('活跃日', 'Active days')) +
      ' ' +
      percent(amounts[i], n);
  };
  amounts.forEach((v, i) => {
    const choice = btn(
      '#lengthRows',
      labels[i] + insightsText('，', ', ') + v + unit,
      () => pick(i),
      '<span>' + labels[i] + '</span><i></i><b>' + fmt(v) + ' ' + unit + '</b>',
    );
    choice.style.setProperty('--portion', (v / max) * 100 + '%');
  });
  pick(amounts.indexOf(max));
})();
