import test from 'node:test';
import assert from 'node:assert/strict';
import { annualRanking } from '../src/components/ranking.js';

test('localized rankings change all metric descriptions and keep the same scores', (context) => {
  const original = globalThis.YRLocale;
  context.after(() => {
    if (original === undefined) delete globalThis.YRLocale;
    else globalThis.YRLocale = original;
  });
  const source = annualRanking({});
  for (const [index, days] of [[1, 'Active days'], [2, '活躍日'], [3, '利用日数'], [4, '활동 일수']]) {
    globalThis.YRLocale = { t: (...translations) => translations[index] };
    const board = annualRanking({});
    assert.equal(board.metrics.days[0], days);
    for (const [metric, [label, unit, description]] of Object.entries(board.metrics)) {
      assert.ok(label && description && typeof unit === 'string', metric);
      assert.notEqual(description, source.metrics[metric][2]);
      const scores = (ranking) => ranking.examples(2028, 'codex', metric).map(row => row.value);
      assert.deepEqual(scores(board), scores(source));
    }
  }
});

test('the homepage and report share a deterministic fictional board for every metric', () => {
  const { metrics, examples } = annualRanking({});
  const offline = annualRanking(report);
  for (const metric of Object.keys(metrics)) {
    const rows = examples(2028, 'codex', metric);
    assert.deepEqual(rows, offline.examples(2028, 'codex', metric, 'gpt'));
    assert.equal(rows.length, 10);
    const full = examples(2028, 'codex', metric, 'gpt', 20);
    assert.equal(new Set(full.map(row => row.name)).size, 20);
    assert.deepEqual(full.filter(row => rows.some(r => r.name === row.name)), rows);
    assert.ok(full.every(({ value }, i) => Number.isSafeInteger(value) && value >= 0 &&
      (!i || value <= full[i - 1].value)));
    assert.ok(rows.every(({ name, value }) => name && Number.isSafeInteger(value) && value >= 0));
    assert.ok(rows.every((row, i) => !i || row.value <= rows[i - 1].value));
  }
  const calls = examples(2028, 'all', 'modelCalls');
  assert.notDeepEqual(calls, examples(2028, 'all', 'modelCalls', 'claude'));
  assert.notDeepEqual(calls, examples(2028, 'codex', 'modelCalls'));
  assert.notDeepEqual(calls, examples(2029, 'all', 'modelCalls'));
});

const report = {
  year: 2028,
  total: 10,
  threads: 2,
  yearDays: [
    ['2028-02-28', 1],
    ['2028-02-29', 4],
    ['2028-03-01', 3],
    ['2028-03-04', 2],
  ],
  hr: Array.from({ length: 24 }, (_, i) => ({ 5: 1, 6: 6, 18: 3 })[i] || 0),
  agents: [
    { name: 'Codex CLI', total: 10, days: 4, monthly: [0, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  ],
  usage: [{ tool: 'codex', total: 32, cacheRead: 0 }],
};
test('a single-tool legacy report uses its original leap-year heatmap, hours and sessions', () => {
  const model = annualRanking(report);
  assert.deepEqual(model.activity('codex'), report.yearDays);
  const v = model.values('codex');
  assert.deepEqual(v, model.values('all'));
  assert.equal(v.streak, 3);
  assert.equal(v.peak, 4);
  assert.equal(v.weekend, 20);
  assert.equal(v.night, 30);
  assert.equal(v.early, 10);
  assert.equal(v.perSession, 5);
  assert.equal(v.cacheRead, 0);
  assert.equal(v.cacheWrite, null);
  assert.equal(model.values('claude').days, null);
});
test('DeepSeek Harness is a separate tool, even when it uses a DeepSeek model', () => {
  const board = annualRanking({
    ...report,
    agents: [{ ...report.agents[0], name: 'DeepSeek Harness' }],
    usage: [{ name: 'deepseek-harness', total: 32 }],
    models: [{ tool: 'deepseek_harness', family: 'deepseek', calls: 3, total: 32 }],
  });
  assert.equal(board.tools.deepseek_harness, 'DeepSeek Harness');
  const score = board.values('deepseek_harness', 'deepseek');
  assert.equal(score.messages, 10);
  assert.equal(score.tokens, 32);
  assert.equal(score.modelCalls, 3);
  assert.equal(board.values('deepseek').messages, null);
  assert.equal(board.values('other').messages, null);
});

test('missing per-tool counters in multi-tool reports stay unranked', () => {
  const model = annualRanking({
    ...report,
    total: 20,
    agents: [...report.agents, { ...report.agents[0], name: 'Claude Code' }],
  });
  assert.equal(model.activity('codex'), null);
  const v = model.values('codex');
  for (const k of ['night', 'weekend', 'peak', 'sessions', 'streak', 'modelCalls'])
    assert.equal(v[k], null);
  assert.equal(v.messages, 10);
  assert.equal(v.activeMonths, 2);
});
test('model preferences use only measured calls within the selected tool', () => {
  const model = annualRanking({
    ...report,
    models: [
      { tool: 'codex', family: 'gpt', calls: 3, total: 17 },
      { tool: 'codex', family: 'o', calls: 1, total: 15 },
      { tool: 'claude', family: 'claude', calls: 6, total: 60 },
    ],
  });
  assert.equal(model.values('codex', 'gpt').modelShare, 75);
  assert.equal(model.values('all', 'gpt').modelShare, 30);
  assert.equal(model.values('codex', 'claude').modelTokens, null);
  assert.equal(model.preferences('all')[0].family, 'claude');
  assert.deepEqual(
    model.groups.flatMap(([, keys]) => keys).sort(),
    Object.keys(model.metrics).sort(),
  );
});
