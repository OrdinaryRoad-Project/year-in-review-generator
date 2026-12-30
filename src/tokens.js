function tokensText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
(() => {
  const rows = DATA.usage?.slice() || [];
  const counted = rows.length;
  const labels = [
    ['total', tokensText('总量', 'Total')],
    ['input', tokensText('输入', 'Input')],
    ['output', tokensText('输出', 'Output')],
    ['cacheRead', tokensText('其中缓存读取', 'Cache reads')],
    ['cacheWrite', tokensText('其中缓存写入', 'Cache writes')],
    ['reasoning', tokensText('其中推理', 'Reasoning')],
  ];
  const text = (n) => (n == null ? tokensText('未提供', 'Unavailable') : fmt(n));
  const select = $('#usageSource');
  const monthly = Array(12).fill(0);
  if (counted > 1) {
    const all = { name: tokensText('已记录合计', 'Recorded total'), monthly };
    for (const [key] of labels)
      all[key] = rows.some((u) => u[key] == null) ? null : rows.reduce((s, u) => s + u[key], 0);
    rows.forEach((u) =>
      u.monthly.forEach((n, i) => {
        monthly[i] += n;
      }),
    );
    rows.unshift(all);
  } else if (!counted) {
    DATA.months.forEach((m) => {
      monthly[m.month - 1] = m.total;
    });
    rows.push({ name: tokensText('消息', 'Messages'), total: DATA.total, monthly });
    $('#usageUnit').textContent = 'MESSAGES';
    $('#tokenTitle').textContent = tokensText('这份导出里，', 'This export has');
    $('#usageTotal').textContent = tokensText('未记录用量。', 'no usage data.');
    $('#usageRead').replaceChildren(
      tokensText('没有可核实的 Token 数据。', 'No verifiable token usage.'),
      document.createElement('br'),
      tokensText('这里先按月显示消息条数。', 'Showing monthly messages instead.'),
    );
    $('#inLabel').textContent = tokensText('活跃日', 'Active days');
    $('#outLabel').textContent = tokensText('消息', 'Messages');
    $('#usageInput').textContent = text(DATA.yearDays.length);
    $('#usageOutput').textContent = text(DATA.total);
    $('#usageMore').textContent = tokensText('怎样补充用量 ↗', 'Add usage data ↗');
  }
  rows.forEach((row, i) => select.add(new Option(row.name, String(i))));
  select.hidden = counted < 2;
  let active = rows[0];
  function pickMonth(i) {
    press('#usageBars', i);
    const n = active.monthly[i];
    $('#usageMonth').textContent =
      reportMonth(i) +
      tokensText(' 月　/　', ' / ') +
      (n
        ? text(n) +
          (counted
            ? tokensText(' Token', n === 1 ? ' token' : ' tokens')
            : tokensText(' 条消息', ' messages'))
        : tokensText('无记录', 'No records'));
  }
  for (let k = 0; k < 12; k++) {
    btn(
      '#usageBars',
      globalThis.YRLocale?.en
        ? new Date(2000, k, 1).toLocaleString('en', { month: 'short' })
        : k + 1 + ' 月',
      () => pickMonth(k),
      '<i></i><span>' + (k + 1) + '</span>',
    );
  }
  function paintUsage() {
    active = rows[select.selectedIndex] || rows[0];
    const max = Math.max(...active.monthly);
    if (counted) {
      const short = globalThis.YRLocale?.en
        ? Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 2 }).format(
            active.total,
          )
        : active.total >= 1e8
          ? +(active.total / 1e8).toFixed(2) + ' 亿'
          : active.total >= 1e4
            ? +(active.total / 1e4).toFixed(2) + ' 万'
            : text(active.total);
      $('#usageTotal').textContent =
        short + tokensText(' Token', active.total === 1 ? ' token' : ' tokens');
      $('#usageTotal').title = text(active.total);
      $('#usageRead').replaceChildren(
        tokensText('已记录 ', 'Recorded · ') +
          text(active.total) +
          tokensText(' Token。', active.total === 1 ? ' token.' : ' tokens.'),
        document.createElement('br'),
        select.selectedIndex === 0 && counted > 1
          ? tokensText('合计来自 ', 'Across ') +
              counted +
              tokensText(' 个有用量的来源。', ' sources with usage data.')
          : active.name,
      );
      $('#usageInput').textContent = text(active.input);
      $('#usageOutput').textContent = text(active.output);
    }
    $$('#usageBars button').forEach((b, i) => {
      b.style.setProperty('--height', (100 * active.monthly[i]) / max + '%');
      b.setAttribute(
        'aria-label',
        reportMonth(i) +
          tokensText(' 月 ', '/') +
          (active.monthly[i]
            ? text(active.monthly[i]) +
              (counted
                ? tokensText(' Token', active.monthly[i] === 1 ? ' token' : ' tokens')
                : tokensText(' 条消息', ' messages'))
            : tokensText('无记录', 'No records')),
      );
    });
    pickMonth(active.monthly.indexOf(max));
  }
  select.onchange = paintUsage;
  select.onkeydown = (e) => e.stopPropagation();
  paintUsage();
  const detail = document.createElement('section');
  detail.hidden = true;
  detail.id = 'usageDetailView';
  detail.setAttribute('aria-label', tokensText('Token 用量明细', 'Token details'));
  detail.innerHTML = tokensText(
    '<div class="insetHead">Token 用量明细<button class="returnScene">返回</button></div><div></div>',
    '<div class="insetHead">Token details<button class="returnScene">Back</button></div><div></div>',
  );
  const content = detail.lastElementChild;
  $('#insets').append(detail);
  const para = (value) => {
    const el = document.createElement('p');
    el.textContent = value;
    content.append(el);
  };
  const more = $('#usageMore');
  more.setAttribute('aria-controls', detail.id);
  more.setAttribute('aria-expanded', 'false');
  more.onclick = () => {
    if (!detail.hidden) return closeInset();
    content.replaceChildren();
    if (!counted) {
      para(
        tokensText(
          '请在本机选择包含用量事件的导出文件，或导入包含 usage 字段的统计 JSON。仅有文字时无法还原模型实际使用的 Token。',
          'Choose a local export with usage events or a stats JSON with a usage field. Text alone cannot establish actual token usage.',
        ),
      );
    } else {
      for (const u of rows) {
        const heading = document.createElement('h3');
        heading.textContent = u.name;
        content.append(heading);
        const list = document.createElement('dl');
        for (const [key, label] of labels) {
          const dt = document.createElement('dt'),
            dd = document.createElement('dd');
          dt.textContent = label;
          dd.textContent = text(u[key]);
          list.append(dt, dd);
        }
        content.append(list);
      }
      const known = new Set(rows.slice(counted > 1 ? 1 : 0).map((r) => r.name.toLowerCase()));
      const missing = (DATA.agents || []).filter((a) => !known.has(a.name.toLowerCase()));
      if (missing.length)
        para(
          tokensText(
            '以下来源没有可用的用量记录，未计入总数。',
            'Sources excluded for missing usage data · ',
          ) + missing.map((a) => a.name).join(tokensText('、', ', ')),
        );
      para(
        tokensText(
          '用量只覆盖有记录的调用。若任一来源缺失分项，合计中的该项显示「未提供」。缓存读取和写入已计入输入，推理已计入输出。请勿重复相加。',
          'Only recorded calls count. A missing breakdown in any source makes that total unavailable. Cache reads and writes are included in input, and reasoning in output. Count each once.',
        ),
      );
      para(
        tokensText(
          'Codex 同时提供单次和累计用量时，只在累计值变化时计入单次用量。重复的历史快照会合并，计数巧合可能使结果偏低。仅有累计值时按会话取差，缺少起始基线可能偏高。不同工具的口径可能有差异。',
          'When Codex reports both per-call and cumulative usage, calls count only when totals change. Deduplicating snapshots may undercount coincident values. Cumulative-only records use differences per session and can overcount without an initial baseline. Tools may count differently.',
        ),
      );
    }
    para(
      tokensText(
        '图中的空白月份表示没有对应记录。用量不等同于计费金额。',
        'Blank months have no records. Usage does not indicate cost.',
      ),
    );
    openInset(detail.id, more);
  };
})();
