import { readFile } from 'node:fs/promises';
import { createReportEngine, compose } from './scripts/engine.mjs';
import { bundlePath, fail, reportSummary, save } from './scripts/inputs.mjs';
import { prepare } from './scripts/prepare.mjs';
import { validators } from './scripts/validators.mjs';

// The release HTML is a data source. No script from it is executed by the CLI.
async function readBundle() {
  try {
    const html = await readFile(bundlePath, 'utf8');
    const tag = '<script type="application/json" id="pack">';
    const start = html.indexOf(tag);
    const end = html.indexOf('</script>', start + tag.length);
    if (start < 0 || end < 0) throw new Error();
    const { template, media } = JSON.parse(html.slice(start + tag.length, end));
    if (typeof template?.html !== 'string' || typeof media?.LIBS !== 'string') throw new Error();
    return { template, media };
  } catch {
    throw new Error('请检查仓库根目录的 year-in-review-generator.html 是否完整。');
  }
}

async function main() {
  const input = await prepare('node run.mjs', true);
  if (!input) return;
  const { values, report, stats } = input;
  const engine = createReportEngine(
    validators,
    () => '文案或统计格式有误，请对照 schema 目录中的格式说明。',
  );
  const { fields, data } = engine.derive(report, stats, values.lang);
  const { template, media } = await readBundle();
  const html = compose(engine, template, fields, data, () => media);
  await save(values, html);
  console.log(
    reportSummary(fields, values.lang, values.summary ? data : undefined, Boolean(values.profiles)),
  );
}

main().catch(fail);
