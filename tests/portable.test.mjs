import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const bundle = 'year-in-review-generator.html';

function portable(t) {
  // No package manifest, node_modules, original templates or loose media.
  const dir = mkdtempSync(join(tmpdir(), 'review-portable-'));
  t.after(() => rmSync(dir, { force: true, recursive: true, maxRetries: 5 }));
  const app = join(dir, 'release');
  mkdirSync(join(app, 'scripts'), { recursive: true });
  copyFileSync(join(root, 'run.mjs'), join(app, 'run.mjs'));
  for (const name of [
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
    const file = 'scripts/' + name + '.mjs';
    copyFileSync(join(root, file), join(app, file));
  }
  const editor = join(app, bundle);
  const guard = '<script>throw new Error("hidden-editor-code")</script>';
  writeFileSync(editor, guard + readFileSync(join(root, bundle), 'utf8'));
  const put = (name, content) =>
    writeFileSync(join(dir, name), typeof content === 'string' ? content : JSON.stringify(content));
  const read = (name) => readFileSync(join(dir, name), 'utf8');
  function run(args, expected = 0) {
    const { status, stderr, stdout } = spawnSync(process.execPath, ['release/run.mjs', ...args], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, NODE_PATH: '' },
    });
    const log = stderr + stdout;
    assert.ok(
      !log.includes(dir) && !log.includes('hidden-'),
      'diagnostics may contain private input',
    );
    assert.equal(status, expected, log.slice(0, 400));
    return log;
  }
  return { dir, editor, put, read, run };
}

test('portable CLI runs without packages and merges selected exports with usage', (t) => {
  const { put, read, run } = portable(t);
  const time = '2032-05-02T16:00:00Z';
  put('hidden-a.jsonl', {
    time,
    agent: 'Codex',
    conversation: 'hidden-id',
    text: '写作 hidden-one',
    usage: { total: 321 },
  });
  put('hidden-b.json', [
    { time, agent: 'OpenCode', conversation: 'hidden-id', text: '接着 hidden-two' },
  ]);
  const args = [
    '--input',
    'hidden-a.jsonl',
    '--input',
    'hidden-b.json',
    '--year',
    '2032',
    '--source',
    '群岛',
    '--word',
    '接着',
    '--offset',
    '-210',
    '--out',
    'result.html',
  ];
  const summary = JSON.parse(run([...args, '--summary']));
  assert.deepEqual(summary, {
    year: 2032,
    from: '2032-05-02',
    through: '2032-05-02',
    offsetMinutes: -210,
    activeDays: 1,
    messages: 2,
    agents: [
      { name: 'Codex', messages: 1 },
      { name: 'OpenCode', messages: 1 },
    ],
  });
  const html = read('result.html');
  assert.ok(html.includes('群岛') && html.includes('UTC-03:30'));
  assert.ok(!html.includes('hidden-') && !html.includes('id="pack"'));
  const data = JSON.parse(html.match(/const DATA=(\{[^\n]*?\});/)[1]);
  assert.equal(data.total, 2);
  assert.equal(data.threads, 2);
  assert.equal(data.song, '接着');
  assert.equal(data.usage[0].total, 321);
  assert.match(run(args, 1), /--force/);
  put('hidden-letter.txt', '给夏天的你，\r\n\r\n请再听听海浪。<script>oops()</script>');
  const custom = [...args, '--force', '--letter', 'hidden-letter.txt'];
  run(custom);
  const output = read('result.html');
  assert.ok(output.includes('给夏天的你，') && output.includes('请再听听海浪。'));
  assert.ok(!output.includes('hidden-') && !output.includes('<script>oops()</script>'));
  assert.ok(output.includes('信件正文由作者提供'));
  put('hidden-letter.txt', '  \n');
  assert.match(run(custom, 1), /信件/);
  assert.ok(read('result.html') === output);
});

test('CLI summarizes unsupported usage privately and still delivers valid messages', (t) => {
  const { put, read, run } = portable(t);
  const time = '2032-05-02T16:00:00Z';
  const row = {
    time,
    text: 'hidden-words',
    agent: 'Cursor',
    role: 'user',
    usage: { 'hidden-cost': 18 },
  };
  put('hidden-a.jsonl', row);
  put('hidden-b.json', [{ ...row, time: '2032-05-04T10:00:00Z' }]);
  const log = run([
    '--input',
    'hidden-a.jsonl',
    '--input',
    'hidden-b.json',
    '--year',
    '2032',
    '--out',
    'result.html',
  ]);
  assert.match(log, /2 条.*总量/);
  const html = read('result.html');
  assert.ok(!html.includes('hidden-') && !html.includes('Token 用量提示'));
  const data = JSON.parse(html.match(/const DATA=(\{[^\n]*?\});/)[1]);
  assert.equal(data.total, 2);
  assert.equal(data.usage, undefined);
});

test('portable JSON mode validates both files, protects the editor and rejects mixed input modes', (t) => {
  const { editor, put, read, run } = portable(t);
  const example = (key) => JSON.parse(readFileSync(join(root, 'examples', key + '.json'), 'utf8'));
  const config = { ...example('report'), source: '灯塔' };
  put('config.html', config);
  put('stats.html', example('stats'));
  const pair = ['--config', 'config.html', '--stats', 'stats.html'];
  const out = ['--out', 'report.html'];
  run([...pair, ...out]);
  const html = read('report.html');
  assert.ok(html.includes('灯塔') && !html.includes('hidden-'));
  for (const path of ['config.html', 'stats.html', editor]) {
    assert.match(run([...pair, '--out', path, '--force'], 1), /不能与/);
  }
  run([...pair, '--year', '2032', ...out, '--force'], 1);
  run([...pair, '--input', 'hidden-a.jsonl', ...out, '--force'], 1);
  run([...pair, '--input-list', 'hidden-list.json', ...out, '--force'], 1);
  put('stats.html', { ...example('stats'), 'hidden-unexpected': 'hidden-value' });
  run([...pair, ...out, '--force'], 1);
  put('stats.html', '{"hidden-invalid":');
  run([...pair, ...out, '--force'], 1);
  assert.ok(read('report.html') === html, 'failed renders must preserve the previous report');
});

test('portable lists resolve relative to their own folder and combine with explicit inputs', (t) => {
  const { put, run } = portable(t);
  const time = '2032-04-02T12:00:00Z';
  put('release/hidden-one.txt', { time, text: 'hidden-first' });
  put('hidden-two.ndjson', { time, text: 'hidden-second' });
  put('hidden-three.json', { time, text: 'hidden-third' });
  const list = 'release/hidden-files.json';
  put(list, '\uFEFF' + JSON.stringify(['hidden-one.txt', '../hidden-two.ndjson']));
  const args = ['--input-list', list, '--year', '2032', '--out', 'result.html'];
  assert.match(run(args), /2 条消息/);
  assert.match(run([...args, '--input', 'hidden-three.json', '--force']), /3 条消息/);
  for (const bad of [[], {}, [null], ['   '], ['*.json'], ['hidden-x.exe'], '{hidden-broken']) {
    put(list, bad);
    assert.match(run([...args, '--force'], 1), /输入清单/);
  }
});
test('portable CLI localizes help, warnings and defaults without altering authored text', (t) => {
  const { put, read, run } = portable(t);
  const help = run(['--help', '--lang=en']);
  assert.match(help, /Usage: node run.mjs/);
  assert.match(help, /--lang zh-CN\|en/);
  assert.doesNotMatch(help, /\p{Script=Han}/u);
  assert.match(run(['--lang', 'xx', '--help'], 1), /--lang/);
  assert.match(run(['--lang', 'en', '--unknown'], 1), /Usage/);
  put('hidden-english.jsonl', {
    time: '2032-01-11T10:30:00Z',
    text: 'Go write code',
    role: 'user',
    usage: { unknown: 1 },
  });
  put('hidden-original.txt', '留给明年的信');
  const args = [
    '--input',
    'hidden-english.jsonl',
    '--year',
    '2032',
    '--out',
    'english.html',
    '--letter',
    'hidden-original.txt',
  ];
  const log = run(['--lang', 'en', ...args]);
  assert.match(log, /Token usage notes/);
  assert.match(log, /Generated 2032 report · 1 active day · 1 message/);
  assert.doesNotMatch(log, /\p{Script=Han}/u);
  const html = read('english.html');
  assert.match(html, /<html lang="en"/);
  assert.ok(html.includes('My notes') && html.includes('留给明年的信'));
  const data = JSON.parse(html.match(/const DATA=(\{[^\n]*?\});/)[1]);
  assert.equal(data.song, 'Go');
  assert.equal(data.terms.code, 1);
  assert.match(run(['--lang=en', ...args], 1), /Output exists/);
  assert.match(run(['--lang', 'zh-CN', ...args, '--force']), /已生成/);
  assert.match(read('english.html'), /<html lang="zh-CN"/);
  put('hidden-english.jsonl', '{"hidden-bad"');
  const failure = run([...args, '--force', '--lang=en'], 1);
  assert.match(failure, /Input 1: Line 1: Invalid JSON/);
  assert.doesNotMatch(failure, /\p{Script=Han}/u);
});
test('portable English example uses both author files and the English interface', (t) => {
  const { put, read, run } = portable(t);
  for (const name of ['report', 'stats']) {
    put(name + '.json', readFileSync(join(root, 'examples', name + '.en.json'), 'utf8'));
  }
  const log = run([
    '--lang',
    'en',
    '--config',
    'report.json',
    '--stats',
    'stats.json',
    '--out',
    'report.html',
  ]);
  assert.match(log, /Generated 2026 report · 89 active days · 2,037 messages/);
  const html = read('report.html');
  assert.match(html, /<html lang="en"/);
  assert.ok(html.includes('Rewind the year.') && html.includes('Sea FM'));
});

const hostRoles = [{ name: '编辑', label: 'Editor', reason: 'hidden-reviewed drafts' }];
const hostMbti = {
  type: 'ENFP',
  reasons: ['hidden-discuss', 'hidden-ideas', 'hidden-care', 'hidden-flexible'],
};

test('portable --letter keeps the final letter in HTML only, regardless of profile consent', (t) => {
  const { put, read, run } = portable(t);
  const agent = 'ExampleTool';
  put(
    'hidden-input.json',
    [3, 9].map((month) => ({
      agent,
      time: `2028-0${month}-02T03:00:00Z`,
      text: 'I am an INTJ. hidden-raw',
    })),
  );
  const lines = [
    '给正在回看的你，',
    '三月和九月各留下一条消息，都是在二号。',
    '愿你明年再翻到这两天时，给当时的自己写几句话。',
    '陪你读信的人',
  ];
  put('hidden-letter.txt', lines.join('\r\n\r\n'));
  put('hidden-profiles.json', { roles: hostRoles, mbti: hostMbti });
  const args = [
    '--input',
    'hidden-input.json',
    '--year',
    '2028',
    '--only-agent',
    agent,
    '--letter',
    'hidden-letter.txt',
    '--summary',
    '--out',
    'result.html',
    '--force',
  ];
  for (const enabled of [false, true]) {
    const flags = enabled ? ['--profiles', 'hidden-profiles.json'] : ['--no-profiles'];
    assert.deepEqual(JSON.parse(run([...args, ...flags])), {
      year: 2028,
      from: '2028-03-02',
      through: '2028-09-02',
      offsetMinutes: 480,
      activeDays: 2,
      messages: 2,
      agents: [{ name: agent, messages: 2 }],
      ...(enabled && { profileStatus: { roles: true, mbti: true, workStyle: false } }),
    });
    const html = read('result.html');
    assert.ok(html.includes(lines.map((line) => `<p>${line}</p>`).join('')));
    assert.ok(!/hidden-raw|I am an INTJ/.test(html));
    const data = JSON.parse(html.match(/const DATA=(\{[^\n]*?\});/)[1]);
    assert.deepEqual(data.roles, enabled ? hostRoles : undefined);
    assert.deepEqual(data.mbti, enabled ? hostMbti : undefined);
  }
});

test('portable --profiles replaces local suggestions and summarizes only presence', (t) => {
  const { put, read, run } = portable(t);
  const rows = ['Please design the API hidden-raw', 'Refactor the code', 'I am an INTJ'].map(
    (text, i) => ({
      time: '2028-03-0' + (i + 1) + 'T03:00:00Z',
      agent: 'WorkBuddy',
      conversation: 'hidden-thread',
      text,
    }),
  );
  put('hidden-raw.json', rows);
  const args = [
    '--input',
    'hidden-raw.json',
    '--year',
    '2028',
    '--only-agent',
    'WorkBuddy',
    '--profiles',
    'hidden-profiles.json',
    '--summary',
    '--out',
    'result.html',
    '--force',
  ];
  for (const profiles of [{ roles: hostRoles }, { roles: hostRoles, mbti: hostMbti }]) {
    put('hidden-profiles.json', profiles);
    assert.deepEqual(JSON.parse(run(args)), {
      year: 2028,
      from: '2028-03-01',
      through: '2028-03-03',
      offsetMinutes: 480,
      activeDays: 3,
      messages: 3,
      agents: [{ name: 'WorkBuddy', messages: 3 }],
      profileStatus: { roles: true, mbti: !!profiles.mbti, workStyle: false },
    });
    const html = read('result.html');
    assert.ok(!/hidden-(raw|thread|profiles)/.test(html));
    const data = JSON.parse(html.match(/const DATA=(\{[^\n]*?\});/)[1]);
    assert.deepEqual(data.roles, profiles.roles);
    assert.deepEqual(data.mbti, profiles.mbti);
    assert.equal(data.workStyle, undefined);
  }
});

test('portable --profiles preserves all three profiles across 7,709 WorkBuddy messages without self-typing', (t) => {
  const { put, read, run } = portable(t);
  const rows = Array.from({ length: 7709 }, (_, i) => {
    const day = i % 125;
    return {
      time: new Date(Date.UTC(2028, 0, day + 1, 3, 0, Math.floor(i / 125))).toISOString(),
      agent: 'WorkBuddy',
      role: 'user',
      conversation: 'hidden-thread-' + day,
      text: '请审阅这份草稿 hidden-raw-' + i,
    };
  });
  put('hidden-raw.json', rows);
  put('hidden-profiles.json', { roles: hostRoles, mbti: hostMbti });
  const args = [
    '--input',
    'hidden-raw.json',
    '--year',
    '2028',
    '--only-agent',
    'WorkBuddy',
    '--profiles',
    'hidden-profiles.json',
    '--summary',
    '--out',
    'result.html',
  ];
  const summary = JSON.parse(run(args));
  assert.equal(summary.messages, 7709);
  assert.equal(summary.activeDays, 125);
  assert.deepEqual(summary.agents, [{ name: 'WorkBuddy', messages: 7709 }]);
  assert.deepEqual(summary.profileStatus, { roles: true, mbti: true, workStyle: true });
  const html = read('result.html');
  assert.ok(!/hidden-(raw|thread|profiles)|请审阅这份草稿/.test(html));
  const data = JSON.parse(html.match(/const DATA=(\{[^\n]*?\});/)[1]);
  assert.equal(data.total, 7709);
  assert.equal(data.yearDays.length, 125);
  assert.deepEqual(data.roles, hostRoles);
  assert.deepEqual(data.mbti, hostMbti);
  assert.equal(data.workStyle, 'DRLF');
});

test('portable --profiles and --no-profiles replace paired profiles without changing stats', (t) => {
  const { put, read, run } = portable(t);
  const example = (key) => JSON.parse(readFileSync(join(root, 'examples', key + '.json'), 'utf8'));
  const config = { ...example('report'), mbti: { ...hostMbti, type: 'ISTJ' } };
  put('config.json', config);
  put('stats.json', example('stats'));
  put('hidden-profiles.json', { mbti: hostMbti });
  const args = [
    '--config',
    'config.json',
    '--stats',
    'stats.json',
    '--out',
    'result.html',
    '--force',
    '--summary',
  ];
  const data = () => JSON.parse(read('result.html').match(/const DATA=(\{[^\n]*?\});/)[1]);
  const summary = JSON.parse(run(args));
  assert.ok(!Object.hasOwn(summary, 'profileStatus'));
  const { roles, mbti, ...base } = data();
  assert.deepEqual(roles, config.roles);
  assert.deepEqual(mbti, config.mbti);
  assert.ok(base.workStyle);
  const supplied = ['--profiles', 'hidden-profiles.json'];
  assert.deepEqual(JSON.parse(run([...args, ...supplied])), {
    ...summary,
    profileStatus: { roles: false, mbti: true, workStyle: true },
  });
  assert.deepEqual(data(), { ...base, mbti: hostMbti });
  put('hidden-profiles.json', { roles: hostRoles, mbti: hostMbti });
  assert.deepEqual(JSON.parse(run([...args, ...supplied])), {
    ...summary,
    profileStatus: { roles: true, mbti: true, workStyle: true },
  });
  assert.deepEqual(data(), { ...base, roles: hostRoles, mbti: hostMbti });
  assert.deepEqual(JSON.parse(run([...args, '--no-profiles'])), summary);
  assert.deepEqual(data(), base);
  run([...args, ...supplied, '--only-agent', 'WorkBuddy'], 1);
  run([...args, ...supplied, '--no-profiles'], 1);
  assert.deepEqual(data(), base);
});

test('portable --profiles rejects invalid data privately and protects source and output', (t) => {
  const { dir, put, read, run } = portable(t);
  const help = run(['--help', '--lang=en']);
  assert.match(help, /--profiles private\/profiles\.json/);
  assert.doesNotMatch(help, /\p{Script=Han}/u);
  put('raw.json', { time: '2028-03-01T03:00:00Z', text: 'hidden-raw', agent: 'WorkBuddy' });
  const args = ['--input', 'raw.json', '--year', '2028', '--force', '--summary', '--profiles'];
  const out = ['--out', 'result.html'];
  put('result.html', 'previous');
  const name = 'hidden-profiles.json';
  assert.match(run([...args, name, ...out, '--lang=en'], 1), /readable UTF-8 JSON profile/);
  for (const invalid of [
    '{"hidden-invalid":',
    null,
    [],
    {},
    { mbti: hostMbti, 'hidden-extra': true },
    { roles: hostRoles, word: 'Go' },
    { roles: hostRoles, mbti: null },
    { roles: [] },
    { roles: [...hostRoles, ...hostRoles] },
    { roles: [{ ...hostRoles[0], reason: '<hidden-html>' }] },
    { mbti: { ...hostMbti, type: 'XXXX' } },
    { mbti: { ...hostMbti, reasons: ['hidden-few'] } },
  ]) {
    put(name, invalid);
    run([...args, name, ...out], 1);
    assert.equal(read('result.html'), 'previous');
  }
  put(name, { roles: hostRoles });
  assert.match(
    run([...args, name, '--no-profiles', ...out, '--lang=en'], 1),
    /--profiles or --no-profiles/,
  );
  const source = 'hidden-profiles.html';
  try {
    linkSync(join(dir, name), join(dir, source));
    assert.match(run([...args, name, '--out', source], 1), /不能与/);
  } catch (error) {
    if (error.syscall !== 'link' || !['EPERM', 'ENOTSUP'].includes(error.code)) throw error;
    t.diagnostic('Hard links unavailable. Checking direct overwrite protection only.');
    put(source, { roles: hostRoles });
  }
  assert.match(run([...args, source, '--out', source], 1), /不能与/);
  assert.deepEqual(JSON.parse(read(source)), { roles: hostRoles });
});
