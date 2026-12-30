// Shared with the offline report. Compare raw totals before rounding.
export function classifyWorkStyle({ hr, total, threads, agents, yearDays }) {
  const counts = (yearDays ?? []).map(([, count]) => count).sort((a, b) => b - a);
  const sum = (values) => values.reduce((a, b) => a + b, 0);
  const complete = total > 0 && hr?.length === 24 && sum(hr) === total && sum(counts) === total;
  const day = complete ? sum(hr.slice(6, 18)) : 0;
  const tied = complete && day === total / 2;
  if (counts.length < 4 || !complete || !(threads > 0) || !agents?.length || tied)
    return { code: '', tied };
  const top = sum(counts.slice(0, Math.floor(counts.length / 4)));
  const code =
    (day > total / 2 ? 'D' : 'N') +
    (top > total / 2 ? 'P' : 'R') +
    (total >= 6 * threads ? 'L' : 'S') +
    (agents.length > 1 ? 'M' : 'F');
  return { code, tied };
}

export function createReportEngine(validators, errorsText) {
  const pad = (x) => String(x).padStart(2, '0');
  const fmt = (x) => x.toLocaleString('en-US');
  const short = (d) => d.slice(5).replace('-', '.');
  const ensure = (pass, msg) => {
    if (!pass) throw new Error(msg);
  };

  function derive(report, stats, lang = 'zh-CN') {
    const en = lang === 'en';
    const day = en
      ? (date) =>
          new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            timeZone: 'UTC',
          })
      : (d) => Number(d.slice(5, 7)) + ' 月 ' + Number(d.slice(8)) + ' 日';

    for (const [idx, data] of [report, stats].entries()) {
      const valid = validators[idx];
      if (!valid(data)) throw new Error(errorsText(valid.errors));
    }
    if (report.roles) {
      ensure(
        new Set(report.roles.map((role) => role.name)).size === report.roles.length,
        en ? 'Duplicate role names in roles.' : 'roles 中的协作角色名称不能重复',
      );
    }
    if (report.letter.citation) {
      const count = report.letter.paragraphs.length;
      ensure(
        report.letter.citation.after <= count,
        en
          ? 'letter.citation.after cannot exceed the paragraph count of ' + count + '.'
          : '回信正文只有 ' +
              count +
              ' 段，引用位置 letter.citation.after 不能超过 ' +
              count +
              '。',
      );
    }
    const entries = Object.entries(stats.daily).sort(([a], [b]) => a.localeCompare(b));
    const months = new Map();
    let total = 0,
      best = [],
      run = [],
      peak = entries[0],
      lastDay = -Infinity;
    for (const [key, count] of entries) {
      const stamp = Date.parse(key + 'T00:00:00Z');
      ensure(
        Number.isFinite(stamp) &&
          new Date(stamp).toISOString().startsWith(key) &&
          Number(key.slice(0, 4)) === report.year,
        en ? 'Invalid date or year mismatch.' : '无效日期或与报告年份不符',
      );
      const m = Number(key.slice(5, 7));
      if (!months.has(m))
        months.set(m, { month: m, days: 0, total: 0, memory: report.memories[m] });
      const item = months.get(m);
      item.days++;
      item.total += count;
      if (stamp - lastDay !== 86400000) run = [];
      run.push([key, count]);
      lastDay = stamp;
      if (run.length > best.length) best = run.slice();
      if (count > peak[1]) peak = [key, count];
      total += count;
    }
    ensure(
      total === stats.hours.reduce((a, b) => a + b, 0),
      en ? 'Daily and hourly message totals differ.' : '每日与每小时的消息总数不一致',
    );
    if (stats.agents) {
      const names = new Set();
      const sums = Array(12).fill(0);
      const remainingDays = new Map(entries);
      const remainingHours = stats.hours.slice();
      let threadCount = 0,
        known = true,
        dayCount = 0;
      for (const agent of stats.agents) {
        const key = agent.name.trim().toLowerCase();
        ensure(
          key && !names.has(key),
          en ? 'Missing or duplicate tool name.' : '工具名称重复或为空',
        );
        names.add(key);
        ensure(
          agent.monthly.reduce((a, b) => a + b, 0) === agent.total,
          en
            ? 'Monthly and annual message totals differ for a tool.'
            : '工具月度与全年消息数不一致',
        );
        ensure(
          agent.days >= agent.monthly.filter(Boolean).length &&
            agent.days <=
              agent.monthly.reduce(
                (sum, count, i) => sum + Math.min(count, months.get(i + 1)?.days ?? 0),
                0,
              ),
          en
            ? 'Active days do not match monthly activity for a tool.'
            : '工具的活跃日与月度数据不一致',
        );
        ensure(
          (agent.threads ?? 0) <= agent.total,
          en ? 'Tool chat count is out of range.' : '工具会话计数超出范围',
        );
        if (agent.daily) {
          const monthly = Array(12).fill(0);
          ensure(
            Object.keys(agent.daily).length === agent.days,
            en ? 'Daily records do not match active days for a tool.' : '工具日期与活跃日不一致',
          );
          for (const [date, n] of Object.entries(agent.daily)) {
            const left = remainingDays.get(date) - n;
            ensure(
              left >= 0,
              en ? 'Daily tool counts exceed the recorded total.' : '工具逐日计数超出每日记录',
            );
            remainingDays.set(date, left);
            monthly[Number(date.slice(5, 7)) - 1] += n;
          }
          ensure(
            monthly.every((n, i) => n === agent.monthly[i]),
            en ? 'Daily and monthly counts differ for a tool.' : '工具逐日与月度数据不一致',
          );
        }
        if (agent.hours) {
          ensure(
            agent.hours.reduce((a, b) => a + b, 0) === agent.total &&
              agent.hours.every((n, i) => (remainingHours[i] -= n) >= 0),
            en ? 'Hourly counts differ for a tool.' : '工具每小时计数不一致',
          );
        }
        agent.monthly.forEach((count, i) => {
          sums[i] += count;
        });
        dayCount += agent.days;
        if (agent.threads === null) known = false;
        else threadCount += agent.threads;
      }
      ensure(
        dayCount >= entries.length && sums.every((v, i) => v === (months.get(i + 1)?.total ?? 0)),
        en ? 'Combined tool counts do not match daily records.' : '各工具合计与每日记录不一致',
      );
      ensure(
        stats.threads === (known ? threadCount : null),
        en ? 'Tool chat counts do not match the total.' : '工具会话数与总数不一致',
      );
    }
    if (stats.usage) {
      const labels = new Set();
      let all = 0;
      for (const u of stats.usage) {
        const name = u.name.trim().toLowerCase();
        ensure(
          name && !labels.has(name),
          en ? 'Missing or duplicate source for token usage.' : 'Token 来源重复或为空',
        );
        labels.add(name);
        all += u.total;
        ensure(
          Number.isSafeInteger(all) && u.monthly.reduce((a, b) => a + b, 0) === u.total,
          en ? 'Monthly token usage does not match the total.' : 'Token 月度与总量不一致',
        );
        ensure(
          (u.input ?? 0) + (u.output ?? 0) <= u.total &&
            (u.cacheRead ?? 0) + (u.cacheWrite ?? 0) <= (u.input ?? u.total) &&
            (u.reasoning ?? 0) <= (u.output ?? u.total),
          en ? 'Token breakdown does not match the total.' : 'Token 分项与总量不一致',
        );
      }
    }
    if (stats.models) {
      const labels = new Set();
      const tools = new Set((stats.agents ?? []).map((a) => a.name.trim().toLowerCase()));
      const budgets = new Map(
        (stats.usage ?? []).map((u) => [u.name.trim().toLowerCase(), u.total]),
      );
      let calls = 0;
      for (const model of stats.models) {
        const tool = model.name.trim().toLowerCase();
        const key = tool + ':' + model.family;
        ensure(
          tools.has(tool) || budgets.has(tool),
          en ? 'Missing tool record for a model.' : '模型缺少对应的工具记录',
        );
        ensure(!labels.has(key), en ? 'Duplicate model family for this tool.' : '工具模型系列重复');
        labels.add(key);
        calls += model.calls;
        ensure(
          Number.isSafeInteger(calls),
          en ? 'Model call count is out of range.' : '模型响应次数超出范围',
        );
        if (model.total !== undefined) {
          const remaining = budgets.get(tool) - model.total;
          ensure(
            remaining >= 0,
            en ? 'Model tokens exceed the recorded tool usage.' : '模型 Token 计数超出工具记录',
          );
          budgets.set(tool, remaining);
        }
      }
    }
    if (stats.writing) {
      const { characters, lengths, questions } = stats.writing;
      const bound = (sizes) => lengths.reduce((sum, n, i) => sum + n * sizes[i], 0);
      ensure(
        lengths.reduce((a, b) => a + b, 0) === total &&
          questions <= total &&
          characters >= bound([1, 11, 51, 201]) &&
          (lengths[3] > 0 || characters <= bound([10, 50, 200, 0])),
        en
          ? 'Inconsistent message lengths, character counts or question counts.'
          : '消息长度、字符数或问号计数不一致',
      );
    }
    ensure(
      stats.songOnly <= stats.songHits && stats.songHits <= total && (stats.threads ?? 0) <= total,
      en ? 'Inconsistent message or chat counts.' : '消息或会话计数不一致',
    );
    const terms = {};
    for (const t of report.albums.flatMap((a) => a.terms)) {
      ensure(
        Object.hasOwn(stats.terms, t) && stats.terms[t] <= total,
        en ? 'Missing or out-of-range playlist keyword count.' : '歌单关键词计数缺失或超出范围',
      );
      terms[t] = stats.terms[t];
    }
    const from = entries[0][0],
      to = entries.at(-1)[0],
      maxHour = Math.max(...stats.hours);
    const hour = stats.hours.indexOf(maxHour);
    const periods = en
      ? ['Overnight', 'Early morning', 'Morning', 'Noon', 'Afternoon', 'Evening']
      : ['凌晨', '早上', '上午', '中午', '下午', '晚上'];
    const timeOfDay = periods[[6, 9, 12, 14, 18, 24].findIndex((end) => hour < end)];
    const offset = Math.abs(report.offsetMinutes);
    const zone =
      'UTC' +
      (report.offsetMinutes < 0 ? '-' : '+') +
      pad(Math.floor(offset / 60)) +
      ':' +
      pad(offset % 60);
    const coverage = en
      ? stats.threads
        ? 'Across ' + fmt(stats.threads) + (stats.threads === 1 ? ' chat,' : ' chats,')
        : 'In this report,'
      : stats.threads
        ? '你在 ' + fmt(stats.threads) + ' 个对话里，'
        : '你在这里，';
    const { code } = classifyWorkStyle({
      hr: stats.hours,
      total,
      threads: stats.threads,
      agents: stats.agents,
      yearDays: entries,
    });
    return {
      fields: {
        ...report,
        lang: en ? 'en' : 'zh-CN',
        signalNote:
          report.signal.mode === 'activity'
            ? en
              ? 'The curve compares active-day means with daily peaks for months with records.'
              : '曲线显示有记录月份的活跃日均值和单日最高值。'
            : en
              ? 'The sampling demo uses simulated data.'
              : '采样互动展示的是示意数据。',
        signalName: en
          ? report.signal.mode === 'activity'
            ? 'Behind the average'
            : 'Between samples'
          : report.signal.mode === 'activity'
            ? '平均值背后'
            : '采样之间',
        first: day(from),
        last: day(to),
        zone,
        coverage,
        total: fmt(total),
        range: short(from) + ' — ' + short(to),
        days: entries.length,
        streak: best.length,
        period:
          best.length === 1
            ? day(best[0][0])
            : en
              ? day(best[0][0]) + ' to ' + day(best.at(-1)[0])
              : '从 ' + day(best[0][0]) + ' 到 ' + day(best.at(-1)[0]),
        peakDate: day(peak[0]),
        peak: fmt(peak[1]),
        timeOfDay,
        hour,
        HH: pad(hour),
        maxHour: fmt(maxHour),
        hits: fmt(stats.songHits),
        only: fmt(stats.songOnly),
      },
      data: {
        year: report.year,
        offsetMinutes: report.offsetMinutes,
        ...(report.mbti ? { mbti: report.mbti } : {}),
        ...(report.roles ? { roles: report.roles } : {}),
        ...(code ? { workStyle: code } : {}),
        yearDays: entries,
        total,
        threads: stats.threads,
        agents: stats.agents
          ?.map((agent) =>
            agent.daily
              ? {
                  ...agent,
                  daily: Object.entries(agent.daily).sort(([a], [b]) => a.localeCompare(b)),
                }
              : agent,
          )
          .sort((a, b) => b.total - a.total),
        writing: stats.writing,
        usage: stats.usage,
        models: stats.models,
        activity: report.signal.mode === 'activity',
        months: [...months.values()],
        daily: best,
        hr: stats.hours,
        hour,
        peak: peak[1],
        terms,
        counters: [entries.length, best.length],
        albums: report.albums,
        song: report.song.word,
        songHits: stats.songHits,
        songOnly: stats.songOnly,
        award: report.award.name,
        prompt: report.signal.prompt,
        answer: report.signal.answer,
      },
    };
  }

  const escape = (value) =>
    String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
      .replaceAll('@', '&#64;');

  function render(template, fields) {
    return template.replace(/\{\{([@\w.]+)\}\}/g, (_, key) => {
      if (key === '@digits')
        return [...String(fields.year)].map((x) => '<span>' + x + '</span>').join('');
      if (key === '@letter') {
        const { paragraphs, citation } = fields.letter;
        const lines = paragraphs.map((x) => '<p>' + escape(x) + '</p>');
        if (citation)
          lines.splice(citation.after, 0, '<blockquote>' + escape(citation.text) + '</blockquote>');
        return lines.join('');
      }
      const value = key.split('.').reduce((obj, k) => obj?.[k], fields);
      ensure(
        ['string', 'number'].includes(typeof value),
        (fields.lang === 'en' ? 'Missing template field ' : '模板缺少字段 ') + key,
      );
      return escape(value);
    });
  }

  return { derive, render };
}
export function compose(engine, template, fields, data, mediaFor) {
  const inline = (obj) => JSON.stringify(obj).replaceAll('<', '\\u003c').replaceAll('@', '\\u0040');
  const merge = (s, map) => s.replace(/@@([A-Z]+)@@/g, (tag, k) => map[k] ?? tag);
  let html = merge(engine.render(template.html, fields), { ...template.parts, DATA: inline(data) });
  if (fields.lang === 'en')
    html = html
      .replace('<html lang="zh-CN"', '<html lang="en" data-language="en"')
      .replace(/<title>[^<]*<\/title>/, '<title>' + fields.year + ' · Year in Review</title>');
  const media = mediaFor(html);
  html = merge(html, media).replace(
    '</head>',
    () => '<!-- ' + template.license.replaceAll('--', '—') + ' -->\n</head>',
  );
  if (/@@[A-Z]+@@/.test(html))
    throw new Error(
      fields.lang === 'en' ? 'Unresolved template placeholder.' : '模板有未替换的标记',
    );
  return html;
}
