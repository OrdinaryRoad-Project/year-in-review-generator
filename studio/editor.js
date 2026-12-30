(() => {
  const locale = window.YRLocale;
  const t = (zh, en) => locale.t(zh, en);
  const example = () => (locale.en ? [pack.exampleEn, pack.statsEn] : [pack.example, pack.stats]);
  const el = (id) => document.getElementById(id);
  function route() {
    if (location.hash === '#personal-center') reportArchive.show();
    else if (el('archive').open) reportArchive.close();
  }
  el('openArchive').onclick = () => {
    location.hash = 'personal-center';
  };
  window.addEventListener('hashchange', route);
  const account = document.querySelector('meta[name="yr-account"]')?.content;
  if (['signed', 'login', 'rehearsal'].includes(account) && /^https?:$/.test(location.protocol)) {
    const a = el('archiveAccount');
    a.hidden = false;
    a.href = account === 'signed' ? '/' : '/auth/login?next=personal';
    a.textContent =
      account === 'signed' ? '已登录 · 会客厅' : account === 'login' ? '登录' : '模拟登录';
  }
  if (/^https?:$/.test(location.protocol)) {
    el('localMode').textContent = '在线版 · 本机处理';
    el('siteLinks').hidden = false;
  }
  const pack = JSON.parse(el('pack').textContent);
  const engine = createReportEngine(validators, (errors) => {
    const error = errors[0];
    return (
      '请检查 JSON 格式及长度限制，字段 ' +
      (error.instancePath || error.params.missingProperty || '根对象') +
      ' ' +
      error.message
    );
  });
  const form = document.querySelector('form');
  let currentUrl,
    currentBlob,
    demoPreview = true,
    renderDetails = () => {},
    renderNotice = () => {},
    savedNotice,
    revision = 0,
    isJson = false;
  el('year').value = new Date().getFullYear();
  function showDemo() {
    const [report, stats] = example();
    const year = new Date().getFullYear();
    // Both fictional fixtures use dates available in every year, including non-leap years.
    const redate = (daily) =>
      Object.fromEntries(Object.entries(daily).map(([date, n]) => [year + date.slice(4), n]));
    show(
      { ...report, year },
      {
        ...stats,
        daily: redate(stats.daily),
        agents: stats.agents.map((agent) => ({ ...agent, daily: redate(agent.daily) })),
      },
      { demo: true },
    );
  }
  function notice(text, error = false, warning = '') {
    savedNotice = null;
    renderNotice = () => {
      const message = typeof text === 'function' ? text() : t(text, englishError(text));
      el('status').textContent = [message, t(warning, englishError(warning)), savedNotice?.()]
        .filter(Boolean)
        .join('\n');
    };
    renderNotice();
    el('status').classList.toggle('error', error);
    el('status').classList.toggle('warning', Boolean(warning));
  }
  function dirty() {
    revision++;
    el('exportData').hidden = true;
    el('fileSummary').hidden = true;
    el('saveStats').onclick = el('saveConfig').onclick = null;
    el('download').removeAttribute('href');
    el('download').setAttribute('aria-disabled', 'true');
    if (!demoPreview) {
      renderDetails = () => {
        el('edition').textContent = t('上次生成', 'Last preview');
      };
      renderDetails();
    }
    notice(() =>
      t(
        '输入已更改，生成后即可下载新年报。',
        'Inputs changed. Generate a preview to download the updated report.',
      ),
    );
  }
  function mode(json) {
    if (isJson === json) return;
    isJson = json;
    el('advanced').hidden = !json;
    el('simple').hidden = json;
    el('raw').setAttribute('aria-pressed', String(!json));
    el('custom').setAttribute('aria-pressed', String(json));
    dirty();
    notice(() =>
      json
        ? t('请选择两份对应的 JSON 文件。', 'Select the two matching JSON files.')
        : t('请选择一份消息记录。', 'Select a chat file.'),
    );
  }
  function sample(name, content) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  el('example').onclick = () => {
    const year = Number(el('year').value) || new Date().getFullYear();
    const words = locale.en
      ? [
          'A sketch for the radio art',
          'Where does the music start?',
          'Go',
          'A trip to the coast',
          'A photo of the waves',
          'Time for a run',
          'Talk after the film',
          'A plan to write',
          'Go learn to edit',
          'An idea from a book',
          'Read the code',
          'Go',
        ]
      : [
          '今天画了电台的设计稿',
          '音乐从哪一段开始？',
          '继续',
          '来一场海边旅行',
          '相机录下了潮声',
          '一起跑步吧',
          '电影结束后再聊聊',
          '写作计划',
          '继续学习剪辑',
          '灵感来自一本书',
          '阅读笔记',
          '继续',
        ];
    const days = [
      '01-04',
      '01-05',
      '01-06',
      '03-02',
      '03-02',
      '03-02',
      '05-14',
      '06-16',
      '08-10',
      '10-29',
      '11-30',
      '12-19',
    ];
    const lines = words.map((text, i) =>
      JSON.stringify({
        time: year + '-' + days[i] + 'T' + (10 + i) + ':12:00+08:00',
        text,
        agent: ['Codex', 'Claude Code', 'Gemini CLI', 'OpenCode'][Math.floor(i / 3)],
        usage: {
          input: 1200 + i * 152,
          output: 360 + i * 43,
          cacheRead: 800 + i * 22,
          reasoning: 60 + i * 8,
        },
        conversation: 'demo-' + Math.floor(i / 3),
      }),
    );
    sample('messages-' + year + '.ndjson', lines.join('\n') + '\n');
  };
  el('sampleConfig').onclick = () => sample('report.json', JSON.stringify(example()[0], null, 2));
  el('sampleStats').onclick = () => sample('stats.json', JSON.stringify(example()[1], null, 2));
  el('raw').onclick = () => mode(false);
  el('custom').onclick = () => mode(true);
  form.addEventListener('input', dirty);
  form.addEventListener('change', dirty);
  function file(id, label) {
    const f = el(id).files[0];
    if (!f) throw new Error('请先选择' + label + '文件。');
    return f;
  }
  async function parse(id, label) {
    const f = file(id, label);
    try {
      return JSON.parse((await f.text()).trim());
    } catch {
      throw new Error(label + '文件需要使用 UTF-8 编码和有效的 JSON 格式。');
    }
  }
  async function input() {
    if (isJson) return Promise.all([parse('config', '文案'), parse('stats', '统计')]);
    const year = Number(el('year').value);
    if (!Number.isInteger(year) || year < 2000 || year > 2199)
      throw new Error('请选择 2000 至 2199 年。');
    const source = el('source').value.trim() || t('文字记录', 'My notes');
    const word = el('word').value.trim() || t('继续', 'Go');
    const terms = el('terms')
      .value.split(/[,，、\s]+/u)
      .filter(Boolean);
    if (terms.length !== 12 || new Set(terms).size !== 12 || terms.some((t) => [...t].length > 5))
      throw new Error('请填写 12 个不同的关键词，每个最多 5 个字。');
    const letter = el('letter')
      .value.split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (letter.length > 24 || letter.some((s) => [...s].length > 500))
      throw new Error('信件最多 24 段，每段不超过 500 字。');
    file('messages', '消息记录');
    const files = Array.from(el('messages').files);
    const profiles = el('profiles').checked ? createProfileSuggestions() : null;
    const { stats, warning } = await readExports(files, year, 480, word, terms, profiles?.observe);
    const report = suggestStory(
      { offsetMinutes: 480, lang: locale.lang },
      stats,
      year,
      source,
      word,
      letter,
    );
    profiles?.apply(report, locale.lang);
    return [report, stats, { warning }];
  }
  function preview(blob) {
    currentBlob = blob;
    // A fresh URL navigates the sandbox even when only the language fragment changed.
    const url = URL.createObjectURL(blob);
    el('preview').src = url + '#lang=' + locale.lang;
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = url;
    if (el('download').hasAttribute('href')) el('download').href = url;
  }
  function show(report, stats, { demo = false, warning = '' } = {}) {
    const { fields, data } = engine.derive(report, stats, locale.lang);
    const html = compose(engine, pack.template, fields, data, () => pack.media);
    preview(new Blob([html], { type: 'text/html;charset=utf-8' }));
    demoPreview = demo;
    renderDetails = () => {
      el('edition').textContent = demo
        ? t('虚构示例', 'Fictional demo')
        : fields.year + t(' · 你的年报', ' · Your report');
      if (!demo && stats.agents?.length) {
        el('fileSummary').textContent = stats.agents
          .map(
            (a) =>
              t(a.name, a.name === '未标注' ? 'Unlabeled' : a.name) + ' ' + a.total + t(' 条', ''),
          )
          .join(' · ');
      }
    };
    renderDetails();
    if (demo) {
      if (!revision)
        notice(() =>
          t(
            '先滑动预览虚构示例，或下载样例试做一份。',
            'Swipe through the fictional demo or try the sample file.',
          ),
        );
      return;
    }
    el('download').download = 'year-in-review-' + fields.year + '.html';
    if (el('keepReport').checked) {
      const attempt = revision;
      const saved = (message) => {
        if (revision === attempt) {
          savedNotice = message;
          renderNotice();
        }
      };
      reportArchive.save(html, { year: fields.year }).then(
        ({ duplicate }) =>
          saved(() =>
            duplicate
              ? t('个人中心已有这份年报。', 'Already in My reports.')
              : t('已存入本机个人中心。', 'Saved to My reports on this device.'),
          ),
        (error) => saved(() => error.message),
      );
    }
    el('download').href = currentUrl;
    el('download').setAttribute('aria-disabled', 'false');
    el('exportData').hidden = false;
    el('saveConfig').onclick = () => sample('report.json', JSON.stringify(report, null, 2));
    el('saveStats').onclick = () => sample('stats.json', JSON.stringify(stats, null, 2));
    el('fileSummary').hidden = !stats.agents?.length;
    notice(
      () =>
        t(
          '已生成 ' +
            fields.year +
            ' 年报 · ' +
            fields.days +
            ' 个活跃日 · ' +
            fields.total +
            ' 条消息',
          fields.year +
            ' report ready · ' +
            fields.days +
            (Number(fields.days) === 1 ? ' active day' : ' active days') +
            ' · ' +
            fields.total +
            (Number(fields.total) === 1 ? ' message' : ' messages'),
        ),
      false,
      warning,
    );
    if (matchMedia('(max-width:820px)').matches)
      (warning ? el('status') : document.querySelector('aside')).scrollIntoView({ block: 'start' });
  }
  form.onsubmit = async (event) => {
    event.preventDefault();
    dirty();
    const attempt = revision;
    notice(() => t('正在本机生成…', 'Generating on this device…'));
    el('generate').disabled = true;
    try {
      const args = await input();
      if (attempt === revision) show(...args);
    } catch (error) {
      if (attempt === revision) notice(error.message, true);
    } finally {
      el('generate').disabled = false;
    }
  };
  studioLocale.init(() => {
    reportArchive.localize();
    if (demoPreview) {
      showDemo();
    } else {
      preview(currentBlob);
      renderDetails();
    }
    renderNotice();
  });
  showDemo();
  route();
})();
