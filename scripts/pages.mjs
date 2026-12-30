// Publish only the checked-in offline editor and its fictional example.
// The working tree, dist/, private/ and preview screenshots are never copied.
import { execFileSync } from 'node:child_process';
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const site = join(root, '_site');
const bundle = 'year-in-review-generator.html';
const allowed = new Set(['index.html', bundle, 'demo/index.html']);

function checkEntry(path, directory, optional = false) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat && optional) return false;
  // lstat rejects links (including Windows junctions) without following them.
  if (!stat || !(directory ? stat.isDirectory() : stat.isFile() && stat.nlink === 1)) {
    throw new Error('仅允许使用普通目录和独立的普通文件，请检查构建输入与 _site。');
  }
  return true;
}

function readEditor() {
  checkEntry(join(root, 'examples'), true);
  for (const name of ['run.mjs', bundle]) checkEntry(join(root, name), false);
  for (const name of ['report', 'stats', 'report.en', 'stats.en']) {
    checkEntry(join(root, 'examples', name + '.json'), false);
  }
  const editor = readFileSync(join(root, bundle));
  const tag = '<script type="application/json" id="pack">';
  const html = editor.toString('utf8');
  const start = html.indexOf(tag);
  const end = html.indexOf('</script>', start + tag.length);
  let valid = false;
  try {
    if (start >= 0 && end >= 0) {
      const pack = JSON.parse(html.slice(start + tag.length, end));
      const example = (name) =>
        JSON.parse(readFileSync(join(root, 'examples', name), 'utf8').trim());
      valid =
        pack.example.dataNote.includes('虚构') &&
        isDeepStrictEqual(pack.example, example('report.json')) &&
        isDeepStrictEqual(pack.stats, example('stats.json')) &&
        /\bfictional\b/i.test(pack.exampleEn.dataNote) &&
        isDeepStrictEqual(pack.exampleEn, example('report.en.json')) &&
        isDeepStrictEqual(pack.statsEn, example('stats.en.json'));
    }
  } catch {
    // Do not echo input contents in public build logs.
  }
  if (!valid) throw new Error('请检查 examples 中的虚构样例，并用 npm run bundle 同步离线生成器。');
  return editor;
}

function inspectSite() {
  const found = new Set();
  if (!checkEntry(site, true, true)) return found;
  function inspect(prefix) {
    for (const entry of readdirSync(join(site, prefix))) {
      const name = prefix + entry;
      const isDemo = name === 'demo';
      if (!isDemo && !allowed.has(name)) throw new Error('_site 含有发布清单以外的内容。');
      checkEntry(join(site, name), isDemo);
      if (isDemo) inspect('demo/');
      else found.add(name);
    }
  }
  inspect('');
  return found;
}

function build() {
  if (process.argv.length > 2) throw new Error('发布脚本只构建仓库中的虚构示例，不接受额外参数。');
  const found = inspectSite();
  const editor = readEditor();
  const temp = mkdtempSync(join(tmpdir(), 'review-pages-'));
  try {
    const demo = join(temp, 'demo.html');
    execFileSync(
      process.execPath,
      [
        'run.mjs',
        '--config',
        'examples/report.json',
        '--stats',
        'examples/stats.json',
        '--out',
        demo,
      ],
      { cwd: root, stdio: 'pipe' },
    );
    const outputs = new Map([
      ['index.html', editor],
      [bundle, editor],
      ['demo/index.html', readFileSync(demo)],
    ]);

    // Check every existing file before writing anything. Never erase or overwrite a stale artifact.
    for (const name of found) {
      if (!outputs.get(name).equals(readFileSync(join(site, name)))) {
        throw new Error('_site 中已有内容不同的文件，请先将旧目录移到别处再构建。');
      }
    }
    mkdirSync(join(site, 'demo'), { recursive: true });
    for (const [name, data] of outputs) {
      if (!found.has(name)) writeFileSync(join(site, name), data, { flag: 'wx' });
    }
    if (inspectSite().size !== allowed.size) throw new Error('发布文件不完整。');
    console.log('已构建 _site · 在线生成器、离线单文件和虚构年报演示。');
  } finally {
    rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
  }
}

try {
  build();
} catch (error) {
  console.error(
    error.code || error.status !== undefined
      ? '无法完成静态站点构建，请检查示例与文件权限。'
      : error.message,
  );
  process.exitCode = 1;
}
