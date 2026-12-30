import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aggregate } from '../scripts/inputs.mjs';
import Ajv from 'ajv';
import { createUsageTracker } from '../scripts/usage.mjs';
import { modelFamily } from '../scripts/adapters.mjs';

const makeTracker = () => createUsageTracker({ year: 2028, offsetMinutes: 480 });

test('WorkBuddy usage and model names match the canonical message label', () => {
  const tracker = makeTracker();
  const time = '2028-01-01T01:00:00Z';
  tracker.add({ time, agent: 'workbuddy', total: 30 });
  tracker.addModel({ time, agent: 'WORKBUDDY', family: 'gpt' });
  const { usage, models } = tracker.summary();
  assert.deepEqual(usage.map(row => row.name), ['WorkBuddy']);
  assert.deepEqual(models.map(row => row.name), ['WorkBuddy']);
});

test('standard JSONL keeps DeepSeek Harness messages, usage and models under one name', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-demo-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'synthetic.jsonl');
  const time = '2028-01-01T00:00:00Z';
  writeFileSync(file, [
    { time, agent: 'deepseek-harness', text: 'Try a warmer color.' },
    { time, agent: 'DeepSeek_Harness', type: 'usage', usage: { total: 32 }, model: 'deepseek-chat' },
  ].map((row) => JSON.stringify(row)).join('\n'));
  const stats = await aggregate([file], { year: 2028, offsetMinutes: 480, terms: [], word: 'Go' });
  for (const rows of [stats.agents, stats.usage, stats.models]) {
    assert.deepEqual(rows.map((row) => row.name), ['DeepSeek Harness']);
  }
});

test('only model families survive import, with no guesses for missing models', () => {
  for (const [raw, family] of Object.entries({
    'openai/gpt-5-mini': 'gpt',
    o3: 'o',
    'claude-3': 'claude',
    'gemini-2': 'gemini',
    'deepseek-chat': 'deepseek',
    'Qwen3-14B': 'qwen',
    'grok-4': 'grok',
    'Meta-Llama-3': 'llama',
    'mistral-small': 'mistral',
    'kimi-k2': 'kimi',
    'glm-4': 'glm',
    'hidden/private-model': 'other',
  }))
    assert.equal(modelFamily(raw), family);
  for (const raw of [undefined, {}, 'auto', '<synthetic>', ''])
    assert.equal(modelFamily(raw), undefined);
});

test('model preferences count observed assistant replies once and omit incomplete token sums', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'model-demo-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const time = '2028-01-01T00:00:00Z';
  const codex = join(dir, 'synthetic.jsonl');
  const token = {
    type: 'event_msg',
    timestamp: time,
    payload: {
      type: 'token_count',
      info: { total_token_usage: { total_tokens: 77 }, last_token_usage: { total_tokens: 12 } },
    },
  };
  writeFileSync(
    codex,
    [
      { type: 'session_meta', payload: { id: 'hidden-session' } },
      {
        type: 'event_msg',
        timestamp: time,
        payload: { type: 'user_message', message: 'hidden-prompt' },
      },
      { type: 'turn_context', payload: { model: 'gpt-5-hidden' } },
      token,
      { ...token, timestamp: '2028-01-01T00:01:00Z' },
    ]
      .map((row) => JSON.stringify(row))
      .join('\n'),
  );
  const doc = join(dir, 'synthetic.json');
  const reply = (id, usage) => ({
    type: 'assistant',
    timestamp: time,
    sessionId: 'hidden-chat',
    message: { id, role: 'assistant', model: 'claude-hidden-name', usage },
  });
  writeFileSync(
    doc,
    JSON.stringify([
      reply('one'),
      reply('one', { input_tokens: 4, output_tokens: 8 }),
      reply('two'),
      {
        agent: 'OpenCode',
        type: 'usage',
        time,
        usage: { total: 100 },
        model: 'private-deployment',
      },
      {
        agent: 'OpenCode',
        type: 'usage',
        time: '2029-01-01T00:00:00Z',
        usage: { total: 100 },
        model: 'deepseek-chat',
      },
      { agent: 'OpenCode', type: 'usage', time, usage: { total: 25 } },
      {
        id: 'hidden-chat',
        current_node: 'a',
        mapping: {
          u: {
            message: {
              create_time: time,
              author: { role: 'user' },
              content: { parts: ['hidden-prompt'] },
            },
          },
          a: {
            parent: 'u',
            message: {
              create_time: time,
              author: { role: 'assistant' },
              metadata: { model_slug: 'o3-hidden' },
            },
          },
        },
      },
    ]),
  );
  const summary = await aggregate([doc, codex, codex, doc], {
    year: 2028,
    offsetMinutes: 480,
    word: '继续',
    terms: [],
  });
  assert.deepEqual(summary.models, [
    { name: 'Claude Code', family: 'claude', calls: 2 },
    { name: 'ChatGPT', family: 'o', calls: 1 },
    { name: 'Codex', family: 'gpt', calls: 1, total: 12 },
    { name: 'OpenCode', family: 'other', calls: 1, total: 100 },
  ]);
  assert.doesNotMatch(JSON.stringify(summary), /hidden|private/);
  assert.equal(summary.usage[0].total, 125);
});

test('mixed file imports do not double-count requests covered by a cumulative snapshot', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'usage-demo-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const a = join(dir, 'first.ndjson'),
    b = join(dir, 'second.json');
  const row = (time, total, cumulative = false) => ({
    type: 'usage',
    agent: 'Codex',
    conversation: 'hidden-chat',
    time,
    usage: { total },
    cumulative,
  });
  const first = [
    { ...base, text: 'hidden-prompt' },
    row('2028-01-01T10:00:00Z', 150, true),
    row('2028-01-01T10:30:00Z', 10),
  ];
  writeFileSync(a, first.map((o) => JSON.stringify(o)).join('\n'));
  writeFileSync(
    b,
    JSON.stringify([row('2028-01-01T11:00:00Z', 175, true), row('2028-01-01T11:30:00Z', 20)]),
  );
  const result = await aggregate([b, a, b], {
    year: 2028,
    offsetMinutes: 480,
    word: '继续',
    terms: [],
  });
  assert.equal(result.usage[0].total, 195);
  assert.equal(result.usage[0].records, 3);
  assert.equal(result.agents[0].total, 1);
  assert.ok(!JSON.stringify(result).includes('hidden-'));
});
const base = { time: '2028-01-01T03:00:00Z', agent: 'Codex', conversation: 'hidden-chat' };
const snapshot = (time, total, output) => ({
  ...base,
  time,
  total,
  cumulative: true,
  input: total - output,
  output,
  cacheRead: 0,
  reasoning: 0,
});

test('cumulative counters use previous-year baselines, sort microseconds and ignore repeated snapshots', () => {
  const tracker = makeTracker();
  // Unsorted exports, two updates within one millisecond, one duplicated snapshot.
  for (const row of [
    snapshot('2027-12-31T16:00:00.000009Z', 180, 45),
    snapshot('2027-12-31T16:00:00.000003Z', 150, 40),
    snapshot('2027-12-31T15:59:59Z', 100, 30),
    { ...base, time: '2028-01-07T09:00:00Z', total: 180, cumulative: true },
    snapshot('2028-01-31T16:00:00Z', 300, 80),
    snapshot('2028-12-31T16:00:00Z', 400, 100),
  ])
    tracker.add(row);
  const snapshotResult = tracker.result();
  assert.deepEqual(snapshotResult, [
    {
      name: 'Codex',
      total: 200,
      input: 150,
      output: 50,
      cacheRead: 0,
      cacheWrite: null,
      reasoning: 0,
      monthly: [80, 120, ...Array(10).fill(0)],
      records: 3,
    },
  ]);
  assert.deepEqual(tracker.result(), snapshotResult);
});

test('counter resets and independent conversations start fresh sequences', () => {
  const tracker = makeTracker();
  tracker.add(snapshot('2028-01-01T01:00:00Z', 100, 10));
  tracker.add(snapshot('2028-01-01T02:00:00Z', 15, 3));
  tracker.add(snapshot('2028-01-01T03:00:00Z', 20, 5));
  tracker.add(snapshot('2028-01-01T04:00:00Z', 0, 0));
  tracker.add(snapshot('2028-01-01T05:00:00Z', 70, 10));
  tracker.add({ ...snapshot('2028-01-01T02:00:00Z', 15, 3), conversation: 'hidden-other' });
  const [usage] = tracker.result();
  assert.equal(usage.total, 205);
  assert.equal(usage.output, 28);
  assert.equal(usage.input, 177);
  assert.equal(usage.records, 5);
});

test('deduplicate streamed IDs within one conversation and separate tools; never publish identifiers', () => {
  const tracker = makeTracker();
  const item = {
    ...base,
    id: 'hidden-uuid',
    total: 50,
    input: 40,
    output: 10,
    cacheRead: 30,
    reasoning: 4,
  };
  tracker.add(item);
  tracker.add({ ...item, agent: 'CODEX', total: 60, output: 20 });
  tracker.add({ ...item, agent: 'Claude_code' });
  tracker.add({ ...item, conversation: 'hidden-second' });
  const usage = tracker.result();
  assert.deepEqual(
    usage.map(({ name, total, records }) => [name, total, records]),
    [
      ['Codex', 110, 2],
      ['Claude Code', 50, 1],
    ],
  );
  assert.equal(usage[0].input, 80);
  assert.equal(usage[0].cacheRead, 60);
  assert.equal(usage[0].reasoning, 8);
  assert.ok(!JSON.stringify(usage).includes('hidden-'));
});

test('equivalent instants deduplicate without IDs; partial breakdowns stay null', () => {
  const tracker = makeTracker();
  tracker.add({ ...base, total: 17 });
  tracker.add({ ...base, time: '2028-01-01T11:00:00.000+08:00', total: 17 });
  tracker.add({ ...base, time: '2028-01-01T03:00:00.00001Z', total: 17, input: 12, output: 5 });
  const [usage] = tracker.result();
  assert.equal(usage.total, 34);
  assert.equal(usage.records, 2);
  for (const k of ['input', 'output', 'cacheRead', 'cacheWrite', 'reasoning'])
    assert.equal(usage[k], null);
});

test('omit missing, unscoped cumulative, zero and out-of-period usage; never estimate tokens', () => {
  const tracker = makeTracker();
  tracker.add({ ...base, total: 10, cumulative: true, conversation: null });
  tracker.add({ ...base, total: 0 });
  tracker.add({ ...base, total: -5 });
  tracker.add({ ...base, total: 1.5 });
  tracker.add({ ...base, time: '2027-12-30T12:00:00Z', total: 6 });
  tracker.add({ ...base, time: '2028-12-31T17:00:00Z', total: 7 });
  tracker.add({ ...base, time: '2027-12-31T15:59:00Z', total: 9, cumulative: true });
  assert.equal(tracker.result(), undefined);
  assert.throws(
    () => tracker.add({ ...base, agent: 'hidden-file/path', total: 15 }),
    (error) => !error.message.includes('hidden-file'),
  );
});

test('impossible subcounts are unknown and overflowing totals fail', () => {
  const tracker = makeTracker();
  tracker.add({
    ...base,
    total: 40,
    input: 30,
    output: 10,
    reasoning: 12,
    cacheRead: 20,
    cacheWrite: 15,
  });
  const [usage] = tracker.result();
  assert.equal(usage.total, 40);
  assert.equal(usage.cacheRead, null);
  assert.equal(usage.cacheWrite, null);
  assert.equal(usage.reasoning, null);
  tracker.add({ ...base, total: Number.MAX_SAFE_INTEGER });
  assert.throws(() => tracker.result(), /安全整数/);
});

test('usage is optional in the schema and its shape is restricted', () => {
  const fixture = (file) =>
    JSON.parse(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  const validate = new Ajv().compile(fixture('schema/stats.schema.json'));
  const example = fixture('examples/stats.json');
  const { usage, ...legacy } = example;
  assert.ok(validate(legacy));
  assert.ok(validate(example));
  assert.deepEqual(
    usage.map((row) => row.name),
    example.agents.map((row) => row.name),
  );
  for (const row of usage)
    assert.equal(
      row.total,
      row.monthly.reduce((a, b) => a + b, 0),
    );
  for (const patch of [
    { name: 'hidden/path' },
    { monthly: [1] },
    { records: 0 },
    { total: -1 },
    { input: 2.5 },
    { id: 'hidden' },
  ])
    assert.equal(validate({ ...legacy, usage: [{ ...usage[0], ...patch }] }), false);
});

test('Codex fork snapshots contribute only new requests and skip copied history', () => {
  const tracker = makeTracker();
  const paired = (conversation, second, total, request) => ({
    ...snapshot('2028-01-01T01:00:0' + second + 'Z', total, 10),
    conversation,
    last: {
      total: request,
      input: request - 2,
      output: 2,
      cacheRead: 0,
      cacheWrite: null,
      reasoning: 1,
    },
  });
  tracker.add(paired('first', 1, 10000, 40));
  tracker.add(paired('first', 2, 10000, 40));
  tracker.add(paired('fork', 3, 10000, 40));
  tracker.add(paired('fork', 4, 10010, 10));
  const [result] = tracker.result();
  assert.equal(result.total, 50);
  assert.equal(result.input, 46);
  assert.equal(result.records, 2);
});

const paired = (conversation, time, total, request, id) => ({
  ...snapshot(time, total, total / 5),
  conversation,
  id,
  last: { total: request, input: request * 0.8, output: request / 5 },
});

test('Codex paired snapshots leave intervening requests in their own month', () => {
  const tracker = makeTracker();
  const first = paired('A', '2028-01-31T15:58:00Z', 100, 100);
  const middle = {
    ...base,
    conversation: 'A',
    time: '2028-01-31T15:59:00Z',
    total: 50,
    input: 40,
    output: 10,
  };
  const last = paired('A', '2028-01-31T16:00:00Z', 170, 20);
  for (const row of [last, middle, first, middle, last]) tracker.add(row);
  const [result] = tracker.result();
  assert.equal(result.total, 170);
  assert.equal(result.records, 3);
  assert.equal(result.input, 136);
  assert.equal(result.output, 34);
  assert.deepEqual(result.monthly.slice(0, 2), [150, 20]);
  // The subsequent cumulative-only snapshot covers its own interval, not January.
  tracker.add({ ...snapshot('2028-02-01T01:00:00Z', 200, 40), conversation: 'A' });
  assert.equal(tracker.result()[0].total, 200);
});

test('Codex collapses a same-instant request mirror but keeps a distinct request', () => {
  const tracker = makeTracker();
  tracker.add(paired('A', '2028-01-01T01:01:00Z', 100, 100));
  const end = paired('A', base.time, 140, 20, 'end');
  const request = {
    ...base,
    ...end.last,
    conversation: 'A',
    time: '2028-01-01T11:00:00.000+08:00',
  };
  for (const row of [end, request, { ...request, id: 'other' }]) tracker.add(row);
  const [result] = tracker.result();
  assert.equal(result.total, 140);
  assert.equal(result.records, 3);
});

test('a repeated paired snapshot also suppresses its matching same-instant mirror', () => {
  const tracker = makeTracker();
  const first = paired('A', base.time, 100, 100);
  const repeat = { ...first, time: '2028-01-01T04:00:00Z' };
  tracker.add(first);
  tracker.add({ ...base, ...first.last, conversation: 'A', time: repeat.time });
  tracker.add(repeat);
  const [result] = tracker.result();
  assert.equal(result.total, 100);
  assert.equal(result.records, 1);
});

test('a reset cannot absorb a standalone request after the previous-year baseline', () => {
  const tracker = makeTracker();
  tracker.add(snapshot('2027-12-31T15:59:00Z', 100, 20));
  tracker.add({ ...base, total: 25 });
  tracker.add(snapshot('2028-01-01T04:00:00Z', 10, 2));
  tracker.add(snapshot('2028-01-01T05:00:00Z', 20, 4));
  assert.equal(tracker.result()[0].total, 45);
});

test('identical Codex counters on independent sequences count separately with or without IDs', () => {
  for (const ids of [true, false]) {
    const tracker = makeTracker();
    for (const day of [17, 16, 17]) {
      const conversation = 'hidden-' + day;
      const time = '2028-05-' + day + 'T09:00:0';
      tracker.add(paired(conversation, time + '2Z', 150, 50, ids ? day + '-2' : null));
      tracker.add(paired(conversation, time + '1Z', 100, 100, ids ? day + '-1' : null));
    }
    const [result] = tracker.result();
    assert.equal(result.total, 300);
    assert.equal(result.records, 4);
    assert.equal(result.monthly[4], 300);
  }
});

test('Codex inherited snapshots require matching counters and compatible event IDs', () => {
  const tracker = makeTracker();
  tracker.add(paired('one', base.time, 150, 50, 'hidden-1'));
  tracker.add(paired('two', base.time, 150, 50, 'hidden-2'));
  tracker.add(paired('three', base.time, 150, 20, 'hidden-1'));
  tracker.add(paired('copy', base.time, 150, 50, 'hidden-1'));
  const [result] = tracker.result();
  assert.equal(result.total, 120);
  assert.equal(result.records, 3);
  assert.ok(!JSON.stringify(result).includes('hidden-'));
});

test('a copied Codex opening matches its source even when the fork was imported first', () => {
  const tracker = makeTracker();
  tracker.add(paired('fork', '2028-02-04T08:00:00Z', 150, 50));
  tracker.add(paired('source', '2028-01-01T01:00:00Z', 100, 100));
  tracker.add(paired('source', '2028-01-01T02:00:00Z', 150, 50));
  const [result] = tracker.result();
  assert.deepEqual(result.monthly.slice(0, 2), [150, 0]);
});
