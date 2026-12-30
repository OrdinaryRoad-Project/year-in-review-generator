import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = 'year-in-review-generator.html';

test('English, Japanese and Korean READMEs embed the twelve English WebP screenshots', () => {
  const screenshots = [
    'balloon',
    'calendar',
    'card-editor',
    'channels',
    'collection',
    'compass',
    'crew',
    'highlights',
    'journey',
    'letter',
    'studio',
    'tokens',
  ].map((name) => 'docs/images/en/' + name + '.webp');
  for (const lang of ['en', 'ja', 'ko']) {
    const file = 'README.' + lang + '.md';
    const text = readFileSync(join(root, file), 'utf8');
    const embeds = /(?:<img\s+src="|!\[[^\]]*\]\()(docs\/images\/[^")]+)["\)]/g;
    const images = Array.from(text.matchAll(embeds), (match) => match[1]);
    assert.deepEqual(images.sort(), [...screenshots, 'docs/images/header-en.png'], file);
  }
  for (const file of screenshots) {
    const data = readFileSync(join(root, file));
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', file);
    assert.equal(data.readUInt32LE(4), data.length - 8, file);
    assert.match(data.toString('ascii', 8, 16), /^WEBPVP8[ LX]$/, file);
  }
});

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'review-pages-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  const path = (name) => join(dir, name);
  const copy = (name) => copyFileSync(join(root, name), path(name));
  for (const name of ['examples', 'scripts', 'dist', 'private']) mkdirSync(path(name));
  copy('run.mjs');
  copy(bundle);
  for (const name of ['report', 'stats', 'report.en', 'stats.en'])
    copy('examples/' + name + '.json');
  for (const name of [
    'pages',
    'validators',
    'errors',
    'inputs',
    'prepare',
    'engine',
    'accumulate',
    'usage',
    'adapters',
    'story',
  ]) {
    copy('scripts/' + name + '.mjs');
  }
  function run(args = [], expected = 0) {
    const { status, stdout, stderr } = spawnSync(process.execPath, ['scripts/pages.mjs', ...args], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, NODE_PATH: '' },
    });
    const log = stdout + stderr;
    assert.ok(!log.includes('hidden-') && !log.includes(dir));
    assert.equal(status, expected, log.slice(0, 300));
    return log;
  }
  return { path, run };
}

test('Pages builds only the editor, its downloadable copy and the public demo, with no installed dependencies', (t) => {
  const { path, run } = fixture(t);
  writeFileSync(path('dist/index.html'), 'hidden-report');
  writeFileSync(path('private/messages.json'), 'hidden-input');
  run();
  const names = () => readdirSync(path('_site')).sort();
  assert.deepEqual(names(), ['demo', 'index.html', bundle]);
  assert.deepEqual(readdirSync(path('_site/demo')), ['index.html']);
  const editor = readFileSync(path(bundle));
  const demo = readFileSync(path('_site/demo/index.html'), 'utf8');
  const report = JSON.parse(readFileSync(path('examples/report.json'), 'utf8'));
  assert.ok(demo.includes(report.dataNote) && demo.includes('window.replay'));
  for (const html of [demo, editor.toString('utf8')]) {
    assert.ok(html.includes('2026 year-in-review-generator contributors'));
    assert.ok(html.includes('SIL OPEN FONT LICENSE'));
    assert.ok(
      html.includes('Poster and keepsake card: OrdinaryRoad.fun · https://ordinaryroad.fun/'),
    );
    assert.ok(!html.includes('mark-github-16'));
    assert.ok(html.includes('gsap.com/community/standard-license/'));
  }
  assert.ok(editor.includes('href="./demo/"'));
  assert.ok(editor.includes('href="./year-in-review-generator.html" download'));
  assert.ok(!demo.includes('hidden-') && !demo.includes('id="pack"'));
  for (const file of ['index.html', bundle]) {
    assert.ok(readFileSync(path('_site/' + file)).equals(editor));
  }
  run();
  assert.ok(readFileSync(path('_site/demo/index.html'), 'utf8') === demo);

  writeFileSync(path('_site/demo/index.html'), 'hidden-old');
  assert.match(run([], 1), /移到别处/);
  assert.equal(readFileSync(path('_site/demo/index.html'), 'utf8'), 'hidden-old');
});

test('Pages rejects unexpected hidden files before writing any artifacts', (t) => {
  const { path, run } = fixture(t);
  mkdirSync(path('_site/demo'), { recursive: true });
  writeFileSync(path('_site/demo/.hidden-other'), 'hidden-other');
  assert.match(run([], 1), /发布清单/);
  assert.deepEqual(readdirSync(path('_site')), ['demo']);
});

for (const kind of ['directory links', 'hard links']) {
  test('Pages rejects ' + kind + ' before writing any artifacts', (t) => {
    const { path, run } = fixture(t);
    mkdirSync(path('_site'));
    try {
      if (kind === 'directory links') {
        symlinkSync(
          path('private'),
          path('_site/demo'),
          process.platform === 'win32' ? 'junction' : 'dir',
        );
      } else {
        linkSync(path(bundle), path('_site/index.html'));
      }
    } catch (error) {
      // Some Windows sandboxes disallow creating links even in a temporary directory.
      if (process.platform === 'win32' && ['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code))
        return t.skip('The test filesystem does not permit creating ' + kind);
      throw error;
    }
    assert.match(run([], 1), /普通目录/);
    assert.deepEqual(readdirSync(path('private')), []);
    assert.equal(readdirSync(path('_site')).length, 1);
  });
}

test('Pages cannot redirect inputs or use demo fixtures that differ from the editor', (t) => {
  const { path, run } = fixture(t);
  assert.match(run(['--input', 'private/hidden-raw.json'], 1), /额外参数/);
  writeFileSync(path('examples/stats.json'), '{"note":"hidden-new"}');
  assert.match(run([], 1), /npm run bundle/);
  assert.ok(!readdirSync(path('.')).includes('_site'));
});

for (const file of ['report.en.json', 'stats.en.json']) {
  test('Pages rejects an out-of-sync ' + file + ' before publishing the editor', (t) => {
    const { path, run } = fixture(t);
    const input = path('examples/' + file);
    const example = JSON.parse(readFileSync(input, 'utf8'));
    writeFileSync(input, JSON.stringify({ ...example, note: 'hidden-new' }));
    assert.match(run([], 1), /npm run bundle/);
    assert.ok(!readdirSync(path('.')).includes('_site'));
  });
}

test('Pages requires a fictional data note even when the English example matches the bundle', (t) => {
  const { path, run } = fixture(t);
  const input = path('examples/report.en.json');
  const report = JSON.parse(readFileSync(input, 'utf8'));
  const editor = readFileSync(path(bundle), 'utf8');
  const note = 'hidden-unmarked';
  assert.ok(editor.includes(report.dataNote));
  writeFileSync(path(bundle), editor.replaceAll(report.dataNote, note));
  writeFileSync(input, JSON.stringify({ ...report, dataNote: note }));
  assert.match(run([], 1), /npm run bundle/);
  assert.ok(!readdirSync(path('.')).includes('_site'));
});
