function worldText(zh, en) {
  return globalThis.YRLocale?.en ? en : zh;
}
(function mountWorld() {
  const { tools, metrics, groups, families, count } = annualRanking(DATA);
  const field = (key) => document.getElementById('world' + key);
  let family = communityEnabled ? null : annualRanking(DATA).preferences('all')[0]?.family || 'gpt';
  let options = [];
  const sheet = $('#world');
  const { t } = YRLocale;
  if (window === window.top) {
    const link = field('Public');
    link.href = (communityEnabled ? '' : 'https://ordinaryroad.fun') + '/year-in-review#world';
    link.textContent = t('查看公开榜单 ↗', 'View public rankings ↗', '查看公開榜單 ↗', '公開ランキングを見る ↗', '공개 순위 보기 ↗');
    link.hidden = false;
  }
  const nicknameLink = field('Nickname');
  if (communityEnabled) {
    nicknameLink.href = '/me#nickname';
    nicknameLink.textContent = t('设置 Fun 昵称后上榜 ↗', 'Set a Fun nickname to join ↗', '設定 Fun 暱稱後上榜 ↗', 'Fun のニックネームを設定して参加 ↗', 'Fun 닉네임 설정 후 참여 ↗');
  }
  let nickname,
    metric = 'days',
    tool = 'all',
    version = 0,
    writing = false;
  const consent = field('Consent'),
    publish = field('Publish'),
    withdraw = field('Withdraw');
  const make = (tag, text) => {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  };
  const text = (key, value) => {
    field(key).textContent = value;
  };
  function option(key, label, select) {
    const button = make('button', label);
    button.dataset.key = key;
    button.onclick = () => {
      if (writing || button.getAttribute('aria-pressed') === 'true') return;
      select(key);
      refresh();
    };
    return button;
  }
  // Online, show the union of shared scores and this report's publishable values.
  // A first participant must be able to start a ranking, including a model-specific one.
  function ownOptions(model) {
    const own = [];
    for (const tool of Object.keys(tools)) {
      for (const [metric, value] of Object.entries(model.values(tool)))
        if (!metric.startsWith('model') && count(value)) own.push({ tool, metric });
      for (const { family, ...scores } of model.preferences(tool))
        for (const [metric, value] of Object.entries(scores))
          if (count(value)) own.push({ tool, metric, family });
    }
    return own;
  }
  function choices(parent, labels, available, select) {
    const container = field(parent);
    const keys = Object.keys(labels).filter((key) => !communityEnabled || available.has(key));
    const buttons = container.querySelectorAll('button');
    if (keys.length !== buttons.length || keys.some((key, i) => buttons[i].dataset.key !== key)) {
      container.replaceChildren();
      const add = (key) => container.append(option(key, labels[key], select));
      if (parent === 'Metrics') {
        for (const [group, members] of groups) {
          const visible = members.filter((key) => keys.includes(key));
          if (visible.length) container.append(make('b', group));
          visible.forEach(add);
        }
      } else keys.forEach(add);
    }
    return keys;
  }
  const metricLabels = Object.fromEntries(groups.flatMap(([, keys]) => keys.map(k => [k, metrics[k][0]])));
  function filters(model) {
    const toolsHere = choices('Tools', tools, new Set(options.map(o => o.tool)), (key) => {
      tool = key;
      family = annualRanking(cloudReport.stats).preferences(tool)[0]?.family || family;
    });
    if (!toolsHere.includes(tool)) tool = toolsHere[0];
    const rows = options.filter(o => o.tool === tool);
    const metricsHere = choices('Metrics', metricLabels, new Set(rows.map(o => o.metric)), (key) => {
      metric = key;
    });
    if (!metricsHere.includes(metric)) metric = metricsHere[0];
    const familiesHere = choices('Families', families,
      new Set(rows.filter(o => o.metric === metric).map(o => o.family)), (key) => {
        family = key;
      });
    if (familiesHere.length && !familiesHere.includes(family)) {
      const preferred = model.preferences(tool).find(row => familiesHere.includes(row.family));
      family = preferred?.family || familiesHere[0];
    }
    for (const heading of sheet.querySelectorAll('.worldFilters > h3')) heading.hidden = !metric;
    field('Model').hidden = !metric?.startsWith('model');
    return !!metric;
  }
  function updateButtons() {
    publish.disabled = !nickname || !consent.checked || writing;
    withdraw.disabled = writing;
    field('Families').inert = field('Tools').inert = field('Metrics').inert = writing;
  }
  function loading(active) {
    const button = field('Refresh');
    button.disabled = active;
    button.setAttribute('aria-busy', String(active));
    if (active) {
      field('Status').removeAttribute('data-error');
      nicknameLink.hidden = true;
      text('Status', writing
        ? t('正在更新…', 'Updating…', '正在更新…', '更新中…', '업데이트 중…')
        : t('正在读取排行…', 'Loading rankings…', '正在讀取排行…', '順位を読み込み中…', '순위 불러오는 중…'));
    }
  }
  function failed() {
    field('Status').setAttribute('data-error', '');
    text('Status', t('无法确认最新排名，请刷新后重试。', 'Could not verify the latest rankings. Refresh and try again.',
      '無法確認最新排名，請重新整理後再試。', '最新の順位を確認できません。更新して再試行してください。', '최신 순위를 확인할 수 없어요. 새로 고침 후 다시 시도하세요.'));
  }
  consent.onchange = updateButtons;
  function show(entries, unit) {
    let rank = 0;
    const fragment = document.createDocumentFragment();
    for (const [i, row] of entries.entries()) {
      if (i === 0 || entries[i - 1].value !== row.value) rank = i + 1;
      const item = document.createElement('li');
      item.classList.toggle('mine', Boolean(row.mine));
      item.classList.toggle('first', rank === 1);
      item.style.setProperty(
        '--bar',
        (entries[0].value ? (100 * row.value) / entries[0].value : 0) + '%',
      );
      const name = make('span', communityEnabled
        ? (row.nickname || t('匿名', 'Anonymous', '匿名', '匿名', '익명')) +
          (row.mine ? t('（我）', ' (me)', '（我）', '（自分）', ' (나)') : '')
        : row.name);
      name.dataset.noI18n = '';
      if (communityEnabled && window.funAvatar)
        name.insertAdjacentHTML('afterbegin', window.funAvatar(row.nickname ? row.avatar : 'person'));
      item.append(
        make('strong', rank), name,
        make('b', fmt(row.value) + ' ' + unit),
      );
      fragment.append(item);
      if (row.mine)
        text(
          'Place',
          worldText('第 ', '#') +
            rank +
            worldText(' 名 · 共 ', ' of ') +
            entries.length +
            worldText(' 人', ' people'),
        );
    }
    field('Entries').replaceChildren(fragment);
    if (communityEnabled)
      text(
        'Status',
        entries.length
          ? worldText('共 ', 'Total · ') + entries.length + worldText(' 人参与', ' participants')
          : worldText('还没有人参加这项排行。', 'No participants yet.'),
      );
  }
  function insight(model, year) {
    const days = model.activity(tool);
    const heat = field('Heat');
    heat.replaceChildren();
    text(
      'Day',
      days
        ? worldText('共 ', 'Total · ') + days.length + worldText(' 个活跃日', ' active days')
        : worldText('该工具没有逐日记录', 'No daily data for this tool'),
    );
    heat.hidden = !days;
    if (days) {
      const cells = new Map(days);
      const start = Date.UTC(year, 0, 1);
      const offset = (new Date(start).getUTCDay() + 6) % 7;
      const end = Date.UTC(year + 1, 0, 1);
      const max = Math.max(1, ...cells.values());
      heat.style.setProperty('--weeks', Math.ceil(((end - start) / 86400000 + offset) / 7));
      for (let day = start; day < end; day += 86400000) {
        const key = new Date(day).toISOString().slice(0, 10);
        const n = cells.get(key) || 0;
        const square = make('i', '');
        if (day === start) square.style.gridRowStart = offset + 1;
        square.dataset.level = String(n ? Math.max(1, Math.ceil(4 * Math.sqrt(n / max))) : 0);
        square.title = key + ' · ' + fmt(n) + worldText(' 条消息', ' messages');
        heat.append(square);
      }
      heat.onpointerover = heat.onclick = (e) => {
        if (e.target.title) text('Day', e.target.title);
      };
    }
    const pref = field('Preferences');
    pref.replaceChildren();
    for (const item of model.preferences(tool)) {
      const row = make('div', '');
      row.style.setProperty('--share', item.modelShare + '%');
      row.append(
        make('b', families[item.family]),
        make(
          'span',
          fmt(item.modelCalls) + worldText(' 次 · ', ' calls · ') + item.modelShare + '%',
        ),
      );
      pref.append(row);
    }
    if (!pref.childElementCount)
      pref.textContent = worldText(
        '这份报告未记录所选工具的模型调用。',
        'No model calls recorded for this tool.',
      );
  }
  async function discover() {
    if (writing) return;
    if (!communityEnabled) return refresh();
    const serial = ++version;
    field('Refresh').hidden = false;
    field('Upload').hidden = field('Login').hidden = field('Join').hidden = withdraw.hidden = true;
    field('Personal').hidden = field('Insights').hidden = true;
    consent.checked = false;
    updateButtons();
    field('Entries').replaceChildren();
    for (const key of ['Scope', 'Title', 'Note', 'Value', 'Place', 'ConsentText', 'Mode'])
      text(key, '');
    options = [];
    const previous = { tool, metric };
    filters(annualRanking({}));
    ({ tool, metric } = previous);
    loading(true);
    try {
      const account = await communityApi('me');
      if (serial !== version) return;
      nickname = account.nickname;
      await cloudReport.sync(account);
      if (serial !== version) return;
      text('Mode', account.rehearsal ? worldText('本机演练', 'Local demo') : worldText('全球排行', 'Global rankings'));
      if (!account.csrf) {
        text('Status', t(
          '无需登录即可查看公开榜单。上榜请登录并选择年报，授权公开 Fun 昵称、头像和单项成绩。',
          'Anyone can view the rankings. To join, sign in, choose your report and agree to share your Fun nickname, avatar and one result publicly.',
          '無需登入即可查看公開榜單。上榜請登入並選擇年報，授權公開 Fun 暱稱、頭像和單項成績。',
          '閲覧はログイン不要です。参加にはログインしてレポートを選び、Fun のニックネーム、アイコン、成績一項目の公開に同意してください。',
          '로그인 없이 순위를 볼 수 있어요. 참여하려면 로그인하고 리포트를 선택한 뒤 Fun 닉네임과 프로필 사진, 한 항목의 결과 공개에 동의하세요.',
        ));
        text('Login', account.rehearsal ? worldText('模拟登录 ↗', 'Demo sign-in ↗') :
          t('登录选年报 ↗', 'Sign in to choose a report ↗', '登入選年報 ↗', 'ログインしてレポートを選ぶ ↗', '로그인 후 리포트 선택 ↗'));
        field('Login').hidden = false;
        return;
      }
      const result = await communityApi('board', {});
      if (serial !== version) return;
      options = result.options.filter(row => row.year === cloudReport.data.year);
      if (cloudReport.id) options.push(...ownOptions(annualRanking(cloudReport.stats)));
      return refresh();
    } catch {
      if (serial === version) failed();
    } finally {
      if (serial === version) loading(false);
    }
  }
  async function refresh(action = 'board') {
    if (writing) return;
    const serial = ++version;
    const year = cloudReport.data.year;
    const model = annualRanking(cloudReport.stats);
    if (!filters(model)) {
      loading(false);
      field('Upload').hidden = !!cloudReport.id;
      text('Status', worldText('本年度还没有人上榜。', 'No entries for this year yet.'));
      return;
    }
    const [label, unit, note] = metrics[metric];
    const value = model.values(tool, family)[metric];
    const byModel = metric.startsWith('model');
    const query = { year, tool, metric, ...(byModel ? { family } : {}) };
    const scope = tools[tool] + (byModel ? ' · ' + families[family] : '');
    field('Personal').hidden = field('Insights').hidden = communityEnabled && !cloudReport.id;
    for (const button of field('Families').children)
      button.setAttribute('aria-pressed', String(button.dataset.key === family));
    insight(model, year);
    if (action === 'publish' && (!nickname || !consent.checked || !count(value) || field('Join').hidden)) return;
    if (action === 'unpublish' && withdraw.hidden) return;
    for (const button of field('Tools').children)
      button.setAttribute('aria-pressed', String(button.dataset.key === tool));
    for (const button of field('Metrics').querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.key === metric));
    }
    text(
      'Title',
      label +
        (unit === 'Token' && metric !== 'tokens'
          ? worldText(' Token', ['input', 'output', 'reasoning'].includes(metric) ? ' tokens' : '')
          : ''),
    );
    text('Note', note);
    text('Scope', year + '　/　' + scope);
    text('Value', count(value) ? fmt(value) + ' ' + unit : worldText('暂无记录', 'No data'));
    text('Place', '');
    if (!communityEnabled) text('Mode', worldText('离线预览 · 示例榜', 'Offline · Demo'));
    field('Entries').replaceChildren();
    field('Refresh').hidden = !communityEnabled;
    field('Upload').hidden = field('Login').hidden = field('Join').hidden = withdraw.hidden = true;
    consent.checked = false;
    writing = action !== 'board';
    updateButtons();
    if (!communityEnabled) {
      field('Entries').setAttribute('aria-label', worldText('虚构示例排行', 'Demo leaderboard'));
      text(
        'Status',
        worldText('示例排行 · 以下昵称和数据均为虚构', 'Demo · Fictional names and results'),
      );
      text(
        'Foot',
        worldText(
          '同分并列。你的记录未加入示例榜。查看官网公开榜单无需登录或上传。',
          'Ties share a rank. Your data stays out of the demo. View public rankings online without signing in or uploading.',
        ),
      );
      show(model.examples(year, tool, metric, family), unit);
      return;
    }
    loading(true);
    try {
      const reportId = cloudReport.id;
      if (action === 'publish' && !reportId)
        throw new Error(worldText('请先上传本人报告摘要。', 'Upload your report summary first.'));
      const result = await communityApi(
        action,
        action === 'publish' ? { ...query, value, reportId, nickname, consent: true, publicConsent: true } : query,
      );
      if (serial !== version) return;
      show(result.entries, unit);
      const joined = result.mine.includes(metric);
      withdraw.hidden = !joined;
      const eligible = reportId && !joined && count(value);
      nicknameLink.hidden = !eligible || !!nickname;
      field('Join').hidden = !eligible || !nickname;
      field('Upload').hidden = !!reportId || joined;
      if (field('Join').hidden) return;
      const score = [year, scope, label, fmt(value) + ' ' + unit].join(' · ');
      text('ConsentText', t(
        '我同意向所有访客（含未登录者）公开我的 Fun 昵称「' + nickname + '」、头像和这一项成绩：' + score + '。可随时退出。',
        'I agree to share my Fun nickname “' + nickname + '”, avatar and this result with everyone, including signed-out visitors. ' + score + '. I can leave at any time.',
        '我同意向所有訪客（含未登入者）公開我的 Fun 暱稱「' + nickname + '」、頭像和這一項成績：' + score + '。可隨時退出。',
        '未ログインの方を含む全員に Fun のニックネーム「' + nickname + '」、アイコン、この成績を公開することに同意します。' + score + '。いつでも退出できます。',
        '로그인하지 않은 방문자를 포함한 모두에게 Fun 닉네임 “' + nickname + '”, 프로필 사진과 이 결과를 공개하는 데 동의합니다. ' + score + '. 언제든 나갈 수 있어요.',
      ));
    } catch {
      if (serial === version) failed();
    } finally {
      if (serial === version) {
        writing = false;
        loading(false);
        updateButtons();
      }
    }
  }
  field('Jump').onclick = () =>
    $('.worldResults').scrollIntoView({
      block: 'start',
      behavior: reduced.matches ? 'instant' : 'smooth',
    });
  field('Upload').onclick = cloudReport.open;
  window.addEventListener('yr-report', () => {
    family = annualRanking(cloudReport.stats).preferences(tool)[0]?.family || 'gpt';
    if (insetState?.sheet === sheet) discover();
  });
  field('Refresh').onclick = discover;
  publish.onclick = () => refresh('publish');
  withdraw.onclick = async () => {
    const current = version;
    const question = t(
      '退出此榜？你的成绩将从该榜单移除，其他榜单不受影响。',
      'Leave this ranking? Your result will be removed from this ranking only.',
      '退出此榜？你的成績將從此榜單移除，其他榜單不受影響。',
      'このランキングから退出しますか？このランキングからのみ成績が削除されます。',
      '이 순위에서 나갈까요? 이 순위에서만 내 기록이 삭제됩니다.',
    );
    if (await confirmCommunityAction(question, t('退出此榜', 'Leave ranking', '退出此榜', '退出する', '순위 나가기'), withdraw)) {
      if (version === current) refresh('unpublish');
    }
  };
  function open() {
    if (insetState?.sheet.id !== 'crew') return;
    openInset('world', insetState.button);
    discover();
  }
  $('#crewGlobal').onclick = $('#crewGlobalEmpty').onclick = open;
  for (const event of ['focus', 'yr-account-changed'])
    window.addEventListener(event, () => {
      if (communityEnabled && insetState?.sheet === sheet) discover();
    });
})();
