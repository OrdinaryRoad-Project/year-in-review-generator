import { checkPeriod } from './accumulate.mjs';
import { readFile } from 'node:fs/promises';
import { aggregate, argumentsFor, checkOutput, cliLanguage, fail, save } from './inputs.mjs';

const en = cliLanguage() === 'en';
const example = en ? 'examples/report.en.json' : 'examples/report.json';
const usage =
  (en ? 'Usage: ' : '用法：') +
  'npm run stats -- [--lang zh-CN|en] [--input private/messages.ndjson] [--input-list private/inputs.json] [--config ' +
  example +
  '] --out private/stats.json [--force]';

function options(config) {
  const { year, offsetMinutes, song, albums } = config;
  checkPeriod(year, offsetMinutes);
  const valid = (term) => typeof term === 'string' && term.trim().length > 0;
  if (!valid(song?.word)) throw new Error('song.word 需要非空字符串');
  if (
    !Array.isArray(albums) ||
    !albums.every((a) => Array.isArray(a?.terms) && a.terms.every(valid))
  ) {
    throw new Error('请检查 albums 中的 terms 字符串数组');
  }
  return {
    year,
    offsetMinutes,
    word: song.word,
    terms: new Set(albums.flatMap((album) => album.terms)),
  };
}

async function main() {
  const values = await argumentsFor(usage, {
    config: { type: 'string', default: example },
  });
  if (!values) return;
  if (!values.config.trim()) throw new Error(usage);
  await checkOutput(values);
  const source = await readFile(values.config, 'utf8');
  let config;
  try {
    config = JSON.parse(source.trim());
    if (!config || typeof config !== 'object') throw new Error();
  } catch {
    throw new Error('配置文件不是有效的 JSON');
  }
  const stats = await aggregate(values.input, { ...options(config), lang: values.lang });
  await save(values, JSON.stringify(stats, null, 2) + '\n');
  const total = stats.hours.reduce((a, b) => a + b, 0);
  console.log(
    en
      ? 'Generated stats for ' + total + (total === 1 ? ' message.' : ' messages.')
      : '已生成统计，共 ' + total + ' 条消息。',
  );
}

main().catch(fail);
