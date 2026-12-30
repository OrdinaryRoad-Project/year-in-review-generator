function scopeText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
if (DATA.activity) {
  const root = document.querySelector('.scope-demo');
  const btn = root.querySelector('.scope-switch'),
    title = root.querySelector('title');
  const path = root.querySelector('.scope-trace'),
    dots = root.querySelector('.scope-points');
  root.querySelector('text').textContent = scopeText('月度波形', 'Monthly');
  root.querySelectorAll('.scope-live').forEach((node) => node.remove());
  const avg = DATA.months.map((m) => m.total / m.days);
  const highs = DATA.months.map((m) =>
    Math.max(
      ...DATA.yearDays.filter(([d]) => Number(d.slice(5, 7)) === m.month).map((row) => row[1]),
    ),
  );
  const max = Math.max(...highs);
  const points = DATA.months.map(({ month }) => {
    const svg = (tag) => document.createElementNS('http://www.w3.org/2000/svg', tag);
    const dot = svg('circle'),
      label = svg('text');
    const x = 75 + (month - 1) * 43.5;
    dot.setAttribute('cx', x);
    dot.setAttribute('r', 7);
    label.setAttribute('x', x);
    label.setAttribute('y', 318);
    label.setAttribute('fill', '#fff3d7');
    label.setAttribute('stroke', 'none');
    label.setAttribute('font-size', 21);
    label.setAttribute('text-anchor', 'middle');
    label.textContent = month;
    dots.append(dot, label);
    return { x, dot, month };
  });
  let progress = 0,
    animation;
  function trace(t) {
    progress = t;
    let last = -1;
    path.setAttribute(
      'd',
      points
        .map(({ dot, x, month }, i) => {
          const y = 282 - ((avg[i] * (1 - t) + highs[i] * t) / max) * 113;
          dot.setAttribute('cy', y);
          dot.setAttribute('fill', t > 0.5 && highs[i] === max ? '#ff6746' : '#a7e6c2');
          const symbol = last + 1 === month ? 'L' : 'M';
          last = month;
          return symbol + x + ' ' + y;
        })
        .join(' '),
    );
  }
  function toggle(full) {
    root.classList.toggle('scope-full', full);
    btn.setAttribute('aria-pressed', String(full));
    btn.querySelector('span').textContent = full
      ? scopeText('回到活跃日均值', 'Active-day mean')
      : scopeText('看单日最高值', 'Show daily peaks');
    root.querySelector('.scope-count').textContent = full
      ? scopeText('单日峰值', 'Daily peak')
      : scopeText('活跃日均', 'Daily mean');
    title.textContent =
      (full
        ? scopeText('每月最高单日条数', 'Peak daily messages by month')
        : scopeText('每月活跃日平均条数', 'Average per active day by month')) +
      scopeText('。', '.') +
      points
        .map(
          ({ month }, i) =>
            month +
            scopeText(' 月 ', '/') +
            Number((full ? highs[i] : avg[i]).toFixed(1)) +
            scopeText(' 条', ' msgs'),
        )
        .join(scopeText('，', ', '));
    cancelAnimationFrame(animation);
    const start = performance.now(),
      from = progress;
    if ((!full && !from) || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return trace(+full);
    function draw(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 400));
      trace(from + (Number(full) - from) * t * t * (3 - 2 * t));
      if (t < 1) animation = requestAnimationFrame(draw);
    }
    animation = requestAnimationFrame(draw);
  }
  toggle(false);
  btn.addEventListener('click', () => toggle(!root.classList.contains('scope-full')));
} else {
  (() => {
    const root = document.getElementById('scope-demo-26');
    const button = root.querySelector('.scope-switch'),
      path = root.querySelector('.scope-trace'),
      dots = root.querySelector('.scope-points');
    const data = Array.from({ length: 181 }, (_, i) =>
      i === 115
        ? 136
        : 242 +
          13 * Math.sin(i * 0.092) +
          9 * Math.cos(i * 0.216) +
          4 * Math.sin(i * 0.59) +
          2.4 * Math.cos(i * 1.63) -
          43 * Math.exp(-((i - 115) ** 2) / 1.32),
    );
    const x = (i) => 61 + i * 2.8,
      samples = data.filter((v, i) => i % 10 === 0);
    const coarse = data.map((v, i) => {
      const k = Math.floor(i / 10);
      return samples[k] + (((samples[k + 1] ?? samples[k]) - samples[k]) * (i % 10)) / 10;
    });
    samples.forEach((v, i) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      p.setAttribute('cx', x(i * 10));
      p.setAttribute('cy', v);
      p.setAttribute('r', '5');
      dots.appendChild(p);
    });
    let full = false,
      mix = 0,
      frame = 0;
    function draw(t) {
      mix = t;
      // Retract each marker into its sample, keeping the trace registered.
      dots.setAttribute('stroke-width', 3.6 * (1 - t));
      for (const point of dots.children) point.setAttribute('r', 5 * (1 - t));
      path.setAttribute(
        'd',
        data
          .map(
            (v, i) =>
              (i ? 'L' : 'M') +
              x(i).toFixed(1) +
              ' ' +
              (coarse[i] + (v - coarse[i]) * t).toFixed(1),
          )
          .join(''),
      );
    }
    draw(0);
    button.addEventListener('click', () => {
      full = !full;
      root.classList.toggle('scope-full', full);
      button.querySelector('span').textContent = full
        ? scopeText('回到抽样视图', 'Show sample')
        : scopeText('展开全部采样点', 'Show all points');
      root.querySelector('.scope-count').textContent = full ? '181 / 181' : '19 / 181';
      root.querySelector('title').textContent = full
        ? scopeText(
            '示意数据，展开全部 181 个点后，曲线右侧出现一根窄尖峰。',
            'The full 181-point curve reveals a narrow spike on the right.',
          )
        : scopeText(
            '示意数据，每隔十个点抽取一个点，曲线平缓。',
            'Sampling every tenth point gives a smooth curve.',
          );
      cancelAnimationFrame(frame);
      const from = mix,
        to = Number(full),
        start = performance.now();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        draw(to);
        return;
      }
      function step(now) {
        const t = Math.max(0, Math.min(1, (now - start) / 370));
        draw(from + (to - from) * (t * t * (3 - 2 * t)));
        if (t < 1) frame = requestAnimationFrame(step);
      }
      frame = requestAnimationFrame(step);
    });
  })();
}
