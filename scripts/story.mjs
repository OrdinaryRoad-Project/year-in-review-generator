export function suggestStory(base, stats, year, source, word, letter = []) {
  const en = base.lang === 'en';
  const days = Object.entries(stats.daily).sort(([a], [b]) => a.localeCompare(b));
  const terms = Object.keys(stats.terms).sort((a, b) => stats.terms[b] - stats.terms[a]);
  if (!days.length)
    throw new Error(en ? 'No messages for this year.' : '当年还没有可用的消息记录。');
  if (!terms.length)
    throw new Error(
      en
        ? 'Add at least one keyword before generating playlists.'
        : '请先统计至少一个关键词，再生成三张歌单。',
    );
  const fit = (s, n, fallback) => {
    const text = String(s ?? '').trim() || fallback;
    if ([...text].length > n)
      throw new Error(
        en
          ? n === 12
            ? 'Use at most 12 characters for the source.'
            : 'Use at most 3 characters for the track.'
          : text === source
            ? '来源最多 12 个字。'
            : '年度单曲最多 3 个字。',
      );
    return text;
  };
  source = fit(source, 12, en ? 'My notes' : '文字记录');
  word = fit(word, 3, en ? 'Go' : '继续');
  year = Number(year || days[0][0].slice(0, 4));
  const short = (date) => date.slice(5).replace('-', '.');
  const dateLabel = en
    ? (date) =>
        new Date(date + 'T00:00:00Z').toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        })
    : (date) => Number(date.slice(5, 7)) + ' 月 ' + Number(date.slice(8)) + ' 日';
  const peak = (rows) => rows.reduce((a, b) => (b[1] > a[1] ? b : a));
  const sum = (rows) => rows.reduce((acc, row) => acc + row[1], 0);
  const total = sum(days),
    [topDay, top] = peak(days);
  const [hour, count] = peak(stats.hours.map((v, i) => [i, v]));
  const monthRows = new Map(),
    memories = {};
  for (const row of days) {
    const key = Number(row[0].slice(5, 7));
    if (!monthRows.has(key)) monthRows.set(key, []);
    monthRows.get(key).push(row);
  }
  const months = [...monthRows].map(([month, rows]) => {
    const [date, n] = peak(rows);
    memories[month] = {
      date: short(date),
      text: en ? 'Daily high · ' + n : '这一天写了 ' + n + ' 条，月内最多。',
    };
    if (en)
      return {
        stamp: dateLabel(date).split(' ')[0] + ' · Monthly total',
        text:
          rows.length +
          (rows.length === 1 ? ' day' : ' days') +
          ' · ' +
          sum(rows) +
          (sum(rows) === 1 ? ' message' : ' messages'),
      };
    return {
      stamp: month + ' 月 · 月度统计',
      text: rows.length + ' 天有记录，共 ' + sum(rows) + ' 条。',
    };
  });
  const peakMonthDays = monthRows.get(Number(topDay.slice(5, 7)));
  const mean = sum(peakMonthDays) / peakMonthDays.length;
  const average = Number(mean.toFixed(2));
  const difference = Number((top - mean).toFixed(2));
  const spread = months.length > 1;
  const rest = stats.songHits - stats.songOnly;
  const albums = (en ? ['Opener', 'Side B', 'Encore'] : ['开场曲', '第二面', '返场曲']).map(
    (title, i) => {
      // Pad within the last group so a repeated top keyword never becomes its caption.
      const group = Array.from(
        { length: 4 },
        (_, j) => terms[Math.min(4 * i + j, terms.length - 1)],
      );
      const [term, n] = peak(group.map((t) => [t, stats.terms[t]]));
      return {
        title,
        terms: group,
        date: String(year),
        quote: n ? (en ? term + ' · ' + n : '「' + term + '」' + n + '条') : title,
      };
    },
  );
  const first = dateLabel(days[0][0]);
  const last = dateLabel(days.at(-1)[0]);
  const stamp = String(hour).padStart(2, '0');
  const time = stamp + ':00–' + stamp + ':59';
  const messages = (n) => n + (n === 1 ? ' message' : ' messages');
  // Daily and hourly totals are independent. Only a single recorded day
  // lets us place an hourly count on a particular date.
  const oneDay = days.length === 1;
  const tied = days.filter(([, n]) => n === top).length;
  if (en) {
    const peakDate = dateLabel(topDay);
    const month = peakDate.split(' ')[0];
    const note = [
      'Selected ' +
        year +
        ' records only, in a fixed time zone. No assistant replies or tool output. Ties go to the earliest peak.',
      letter.length
        ? 'Monthly notes use totals. The author supplied the letter.'
        : 'Notes and letter use totals, without message text.',
    ]
      .join(' ')
      .trim();
    return {
      year,
      offsetMinutes: base.offsetMinutes,
      source,
      intro: 'Rewind the year.',
      dataNote: note,
      song: {
        word,
        memory: !stats.songHits
          ? 'No matches in these records.'
          : !rest
            ? 'It always stood alone.'
            : rest === 1
              ? 'Once, it had company.'
              : 'It had company ' + rest + ' times.',
        joke: 'Play it on repeat.',
      },
      memories,
      albums,
      signal: {
        mode: 'activity',
        stamp: 'Peaks and averages',
        title: ['Find the', 'peak'],
        quote: month + ' · ' + average + ' per active day',
        prompt: ['Months with records.', 'Show daily peaks.'],
        answer: [
          peakDate + ' · ' + top,
          difference ? '+' + difference + ' vs avg.' : 'At active-day mean',
        ],
      },
      pair: {
        title: spread ? ['First', 'to last'] : ['Zoom', 'in'],
        quotes: [
          months[0],
          spread
            ? months.at(-1)
            : { stamp: peakDate + ' · Daily peak', text: messages(top) + ' that day.' },
        ],
        comment: ['Your busiest day', 'was ' + peakDate + '.'],
      },
      letter: {
        stamp: year + ' · A letter',
        title: ['A note', 'for you'],
        quote: letter.length ? 'For your future self.' : 'Remember ' + first + '?',
        intro: letter.length
          ? ['A few words', 'to read later.']
          : ['A date on a page.', 'A story of yours.'],
        paragraphs: letter.length
          ? letter
          : [
              'Dear you,',
              oneDay
                ? `These ${year} records give me just one date to bookmark, ${first}. ` +
                  (total === count
                    ? `You sent ${messages(total)} that day, in the hour marked ${time}.`
                    : `Of the ${messages(total)} you sent that day, ${count} fell in the hour marked ${time}.`)
                : `I put a bookmark at each end of these ${year} records. The first is on ${first}, the last on ${last}. There are ${messages(total)} across ${days.length} recorded days.`,
              oneDay
                ? total === 1
                  ? 'If you could sit beside the person who wrote that message, what would you tell them now?'
                  : 'If you read the first message in this collection again, how would you answer it now?'
                : tied === days.length
                  ? `Each of those days has ${messages(top)}. If you could go back to just one, which would you choose?`
                  : `${peakDate} caught my eye. You sent ${messages(top)} that day${tied > 1 ? ', a high shared by ' + tied + ' days' : ', the most in these records'}. Is that the day you’d want to revisit?`,
              oneDay
                ? 'Next year, I hope you find a quiet minute to write a line back to yourself. Even a few words beside that date would make it yours in a way a number never could.'
                : 'Next year, when a question stays with you, I hope you’ll save it with the date. Come back to it a few months later and write your answer underneath. I’d love for you to have both versions to read together.',
            ],
        sign: year + ' · Year in Review',
      },
      award: {
        name: hour < 5 || hour >= 20 ? 'Moon' : hour < 9 ? 'Dawn' : hour < 17 ? 'Sun' : 'Dusk',
        summary: [
          'Peak hour',
          stamp + ':00–' + stamp + ':59',
          count + (count === 1 ? ' msg' : ' msgs'),
        ],
        motto: 'Keep this moment.',
      },
    };
  }

  const voice =
    hour < 5
      ? '夜半来信'
      : hour < 9
        ? '晨间来信'
        : hour < 12
          ? '上午来信'
          : hour < 14
            ? '午间来信'
            : hour < 18
              ? '午后来信'
              : '晚间来信';
  const report = {
    year,
    offsetMinutes: base.offsetMinutes,
    source,
    intro: '把这一年的文字，倒带听一遍。',
    dataNote:
      '仅统计所选资料中 ' +
      year +
      ' 年的记录。日期和时段按固定时区计算。月度短句和信均由汇总数据生成，不含消息原文。相同峰值取最早一项。' +
      '不含助手回复与工具输出。',
    song: {
      word,
      memory: !stats.songHits
        ? '在这份记录里，这首歌还是空白的。'
        : !rest
          ? '每次出现，它都独自占了一整条消息。'
          : rest + ' 条消息里，它身边还有别的文字或符号。',
      joke: '按一下，让它在屏幕上连播。',
    },
    memories,
    albums,
    signal: {
      mode: 'activity',
      stamp: '峰值与均值',
      title: ['平均值里，', '藏着哪一天？'],
      quote: Number(topDay.slice(5, 7)) + ' 月，每个活跃日平均有 ' + average + ' 条消息。',
      prompt: ['每个点代表一个有记录的月份。', '按下开关，看看单日最高值。'],
      answer: [
        dateLabel(topDay) + '，你写了 ' + top + ' 条。',
        difference ? '比当月活跃日均多' + difference + '条。' : '与当月活跃日均值相同。',
      ],
    },
    pair: {
      title: spread ? ['第一段，', '和最后一段。'] : ['一个月，', '放大到一天。'],
      quotes: [
        months[0],
        spread
          ? months.at(-1)
          : { stamp: short(topDay) + ' · 单日统计', text: '这一天共写了 ' + top + ' 条。' },
      ],
      comment: ['你写得最多的一天，', '是 ' + dateLabel(topDay) + '。'],
    },
    letter: {
      stamp: year + ' · 年末来信',
      title: ['留一页，', '写给你。'],
      quote: '还记得 ' + first + ' 吗？',
      intro: ['统计可以找回一个日期。', '那天的故事，留给你来写。'],
      paragraphs: [
        '写给正在回看 ' + year + ' 年的你，',
        oneDay
          ? `这份记录里只有 ${first} 这一天。` +
            (total === count
              ? `那天的 ${total} 条消息${total === 1 ? '' : '都'}写在 ${time} 这一小时里。`
              : `那天有 ${total} 条消息，其中 ${count} 条写在 ${time} 这一小时里。`)
          : `我在这份记录的两头各夹了一张书签，一张放在 ${first}，另一张放在 ${last}。算上这两天，共有 ${days.length} 天留下了你的文字，合计 ${total} 条消息。`,
        oneDay
          ? total === 1
            ? '如果能坐到写下那条消息的自己身边，你现在想对那时的自己说点什么？'
            : '如果重新读一遍这里收录的第一条消息，今天的你会怎么回？'
          : tied === days.length
            ? `这些日子里，每天都恰好有 ${top} 条消息。如果只能挑一天回去看看，你会选哪一天？`
            : `翻到 ${dateLabel(topDay)}，我多停了一会儿。那天你写了 ${top} 条消息，${tied > 1 ? '共有 ' + tied + ' 天并列最多' : '是这份记录里最多的一天'}。你最想重读的，也会是这一天吗？`,
        oneDay
          ? '愿明年的你，有空给那天的自己回封信。哪怕只写一句，留在这个日期旁边。这样再翻开时，就能把当时写下的话和后来的回信一起读了。'
          : '明年，若有一个问题让你惦记了很久，愿你把它连同日期一起写下来。过几个月再翻到它时，在下面添一句那时的答案。等到年末，你就能把这两行字放在一起读了。',
      ],
      sign: year + ' 年度回放',
    },
    award: {
      name: voice,
      summary: ['一天里，' + hour + ' 点这一小时', '留下了 ' + count + ' 条', '是消息最多的时段。'],
      motto: '给这一年的文字，夹一张书签。',
    },
  };
  if (letter.length) {
    report.letter.paragraphs = letter;
    report.letter.quote = '有些话，写下来才不会忘。';
    report.letter.intro = ['这里有一封信，', '留给未来的你。'];
    report.dataNote = report.dataNote.replace(
      '月度短句和信均由汇总数据生成，不含消息原文。',
      '月度短句由统计生成。信件正文由作者提供。',
    );
  }
  return report;
}

// Keep only local dates by fixed action category. Neither the phrases nor the
// evidence map are part of the statistics, generated story or CLI summary.
export function createProfileSuggestions() {
  const roles = [
    [
      'CEO',
      '掌舵人',
      'Lead',
      '你既确定战略方向，也分配资源。',
      'You set strategy and allocate resources.',
      /制定战略|确定战略方向|set (?:our |the )?strategy/i,
      /分配预算|分配资源|allocate (?:the )?(?:budget|resources)/i,
    ],
    [
      'CPO',
      '产品策划',
      'Planner',
      '你排需求优先级，也规划产品路线。',
      'You prioritize features and plan the roadmap.',
      /梳理需求|排需求优先级|确定需求优先级|prioritize (?:features|requirements)/i,
      /规划产品路线|制定产品路线|定义产品范围|(?:plan|define) (?:the )?product (?:roadmap|scope)/i,
    ],
    [
      'CTO',
      '架构师',
      'Builder',
      '你设计技术架构，也动手调整代码。',
      'You design systems and revise code.',
      /设计(?:系统|技术|服务|数据库)架构|设计接口|design (?:the )?(?:system architecture|api\b|database schema)/i,
      /重构(?:这个|这段)?(?:代码|模块|接口)|实现(?:这个)?(?:接口|功能)|修复(?:代码|接口|这个)?\s*bug|(?:refactor (?:the |this )?(?:code|module|api)|implement (?:the |this )?api|fix (?:the |this )?bug)\b/i,
    ],
    [
      'Design',
      '视觉设计',
      'Designer',
      '你打磨界面布局，也调整视觉细节。',
      'You shape layouts and refine visual details.',
      /设计(?:界面|页面|原型)|(?:调整|优化)(?:首页|页面|界面)?布局|design (?:the |a )?(?:interface|layout|prototype)/i,
      /(?:调整|优化)(?:按钮|页面|标题)?(?:配色|字体|间距)|(?:adjust|refine) (?:the )?(?:colors|spacing|typography)/i,
    ],
    [
      'Research',
      '研究员',
      'Analyst',
      '你查阅文献，也设计实验或核对数据。',
      'You review studies and investigate the evidence.',
      /检索文献|查阅文献|梳理文献|做文献综述|review (?:the )?literature/i,
      /设计实验|分析实验数据|验证假设|design (?:an |the )?experiment|analyze (?:the )?experimental data/i,
    ],
    [
      'QA',
      '质量把关',
      'Tester',
      '你补充测试用例，也检查缺陷是否重现。',
      'You write tests and check for regressions.',
      /编写测试用例|写测试用例|补充测试|写单元测试|write (?:unit tests|test cases)/i,
      /复现(?:问题|缺陷|bug)|(?:做|运行|执行)回归测试|reproduce (?:the |this )?bug|run regression tests/i,
    ],
    [
      'Writer',
      '撰稿人',
      'Author',
      '你起草文字，也反复修改表达。',
      'You draft and edit written work.',
      /起草(?:文案|文章|稿件)|撰写(?:文案|文章|报告)|draft (?:an? |the )?(?:article|report|post)/i,
      /润色(?:文案|文章|段落)|改写(?:文案|文章|段落)|(?:edit|revise) (?:an? |the )?(?:article|draft|paragraph)/i,
    ],
    [
      'Community',
      '社区联络',
      'Host',
      '你组织社区活动，也回应成员反馈。',
      'You organize events and address member feedback.',
      /组织社区活动|策划社区活动|organize (?:a )?community event/i,
      /回应(?:用户|社区)反馈|回复社区成员|respond to (?:member|community) feedback/i,
    ],
  ];
  const preferences = [
    [
      'E',
      '你偏好和他人讨论来理清思路。',
      'You think things through with others.',
      /和大家讨论|和团队讨论|与人讨论|讨论交流|讨论后再决定|与团队讨论|头脑风暴|和别人讨论|think out loud with others|discuss ideas with (?:others|my team)|brainstorm with others/i,
    ],
    [
      'I',
      '你偏好先独自思考。',
      'You prefer to think things through alone.',
      /独自思考|独立思考|自己先想清楚|一个人思考|think (?:things through )?(?:alone|on my own)|work alone/i,
    ],
    [
      'S',
      '你习惯从具体事实或实例入手。',
      'You start with facts and concrete examples.',
      /看具体例子|从具体实例入手|关注具体细节|看实际数据|关注具体事实|(?:start with|focus on) (?:concrete examples|specific facts|details)/i,
    ],
    [
      'N',
      '你习惯先看全局或探索可能性。',
      'You explore possibilities and the big picture.',
      /看整体趋势|看全局|探索新的可能性|探索可能性|从整体框架出发|关注整体趋势|explore (?:new )?possibilities|start with the big picture/i,
    ],
    [
      'T',
      '你偏好用逻辑或一致标准作决定。',
      'You base decisions on logic or consistent criteria.',
      /按逻辑做决定|用逻辑分析做决定|按逻辑决策|按逻辑做决策|依据逻辑做决策|用逻辑做决定|根据逻辑做决定|按客观标准判断|(?:make decisions|decide) based on (?:logic|objective criteria)/i,
    ],
    [
      'F',
      '你作决定时优先考虑他人的感受。',
      'You weigh how decisions affect other people.',
      /做决定时先考虑他人感受|考虑他人的感受|考虑别人的感受|考虑团队感受|考虑他人感受|consider (?:other people’s|others'|people's) feelings/i,
    ],
    [
      'J',
      '你偏好事先定好计划。',
      'You prefer to plan ahead.',
      /提前制定计划|制定计划再行动|制定计划|提前规划|提前安排好日程|plan ahead|make a plan first/i,
    ],
    [
      'P',
      '你偏好留出调整计划的空间。',
      'You keep plans flexible.',
      /灵活调整计划|边做边调整|保留选择空间|随机应变|keep (?:my )?options open|adapt as I go|keep plans flexible/i,
    ],
  ];
  const dates = new Map();
  const stated = new Set();
  const note = (key, date) => {
    if (!dates.has(key)) dates.set(key, new Set());
    dates.get(key).add(date);
  };
  function observe(date, raw) {
    // Reject quoted, pasted, hypothetical and interrogative contexts. Only
    // short standalone self-descriptions can contribute to MBTI.
    if (
      raw.length > 480 ||
      /[\r\n“”"「」『』<>?|？\x60]|(?:示例|假设|例如|如果|扮演|翻译|并非|不是|不要|不再|并不|而非)|\b(?:example|pretend|translate|if|never|not|instead)\b/i.test(
        raw,
      )
    )
      return;
    const text = raw.trim().replace(/[。.!！]+$/u, '');
    // A self-description may precede a direct request in the same message.
    const intro = text.split(/[。！!]\s*(?=请|帮我|please |help me )/i, 1)[0];
    const type =
      /^(?:我的\s*MBTI(?:\s*类型)?\s*(?:是|为|[:：])|我是|my mbti(?: type)?(?: is|\s*:)|i am (?:an? )?|i'm (?:an? )?)\s*([EI][SN][TF][JP])(?:型)?$/i.exec(
        intro,
      );
    if (type) stated.add(type[1].toUpperCase());
    if (/^(?:我|i )/i.test(text)) {
      for (const part of text.split(/[，,。；;！!]/u)) {
        const choice =
          /^(?:我(?:更|通常|向来)?(?:倾向于|喜欢|偏好|习惯|愿意|选择)(?:先)?|i (?:prefer (?:to )?|like to |choose to |usually ))(.+)$/i.exec(
            part.trim(),
          );
        if (!choice) continue;
        for (const [letter, , , pattern] of preferences) {
          if (pattern.exec(choice[1])?.[0].length === choice[1].length) note(letter, date);
        }
      }
    }
    // Only split at explicit instructions. A bare clause after a comma can
    // describe what somebody else did, e.g. “他说，设计界面”。
    for (const part of text.split(/[，,。；;！!]\s*(?=然后|再|请|帮我|then |please |help me )/i)) {
      const task = part
        .replace(/^(?:然后|再|then )\s*/i, '')
        .replace(/^(?:请你?|please )\s*/i, '')
        .replace(
          /^(?:先)?(?:帮我|我(?:要|决定|选择|负责|来|希望|想要|想)|i (?:will |choose to |want to |decided to )|help me )?(?:先)?\s*/i,
          '',
        )
        .replace(/^(设计|调整|优化|重构|实现|修复)一下/, '$1');
      for (const [label, , , , , first, second] of roles) {
        if (first.exec(task)?.index === 0) note(label + 'A', date);
        if (second.exec(task)?.index === 0) note(label + 'B', date);
      }
    }
  }
  function apply(report, lang) {
    const en = lang === 'en';
    if (!report.roles) {
      const matches = [];
      for (const [label, zhName, enName, zh, enText] of roles) {
        const a = dates.get(label + 'A'),
          b = dates.get(label + 'B');
        if (!a || !b) continue;
        const days = new Set([...a, ...b]).size;
        if (days >= 2)
          matches.push({
            days,
            role: { name: en ? enName : zhName, label, reason: en ? enText : zh },
          });
      }
      matches.sort((a, b) => b.days - a.days);
      if (matches.length && matches[0].days !== matches[1]?.days)
        report.roles = matches.slice(0, 4).map((m) => m.role);
    }
    if (report.mbti || stated.size > 1) return;
    const [self] = stated;
    let type = '';
    const reasons = [];
    for (const pair of ['EI', 'SN', 'TF', 'JP']) {
      const hits = [...pair].filter((key) => dates.has(key));
      const letter = self?.[type.length] ?? hits[0];
      if (!letter || hits.some((x) => x !== letter)) return;
      const repeated = dates.get(letter)?.size >= 2;
      if (!self && !repeated) return;
      const [, zh, enText] = preferences.find(([key]) => key === letter);
      type += letter;
      reasons.push(
        repeated
          ? en
            ? enText
            : zh
          : en
            ? 'Self-reported preference: ' + letter + '.'
            : '你自述的类型在这一维是 ' + letter + '。',
      );
    }
    report.mbti = { type, reasons };
  }
  return { observe, apply };
}
