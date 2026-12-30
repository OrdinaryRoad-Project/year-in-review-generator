import { englishError } from './errors.mjs';
import { createHash } from 'node:crypto';
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { createAccumulator } from './accumulate.mjs';
import { createAdapter, createUsageNotices, importRecords } from './adapters.mjs';
import { createUsageTracker, finishStats } from './usage.mjs';

export const bundlePath = fileURLToPath(
  new URL('../year-in-review-generator.html', import.meta.url),
);

// Detect the requested language before strict parsing so malformed options
// can still show localized usage without echoing any argument values.
export function cliLanguage(args = process.argv.slice(2)) {
  const index = args.findLastIndex((arg) => arg === '--lang' || arg.startsWith('--lang='));
  const requested = args[index] === '--lang' ? args[index + 1] : args[index]?.slice(7);
  return requested === 'en' ? 'en' : 'zh-CN';
}

export function checkLanguage(lang) {
  if (!['zh-CN', 'en'].includes(lang)) {
    throw new Error('--lang 仅支持 zh-CN 或 en。Choose --lang zh-CN or --lang en.');
  }
}

export function reportSummary(fields, lang, data, showProfiles = false) {
  // Return only the totals and coverage of the rendered report. Never echo
  // file paths, sample messages, thread identifiers or user-written text.
  if (data) {
    return JSON.stringify({
      year: data.year,
      from: data.yearDays[0][0],
      through: data.yearDays.at(-1)[0],
      offsetMinutes: data.offsetMinutes,
      activeDays: data.yearDays.length,
      messages: data.total,
      agents: (data.agents ?? []).map(({ name, total }) => ({ name, messages: total })),
      ...(showProfiles && {
        profileStatus: {
          roles: Boolean(data.roles?.length),
          mbti: Boolean(data.mbti?.type),
          workStyle: Boolean(data.workStyle),
        },
      }),
    });
  }
  if (lang === 'en') {
    const days = fields.days + (Number(fields.days) === 1 ? ' active day' : ' active days');
    const messages = fields.total + (Number(fields.total) === 1 ? ' message' : ' messages');
    return 'Generated ' + fields.year + ' report · ' + days + ' · ' + messages;
  }
  return (
    '已生成 ' + fields.year + ' 年报 · ' + fields.days + ' 个活跃日 · ' + fields.total + ' 条消息'
  );
}

function tooLarge(error) {
  return ['ERR_STRING_TOO_LONG', 'ERR_FS_FILE_TOO_LARGE', 'ERR_BUFFER_TOO_LARGE'].includes(
    error.code,
  );
}

function validatePath(path, label) {
  if (
    typeof path !== 'string' ||
    /[\0*?]/.test(path) ||
    !/\.(?:jsonl|ndjson|json|txt)$/i.test(path)
  )
    throw new Error(label + '需要一个明确的 .jsonl、.ndjson、.json 或 .txt 文件路径。');
}

async function readList(path) {
  validatePath(path, '输入清单');
  let paths;
  try {
    if (!(await stat(path)).isFile()) throw new Error();
    paths = JSON.parse((await readFile(path, 'utf8')).trim());
  } catch (error) {
    if (tooLarge(error)) throw new Error('输入清单过大，请拆成多份清单。');
    throw new Error('输入清单必须是可读取的 UTF-8 JSON 文件。');
  }
  if (!Array.isArray(paths) || !paths.length) throw new Error('输入清单应为非空的文件路径数组。');
  return paths.map((entry, i) => {
    validatePath(entry, '输入清单第 ' + (i + 1) + ' 项');
    return resolve(dirname(path), entry);
  });
}

export async function argumentsFor(usage, extra, allowPair = false) {
  let values;
  try {
    // parseArgs otherwise interprets a negative UTC offset as a new option.
    const args = process.argv.slice(2);
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--offset' && /^-\d+$/.test(args[i + 1]))
        args.splice(i, 2, '--offset=' + args[i + 1]);
    }
    ({ values } = parseArgs({
      args,
      options: {
        lang: { type: 'string', default: 'zh-CN' },
        input: { type: 'string', multiple: true },
        'input-list': { type: 'string', multiple: true },
        out: { type: 'string' },
        force: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        ...extra,
      },
    }));
  } catch {
    throw new Error(usage);
  }
  checkLanguage(values.lang);
  if (values.help) {
    console.log(usage);
    return null;
  }
  if (!values.out?.trim()) throw new Error(usage);
  if (allowPair && (values.config !== undefined || values.stats !== undefined)) {
    if (
      !values.config?.trim() ||
      !values.stats?.trim() ||
      values.input ||
      values['input-list'] ||
      ['year', 'source', 'terms', 'offset', 'word', 'letter'].some(
        (option) => values[option] !== undefined,
      )
    )
      throw new Error(usage);
  } else {
    if (!values.input && !values['input-list']) throw new Error(usage);
    values.input ??= [];
    for (const [index, path] of values.input.entries())
      validatePath(path, '第 ' + (index + 1) + ' 份输入');
    for (const path of values['input-list'] ?? [])
      for (const entry of await readList(path)) values.input.push(entry);
  }
  return values;
}

function digest(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

export async function aggregate(inputs, options) {
  const stats = createAccumulator(options, digest);
  const tracker = createUsageTracker(options, digest);
  const notices = createUsageNotices();
  for (const [index, path] of inputs.entries()) {
    try {
      if (!(await stat(path)).isFile()) throw new Error('仅支持普通文件，不能读取目录。');
      if (!/\.(?:ndjson|jsonl)$/i.test(path)) {
        importRecords(
          await readFile(path, 'utf8'),
          stats.addRecord,
          'auto',
          tracker.add,
          notices.add,
          tracker.addModel,
        );
        continue;
      }
      const adapter = createAdapter(
        stats.addRecord,
        'auto',
        tracker.add,
        notices.add,
        tracker.addModel,
      );
      const file = await open(path, 'r');
      try {
        for await (const raw of file.readLines({ encoding: 'utf8' })) adapter.addLine(raw);
        adapter.finish();
      } finally {
        await file.close();
      }
    } catch (error) {
      if (tooLarge(error))
        throw new Error(
          '第 ' + (index + 1) + ' 份输入过大，请分成小文件或转换为每行一条记录的 JSONL。',
        );
      const reason = error.code ? '无法读取文件，请确认文件路径和访问权限。' : error.message;
      throw new Error('第 ' + (index + 1) + ' 份输入，' + reason);
    }
  }
  const warning = notices.summary();
  if (warning) console.warn(options.lang === 'en' ? englishError(warning) : warning);
  return finishStats(stats, tracker);
}

const normalize = (path) =>
  process.platform === 'win32' ? resolve(path).toLowerCase() : resolve(path);

export async function checkOutput({
  input = [],
  'input-list': lists = [],
  out,
  force,
  config,
  stats,
  letter,
  profiles,
}) {
  const sources = [...lists, ...input, config, stats, letter, profiles, bundlePath].filter(Boolean);
  const conflict = () => {
    throw new Error('输出文件不能与输入、配置、统计或生成器相同');
  };
  if (sources.some((path) => normalize(path) === normalize(out))) conflict();
  // Also protect inputs reached through aliases, symlinks or shared directory junctions.
  const target = await stat(out, { bigint: true }).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (!target) return;
  if (!force) throw new Error('输出文件已存在，如需替换请加 --force');
  for (const path of sources) {
    const source = await stat(path, { bigint: true }).catch(() => null);
    if (source?.dev === target.dev && source.ino === target.ino) conflict();
  }
}

export async function save({ out, force }, data) {
  await mkdir(dirname(out), { recursive: true });
  if (!force) {
    try {
      await writeFile(out, data, { flag: 'wx', mode: 0o600 });
    } catch (error) {
      if (error.code === 'EEXIST') throw new Error('输出文件已存在，如需替换请加 --force');
      throw error;
    }
    return;
  }
  // Publish only a completed replacement, preserving the original if the write fails.
  const tmp = out + '.' + process.pid + '.tmp';
  const file = await open(tmp, 'wx', 0o600);
  try {
    try {
      await file.writeFile(data);
    } finally {
      await file.close();
    }
    // Windows file indexing can briefly lock a newly created HTML file. Keep the
    // atomic rename and retry only transient sharing errors, never unlink the target.
    for (let n = 0; ; n++) {
      try {
        await rename(tmp, out);
        break;
      } catch (error) {
        if (
          process.platform !== 'win32' ||
          n >= 5 ||
          !['EPERM', 'EBUSY', 'EACCES'].includes(error.code)
        )
          throw error;
        await delay(50 * 2 ** n);
      }
    }
  } catch (error) {
    await unlink(tmp).catch(() => {});
    throw error;
  }
}

// Node's filesystem and argument errors can contain private input and output paths.
export function fail(error) {
  const message = error.code
    ? '无法访问文件，请检查输入、配置和输出位置（' + error.code + '）。'
    : error.message;
  console.error(cliLanguage() === 'en' ? englishError(message) : message);
  process.exitCode = 1;
}
