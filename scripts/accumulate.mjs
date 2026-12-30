// Normalize equivalent offsets, keeping the original subsecond precision for deduplication.
function instant(value) {
  const match =
    typeof value === 'string' &&
    /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:?\d{2})$/i.exec(value);
  if (!match) throw new Error('time 需要带时区的 ISO 日期时间');
  const [, day, minute, second = '00', fraction = '', zone] = match;
  const wallTime = day + 'T' + minute + ':' + second;
  const local = Date.parse(wallTime + 'Z');
  const utc = Date.parse(wallTime + zone);
  if (
    !Number.isFinite(local) ||
    !Number.isFinite(utc) ||
    new Date(local).toISOString().slice(0, 10) !== day
  ) {
    throw new Error('time 中的日期、时间或时区无效');
  }
  return [utc, fraction.replace(/0+$/, '')];
}

export function checkPeriod(year, offsetMinutes) {
  if (!Number.isInteger(year) || year < 1 || year > 9999) throw new Error('year 需要公历年份');
  if (!Number.isInteger(offsetMinutes) || Math.abs(offsetMinutes) >= 1440) {
    throw new Error('offsetMinutes 需要小于一天的整数分钟偏移量');
  }
}

// Only public display labels enter reports. Never fall back to a path or session ID.
const agentNames = new Map(
  [
    'Codex',
    'WorkBuddy',
    'Claude Code',
    'Gemini CLI',
    'OpenCode',
    'ChatGPT',
    'GitHub Copilot',
    'Copilot CLI',
    'Claude',
    'Gemini',
    'Cursor',
    'Cline',
    'Roo Code',
    'Kilo Code',
    'Windsurf',
    'Qwen Code',
    'DeepSeek',
    'DeepSeek Harness',
    'Aider',
    'Kiro',
    'TRAE',
    'Goose',
  ].map((name) => [name.toLowerCase().replaceAll(' ', ''), name]),
);

function agentLabel(value) {
  if (value == null) return '未标注';
  const name = typeof value === 'string' ? value.trim().replace(/ +/g, ' ') : null;
  if (name === '') return '未标注';
  if (!name || !/^[\p{L}\p{N}][\p{L}\p{N} _+-]{0,19}$/u.test(name)) {
    throw new Error('agent 请使用公开简称，最多 20 个字，可含字母、数字、空格、+、_、-');
  }
  return agentNames.get(name.toLowerCase().replace(/[ _-]+/g, '')) ?? name;
}

// Consume one NDJSON record at a time so callers can stream files.
// The CLI supplies a digest to bound memory usage for long messages.
export function createAccumulator(
  { year, offsetMinutes, word, terms, observe },
  keyFor = JSON.stringify,
) {
  const days = new Map();
  const hits = new Map([...terms].map((term) => [term, 0]));
  const hours = Array(24).fill(0);
  const seen = new Set();
  const agents = new Map();
  const lengths = [0, 0, 0, 0];
  let characters = 0;
  let questions = 0;
  let songHits = 0;
  let songOnly = 0;
  let lineNumber = 0;

  function addRecord(row) {
    if (typeof row?.text !== 'string') throw new Error('text 需要字符串');
    const { text } = row;
    if (!text.trim()) return;
    const [utc, fraction] = instant(row.time);
    const local = new Date(utc + offsetMinutes * 60_000);
    if (local.getUTCFullYear() !== year) return;

    let id = row.conversation ?? null;
    if (typeof id === 'string' && !id.trim()) id = null;
    if (id !== null && typeof id !== 'string' && !Number.isSafeInteger(id)) {
      throw new Error('conversation 需要字符串或安全整数');
    }
    const name = agentLabel(row.agent);
    const label = name.toLowerCase();
    const key = keyFor([label, utc, fraction, text, id]);
    if (seen.has(key)) return;
    if (!agents.has(label)) {
      if (agents.size >= 64) throw new Error('一份年报最多支持 64 种 agent 标签');
      agents.set(label, {
        name,
        total: 0,
        days: new Map(),
        hours: Array(24).fill(0),
        threads: new Set(),
        monthly: Array(12).fill(0),
      });
    }
    seen.add(key);
    const agent = agents.get(label);
    const date = local.toISOString().slice(0, 10);
    observe?.(date, text);
    agent.total++;
    agent.days.set(date, (agent.days.get(date) ?? 0) + 1);
    agent.hours[local.getUTCHours()]++;
    agent.monthly[local.getUTCMonth()]++;
    if (id === null) agent.threads = null;
    else agent.threads?.add(keyFor(id));

    days.set(date, (days.get(date) ?? 0) + 1);
    hours[local.getUTCHours()]++;
    let length = 0;
    for (const point of text) if (!/\s/u.test(point)) length++;
    characters += length;
    lengths[length <= 10 ? 0 : length <= 50 ? 1 : length <= 200 ? 2 : 3]++;
    if (/[?？]/u.test(text)) questions++;
    if (text.includes(word)) songHits++;
    if (text.trim() === word) songOnly++;
    for (const term of terms) {
      if (text.includes(term)) hits.set(term, hits.get(term) + 1);
    }
  }

  function addLine(raw) {
    lineNumber++;
    const line = raw.trim();
    if (!line) return;
    try {
      let row;
      try {
        row = JSON.parse(line);
      } catch {
        throw new Error('无效的 JSON');
      } // Never echo input lines on parse errors.
      addRecord(row);
    } catch (error) {
      throw new Error('输入第 ' + lineNumber + ' 行，' + error.message);
    }
  }

  function result() {
    const groups = Array.from(agents.values(), (agent) => ({
      name: agent.name,
      total: agent.total,
      days: agent.days.size,
      daily: Object.fromEntries([...agent.days].sort(([a], [b]) => a.localeCompare(b))),
      hours: agent.hours.slice(),
      threads: agent.threads?.size ?? null,
      monthly: agent.monthly.slice(),
    })).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'en'));
    const knownThreads = groups.length && groups.every((group) => group.threads !== null);
    return {
      daily: Object.fromEntries([...days].sort(([a], [b]) => a.localeCompare(b))),
      hours: hours.slice(),
      threads: knownThreads ? groups.reduce((sum, group) => sum + group.threads, 0) : null,
      songHits,
      songOnly,
      terms: Object.fromEntries(hits),
      agents: groups,
      writing: { characters, lengths: lengths.slice(), questions },
    };
  }

  return { addLine, addRecord, result };
}
