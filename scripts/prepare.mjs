import { readFile, stat } from 'node:fs/promises';
import { aggregate, argumentsFor, checkOutput, cliLanguage } from './inputs.mjs';
import { createProfileSuggestions, suggestStory } from './story.mjs';

async function readJson(path, label) {
  try {
    return JSON.parse((await readFile(path, 'utf8')).trim());
  } catch {
    throw new Error(label + '文件需要是可读取的 UTF-8 JSON。');
  }
}

// The host assistant supplies conclusions only. Do not mix omitted fields
// with rule-based guesses or the profiles of a previous report.
async function readProfiles(values) {
  if (values.profiles === undefined) return values['no-profiles'] ? {} : null;
  if (values['no-profiles']) throw new Error('--profiles 与 --no-profiles 不能同时使用。');
  const profiles = await readJson(values.profiles, '侧写');
  if (
    !profiles ||
    typeof profiles !== 'object' ||
    Array.isArray(profiles) ||
    !Object.keys(profiles).length ||
    Object.keys(profiles).some((key) => key !== 'roles' && key !== 'mbti')
  )
    throw new Error('--profiles 仅接受包含 roles 或 mbti 的侧写对象。');
  // The engine validates each entry against the normal report schema.
  return profiles;
}

// Verify the final labels without filtering records or changing their attribution.
function checkAgent(stats, values) {
  const requested = values['only-agent'];
  if (!requested) return;
  const name = requested[0].trim();
  const matches = (rows) =>
    Array.isArray(rows) && rows.length > 0 && rows.every((row) => row?.name === name);
  if (
    requested.length !== 1 ||
    !name ||
    name === '未标注' ||
    !matches(stats?.agents) ||
    (stats.usage !== undefined && !matches(stats.usage)) ||
    (stats.models !== undefined && !matches(stats.models))
  )
    throw new Error(
      values.lang === 'en'
        ? '--only-agent requires one exact tool name. Select an export or stats file with only that tool in messages, token usage and models. Check missing labels against the original export.'
        : '--only-agent 需要一个准确的工具名。请选择消息、Token 用量和模型都只来自该工具的导出或统计文件。标签缺失时请核对原始导出。',
    );
}

// Both front ends share the same validation, record normalization and narrative.
export async function prepare(command, allowPair = false) {
  const en = cliLanguage() === 'en';
  const common =
    ' [--lang zh-CN|en] [--only-agent NAME] [--profiles private/profiles.json | --no-profiles] [--summary]';
  const usage =
    (en ? 'Usage: ' : '') +
    command +
    ' [--input first.jsonl] [--input-list private/inputs.json] --year 2026 --out dist/my.html' +
    common +
    ' [--letter private/letter.txt]' +
    (en
      ? ' [--source NAME] [--word WORD] [--terms KW1,...,KW12]'
      : ' [--source 名称] [--word 年度词] [--terms 逗号分隔的12个关键词]') +
    ' [--offset 480] [--force]' +
    (allowPair
      ? '\n' +
        command +
        ' --config private/report.json --stats private/stats.json --out dist/my.html' +
        common +
        ' [--force]'
      : '') +
    (en
      ? '\nUse --input once per export or supply an input list. --offset is a fixed UTC offset in minutes. English defaults: --source "My notes" --word Go. Existing story text and letters stay unchanged.'
      : '') +
    (en
      ? '\n--only-agent rejects missing or mismatched tool labels. Use the exact tool name.'
      : '\n--only-agent 要求统计来源与指定工具名完全一致。来源缺失或不符时停止生成。') +
    (en
      ? '\n--profiles supplies the assistant’s role and/or MBTI reading. --no-profiles omits both.'
      : '\n--profiles 采用助手根据授权对话写出的岗位侧写、MBTI 或其中一项。--no-profiles 跳过这两项。') +
    (en
      ? '\n--summary prints the date range, UTC offset and counts by tool as JSON after saving.'
      : '\n--summary 在保存后用一行 JSON 列出日期范围、时区偏移和各工具消息数。');
  const values = await argumentsFor(
    usage,
    {
      year: { type: 'string' },
      'only-agent': { type: 'string', multiple: true },
      summary: { type: 'boolean' },
      profiles: { type: 'string' },
      'no-profiles': { type: 'boolean' },
      source: { type: 'string' },
      word: { type: 'string' },
      offset: { type: 'string' },
      terms: { type: 'string' },
      letter: { type: 'string' },
      ...(allowPair ? { config: { type: 'string' }, stats: { type: 'string' } } : {}),
    },
    allowPair,
  );
  if (!values) return null;
  if (!/\.html$/i.test(values.out)) throw new Error('输出文件须为 .html');
  await checkOutput(values);
  const supplied = await readProfiles(values);
  if (values.config) {
    const report = await readJson(values.config, '文案');
    const stats = await readJson(values.stats, '统计');
    checkAgent(stats, values);
    if (supplied && report && typeof report === 'object' && !Array.isArray(report)) {
      delete report.roles;
      delete report.mbti;
      Object.assign(report, supplied);
    }
    return { values, report, stats };
  }
  values.source ??= en ? 'My notes' : '我的手记';
  values.word ??= en ? 'Go' : '继续';
  values.offset ??= '480';
  values.terms ??= en
    ? 'art,idea,write,photo,run,music,trip,read,plan,code,learn,film'
    : '设计，灵感，写作，相机，跑步，音乐，旅行，阅读，计划，代码，学习，电影';
  const year = Number(values.year);
  if (!/^\d{4}$/.test(values.year) || year < 2000 || year > 2199)
    throw new Error('--year 需要 2000 至 2199 之间的四位年份');
  const offsetMinutes = Number(values.offset);
  if (!/^[+-]?\d+$/.test(values.offset) || offsetMinutes < -720 || offsetMinutes > 840)
    throw new Error('--offset 需要 -720 至 840 之间的整数分钟数');
  const source = values.source.trim();
  const word = values.word.trim();
  if (!source || [...source].length > 12) throw new Error('--source 请填写 1 至 12 个字');
  if (!word || [...word].length > 3) throw new Error('--word 请填写 1 至 3 个字');
  const terms = values.terms.split(/[,，、\s]+/u).filter(Boolean);
  if (
    terms.length !== 12 ||
    new Set(terms).size !== 12 ||
    terms.some((term) => [...term].length > 5)
  )
    throw new Error('--terms 请提供 12 个不同的关键词，每个最多 5 个字');
  let letter = [];
  if (values.letter !== undefined) {
    if (!/\.txt$/i.test(values.letter) || !(await stat(values.letter)).isFile())
      throw new Error('--letter 需要 UTF-8 文本文件 .txt');
    letter = (await readFile(values.letter, 'utf8'))
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!letter.length || letter.length > 24 || letter.some((s) => [...s].length > 500))
      throw new Error('信件需要 1 至 24 段，每段不超过 500 字。');
  }
  const profiles = supplied ? null : createProfileSuggestions();
  const stats = await aggregate(values.input, {
    observe: profiles?.observe,
    year,
    offsetMinutes,
    word,
    terms,
    lang: values.lang,
  });
  checkAgent(stats, values);
  const report = suggestStory(
    { offsetMinutes, lang: values.lang },
    stats,
    year,
    source,
    word,
    letter,
  );
  profiles?.apply(report, values.lang);
  if (supplied) Object.assign(report, supplied);
  return { values, report, stats };
}
