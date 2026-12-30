import { assets, template } from './assets.mjs';
import { cliLanguage, checkLanguage, fail, reportSummary } from './inputs.mjs';
import { compose } from './engine.mjs';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { derive, render } from './report.mjs';

function compact(text) {
  const proc = spawnSync(
    process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
    ['scripts/subset.py'],
    { input: Buffer.from(text), maxBuffer: 24000000 },
  );
  if (proc.error) throw proc.error;
  if (proc.status !== 0 || proc.stdout.subarray(0, 4).toString() !== 'wOF2')
    throw new Error('字体裁剪失败。');
  return proc.stdout;
}
function main() {
  const en = cliLanguage() === 'en';
  const usage =
    (en ? 'Usage: ' : '用法：') +
    'npm run build -- [--lang zh-CN|en] [--config report.json] [--stats stats.json] [--out dist/index.html] [--compact]';
  let values;
  try {
    ({ values } = parseArgs({
      options: {
        lang: { type: 'string', default: 'zh-CN' },
        config: {
          type: 'string',
          default: en ? 'examples/report.en.json' : 'examples/report.json',
        },
        stats: { type: 'string', default: en ? 'examples/stats.en.json' : 'examples/stats.json' },
        out: { type: 'string', default: 'dist/index.html' },
        compact: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h' },
      },
    }));
  } catch {
    throw new Error(usage);
  }
  checkLanguage(values.lang);
  if (values.help) return console.log(usage);
  const json = (path) => {
    const source = readFileSync(path, 'utf8');
    try {
      return JSON.parse(source.trim());
    } catch {
      throw new Error('无效的 JSON。');
    }
  };
  const { fields, data } = derive(json(values.config), json(values.stats), values.lang);
  const html = compose({ render }, template(), fields, data, (text) =>
    assets(values.compact ? compact(text) : undefined),
  );
  if (!values.out.endsWith('.html')) throw new Error('输出文件须为 .html');
  const out = resolve(values.out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(reportSummary(fields, values.lang));
}

try {
  main();
} catch (error) {
  fail(error);
}
