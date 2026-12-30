function rankingText(zh, en, tw, ja, ko) {
  const locale = globalThis.YRLocale;
  return locale?.t?.(zh, en, tw, ja, ko) ?? (locale?.en ? en : zh);
}
// Ranking labels are fixed. Local export names, dates and message text never
// become a board key or an entry. Unrecorded data is distinct from zero.
export function annualRanking(data) {
  const tools = {
    all: rankingText('全部工具', 'All tools', '全部工具', 'すべてのツール', '모든 도구'),
    codex: 'Codex',
    claude: 'Claude Code',
    cursor: 'Cursor',
    gemini: 'Gemini',
    opencode: 'OpenCode',
    copilot: 'Copilot',
    workbuddy: 'WorkBuddy',
    qoder: 'Qoder',
    windsurf: 'Windsurf',
    trae: 'Trae',
    chatgpt: 'ChatGPT',
    cline: 'Cline',
    roo_code: 'Roo Code',
    kilo_code: 'Kilo Code',
    qwen_code: 'Qwen Code',
    deepseek: 'DeepSeek',
    deepseek_harness: 'DeepSeek Harness',
    aider: 'Aider',
    kiro: 'Kiro',
    goose: 'Goose',
    other: rankingText('其他', 'Other', '其他', 'その他', '기타'),
  };
  const families = {
    gpt: 'GPT',
    o: rankingText(
      'OpenAI o 系列',
      'OpenAI o series',
      'OpenAI o 系列',
      'OpenAI o シリーズ',
      'OpenAI o 시리즈',
    ),
    claude: 'Claude',
    gemini: 'Gemini',
    deepseek: 'DeepSeek',
    qwen: 'Qwen',
    grok: 'Grok',
    llama: 'Llama',
    mistral: 'Mistral',
    kimi: 'Kimi',
    glm: 'GLM',
    other: rankingText('其他模型', 'Other models', '其他模型', 'その他のモデル', '기타 모델'),
  };
  function category({ name, tool }) {
    if (Object.hasOwn(tools, tool) && tool !== 'all') return tool;
    const key = name.toLowerCase().replace(/[\s_.-]+/g, '');
    const alias = {
      roocode: 'roo_code',
      kilocode: 'kilo_code',
      qwencode: 'qwen_code',
      deepseekharness: 'deepseek_harness',
      claudecode: 'claude',
      geminicli: 'gemini',
      githubcopilot: 'copilot',
      opencodex: 'codex',
      openaicodex: 'codex',
      codexcli: 'codex',
      copilotcli: 'copilot',
      githubcopilotcli: 'copilot',
    };
    if (Object.hasOwn(alias, key)) return alias[key];
    return Object.hasOwn(tools, key) && key !== 'all' ? key : 'other';
  }
  const metrics = {
    weekend: [
      rankingText('周末占比', 'Weekend share', '週末占比', '週末の割合', '주말 비율'),
      '%',
      rankingText(
        '周六和周日的消息数占全部消息的比例。',
        'Share of messages sent on Saturdays and Sundays.',
        '週六和週日的訊息數占全部訊息的比例。',
        '全メッセージのうち土日に送信した割合です。',
        '전체 메시지 중 토요일과 일요일에 보낸 비율입니다.',
      ),
    ],
    early: [
      rankingText('凌晨占比', 'Early hours', '凌晨占比', '未明の割合', '새벽 비율'),
      '%',
      rankingText(
        '按报告时区统计，0 点至 6 点前的消息占比。',
        'Share sent between midnight and 06:00 in the report time zone.',
        '依年報時區計算，午夜至早上 6 點前的訊息占比。',
        'レポートのタイムゾーンで、午前0時から6時前に送信したメッセージの割合です。',
        '리포트 시간대 기준으로 자정부터 오전 6시 전까지 보낸 메시지의 비율입니다.',
      ),
    ],
    coverage: [
      rankingText('全年活跃率', 'Active rate', '全年活躍率', '年間利用率', '연간 활동률'),
      '%',
      rankingText(
        '活跃日数占全年自然日的比例，闰年按 366 天计算。',
        'Active days divided by days in the year, including leap days.',
        '活躍天數占全年天數的比例，閏年以 366 天計算。',
        '年間の日数に占める利用日数の割合です。うるう年は366日で計算します。',
        '한 해 전체 일수 중 활동한 날의 비율입니다. 윤년은 366일로 계산합니다.',
      ),
    ],
    perSession: [
      rankingText(
        '会话均长',
        'Msgs per chat',
        '每次對話平均訊息數',
        'チャット別平均',
        '대화당 메시지 수',
      ),
      rankingText('条', 'msgs', '則', '件', '개'),
      rankingText(
        '用户消息总数除以会话数，四舍五入取整。',
        'User messages divided by chats, rounded to the nearest integer.',
        '使用者訊息總數除以對話次數，四捨五入到整數。',
        'ユーザーのメッセージ数をチャット数で割り、四捨五入した値です。',
        '사용자 메시지 수를 대화 수로 나눈 뒤 정수로 반올림합니다.',
      ),
    ],
    cacheWrite: [
      rankingText('缓存写入', 'Cache writes', '快取寫入', 'キャッシュ書き込み', '캐시 쓰기'),
      rankingText('Token', 'Token', 'Token', 'トークン', '토큰'),
      rankingText(
        '单独记录的写入缓存用量，不重复计入总量。',
        'Recorded cache writes, already included in total usage.',
        '單獨記錄的快取寫入量，不重複計入總量。',
        '個別に記録されたキャッシュ書き込み量です。合計には重複して加算しません。',
        '별도로 기록된 캐시 쓰기 사용량입니다. 총량에 중복해서 더하지 않습니다.',
      ),
    ],
    modelCalls: [
      rankingText('模型调用', 'Model calls', '模型呼叫', 'モデル呼び出し', '모델 호출'),
      rankingText('次', '', '次', '回', '회'),
      rankingText(
        '所选模型系列的已记录调用次数。',
        'Recorded calls to the selected model family.',
        '所選模型系列的已記錄呼叫次數。',
        '選択したモデルシリーズの呼び出し回数の記録です。',
        '선택한 모델 계열의 기록된 호출 횟수입니다.',
      ),
    ],
    modelTokens: [
      rankingText('模型用量', 'Model tokens', '模型用量', 'モデル使用量', '모델 사용량'),
      rankingText('Token', 'Token', 'Token', 'トークン', '토큰'),
      rankingText(
        '仅计算明确归属于该模型系列的 Token。',
        'Tokens explicitly attributed to this family.',
        '僅計算明確歸屬於此模型系列的 Token。',
        'このモデルシリーズの使用分と特定できるトークンだけを集計します。',
        '이 모델 계열에서 사용한 것으로 확인된 토큰만 집계합니다.',
      ),
    ],
    modelShare: [
      rankingText('使用占比', 'Call share', '使用占比', '呼び出し割合', '호출 비율'),
      '%',
      rankingText(
        '所选模型系列的调用次数占已记录模型调用的比例。',
        'This family’s share of all recorded model calls.',
        '所選模型系列的呼叫次數占所有已記錄模型呼叫的比例。',
        '記録された全呼び出しに占める、選択したモデルシリーズの割合です。',
        '기록된 전체 모델 호출 중 선택한 모델 계열의 비율입니다.',
      ),
    ],
    days: [
      rankingText('活跃日', 'Active days', '活躍日', '利用日数', '활동 일수'),
      rankingText('天', 'days', '天', '日', '일'),
      rankingText(
        '有消息记录的自然日数。',
        'Calendar days with messages.',
        '有訊息紀錄的天數。',
        'メッセージの記録がある日数です。',
        '메시지 기록이 있는 날의 수입니다.',
      ),
    ],
    streak: [
      rankingText('最长连续', 'Longest streak', '最長連續天數', '最長連続日数', '최장 연속 일수'),
      rankingText('天', 'days', '天', '日', '일'),
      rankingText(
        '连续有消息记录的最长天数。',
        'Longest run of consecutive active days.',
        '連續有訊息紀錄的最長天數。',
        'メッセージの記録が連続している最長の日数です。',
        '메시지를 보낸 날이 연속으로 이어진 최장 일수입니다.',
      ),
    ],
    activeMonths: [
      rankingText('活跃月份', 'Active months', '活躍月數', '利用月数', '활동 개월 수'),
      rankingText('个月', 'months', '個月', 'か月', '개월'),
      rankingText(
        '有消息记录的月份数。',
        'Months with messages.',
        '有訊息紀錄的月數。',
        'メッセージの記録がある月の数です。',
        '메시지 기록이 있는 달의 수입니다.',
      ),
    ],
    night: [
      rankingText('晚间占比', 'Evening share', '晚間占比', '夜間の割合', '저녁 비율'),
      '%',
      rankingText(
        '18 点至午夜前的消息占比，按本地时间计算。',
        'Share of messages from 18:00 to midnight in local time.',
        '依當地時間計算，傍晚 6 點至午夜前的訊息占比。',
        '現地時間の18時から深夜0時前に送信したメッセージの割合です。',
        '현지 시간으로 오후 6시부터 자정 전까지 보낸 메시지의 비율입니다.',
      ),
    ],
    messages: [
      rankingText('消息数', 'Messages', '訊息數', 'メッセージ数', '메시지 수'),
      rankingText('条', 'msgs', '則', '件', '개'),
      rankingText(
        '所选来源记录的用户消息总数。',
        'Total user messages for this source.',
        '所選來源記錄的使用者訊息總數。',
        '選択したデータソースに記録されたユーザーのメッセージ総数です。',
        '선택한 출처에 기록된 전체 사용자 메시지 수입니다.',
      ),
    ],
    sessions: [
      rankingText('会话数', 'Chats', '對話次數', 'チャット数', '대화 수'),
      rankingText('次', '', '次', '回', '회'),
      rankingText(
        '所选来源提供的会话总数。',
        'Total chats reported by this source.',
        '所選來源提供的對話總數。',
        '選択したデータソースのチャット総数です。',
        '선택한 출처에서 집계한 전체 대화 수입니다.',
      ),
    ],
    avg: [
      rankingText('日均消息', 'Msgs per day', '日均訊息數', '1日平均', '하루 평균 메시지'),
      rankingText('条', 'msgs', '則', '件', '개'),
      rankingText(
        '消息总数除以活跃天数，四舍五入取整。',
        'Messages per active day, rounded to the nearest integer.',
        '訊息總數除以活躍天數，四捨五入到整數。',
        'メッセージ総数を利用日数で割り、四捨五入した値です。',
        '전체 메시지 수를 활동 일수로 나눈 뒤 정수로 반올림합니다.',
      ),
    ],
    peak: [
      rankingText('单日峰值', 'Daily peak', '單日最高', '1日の最多件数', '하루 최다 메시지'),
      rankingText('条', 'msgs', '則', '件', '개'),
      rankingText(
        '全年消息最多的一天的消息数。',
        'Messages on the busiest day.',
        '全年訊息最多的一天所傳送的訊息數。',
        '年間で最も多くメッセージを送った日の件数です。',
        '한 해 동안 메시지를 가장 많이 보낸 날의 메시지 수입니다.',
      ),
    ],
    tokens: [
      rankingText('Token 总量', 'Total tokens', 'Token 總量', '総トークン数', '총 토큰'),
      rankingText('Token', 'Token', 'Token', 'トークン', '토큰'),
      rankingText(
        '只计已记录用量的来源，按原始报告的总量统计。',
        'Totals reported by sources with usage data.',
        '只統計有用量紀錄的來源，採用原始報告的總量。',
        '使用量を記録しているデータソースの合計値をそのまま使います。',
        '사용량 기록이 있는 출처의 원본 합계만 집계합니다.',
      ),
    ],
    input: [
      rankingText('输入', 'Input', '輸入', '入力', '입력'),
      rankingText('Token', 'Token', 'Token', 'トークン', '토큰'),
      rankingText(
        '已记录的输入 Token。各工具的缓存计量方式可能不同。',
        'Recorded input tokens. Cache accounting varies by tool.',
        '已記錄的輸入 Token。各工具計算快取的方式可能不同。',
        '記録された入力トークン数です。キャッシュの集計方法はツールによって異なります。',
        '기록된 입력 토큰 수입니다. 캐시 집계 방식은 도구마다 다를 수 있습니다.',
      ),
    ],
    output: [
      rankingText('输出', 'Output', '輸出', '出力', '출력'),
      rankingText('Token', 'Token', 'Token', 'トークン', '토큰'),
      rankingText(
        '已记录的输出 Token，可能包含推理用量。',
        'Recorded output tokens may include reasoning.',
        '已記錄的輸出 Token，可能包含推理用量。',
        '記録された出力トークン数です。推論分を含む場合があります。',
        '기록된 출력 토큰 수입니다. 추론 사용량이 포함될 수 있습니다.',
      ),
    ],
    reasoning: [
      rankingText('推理', 'Reasoning', '推理', '推論', '추론'),
      rankingText('Token', 'Token', 'Token', 'トークン', '토큰'),
      rankingText(
        '单列的推理用量，不再与输出相加。',
        'Reported separately and included in output.',
        '單獨列出的推理用量，不再與輸出相加。',
        '個別に記録された推論の使用量です。出力には重複して加算しません。',
        '별도로 기록된 추론 사용량입니다. 출력에 중복해서 더하지 않습니다.',
      ),
    ],
    cacheRead: [
      rankingText('缓存读取', 'Cache reads', '快取讀取', 'キャッシュ読み込み', '캐시 읽기'),
      rankingText('Token', 'Token', 'Token', 'トークン', '토큰'),
      rankingText(
        '命中缓存的输入用量，不再与输入相加。',
        'Cached input already counted in input tokens.',
        '命中快取的輸入用量，不再與輸入相加。',
        'キャッシュから読み込んだ入力分です。入力には重複して加算しません。',
        '캐시에서 읽은 입력 사용량입니다. 입력에 중복해서 더하지 않습니다.',
      ),
    ],
  };
  const groups = [
    [
      rankingText('活跃度', 'Activity', '活躍度', '利用状況', '활동'),
      ['days', 'streak', 'activeMonths', 'coverage', 'night', 'weekend', 'early'],
    ],
    [
      rankingText('对话', 'Chats', '對話', 'チャット', '대화'),
      ['messages', 'sessions', 'avg', 'perSession', 'peak'],
    ],
    [
      rankingText('Token 用量', 'Token usage', 'Token 用量', 'トークン使用量', '토큰 사용량'),
      ['tokens', 'input', 'output', 'reasoning', 'cacheRead', 'cacheWrite'],
    ],
    [
      rankingText('模型偏好', 'Models', '模型偏好', 'モデルの傾向', '선호 모델'),
      ['modelCalls', 'modelTokens', 'modelShare'],
    ],
  ];
  const count = (n) => Number.isSafeInteger(n) && n >= 0;
  function sum(rows, key) {
    if (!rows.length || rows.some((r) => !count(r[key]))) return null;
    const value = rows.reduce((s, r) => s + r[key], 0);
    return count(value) ? value : null;
  }
  const ratio = (a, b, k = 100) => (count(a) && count(b) && b ? Math.round((a / b) * k) : null);
  // Older exports saved hourly/daily totals only once. They belong to a
  // single tool only when it accounts for the entire report.
  const soleSource = (rows) =>
    rows.length === 1 && data.agents.length === 1 && rows[0].total === data.total;
  // A repeatable fictional cohort for each tool. No report values enter the list.
  function examples(year, tool, metric, family = 'gpt', size = 10) {
    const names = rankingText(
      [
        '飞鱼',
        '白帆',
        '晨星',
        '海盐',
        '北辰',
        '听潮',
        '云雀',
        '灯塔',
        '青屿',
        '长风',
        '初晴',
        '海獭',
        '蓝鲸',
        '日落',
        '橘子',
        '南风',
        '夏至',
        '贝壳',
        '弦月',
        '晴川',
      ],
      [
        'Flyfish',
        'Sail',
        'Venus',
        'Sea Salt',
        'Polaris',
        'Tide',
        'Skylark',
        'Beacon',
        'Isle',
        'Gale',
        'Sunbreak',
        'Otter',
        'Blue Whale',
        'Sunset',
        'Mandarin',
        'South Wind',
        'Solstice',
        'Seashell',
        'Crescent',
        'River',
      ],
      [
        '飛魚',
        '白帆',
        '晨星',
        '海鹽',
        '北辰',
        '聽潮',
        '雲雀',
        '燈塔',
        '青嶼',
        '長風',
        '初晴',
        '海獺',
        '藍鯨',
        '日落',
        '橘子',
        '南風',
        '夏至',
        '貝殼',
        '弦月',
        '晴川',
      ],
      [
        'トビウオ',
        '白帆',
        '明けの明星',
        '海塩',
        '北極星',
        '潮騒',
        'ヒバリ',
        '灯台',
        '青い島',
        '追い風',
        '晴れ間',
        'ラッコ',
        'シロナガスクジラ',
        '夕日',
        'みかん',
        '南風',
        '夏至',
        '貝殻',
        '三日月',
        '清流',
      ],
      [
        '날치',
        '하얀 돛',
        '샛별',
        '바다 소금',
        '북극성',
        '파도 소리',
        '종달새',
        '등대',
        '푸른 섬',
        '바람',
        '맑은 하늘',
        '해달',
        '흰긴수염고래',
        '노을',
        '귤',
        '남풍',
        '하지',
        '조개껍데기',
        '초승달',
        '강물',
      ],
    );
    const yearDays = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
    const series = Object.keys(families);
    const cohort = names.slice(0, size);
    return cohort
      .map((name, i) => {
        let seed = year * 1000 + Object.keys(tools).indexOf(tool) * 7919 + i * 1543;
        const sample = (min, max) => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          return min + Math.floor((seed / 4294967296) * (max - min + 1));
        };
        // The extra ten interleave with the same cohort shown inside a report.
        const days = 320 - (i % 10) * 28 - Math.floor(i / 10) * 14 + sample(-12, 12);
        const messages = days * sample(12, 84) + sample(0, days - 1);
        const sessions = Math.round(messages / sample(4, 23));
        const input = messages * sample(2700, 16300);
        const output = messages * sample(410, 2150);
        const tokens = input + output;
        const weights = series.map(() => sample(1, 25) ** 2);
        const share = weights[series.indexOf(family)] / weights.reduce((a, b) => a + b);
        const values = {
          days,
          coverage: Math.round((100 * days) / yearDays),
          activeMonths: Math.min(12, Math.ceil(days / 22) + sample(1, 4)),
          streak: sample(5, Math.ceil(days / 3)),
          weekend: sample(7, 56),
          night: sample(12, 65),
          early: sample(1, 24),
          messages,
          sessions,
          avg: Math.round(messages / days),
          perSession: Math.round(messages / sessions),
          peak: Math.ceil(messages / days) * sample(2, 7),
          tokens,
          input,
          output,
          reasoning: Math.round((output * sample(10, 65)) / 100),
          cacheRead: Math.round((input * sample(25, 78)) / 100),
          cacheWrite: Math.round((input * sample(3, 16)) / 100),
          modelShare: Math.round(100 * share),
          modelCalls: Math.round(messages * sample(2, 8) * share),
          modelTokens: Math.round(tokens * share),
        };
        return { name, value: values[metric] };
      })
      .sort((a, b) => b.value - a.value);
  }
  function activity(tool) {
    if (tool === 'all') return data.yearDays;
    const rows = (data.agents || []).filter((r) => category(r) === tool);
    if (soleSource(rows) && !rows[0].daily && data.yearDays) return data.yearDays;
    if (!rows.length || !rows.every((r) => Array.isArray(r.daily))) return null;
    const byDay = new Map();
    for (const row of rows)
      for (const [day, n] of row.daily) byDay.set(day, (byDay.get(day) || 0) + n);
    return [...byDay].sort(([a], [b]) => a.localeCompare(b));
  }
  function preferences(tool) {
    const rows = (data.models || []).filter((r) => tool === 'all' || category(r) === tool);
    const calls = sum(rows, 'calls');
    return Object.keys(families)
      .map((family) => {
        const subset = rows.filter((r) => r.family === family);
        const modelCalls = sum(subset, 'calls');
        return {
          family,
          modelCalls,
          modelTokens: sum(subset, 'total'),
          modelShare: ratio(modelCalls, calls),
        };
      })
      .filter((r) => r.modelCalls > 0)
      .sort((a, b) => b.modelCalls - a.modelCalls);
  }
  function values(tool, family) {
    const all = tool === 'all';
    const matches = (row) => all || category(row) === tool;
    const rows = (data.agents || []).filter(matches);
    const usage = (data.usage || []).filter(matches);
    const messages = all ? data.total : sum(rows, 'total');
    const calendar = activity(tool);
    const days =
      calendar?.length ??
      (all && data.days != null ? data.days : rows.length === 1 ? rows[0].days : null);
    const activeMonths = calendar
      ? new Set(calendar.map(([date]) => date.slice(0, 7))).size
      : rows.length && rows.every((r) => r.monthly?.length === 12)
        ? Array.from({ length: 12 }, (_, i) => rows.some((r) => r.monthly[i] > 0)).filter(Boolean)
            .length
        : null;
    const hours =
      all || (soleSource(rows) && !rows[0].hours)
        ? data.hr
        : rows.length && rows.every((r) => r.hours?.length === 24)
          ? Array.from({ length: 24 }, (_, i) => rows.reduce((s, r) => s + r.hours[i], 0))
          : null;
    const period = (begin) =>
      hours?.length === 24
        ? ratio(
            hours.slice(begin, begin + 6).reduce((s, n) => s + n, 0),
            messages,
          )
        : null;
    let weekend = 0,
      peak = 0,
      streak = 0,
      run = 0,
      last;
    for (const [date, n] of calendar || []) {
      const day = Date.parse(date + 'T00:00:00Z');
      run = day - last === 86400000 ? run + 1 : 1;
      last = day;
      streak = Math.max(streak, run);
      peak = Math.max(peak, n);
      if ([0, 6].includes(new Date(day).getUTCDay())) weekend += n;
    }
    const sessions =
      all || (soleSource(rows) && rows[0].threads === undefined)
        ? (data.threads ?? null)
        : sum(rows, 'threads');
    const model = preferences(tool).find((r) => r.family === family);
    return {
      days,
      activeMonths,
      messages,
      sessions,
      streak: calendar ? streak : null,
      night: period(18),
      early: period(0),
      weekend: calendar ? ratio(weekend, messages) : null,
      coverage: ratio(days, new Date(Date.UTC(data.year, 1, 29)).getUTCMonth() === 1 ? 366 : 365),
      peak: calendar ? peak : null,
      avg: ratio(messages, days, 1),
      perSession: ratio(messages, sessions, 1),
      tokens: sum(usage, 'total'),
      input: sum(usage, 'input'),
      output: sum(usage, 'output'),
      reasoning: sum(usage, 'reasoning'),
      cacheRead: sum(usage, 'cacheRead'),
      cacheWrite: sum(usage, 'cacheWrite'),
      modelCalls: model?.modelCalls ?? null,
      modelTokens: model?.modelTokens ?? null,
      modelShare: model?.modelShare ?? null,
    };
  }
  return { tools, metrics, groups, families, values, activity, preferences, examples, count };
}
