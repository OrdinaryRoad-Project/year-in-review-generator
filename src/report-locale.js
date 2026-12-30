// Translate only the initial interface. Subsequent copy is localized where it
// is created, so arbitrary user names, memories and letters never enter a dictionary.
function reportMonth(i) {
  return globalThis.YRLocale?.en
    ? new Date(2000, i, 1).toLocaleString('en', { month: 'short' })
    : i + 1;
}

(() => {
  const lang = window.YRLocale;
  const picker = document.getElementById('reportLanguage');
  picker.value = lang.lang;
  picker.onchange = () => lang.set(picker.value);
  const get = (s) => document.querySelector(s);
  if (!lang.en) {
    // An English export embeds English date strings even when reopened in Chinese.
    if (document.documentElement.dataset.language !== 'en') return;
    document.title = '你和我的 ' + DATA.year + ' · 年度回放';
    const { yearDays, daily, peak, threads, activity } = DATA;
    const date = (key) => Number(key.slice(5, 7)) + ' 月 ' + Number(key.slice(8)) + ' 日';
    const history = get('.monthsPage .story p');
    const [first, last] = history.querySelectorAll('strong');
    first.textContent = date(yearDays[0][0]);
    last.textContent = date(yearDays.at(-1)[0]);
    history.querySelector('br').nextSibling.data = threads
      ? '你在 ' + threads.toLocaleString('en-US') + ' 个对话里，'
      : '你在这里，';
    const [run, best] = document.querySelectorAll('.streak .story p');
    run.firstChild.data =
      daily.length === 1
        ? date(daily[0][0]) + '，'
        : '从 ' + date(daily[0][0]) + ' 到 ' + date(daily.at(-1)[0]) + '，';
    best.querySelector('strong').textContent = date(yearDays.find(([, n]) => n === peak)[0]);
    get('.signal').dataset.name = activity ? '平均值背后' : '采样之间';
    get('#signalNote').textContent = activity
      ? '曲线显示有记录月份的活跃日均值和单日最高值。'
      : '采样互动展示的是示意数据。';
    return;
  }
  const labels = {
    一周与四季: 'Weekly rhythm',
    '07  /  一周与四季': '07  /  Weekly rhythm',
    '一周七天，': 'Seven days, ',
    点选星期查看消息分布: 'Select a weekday to compare activity',
    '点一下星期，看看它在四季里的位置。': 'Pick a day to see it across the year.',
    '全年消息分布，每月从周一排到周日': 'Annual activity, Monday to Sunday by month',
    无记录: 'No data',
    少: 'Low',
    多: 'High',
    对话声道: 'Channels',
    '06  /  对话声道': '06  /  Channels',
    '把对话，': 'Tune in,',
    '分开来听。': 'one tool at a time.',
    上一个来源: 'Previous source',
    切换来源: 'Switch source',
    下一个来源: 'Next source',
    点选月份查看这个来源的消息占比: 'Select a month for this source’s share',
    好友匹配与小组排行: 'Friend matches and rankings',
    好友航线: 'Friends',
    返回电台: 'Back to radio',
    '体验三位示例好友 ↗': 'Try 3 demo friends ↗',
    '邀朋友，一起登船': 'Invite friends aboard',
    '离线版可以和示例好友比排行、存合照。想邀请真实好友，请在个人中心登录并上传报告摘要。':
      'Try a ranking or save a photo with demo friends offline. To invite real friends, sign in and upload a report summary.',
    '登录后可在会客厅邀请好友。想比较年报，请在「我的年报」上传逐日和分时统计，再生成好友码或输入朋友的码。':
      'Sign in to invite friends to the lounge. To compare reports, upload daily and hourly stats in My reports, then create or enter a friend code.',
    '登录好友会客厅 ↗': 'Sign in to the lounge ↗',
    上传报告摘要: 'Upload summary',
    '好友码有效期 24 小时，仅持码好友可匹配。': 'Valid for 24 hours. Only code holders can match.',
    '会分享哪些数字？': 'What will I share?',
    '持码好友可查看年份、活跃天数、最长连续天数，以及时段、星期和季度的消息占比。':
      'Code holders see the year, active days, longest streak and message shares by time, weekday and quarter.',
    授权并生成好友码: 'Allow and create code',
    我的好友码: 'My code',
    复制好友码: 'Copy code',
    撤销好友码: 'Revoke code',
    备注名: 'Nickname',
    好友备注名: 'Friend’s nickname',
    '6 位好友码': '6-character code',
    好友码: 'Friend code',
    加入: 'Join',
    '仅限同一年，最多六人。备注只留在本页，刷新后清空。':
      'Same year only, up to six people. Local nicknames reset on refresh.',
    还差一张船票: 'Room for one more',
    '谁和你总在同一个时段出现？等朋友加入，看看你们的共同节奏，留下一张合照。':
      'Who keeps the same hours? Add friends to compare rhythms and save a photo.',
    '全球排行 →': 'Global rankings →',
    全部清空: 'Clear all',
    选择要比较的好友: 'Choose a friend to compare',
    双人契合度: 'Pair match',
    移除这位: 'Remove',
    '怎么算的？': 'How is this calculated?',
    '比较四个六小时时段、星期和季度的消息分布。每一项取各人占比的最小值再相加，最后对可比较的维度取平均。人数越多，共同部分通常越少。仅供趣味回顾。':
      'Compare message shares by six-hour block, weekday and quarter. Sum the minimum shares across members within each dimension, then average the available dimensions. Overlap tends to shrink with more people. Just for fun.',
    好友排行: 'Friends',
    选择排行项目: 'Choose a metric',
    活跃日: 'Active days',
    最长连续: 'Streak',
    晚间占比: 'Evening',
    '仅限本页成员。晚间按 18 点至午夜前的消息占比计算。同分并列，缺数据不计名次。':
      'This group only. Evening runs from 18:00 to midnight. Ties share a rank. Missing data is unranked.',
    航行合照: 'Crew photo',
    改为双人: 'Just us',
    朋友们一起乘船的纪念合照: 'Friends sailing together',
    给朋友的留言: 'Note for friends',
    写一句留言: 'Leave a note',
    '存合照 ↓': 'Save photo ↓',
    '仅保存画面中的称呼、年份、契合度和留言。':
      'Only the names, year, match and note shown are saved.',
    装饰年度海报: 'Customize poster',
    放大海报预览: 'Zoom in',
    '正在印制…': 'Printing…',
    海报印制所: 'Poster studio',
    完成: 'Done',
    装饰步骤: 'Editing steps',
    称号: 'Title',
    藏品: 'Items',
    画面: 'Art',
    数据: 'Stats',
    选一个称号: 'Pick a title',
    写一个专属称号: 'Your own title',
    短句: 'Motto',
    想留在海报上的一句话: 'A line for your poster',
    署名: 'Name',
    '选填昵称，公开分享时可见': 'Optional · Visible when shared',
    用收藏柜所选: 'Use collection',
    清空: 'Clear',
    '点选或取下藏品，最多三件': 'Add or remove up to three items',
    藏品排版: 'Item layout',
    换一幅插画: 'Change illustration',
    选择插画: 'Choose art',
    挑一张色纸: 'Pick a paper',
    选择色纸: 'Choose paper',
    '插画由 OpenAI ImageGen 生成，仅供非商用分享。':
      'OpenAI ImageGen illustration. Noncommercial sharing only.',
    默认三项: 'Defaults',
    '按点选顺序印上数据，最多三项': 'Pick up to three stats in order',
    '数据随图分享。日均按活跃日计，Token 为记录值。':
      'Stats appear on the shared image. Averages use active days. Tokens use recorded usage.',
    在海报上显示数据: 'Show stats on poster',
    '自选数据 ›': 'Pick stats ›',
    清空选择: 'Clear all',
    还原: 'Reset',
    换一套: 'Shuffle',
    保存海报: 'Save',
    全球排行: 'Global rankings',
    '查看当前榜单 ↓': 'See standings ↓',
    'Agent 工具': 'Tool',
    排行指标: 'Metric',
    模型系列: 'Model family',
    '刷新': 'Refresh',
    我的记录: 'My record',
    用昵称上榜: 'Join with nickname',
    退出此榜: 'Leave ranking',
    公开排名: 'Public rankings',
    '同年、同工具、同指标比较，按数值从高到低排序，同分并列。仅统计自愿参与的用户，缺失数据不计入。':
      'Entries for the same year, tool and metric are ranked highest first. Ties share a rank. Only volunteers with data count.',
    我的活跃日历: 'My activity',
    每日消息热力图: 'Daily message heatmap',
    常用模型系列: 'Top model families',
    '年度角色、MBTI 与协作风格': 'Role, MBTI and work style',
    选择罗盘视图: 'Select compass view',
    岗位侧写: 'Role',
    协作风格: 'Work style',
    点按查看罗盘下一项说明: 'Next compass insight',
    不同场景里的你: 'Your roles',
    '选择四组 MBTI 偏好': 'Choose four MBTI preferences',
    查看年度统计: 'Yearly stats',
    '选择已有的 MBTI 类型': 'Choose a known MBTI type',
    选择类型: 'Pick type',
    还原推测: 'Restore guess',
    年度成就收藏柜: 'Collection',
    定制卡片: 'Edit card',
    放大预览藏品卡: 'Enlarge collection card',
    放大预览: 'Enlarge',
    藏品卡预览: 'Card preview',
    关闭预览: 'Close preview',
    藏品卡: 'Collection card',
    你的年度收藏柜: 'Your collection',
    卡片标题: 'Card title',
    '选 MBTI': 'MBTI',
    岗位: 'Role',
    风格: 'Style',
    上一件藏品: 'Previous item',
    下一件藏品: 'Next item',
    上滑换一件: 'Swipe for next',
    '点选纪念物，查看获得原因': 'Select an item for its story',
    看罗盘: 'Compass',
    保存藏品卡: 'Save card',
    回看这一幕: 'Revisit',
    字里行间: 'Between lines',
    '08  /  字里行间': '08  /  Between lines',
    '有时一句话，': 'A quick note',
    '有时一长段。': 'or a long read?',
    '点选区间，查看占比': 'Select a range for its share',
    '示意数据，每隔十个点抽取一个点，曲线平缓。':
      'Sampling every tenth point gives a smooth curve.',
    示意数据: 'Demo',
    展开全部采样点: 'Show all points',
    年度回放: 'Year in Review',
    播放背景音乐: 'Play music',
    播放或暂停原创配乐: 'Play or pause music',
    音乐关: 'Off',
    年度收藏柜: 'Collection',
    'B 面 · 年度特写': 'Side B · Highlights',
    '翻到 B 面，查看年度特写': 'Flip to Side B for highlights',
    'B 面': 'Side B',
    目录: 'Menu',
    把这一年倒带: 'Rewind',
    '限定放送  ·  个人年终报告': 'Special edition  ·  Year in Review',
    你和我的: 'Our year',
    开启回放: 'Play recap',
    '戴蓝耳机的猫坐在橙红色随身听上，飞过海面':
      'A cat in blue headphones flies over the sea on a red cassette player',
    '01  /  留声日历': '01  /  Calendar',
    我们聊了: 'We chatted on',
    '天。': 'days.',
    从: 'From',
    到: 'to',
    留下了: 'you sent',
    '文字消息。': ' messages.',
    按有记录的自然日统计: 'Counting calendar days with messages',
    '点选月份，翻看当月记录': 'Pick a month to revisit it',
    夹进回信: 'Pin to letter',
    '去拆信 ↗': 'Read letter ↗',
    有记录的月份和消息条数: 'Active months and messages',
    '02  /  最长连续记录': '02  /  Longest streak',
    连续: 'For',
    天: 'days',
    '每天都见。': 'in a row.',
    '日历上每天都有你发来的消息。': 'You sent messages every day.',
    最热闹的是: 'Your busiest day was',
    '这一天，你发了': 'You sent',
    '消息。': ' messages.',
    上一段日期: 'Previous dates',
    下一段日期: 'Next dates',
    日: 'Su',
    一: 'Mo',
    二: 'Tu',
    三: 'We',
    四: 'Th',
    五: 'Fr',
    六: 'Sa',
    连续记录中的每日消息数: 'Daily messages in this streak',
    '03  /  一天里的你': '03  /  Around the clock',
    点选小时查看消息数: 'Pick an hour to see messages',
    '夕阳映在海面，耳机小猫倚着列车的窗': 'A cat in headphones watches sunset from a train',
    '04  /  年度单曲': '04  /  Track of the year',
    有: 'And',
    '，你只发了这个词。': ' contained just this word.',
    你的三张主题歌单: 'Your three playlists',
    '05  /  关键词歌单': '05  /  Keyword playlist',
    '你的年度歌单，': 'One playlist,',
    '有三种曲风。': 'three moods.',
    选择关键词歌单: 'Choose a keyword playlist',
    '含该词的消息条数 · 同一条可入选多项':
      'Messages per keyword · Each message can count more than once',
    两次回望: 'Two memories',
    '11  /  月度连载': '11  /  Month by month',
    小猫用放大镜对照纸上的两条曲线: 'A cat compares two curves with a magnifying glass',
    那封年末的信: 'Your letter',
    拆开回信: 'Open letter',
    '月光下，小猫身旁的信封贴着红色火漆': 'A cat beside a wax-sealed envelope in moonlight',
    领取年度海报: 'Your poster',
    '13  /  年末留影': '13  /  Snapshot',
    装饰海报: 'Edit poster',
    保存: 'Save ',
    年度: 'yearly ',
    海报: 'poster',
    '翻到 B 面': 'Side B',
    从头再听一遍: 'Play again',
    重听: 'Replay',
    我的年度回放: 'My year in review',
    条消息: 'Messages',
    天连续记录: 'Day streak',
    年度留影: 'Snapshot',
    给年末的你: 'Dear you,',
    '· 年度特写': '· Highlights',
    登录与回看: 'Sign in & revisit',
    返回: 'Back',
    '登录个人中心后可上传统计摘要、合并工具数据或匹配好友。离线阅读无需登录，打开生成器的「个人中心」即可导入这份报告，日后在本机回看。':
      'Sign in to upload summaries, merge tools or match friends. For offline reading, import this report into the generator’s local library and revisit it on this device.',
    知道了: 'Got it',
    '夜航电台，上下滚动或点选频率切换特写':
      'Night radio. Scroll or pick a frequency for highlights.',
    年度特写: 'Highlights',
    夜航电台: 'Night radio',
    选择特写: 'Select highlight',
    上一条特写: 'Previous highlight',
    上下滑动调频: 'Swipe to tune',
    下一条特写: 'Next highlight',
    '好友匹配 · 排行': 'Friends & rankings',
    回放目录: 'Chapters',
    数据说明: 'Data & language',
    这盘磁带录下了什么: 'About this replay',
    '协作风格按活跃时段、日间分布、会话均值和来源数量生成，点选各项查看计算依据。这是一份年度趣味记录，不是心理测验。纪念物只根据这份报告中的记录和回信生成。':
      'Work style uses active hours, daily distribution, average chat length and source count. Select a stat for details. This is a playful recap with no psychological assessment. Keepsakes come from your records and letter.',
    '插画由 ImageGen 创作，配乐由 Sound 生成。滚动动画使用 GSAP 和 ScrollTrigger，全部资源均已内嵌。默认插画、纹理与配乐仅可随生成器和年报非商用使用、分享，不可单独分发。':
      'Illustrations by ImageGen, music by Sound, motion by GSAP and ScrollTrigger. All assets are embedded. The default art, textures and music are for noncommercial use and sharing with the generator or report only. Separate distribution is prohibited.',
    定位章节: 'Jump to chapter',
    向上滑动: 'Swipe up',
    我的报告: 'My reports',
    关闭: 'Close',
    叠加其他工具的记录: 'Add other tools',
    '勾选同年、同时区的报告。合并会另存一份，更新电台、热力图与排行数据，原报告保持不变。':
      'Select reports from the same year and time zone. A new copy updates radio, heatmaps and rankings. Originals are preserved.',
    合并并保存: 'Merge & save',
    切回原报告: 'Original report',
    '上传和合并都不会自动上榜。': 'Uploading and merging never enroll you automatically.',
    '个人中心 · 管理报告 ↗': 'Manage reports ↗',
    'Token 用量': 'Token usage',
    '09  /  Token 用量': '09  /  Token usage',
    '这一年，用了': 'This year you used',
    '切换 Token 来源': 'Switch token source',
    '用量明细 ↗': 'Usage details ↗',
    点选各月查看数据: 'Pick a month for details',
    输入: 'Input',
    输出: 'Output',
    平均值背后: 'Behind the average',
    采样之间: 'Between samples',
    '。': '.',
    '，': ', ',
  };
  const { year, yearDays, daily, hour, song, peak, total, threads, songOnly, songHits } = DATA;
  const fmt = (n) => n.toLocaleString('en-US');
  const date = (k) =>
    new Date(k + 'T00:00:00Z').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  const first = date(yearDays[0][0]),
    last = date(yearDays.at(-1)[0]);
  const day = date(yearDays.find(([, n]) => n === peak)[0]);
  const span = date(daily[0][0]) + (daily.length === 1 ? '' : ' – ' + date(daily.at(-1)[0]));
  document.title = year + ' · Year in Review';
  get('#book').setAttribute('aria-roledescription', 'Year in Review');
  get('.cover h1').setAttribute('aria-label', 'Our ' + year);
  get('.monthsPage').dataset.name = yearDays.length + ' active days';
  get('.streak').dataset.name = daily.length + ' days in a row';
  get('.dusk').dataset.name = 'At ' + hour + ':00';
  get('.single').dataset.name = 'Track of the year “' + song + '”';
  get('.monthsPage .story p').innerHTML =
    'From <strong>' +
    first +
    '</strong> to <strong>' +
    last +
    '</strong>,<br>' +
    (threads ? 'across ' + fmt(threads) + (threads === 1 ? ' chat,<br>' : ' chats,<br>') : '') +
    'you sent <strong>' +
    fmt(total) +
    '</strong> messages.';
  const [run, best] = document.querySelectorAll('.streak .story p');
  run.innerHTML = span + '<br>You sent messages every day.';
  best.innerHTML =
    'Your busiest day was <strong>' +
    day +
    '</strong>.<br>You sent <strong>' +
    fmt(peak) +
    '</strong> messages.';
  get('.single .song').textContent = '“' + song + '”';
  const line = get('.single .story p');
  line.replaceChildren();
  const strong = (n) => {
    const el = document.createElement('strong');
    el.textContent = fmt(n);
    return el;
  };
  line.append(
    strong(songHits),
    ' messages included “' + song + '”.',
    document.createElement('br'),
    strong(songOnly),
    ' contained just this word.',
  );
  get('#loopTxt').textContent = 'Play 12× “' + song + '”';
  get('.cardEnd b').textContent = year + ' / Coastal Radio';
  get('#cabinet .vaultCaption small').firstChild.data = year + ' souvenirs  ';
  get('#crewYear').textContent = 'Ticket / ' + year;
  get('#worldYear').textContent = year + ' / Yearly rankings';
  const facts = get('#notes p:nth-of-type(2)');
  facts.textContent =
    year +
    ' · ' +
    yearDays[0][0].slice(5) +
    ' — ' +
    yearDays.at(-1)[0].slice(5) +
    ' · ' +
    (facts.textContent.match(/UTC[+-]\d\d:\d\d/)?.[0] || '') +
    '. Days with messages count as active. Hours use send times. A keyword counts once per message. ';
  const note = document.createElement('span');
  note.id = 'signalNote';
  note.textContent = DATA.activity
    ? 'The chart compares active-day means and daily peaks. '
    : 'The sampling demo uses simulated data. ';
  facts.append(note, 'Sources may share active days. Blank dates have no supplied records.');
  for (const el of document.querySelectorAll(
    '.brand b,.intro,.single .story,.labelTop,.signal .story,.details .story h2,.details .story .lineQuote,.details .story p,.night .story h2,.night .story p,.night .story blockquote,.night .eyebrow,.cardWord,.cardline,#post p,#post blockquote,#post .sign,#notes p:first-of-type,.end .story h2,.end .story p',
  ))
    el.setAttribute('data-no-i18n', '');
  get('.single .eyebrow').textContent = '04 / Track of the year';
  for (const el of document.querySelectorAll('[data-name]'))
    if (Object.hasOwn(labels, el.dataset.name)) el.dataset.name = labels[el.dataset.name];
  get('#save').download = 'My-' + year + '-' + DATA.award + '.png';
  get('#saveShelf').download = 'My-' + year + '-collection.png';
  get('#pressroom a[download]')?.setAttribute('download', 'My-' + year + '-poster.png');
  lang.translate(document.body, labels);
})();
