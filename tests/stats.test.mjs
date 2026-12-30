import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { createAccumulator } from '../scripts/accumulate.mjs';

const script = fileURLToPath(new URL('../scripts/stats.mjs', import.meta.url));
const flags = ['--input', 'messages.ndjson', '--out', 'private/stats.json'];
const config = {
  year: 2024,
  offsetMinutes: 480,
  song: { word: '回声' },
  albums: [{ terms: ['山', '山谷', '云'] }, { terms: ['山', '回声'] }],
};
const one = { time: '2024-02-29T01:23:45Z', text: '回声', conversation: 'fictional-a' };

function fixture(t, lines, overrides = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'replay-stats-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const input = join(cwd, 'messages.ndjson');
  const out = join(cwd, 'private', 'stats.json');
  mkdirSync(join(cwd, 'examples'));
  writeFileSync(join(cwd, 'examples', 'report.json'), JSON.stringify({ ...config, ...overrides }));
  writeFileSync(
    input,
    '\uFEFF' +
      lines.map((row) => (typeof row === 'string' ? row : JSON.stringify(row))).join('\r\n'),
  );
  function run(args = flags, expected = 0) {
    const result = spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });
    assert.equal(result.status, expected, result.stderr || result.stdout);
    return result.stderr + result.stdout;
  }
  return { input, out, run, read: () => JSON.parse(readFileSync(out, 'utf8')) };
}

test('apply the report offset before filtering and grouping, even across New Year', (t) => {
  const f = fixture(t, [
    { time: '2024-12-31T15:59:59.999Z', text: '山谷山谷的回声', conversation: 'fictional-b' },
    { time: '2023-12-31T16:00:00Z', text: ' 回声 ', conversation: 'fictional-a' },
    { time: '2024-12-31T16:00:00Z', text: '云' },
    { time: '2023-12-31T15:59:59.999Z', text: '云' },
    { time: '2024-02-29T09:00:00+08:00', text: '   ' },
    '',
    one,
  ]);
  f.run();
  const hours = Array(24).fill(0);
  hours[0] = hours[9] = hours[23] = 1;
  assert.deepEqual(f.read(), {
    daily: { '2024-01-01': 1, '2024-02-29': 1, '2024-12-31': 1 },
    hours,
    threads: 2,
    songHits: 3,
    songOnly: 2,
    terms: { 山: 1, 山谷: 1, 云: 0, 回声: 3 },
    agents: [
      {
        name: '未标注',
        total: 3,
        days: 3,
        daily: { '2024-01-01': 1, '2024-02-29': 1, '2024-12-31': 1 },
        hours,
        threads: 2,
        monthly: [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      },
    ],
    writing: { characters: 11, lengths: [3, 0, 0, 0], questions: 0 },
  });
  assert.doesNotMatch(readFileSync(f.out, 'utf8'), /fictional|山谷的回声/);
});

test('deduplicate the same instant, exact original text and conversation only', (t) => {
  const f = fixture(
    t,
    [
      one,
      one,
      { ...one, time: '2024-02-29T09:23:45.000+08:00' },
      { ...one, time: '2024-02-29T01:23:45.00001Z' },
      { ...one, text: '回声回声' },
      { ...one, text: '回声 ' },
      { ...one, conversation: 'fictional-b' },
    ],
    { offsetMinutes: -210 },
  );
  f.run([...flags, '--config', 'examples/report.json']);
  const stats = f.read();
  assert.deepEqual(stats.daily, { '2024-02-28': 5 });
  assert.equal(stats.hours[21], 5);
  assert.equal(stats.songHits, 5);
  assert.equal(stats.songOnly, 4);
  assert.equal(stats.terms['回声'], 5);
  assert.equal(stats.threads, 2);
});

test('missing identifiers never produce a misleading thread count', (t) => {
  const noId = { time: one.time, text: '云云' };
  const f = fixture(t, [noId, noId, one]);
  f.run();
  assert.equal(f.read().threads, null);
  assert.equal(f.read().terms['云'], 1);
  const empty = fixture(t, ['', { ...one, text: ' ' }]);
  empty.run();
  assert.deepEqual(empty.read().daily, {});
  assert.equal(empty.read().threads, null);
  assert.deepEqual(empty.read().hours, Array(24).fill(0));
});

test('malformed input is rejected without copying raw lines into diagnostics', (t) => {
  for (const invalid of [
    '{"text":"private-fixture",',
    { time: '2024-04-31T08:00:00Z', text: 'private-fixture' },
    { time: '2024-01-01T12:00:00', text: 'private-fixture' },
    { text: 1, time: one.time },
  ]) {
    const f = fixture(t, [one, invalid]);
    const log = f.run(flags, 1);
    assert.match(log, /第 2 行/);
    assert.doesNotMatch(log, /private-fixture/);
    assert.equal(existsSync(f.out), false);
  }
});

test('require explicit paths and never overwrite existing files without --force', (t) => {
  const f = fixture(t, [one]);
  f.run(['--input', 'messages.ndjson'], 1);
  f.run(['--out', 'private/stats.json'], 1);
  assert.equal(existsSync(f.out), false);
  f.run();
  writeFileSync(f.out, 'preserved');
  assert.match(f.run(flags, 1), /--force/);
  assert.equal(readFileSync(f.out, 'utf8'), 'preserved');
  f.run([...flags, '--force']);
  assert.equal(f.read().songOnly, 1);
  const before = readFileSync(f.input, 'utf8');
  f.run(['--input', 'messages.ndjson', '--out', './messages.ndjson', '--force'], 1);
  assert.equal(readFileSync(f.input, 'utf8'), before);
});

test('reject invalid word, terms, year or offset before writing output', (t) => {
  for (const overrides of [
    { song: { word: '' } },
    { albums: [{ terms: [false] }] },
    { year: '2024' },
    { offsetMinutes: 1.5 },
  ]) {
    const f = fixture(t, [one], overrides);
    f.run(flags, 1);
    assert.equal(existsSync(f.out), false);
  }
});

const collector = () =>
  createAccumulator({ year: 2024, offsetMinutes: 480, word: '回声', terms: ['山', '山谷'] });

test('agent labels scope both deduplication and conversations across files', () => {
  const stats = collector();
  stats.addRecord({ ...one, agent: ' CODEX ' });
  stats.addRecord({ ...one, agent: 'Codex', time: '2024-02-29T09:23:45+08:00' });
  stats.addLine(JSON.stringify({ ...one, agent: 'Claude_Code' }));
  stats.addRecord({ ...one, agent: 'claude-code', time: '2024-02-29T16:15:00Z' });
  const snapshot = stats.result();
  assert.equal(snapshot.threads, 2);
  assert.equal(snapshot.songHits, 3);
  assert.deepEqual(snapshot.daily, { '2024-02-29': 2, '2024-03-01': 1 });
  assert.deepEqual(snapshot.agents, [
    {
      name: 'Claude Code',
      total: 2,
      days: 2,
      daily: { '2024-02-29': 1, '2024-03-01': 1 },
      hours: Array.from({ length: 24 }, (_, i) => Number(i === 0 || i === 9)),
      threads: 1,
      monthly: [0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
    {
      name: 'Codex',
      total: 1,
      days: 1,
      daily: { '2024-02-29': 1 },
      hours: Array.from({ length: 24 }, (_, i) => Number(i === 9)),
      threads: 1,
      monthly: [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    },
  ]);
  stats.addRecord({ ...one, agent: 'codex', conversation: undefined });
  const incomplete = stats.result();
  assert.equal(incomplete.threads, null);
  assert.equal(incomplete.agents.find((a) => a.name === 'Codex').threads, null);
  assert.equal(incomplete.agents.find((a) => a.name === 'Claude Code').threads, 1);
  assert.doesNotMatch(JSON.stringify(incomplete), /fictional|回声/);
  assert.equal(snapshot.agents[1].monthly[1], 1);
  assert.equal(snapshot.writing.lengths[0], 3);
});

test('writing buckets count non-whitespace code points and messages with question marks', () => {
  const stats = collector();
  const messages = [
    '🙂',
    '好'.repeat(8) + '？?',
    ' x\n'.repeat(11),
    '上'.repeat(50),
    '🌍'.repeat(51),
    '🌊'.repeat(200),
    ' '.repeat(5) + 'a'.repeat(200) + '?',
  ];
  for (const text of [...messages, ...messages, '\n  ']) {
    stats.addRecord({ ...one, agent: '笔记助手 2', text });
  }
  assert.deepEqual(stats.result().writing, {
    characters: 524,
    lengths: [2, 2, 2, 1],
    questions: 2,
  });
  assert.equal(stats.result().agents[0].name, '笔记助手 2');
});

test('only short public agent labels are accepted and errors never quote rejected values', () => {
  const stats = collector();
  for (const agent of [
    'secret@example.invalid',
    'secret/home',
    'secret\\file',
    '<secret>',
    'secret'.repeat(4),
    'secret\u0000x',
    'secret\u202Ex',
    { name: 'secret' },
  ]) {
    assert.throws(
      () => stats.addRecord({ ...one, agent }),
      (error) => error.message.includes('agent') && !error.message.includes('secret'),
    );
  }
  assert.equal(stats.result().agents.length, 0);
  for (let n = 0; n < 64; n++) stats.addRecord({ ...one, agent: 'Assistant ' + n });
  assert.throws(() => stats.addRecord({ ...one, agent: 'extra' }), /64/);
  assert.equal(stats.result().agents.length, 64);
});

test('schema keeps legacy reports valid, checks label safety and enforces bucket sizes', () => {
  const data = (file) => JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  const validate = new Ajv().compile(data('schema/stats.schema.json'));
  const example = data('examples/stats.json');
  const { agents, writing, ...legacy } = example;
  assert.ok(validate(example));
  assert.ok(validate(legacy));
  for (const invalid of [
    { agents: [{ ...agents[0], name: 'private/name' }] },
    { agents: [{ ...agents[0], monthly: [1] }] },
    { writing: { ...writing, lengths: [1, 2, 3] } },
    { writing: { ...writing, characters: -2 } },
    { writing: { ...writing, questions: 'unknown' } },
  ])
    assert.equal(validate({ ...legacy, ...invalid }), false);
  const sum = (values) => values.reduce((a, b) => a + b, 0);
  const months = Array(12).fill(0);
  for (const [date, n] of Object.entries(example.daily)) months[Number(date.slice(5, 7)) - 1] += n;
  assert.deepEqual(
    months,
    months.map((_, i) => sum(agents.map((a) => a.monthly[i]))),
  );
  assert.equal(sum(agents.map((a) => a.threads)), example.threads);
  assert.equal(sum(writing.lengths), sum(months));
});
