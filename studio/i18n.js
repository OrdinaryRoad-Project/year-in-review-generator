// Only translate the editor chrome. Form values, imported titles and JSON are user data.
const studioLocale = (() => {
  const locale = window.YRLocale;
  const labels = {
    互动年报生成器: 'Year in Review Generator',
    '离线版 · 仅在本机处理': 'Offline · Processed locally',
    '在线版 · 本机处理': 'Online · Processed locally',
    个人中心: 'My reports',
    '沿着海岸向上滑，重温一年的对话，拆开年末来信。':
      'Swipe up along the coast, revisit a year of conversations and open your letter.',
    '体验完整示例 ↗': 'Explore the demo ↗',
    '下载离线生成器 ↓': 'Download the offline editor ↓',
    '文件在浏览器内解析。处理敏感记录时，可先下载，再断网打开。':
      'Files stay in your browser. For sensitive records, download the editor and open it offline.',
    选择数据格式: 'Choose an input format',
    多工具导入: 'Import chats',
    导入文案与统计: 'Story and stats',
    消息记录: 'Chat files',
    '可多选 JSON / JSONL': 'One or more JSON / JSONL files',
    下载样例: 'Get sample',
    '支持 Codex、Claude Code、Gemini CLI、OpenCode、Copilot CLI、ChatGPT 和通用消息格式。按东八区统计。':
      'Accepts Codex, Claude Code, Gemini CLI, OpenCode, Copilot CLI, ChatGPT and generic messages. All times use UTC+8.',
    年份: 'Year',
    来源名称: 'Source',
    '根据授权文字在本机分析协作岗位和 MBTI（线索不足时略过）':
      'Use authorized text locally to suggest a role and MBTI when evidence allows',
    年度词: 'Top word',
    歌单关键词: 'Playlist keywords',
    '12 个词，用逗号分隔': '12 unique words, up to 5 characters each, separated by commas',
    给未来的自己写一封信: 'Write to your future self',
    选填: 'Optional',
    文案文件: 'Story file',
    '下载 report.json': 'Download report.json',
    统计文件: 'Stats file',
    '下载 stats.json': 'Download stats.json',
    '用配套的 JSON 文件自定义每一章节。文案与统计的年份、关键词和时区应一致。无需导入原始消息。':
      'Customize each chapter with two JSON files. Use the same year, keywords and time zone in both. No raw messages needed.',
    生成后将这份年报存入本机个人中心: 'Save a copy in My reports on this device',
    生成并预览: 'Preview',
    '下载年报 HTML': 'Download HTML',
    '导出文案 JSON': 'Export story JSON',
    '导出统计 JSON': 'Export stats JSON',
    '分享前请核对文案、来源与统计。含默认素材的年报仅限非商用。':
      'Check the story, sources and stats before sharing. Reports with the included media are for noncommercial use only.',
    虚构示例: 'Fictional demo',
    上次生成: 'Last preview',
    '向上滑动预览 ↑': 'Swipe up to preview ↑',
    互动年报预览: 'Year in review preview',
    '已登录 · 会客厅': 'Signed in · Lounge',
    登录: 'Sign in',
    模拟登录: 'Demo sign-in',
    '← 返回生成器': '← Editor',
    历史报告: 'Saved reports',
    共: 'Total',
    '份 · 仅保存在当前浏览器': '· Stored only in this browser',
    '＋ 导入 HTML': '＋ Import HTML',
    按年份筛选: 'Filter by year',
    '清除浏览器数据会移除本地报告，请下载备份。仅回看来源可信的文件。':
      'Clearing browser data deletes your reports. Download backups first. Only open files you trust.',
    回看: 'Play',
    编辑: 'Edit',
    下载: 'Download',
    删除: 'Delete',
    编辑报告: 'Edit report',
    '名称和分类仅用于归档，报告原文保持不变。':
      'The name and category apply only to the archive. The original file stays unchanged.',
    名称: 'Name',
    报告类型: 'Report type',
    选择时期: 'Choose a period',
    取消: 'Cancel',
    保存: 'Save',
    '删除报告？': 'Delete this report?',
    '仅移除当前浏览器中的这份报告，已下载的文件会保留。':
      'This removes the report from this browser only. Downloaded files will stay on your device.',
    确认删除: 'Confirm deletion',
    '← 历史报告': '← Saved reports',
  };
  const original = Object.fromEntries(Object.entries(labels).map(([zh, en]) => [en, zh]));
  const fields = ['source', 'word', 'terms'].map((id, i) => {
    const input = document.getElementById(id);
    const english = [
      'My notes',
      'Go',
      'art, idea, write, photo, run, music, trip, read, plan, code, learn, film',
    ][i];
    const chinese = input.defaultValue;
    let edited = false;
    input.addEventListener('input', () => {
      edited = true;
    });
    return () => {
      if (!edited && (input.value === english || input.value === chinese))
        input.value = locale.t(chinese, english);
    };
  });
  function render(onSwitch) {
    const dict = locale.en ? labels : original;
    locale.translate(document.body, dict, { force: true });
    document.title = locale.t(
      '互动年报生成器 · year-in-review-generator',
      'Year in Review Generator',
    );
    const letter = document.getElementById('letter');
    letter.setAttribute('aria-label', locale.t('信的正文', 'Letter text'));
    letter.placeholder = locale.t(
      '每行一段。留空时，根据统计自动写一封短信。',
      'One paragraph per line. Leave blank for a short letter based on your stats.',
    );
    for (const button of document.querySelectorAll('.studioLang')) {
      locale.languageIcon(button, (lang) => {
        locale.set(lang, { reload: false });
        render(onSwitch);
        onSwitch();
      });
    }
    // After a report is generated its defaults are part of the input, too.
    if (
      !document.querySelector('#download[href]') &&
      !document.getElementById('generate').disabled
    ) {
      for (const update of fields) update();
    }
    document.querySelector('#siteLinks a').href = './demo/?lang=' + locale.lang;
  }
  return { init: render, labels };
})();
