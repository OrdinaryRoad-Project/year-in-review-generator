// Render the fixed importer diagnostics in English without exposing file names or record data.
// Keep all dependencies inside this function for the single-file browser build.
export function englishError(message) {
  const messages = {
    '字体裁剪失败。': 'Font subsetting failed.',
    '请先选择消息记录文件。': 'Choose a chat file first.',
    '请先选择文案文件。': 'Choose a story file first.',
    '请先选择统计文件。': 'Choose a stats file first.',
    '文案文件需要使用 UTF-8 编码和有效的 JSON 格式。':
      'The story file must contain valid UTF-8 JSON.',
    '统计文件需要使用 UTF-8 编码和有效的 JSON 格式。':
      'The stats file must contain valid UTF-8 JSON.',
    '请选择 2000 至 2199 年。': 'Choose a year from 2000 to 2199.',
    '请填写 12 个不同的关键词，每个最多 5 个字。':
      'Enter 12 distinct keywords of up to 5 characters each.',
    '信件最多 24 段，每段不超过 500 字。': 'Use up to 24 paragraphs of 500 characters each.',
    '读取失败，请重新选择。': 'Cannot read this file. Select it again.',
    '未找到可统计的用户文字消息，请检查导出格式。':
      'No user messages found. Check the export format.',
    '当年还没有可用的消息记录。': 'No messages found for this year.',
    '请先统计至少一个关键词，再生成三张歌单。':
      'Count at least one keyword before generating playlists.',
    '来源最多 12 个字。': 'Use up to 12 characters for the source.',
    '年度单曲最多 3 个字。': 'Use up to 3 characters for the top word.',
    'time 需要带时区的 ISO 日期时间': 'time must be an ISO date and time with a time zone.',
    'time 中的日期、时间或时区无效': 'Invalid date, time or time zone in time.',
    'year 需要公历年份': 'year must be a Gregorian year.',
    'offsetMinutes 需要小于一天的整数分钟偏移量':
      'offsetMinutes must be a whole number of minutes less than a day in magnitude.',
    'agent 请使用公开简称，最多 20 个字，可含字母、数字、空格、+、_、-':
      'Use a public tool name for agent. Use up to 20 characters from letters, numbers, spaces, +, _ and -.',
    'text 需要字符串': 'text must be a string.',
    'conversation 需要字符串或安全整数': 'conversation must be a string or a safe integer.',
    '一份年报最多支持 64 种 agent 标签': 'A report supports up to 64 agent labels.',
    '无效的 JSON': 'Invalid JSON.',
    '无效的 JSON。': 'Invalid JSON.',
    '不支持的导入格式。': 'Unsupported import format.',
    '无法识别记录格式。请使用受支持的会话导出或标准消息。':
      'Unknown format. Use a supported chat export or a standard message.',
    '记录与所选格式不一致。': 'This record does not match the selected format.',
    '记录缺少有效时间，请使用带时区的日期时间。': 'Add a valid timestamp with a time zone.',
    '用户消息正文需要字符串。': 'User message text must be a string.',
    '会话标识需要字符串或安全整数。': 'Conversation IDs must be strings or safe integers.',
    '工具名称需要字符串。': 'Tool names must be strings.',
    'Token 计数需要非负安全整数。': 'Token counts must be nonnegative safe integers.',
    'usage 需要包含 Token 计数的对象。': 'usage must be an object containing token counts.',
    'cumulative 需要布尔值。': 'cumulative must be true or false.',
    'Token 记录标识需要字符串或安全整数。': 'Token record IDs must be strings or safe integers.',
    'Token 记录需要带时区的 time。': 'Provide a time zone in the time field of each token record.',
    '用户消息的文本块格式不正确。': 'Invalid text blocks in a user message.',
    'ChatGPT 记录缺少当前分支。': 'The ChatGPT export has no active branch.',
    'ChatGPT 当前分支不完整或存在循环。':
      'The active ChatGPT branch is incomplete or contains a loop.',
    '标准消息需要带时区的 time。':
      'Include a time zone in the time field of each standard message.',
    '导入需要 UTF-8 JSON 或 JSONL 文本。': 'Import UTF-8 JSON or JSONL text.',
    '请为 Token 来源使用公开的工具简称。': 'Use a short public tool name for the token source.',
    'Token 记录需要带时区的时间。': 'Include a time zone in the token timestamp.',
    'Token 时间无效。': 'Invalid token timestamp.',
    'Token 总数超过安全整数范围。': 'Total tokens exceed the safe integer limit.',
    '一份报告最多支持 64 个 Token 来源。': 'A report supports up to 64 token sources.',
    '记录的用量字段不在标准 usage 中，已跳过该用量。':
      'Skipped counts outside the standard usage object.',
    '用量无法识别，已跳过。请提供总量或完整的输入与输出。':
      'Skipped incomplete usage. Provide a total or both input and output counts.',
    '用量缺少时间，已跳过。': 'Skipped usage without a timestamp.',
    '用量含有额外字段，仅使用已识别的计数。': 'Only recognized usage fields were counted.',
    '累计用量缺少会话标识，已跳过。请保留会话头或提供 conversation。':
      'Skipped cumulative usage without a session ID. Keep the session header or supply conversation.',
    '累计用量缺少会话标识或完整计数，已改用单次用量。':
      'Used per-event counts because cumulative data lacks a session ID or complete counts.',
    '用量无法识别，请检查 Codex 导出格式。': 'Unknown usage format. Check the Codex export.',
    '非用户角色的通用用量已跳过。请另附标准 usage 事件。':
      'Skipped generic usage for non-user roles. Supply a standard usage event.',
    '通用用量格式无法识别，请提供标准 usage 对象。':
      'Unknown generic usage format. Supply a standard usage object.',
    'roles 中的协作角色名称不能重复': 'Role names must be unique.',
    无效日期或与报告年份不符: 'Invalid date or date outside the report year.',
    每日与每小时的消息总数不一致: 'Daily and hourly message totals differ.',
    工具名称重复或为空: 'Tool names must be unique and nonempty.',
    工具月度与全年消息数不一致: 'Monthly and annual tool totals differ.',
    工具的活跃日与月度数据不一致: 'Active days for this tool do not match its monthly counts.',
    工具会话计数超出范围: 'Tool conversation count out of range.',
    工具日期与活跃日不一致: 'Tool dates do not match active days.',
    工具逐日计数超出每日记录: 'Tool counts exceed daily totals.',
    工具逐日与月度数据不一致: 'Daily and monthly tool counts differ.',
    工具每小时计数不一致: 'Inconsistent hourly tool counts.',
    各工具合计与每日记录不一致: 'Combined tool counts differ from daily totals.',
    工具会话数与总数不一致: 'Conversation counts by tool differ from the total.',
    'Token 来源重复或为空': 'Token sources must be unique and nonempty.',
    'Token 月度与总量不一致': 'Monthly token counts differ from the total.',
    'Token 分项与总量不一致': 'Token breakdown differs from the total.',
    模型缺少对应的工具记录: 'Missing tool record for a model.',
    工具模型系列重复: 'Duplicate model family for a tool.',
    模型响应次数超出范围: 'Model response count out of range.',
    '模型 Token 计数超出工具记录': 'Model token count exceeds the tool total.',
    '消息长度、字符数或问号计数不一致':
      'Inconsistent message lengths, character counts or question mark counts.',
    消息或会话计数不一致: 'Inconsistent message or conversation counts.',
    歌单关键词计数缺失或超出范围: 'Playlist keyword count missing or out of range.',
    模板有未替换的标记: 'Unresolved template marker.',
    '文案文件需要是可读取的 UTF-8 JSON。': 'Provide a readable UTF-8 JSON story file.',
    '统计文件需要是可读取的 UTF-8 JSON。': 'Provide a readable UTF-8 JSON stats file.',
    '侧写文件需要是可读取的 UTF-8 JSON。': 'Provide a readable UTF-8 JSON profile file.',
    '--profiles 与 --no-profiles 不能同时使用。': 'Use either --profiles or --no-profiles.',
    '--profiles 仅接受包含 roles 或 mbti 的侧写对象。':
      '--profiles accepts only a JSON object with roles, mbti or both.',
    '输出文件须为 .html': 'Output must be an .html file.',
    '--year 需要 2000 至 2199 之间的四位年份':
      '--year must be a four-digit year from 2000 to 2199.',
    '--offset 需要 -720 至 840 之间的整数分钟数':
      '--offset must be an integer from -720 to 840 minutes.',
    '--source 请填写 1 至 12 个字': '--source must contain 1 to 12 characters.',
    '--word 请填写 1 至 3 个字': '--word must contain 1 to 3 characters.',
    '--terms 请提供 12 个不同的关键词，每个最多 5 个字':
      '--terms requires 12 distinct keywords of up to 5 characters each.',
    '--letter 需要 UTF-8 文本文件 .txt': '--letter requires a UTF-8 .txt file.',
    '信件需要 1 至 24 段，每段不超过 500 字。':
      'Use 1 to 24 paragraphs of up to 500 characters each.',
    '输入清单过大，请拆成多份清单。': 'Input list too large. Split it into smaller lists.',
    '输入清单必须是可读取的 UTF-8 JSON 文件。':
      'The input list must be a readable UTF-8 JSON file.',
    '输入清单应为非空的文件路径数组。': 'Provide a nonempty array of file paths in the input list.',
    '仅支持普通文件，不能读取目录。':
      'Only regular files are supported. Choose a file instead of a directory.',
    '无法读取文件，请确认文件路径和访问权限。':
      'Cannot read the file. Check the path and permissions.',
    '输出文件不能与输入、配置、统计或生成器相同':
      'Choose an output distinct from the input, config, stats and generator files.',
    '输出文件已存在，如需替换请加 --force': 'Output exists. Use --force to replace it.',
    '请检查仓库根目录的 year-in-review-generator.html 是否完整。':
      'Check that year-in-review-generator.html is intact in the repository root.',
    '文案或统计格式有误，请对照 schema 目录中的格式说明。':
      'Invalid story or stats. Check the schemas in the schema directory.',
    'song.word 需要非空字符串': 'song.word must be a nonempty string.',
    '请检查 albums 中的 terms 字符串数组': 'Check the terms string arrays in albums.',
    '配置文件不是有效的 JSON': 'Invalid JSON configuration.',
  };
  const lookup = (key) => (Object.hasOwn(messages, key) ? messages[key] : key);
  if (message.startsWith('Token 用量提示：')) {
    const reasons = message.slice('Token 用量提示：'.length).split(/(?<=。)(?=\d+ 条)/);
    return (
      'Token usage notes: ' +
      reasons
        .map((reason) => reason.replace(/^(\d+) 条(.+)$/, (_, n, text) => n + ' × ' + lookup(text)))
        .join(' ')
    );
  }
  const text = message
    .replace(/^第 (\d+) 份文件，/, 'File $1: ')
    .replace(/^第 (\d+) 份输入，/, 'Input $1: ')
    .replace(/输入第 (\d+) 行，/, 'Line $1: ')
    .replace(/记录第 (\d+) 项，/, 'Record $1: ')
    .replace(/^输入清单第 (\d+) 项需要/, 'Input list item $1 requires ')
    .replace(/^输入清单需要/, 'Input list requires ')
    .replace(/^第 (\d+) 份输入需要/, 'Input $1 requires ')
    .replace(
      '一个明确的 .jsonl、.ndjson、.json 或 .txt 文件路径。',
      'an explicit .jsonl, .ndjson, .json or .txt file path.',
    )
    .replace(
      /第 (\d+) 份输入过大，请分成小文件或转换为每行一条记录的 JSONL。/,
      'Input $1 is too large. Split the file or use JSONL with one record per line.',
    )
    .replace(
      /^无法访问文件，请检查输入、配置和输出位置（(\w+)）。/,
      'Check access to the input, config and output paths ($1).',
    )
    .replace(
      /^回信正文只有 (\d+) 段，引用位置 letter.citation.after 不能超过 \d+。/,
      'letter.citation.after cannot exceed the paragraph count ($1).',
    )
    .replace(/^模板缺少字段 /, 'Missing template field: ')
    .replace(/^请检查 JSON 格式及长度限制，字段 /, 'Check JSON format and length limits for ')
    .replace(
      /^Check JSON format and length limits for 根对象 /,
      'Check JSON format and length limits for the root object ',
    );
  const prefix = text.match(/^(?:(?:File|Input|Line|Record) \d+: )+/)?.[0] || '';
  return prefix + lookup(text.slice(prefix.length));
}
