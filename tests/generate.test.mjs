import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { suggestStory } from '../scripts/story.mjs';
import { aggregate } from '../scripts/inputs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'fictional-records-'));
  t.after(() => rmSync(dir, { force: true, recursive: true }));
  const first = join(dir, 'hidden-first.jsonl');
  const second = join(dir, 'hidden-second.json');
  const output = join(dir, 'hidden-output.html');
  const time = '2026-08-06T11:00:00Z';
  const text = 'hidden-prompt 继续 设计？';
  const id = 'hidden-thread';
  const rows = [
    { type: 'session_meta', payload: { id } },
    { type: 'event_msg', timestamp: time, payload: { type: 'user_message', message: text } },
    {
      type: 'event_msg',
      timestamp: time,
      payload: { type: 'agent_message', message: 'hidden-reply' },
    },
  ];
  writeFileSync(first, rows.map((r) => JSON.stringify(r)).join('\n'));
  writeFileSync(
    second,
    JSON.stringify(
      {
        sessionId: id,
        messages: [
          { type: 'user', timestamp: time, content: text },
          { type: 'user', timestamp: '2027-01-01T00:15:00Z', content: '写作' },
        ],
      },
      null,
      2,
    ),
  );
  const input = ['--input', first, '--input', second, '--input', first];
  const args = [...input, '--year', '2026', '--out', output];
  function run(tool, args, expected = 0) {
    const { status, stderr, stdout } = spawnSync(
      process.execPath,
      [tool === 'run' ? 'run.mjs' : 'scripts/' + tool + '.mjs', ...args],
      { cwd: root, encoding: 'utf8' },
    );
    const log = stderr + stdout;
    assert.ok(!log.includes(dir) && !log.includes('hidden-'), 'diagnostics included input or path');
    assert.equal(status, expected, log.slice(0, 400));
    return log;
  }
  function readReport() {
    const html = readFileSync(output, 'utf8');
    assert.ok(
      !html.includes('hidden-') && !html.includes(dir),
      'output included input text or path',
    );
    assert.ok(!html.includes('@@DATA@@'));
    const serialized = html.match(/const DATA=(\{[^\n]*?\});/);
    assert.ok(serialized, 'missing report data');
    return { html, data: JSON.parse(serialized[1]) };
  }
  return { first, second, input, output, args, dir, run, readReport };
}

test('one command merges selected JSONL and JSON files, deduplicates repeats and builds an offline report', (t) => {
  const { args, run, readReport } = fixture(t);
  run('generate', args);
  const { html, data } = readReport();
  assert.ok(html.includes('我的手记') && html.includes('UTC+08:00'));
  assert.equal(data.total, 2);
  assert.equal(data.threads, 2);
  assert.equal(data.song, '继续');
  assert.equal(data.terms['设计'], 2);
  assert.equal(data.writing.questions, 2);
  assert.deepEqual(data.agents.map((a) => a.name).sort(), ['Codex', 'Gemini CLI']);
  assert.match(run('generate', args, 1), /--force/);
  run('generate', [
    ...args,
    '--force',
    '--offset',
    '-210',
    '--source',
    '虚构电台',
    '--word',
    '写作',
    '--terms',
    '设计,灵感,写作,相机,跑步,音乐,旅行,阅读,计划,代码,学习,海浪',
  ]);
  const changed = readReport();
  assert.ok(changed.html.includes('虚构电台') && changed.html.includes('UTC-03:30'));
  assert.equal(changed.data.total, 3);
  assert.equal(changed.data.terms['写作'], 1);
  assert.equal(changed.data.song, '写作');
});

test('single-tool imports normalize WorkBuddy record labels before validating the scope', (t) => {
  const { first, output, run } = fixture(t);
  const rows = ['workbuddy', 'WORKBUDDY', 'WorkBuddy'].map((agent, index) => ({
    time: `2026-08-06T11:0${index}:00Z`, text: 'hidden-prompt', agent,
  }));
  writeFileSync(first, rows.map(row => JSON.stringify(row)).join('\n'));
  const summary = JSON.parse(run('run', [
    '--year', '2026', '--input', first, '--only-agent', 'WorkBuddy', '--out', output, '--summary',
  ]));
  assert.deepEqual(summary.agents, [{ name: 'WorkBuddy', messages: 3 }]);
});

test('--only-agent checks selected records and lists before writing or replacing a report', (t) => {
  const { first, second, output, dir, run, readReport } = fixture(t);
  const list = join(dir, 'inputs.json');
  const row = { time: '2026-08-06T11:00:00Z', text: 'hidden-prompt' };
  const args = ['--year', '2026', '--out', output, '--only-agent', 'WorkBuddy'];
  writeFileSync(first, JSON.stringify(row));
  assert.match(run('run', [...args, '--input', first, '--source', 'WorkBuddy'], 1), /--only-agent/);
  assert.ok(!existsSync(output));
  writeFileSync(first, JSON.stringify({ ...row, agent: 'WorkBuddy' }));
  writeFileSync(list, JSON.stringify([first, second]));
  const inputs = [...args, '--input-list', list];
  assert.match(run('run', [...inputs, '--lang=en'], 1), /--only-agent.*export/);
  assert.match(
    run('run', [...args, '--input', first, '--only-agent=WorkBuddy'], 1),
    /--only-agent/,
  );
  assert.ok(!existsSync(output));
  run('run', [...args, '--input', first]);
  writeFileSync(list, JSON.stringify([first]));
  const summary = JSON.parse(run('run', [...inputs, '--force', '--summary']));
  assert.deepEqual(summary.agents, [{ name: 'WorkBuddy', messages: 1 }]);
  assert.equal(summary.from, '2026-08-06');
  assert.equal(summary.through, summary.from);
  assert.deepEqual(
    readReport().data.agents.map((a) => a.name),
    ['WorkBuddy'],
  );
  writeFileSync(output, 'keep');
  assert.match(run('generate', [...args, '--input', second, '--force'], 1), /--only-agent/);
  assert.equal(readFileSync(output, 'utf8'), 'keep');
});

test('--only-agent verifies message, usage and model labels in a story and stats pair', async (t) => {
  const { first, output, dir, run } = fixture(t);
  const config = join(dir, 'story.json');
  const path = join(dir, 'stats.json');
  const args = ['--config', config, '--stats', path, '--only-agent', 'WorkBuddy', '--out', output];
  writeFileSync(
    first,
    JSON.stringify({ time: '2026-05-01T12:00:00Z', text: '旅行', agent: 'WorkBuddy' }),
  );
  const stats = await aggregate([first], {
    year: 2026,
    offsetMinutes: 480,
    word: '继续',
    terms: '设计，灵感，写作，相机，跑步，音乐，旅行，阅读，计划，代码，学习，电影'.split('，'),
  });
  writeFileSync(
    config,
    JSON.stringify(suggestStory({ offsetMinutes: 480 }, stats, 2026, '测试', '继续')),
  );
  for (const patch of [
    { agents: undefined },
    { agents: [] },
    { agents: [{ name: 'Codex' }] },
    { usage: [{ name: 'Codex' }] },
    { models: [{ name: 'WorkBuddy' }, { name: 'Codex' }] },
    { models: [{}] },
  ]) {
    writeFileSync(path, JSON.stringify({ ...stats, ...patch }));
    assert.match(run('run', args, 1), /--only-agent/);
    assert.ok(!existsSync(output));
  }
  stats.usage = [
    {
      name: 'WorkBuddy',
      total: 12,
      input: 8,
      output: 4,
      cacheRead: null,
      cacheWrite: null,
      reasoning: null,
      monthly: [0, 0, 0, 0, 12, 0, 0, 0, 0, 0, 0, 0],
      records: 1,
    },
  ];
  stats.models = [{ name: 'WorkBuddy', family: 'gpt', calls: 1, total: 12 }];
  writeFileSync(path, JSON.stringify(stats));
  run('run', args);
  assert.ok(existsSync(output));
});

test('stats accepts repeated inputs and protects every input file', (t) => {
  const { dir, second, input, run } = fixture(t);
  const out = join(dir, 'summary.json');
  run('stats', [...input, '--out', out]);
  const stats = JSON.parse(readFileSync(out, 'utf8'));
  assert.equal(stats.threads, 2);
  assert.equal(stats.daily['2026-08-06'], 2);
  assert.equal(stats.agents.length, 2);
  const before = readFileSync(second, 'utf8');
  run('stats', [...input, '--out', second, '--force'], 1);
  assert.equal(readFileSync(second, 'utf8'), before);
});

test('stats protects lists and listed files even with --force', (t) => {
  const { first, second, dir, run } = fixture(t);
  const list = join(dir, 'hidden-list.json');
  writeFileSync(list, JSON.stringify([first, second]));
  const input = ['--input-list', list, '--out'];
  run('stats', [...input, join(dir, 'summary.json')]);
  for (const file of [list, first, second]) {
    const before = readFileSync(file, 'utf8');
    assert.match(run('stats', [...input, file, '--force'], 1), /不能与/);
    assert.equal(readFileSync(file, 'utf8'), before);
  }
});

test('multiple-file diagnostics identify only the input number and line, preserving an earlier report', (t) => {
  const { first, second, output, args, run } = fixture(t);
  writeFileSync(output, 'preserved');
  writeFileSync(second, '\n{"text":"hidden-invalid",');
  const log = run('generate', [...args, '--force'], 1);
  assert.match(log, /第 2 份.*第 2 行/);
  assert.equal(readFileSync(output, 'utf8'), 'preserved');
  const absent = first + '.missing';
  assert.match(run('stats', ['--input', absent, '--out', second + '.stats'], 1), /第 1 份/);
});

test('generation rejects invalid options, an empty year and omitted explicit paths', (t) => {
  const { args, run, output, input } = fixture(t);
  for (const flags of [
    [...input, '--out', output],
    ['--year', '2026', '--out', output],
    [...args, '--offset', '841'],
    [...args, '--terms', '海浪，海浪'],
    [...args, '--word', '七个字的年度词'],
    [...input, '--year', '2025', '--out', output],
  ])
    run('generate', flags, 1);
  assert.equal(existsSync(output), false);
});
test('English development commands share the same language codes and report defaults', (t) => {
  const { args, input, run, readReport, dir } = fixture(t);
  for (const tool of ['generate', 'stats', 'build']) {
    const help = run(tool, ['--help', '--lang=en']);
    assert.match(help, /Usage:.*--lang/);
    assert.doesNotMatch(help, /\p{Script=Han}/u);
    assert.match(run(tool, ['--lang', 'xx', '-h'], 1), /--lang/);
  }
  assert.match(run('generate', [...args, '--lang', 'en']), /Generated 2026 report/);
  const { html, data } = readReport();
  assert.match(html, /<html lang="en"/);
  assert.equal(data.song, 'Go');
  const stats = join(dir, 'summary-en.json');
  assert.match(run('stats', [...input, '--lang=en', '--out', stats]), /Generated stats/);
  const demo = join(dir, 'demo.html');
  assert.match(run('build', ['--lang=en', '--out', demo]), /Generated 2026 report/);
  assert.match(readFileSync(demo, 'utf8'), /<html lang="en"/);
});
