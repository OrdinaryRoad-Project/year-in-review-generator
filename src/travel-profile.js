function travelProfileText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
// A local snapshot of this report's activity. Do not infer intent from wording or gaps.
// Only DATA.yearDays covers the whole period. DATA.daily covers a single run.
function travelProfile(data) {
  const days = data.yearDays ?? [];
  const n = days.length;
  const total = data.total ?? 0;
  const hours = data.hr?.length === 24 ? data.hr : null;
  const threads = data.threads;
  const sources = data.agents?.length ?? 0;
  const fmt = (n) => n.toLocaleString('en-US');
  const date = (key) =>
    Number(key.slice(5, 7)) +
    travelProfileText(' 月 ', '/') +
    Number(key.slice(8)) +
    travelProfileText(' 日', '');
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const axes = [];
  const fact = (label, value, detail) => axes.push({ label, value, detail });
  const amount = (count, unit) => {
    const text =
      count.toLocaleString(globalThis.YRLocale?.lang || 'zh-CN', {
        notation: 'compact',
        maximumFractionDigits: 1,
        useGrouping: false,
      }) + unit;
    // Very large imports still have their precise counts in the explanation.
    return text.length <= 6 ? text : travelProfileText('查看详情', 'Details');
  };

  // Count only messages with a known hour. An undated or untimed message is not a night message.
  const timed = hours ? sum(hours) : 0;
  const day = hours ? sum(hours.slice(6, 18)) : 0;
  const afterDark = timed - day;
  const night = afterDark > day;
  if (timed > 0) {
    fact(
      travelProfileText('消息时段', 'Timing'),
      day === afterDark
        ? travelProfileText('昼夜平分', 'Even')
        : night
          ? travelProfileText('夜间更多', 'Night')
          : travelProfileText('白天更多', 'Day'),
      travelProfileText('6 点到 18 点前 ', '06:00–18:00 · ') +
        fmt(day) +
        travelProfileText(' 条，其余时段 ', ' msgs, other hours · ') +
        fmt(afterDark) +
        travelProfileText(' 条。', ' msgs.'),
    );
  } else {
    fact(
      travelProfileText('消息时段', 'Timing'),
      travelProfileText('时段未知', 'Unknown'),
      travelProfileText('没有可用的消息时段记录。', 'No hourly records.'),
    );
  }

  // Rank days using the dated counts alone, including at least one day in small reports.
  const counts = days.map(([, count]) => count).sort((a, b) => b - a);
  const dated = sum(counts);
  if (!dated) {
    fact(
      travelProfileText('高峰占比', 'Peak share'),
      travelProfileText('日期未知', 'Unknown'),
      travelProfileText('没有可用的每日消息数。', 'No daily records.'),
    );
  } else if (n === 1) {
    fact(
      travelProfileText('活跃日期', 'Activity'),
      travelProfileText('1个活跃日', '1 day'),
      date(days[0][0]) +
        travelProfileText(' 这一天记录了 ', ' saw ') +
        fmt(dated) +
        travelProfileText(' 条消息。', ' messages.'),
    );
  } else {
    const busiest = Math.max(1, Math.floor(n / 4));
    const top = sum(counts.slice(0, busiest));
    const percent = Math.round((100 * top) / dated);
    const share = percent === 100 && top < dated ? '>99%' : percent + '%';
    fact(
      travelProfileText('高峰占比', 'Peak share'),
      busiest + travelProfileText('天', 'days') + share,
      n +
        travelProfileText(' 个活跃日中，消息最多的 ', ' active days. The top ') +
        busiest +
        travelProfileText(' 天占 ', ' days had ') +
        fmt(top) +
        ' / ' +
        fmt(dated) +
        travelProfileText(' 条。', ' msgs.'),
    );
  }

  if (threads > 0 && total > 0) {
    fact(
      travelProfileText('会话均值', 'Per chat'),
      amount(total / threads, travelProfileText('条', 'msgs')),
      fmt(total) +
        travelProfileText(' 条消息，分布在 ', ' messages across ') +
        fmt(threads) +
        travelProfileText(' 个会话中。', ' chats.'),
    );
  } else {
    fact(
      travelProfileText('会话均值', 'Per chat'),
      travelProfileText('均值未知', 'Unknown'),
      threads > 0
        ? travelProfileText('缺少消息总数。', 'Message total missing.')
        : travelProfileText('缺少会话数量。', 'Chat count missing.'),
    );
  }
  if (sources) {
    fact(
      travelProfileText('消息来源', 'Sources'),
      amount(sources, travelProfileText('个来源', ' tools')),
      travelProfileText('这份年报记录了 ', 'The report includes ') +
        fmt(sources) +
        travelProfileText(' 个消息来源。', ' sources.'),
    );
  } else {
    fact(
      travelProfileText('消息来源', 'Sources'),
      travelProfileText('来源未知', 'Unknown'),
      travelProfileText('这份年报未按来源分列消息。', 'No breakdown by source.'),
    );
  }

  const relics = [];
  const add = (kind, scene, title, detail) => relics.push({ kind, title, detail, scene });
  if (n) {
    add(
      'ticket',
      1,
      n >= 100
        ? travelProfileText('百日同行', '100 days at sea')
        : travelProfileText('海岸车票', 'Coastal ticket'),
      travelProfileText('首张车票印着 ', 'Your first ticket reads ') +
        date(days[0][0]) +
        travelProfileText('。共有 ', '. You had ') +
        n +
        travelProfileText(' 个活跃日。', ' active days.'),
    );

    // Same calendar quarters as the B-side windmill. Reuse the report's local dates.
    const quarters = new Set(days.map(([key]) => Math.floor((Number(key.slice(5, 7)) - 1) / 3)));
    if (quarters.size === 4) {
      add(
        'prism',
        1,
        travelProfileText('四季都在', 'All seasons'),
        travelProfileText(
          '一年 4 个季度，每一季都留下了消息。',
          'You sent messages in all four quarters.',
        ),
      );
    }

    const run = data.daily ?? [];
    if (run.length > 1) {
      add(
        'beacon',
        2,
        travelProfileText('连日亮灯', 'Beacon streak'),
        travelProfileText('从 ', 'From ') +
          date(run[0][0]) +
          travelProfileText('起，连续 ', ' you had ') +
          run.length +
          travelProfileText(' 天都有记录。', ' active days in a row.'),
      );
    } else {
      const [key, count] = days.reduce((best, item) => (item[1] > best[1] ? item : best));
      add(
        'beacon',
        2,
        travelProfileText('一日灯塔', 'Day beacon'),
        date(key) +
          travelProfileText(' 的灯塔收到了 ', ' brought ') +
          fmt(count) +
          travelProfileText(' 条消息。', ' messages.'),
      );
    }

    if (hours) {
      const late = sum(hours.slice(22)) + sum(hours.slice(0, 6));
      if (late)
        add(
          'lamp',
          3,
          travelProfileText('夜航灯', 'Night lamp'),
          travelProfileText('22 点到次日 6 点前，留下了 ', 'Between 22:00 and 06:00 you sent ') +
            fmt(late) +
            travelProfileText(' 条消息。', ' messages.'),
        );
    }
    if (sources > 1)
      add(
        'radio',
        6,
        travelProfileText('换台听海', 'Radio'),
        travelProfileText('转一转旋钮，能听到 ', 'Turn the dial to hear ') +
          sources +
          travelProfileText(' 个来源的消息。', ' sources.'),
      );
    if (data.writing?.characters) {
      add(
        'press',
        8,
        travelProfileText('海边打字机', 'Typewriter'),
        travelProfileText('除去空白，你写下了 ', 'Excluding spaces, you wrote ') +
          fmt(data.writing.characters) +
          travelProfileText(' 个字符。', ' characters.'),
      );
    } else if (total) {
      add(
        'press',
        8,
        travelProfileText('海边打字机', 'Typewriter'),
        travelProfileText('这台打字机留下了 ', 'You typed ') +
          fmt(total) +
          travelProfileText(' 条文字消息。', ' text messages.'),
      );
    }
    const tokens = sum((data.usage ?? []).map((row) => row.total));
    if (tokens > 0)
      add(
        'meter',
        9,
        travelProfileText('潮汐表', 'Tide gauge'),
        travelProfileText('有用量记录的来源共计 ', 'Recorded usage · ') +
          fmt(tokens) +
          travelProfileText(' Token。', tokens === 1 ? ' token.' : ' tokens.'),
      );
    add(
      'envelope',
      12,
      travelProfileText('年末邮戳', 'Postmark'),
      travelProfileText('最后一条记录停在 ', 'Your last record was on ') +
        date(days[n - 1][0]) +
        travelProfileText('。一封回信等你收藏。', '. A letter awaits.'),
    );
  }
  return { axes, relics, night };
}
