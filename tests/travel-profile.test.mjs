import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { derive } from '../scripts/report.mjs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const getProfile = runInNewContext(read('src/travel-profile.js') + '\ntravelProfile');
const profile = (data) => structuredClone(getProfile(data));
const demo = () =>
  derive(JSON.parse(read('examples/report.json')), JSON.parse(read('examples/stats.json'))).data;
const kinds = (result) => result.relics.map(({ kind }) => kind);

const values = (data) => profile(data).axes.map(({ value }) => value);

function season() {
  const hr = Array(24).fill(0);
  hr[6] = 13;
  hr[18] = 11;
  const counts = [18, 2, 2, 2];
  return {
    total: 24,
    yearDays: ['2024-02-29', '2024-04-01', '2024-07-01', '2024-12-31'].map((day, i) => [
      day,
      counts[i],
    ]),
    threads: 5,
    agents: [{ total: 24 }],
    hr,
  };
}

test('four independent facts expose only short values and verifiable details', () => {
  const data = season();
  const result = profile(data);
  assert.deepEqual(Object.keys(result).sort(), ['axes', 'night', 'relics']);
  assert.deepEqual(values(data), ['白天更多', '1天75%', '4.8条', '1个来源']);
  for (const item of result.axes) {
    assert.deepEqual(Object.keys(item).sort(), ['detail', 'label', 'value']);
    assert.ok(item.label && /\d/.test(item.detail));
  }
  assert.match(result.axes[1].detail, /18 \/ 24/);
  assert.match(result.axes[2].detail, /24.*5/);
  assert.deepEqual(values({ ...data, total: 441, threads: 10 }), [
    '白天更多',
    '1天75%',
    '44.1条',
    '1个来源',
  ]);
});

test('peak shares use the busiest dated days even when the total includes other messages', () => {
  const yearDays = Array.from({ length: 120 }, (_, i) => [
    new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10),
    i % 4 === 3 ? 7 : 1,
  ]);
  const result = profile({ yearDays, total: 400 });
  assert.equal(result.axes[1].value, '30天70%');
  assert.match(result.axes[1].detail, /210 \/ 300/);
  assert.equal(
    values({
      yearDays: [
        ['2024-02-01', 999],
        ['2024-02-02', 1],
      ],
    })[1],
    '1天>99%',
  );
  const big = profile({ threads: 1, total: 1_000_000_000 });
  assert.equal(big.axes[2].value, '10亿条');
  assert.match(big.axes[2].detail, /1,000,000,000/);
});

test('the actual renderer data yields eight chronological keepsakes without mutating inputs', () => {
  const data = demo();
  const original = structuredClone(data);
  const result = profile(data);
  assert.deepEqual(data, original);
  assert.deepEqual(kinds(result), [
    'ticket',
    'prism',
    'beacon',
    'lamp',
    'radio',
    'press',
    'meter',
    'envelope',
  ]);
  assert.deepEqual(
    result.relics.map(({ scene }) => scene),
    [1, 1, 2, 3, 6, 8, 9, 12],
  );
  assert.ok(
    result.relics.every(({ title, detail }) => title.length >= 2 && title.length <= 7 && detail),
  );
  assert.match(result.relics.find(({ kind }) => kind === 'meter').detail, /16,508,050/);
  assert.match(result.relics.find(({ kind }) => kind === 'ticket').detail, /89/);
  assert.match(result.relics.find(({ kind }) => kind === 'radio').detail, /4/);
  assert.match(result.relics.find(({ kind }) => kind === 'press').detail, /81,264/);
  assert.deepEqual(
    result.axes.map(({ label }) => label),
    ['消息时段', '高峰占比', '会话均值', '消息来源'],
  );
});

test('one day is a memory, not an annual pattern; no tokens or devices are inferred', () => {
  const hr = Array(24).fill(0);
  hr[12] = 1;
  const result = profile({
    yearDays: [['2024-02-29', 1]],
    total: 1,
    hr,
    threads: null,
    usage: [{ total: 0 }],
  });
  assert.deepEqual(
    result.axes.map(({ value }) => value),
    ['白天更多', '1个活跃日', '均值未知', '来源未知'],
  );
  assert.match(result.axes[1].detail, /2 月 29 日.*1 条/);
  assert.equal(result.night, false);
  assert.deepEqual(kinds(result), ['ticket', 'beacon', 'press', 'envelope']);
  assert.match(result.relics[0].detail, /2 月 29 日/);
  assert.deepEqual(kinds(profile({})), []);
});

test('missing information leaves only the affected facts unknown', () => {
  const data = season();
  data.threads = null;
  delete data.agents;
  assert.deepEqual(values(data), ['白天更多', '1天75%', '均值未知', '来源未知']);
  assert.deepEqual(kinds(profile(data)), ['ticket', 'prism', 'beacon', 'press', 'envelope']);
  assert.deepEqual(values({}), ['时段未知', '日期未知', '均值未知', '来源未知']);
  assert.deepEqual(values({ agents: [{}, {}], threads: 8 }), [
    '时段未知',
    '日期未知',
    '均值未知',
    '2个来源',
  ]);
  assert.doesNotMatch(JSON.stringify(profile({})), /undefined|NaN|Infinity|0 个会话/);
});

test('night art requires a strict majority of messages with recorded hours', () => {
  const data = season();
  data.total = 200;
  assert.equal(profile(data).night, false);
  data.hr[5] = 2;
  assert.equal(values(data)[0], '昼夜平分');
  assert.equal(profile(data).night, false);
  data.hr[17] = 1;
  assert.equal(values(data)[0], '白天更多');
  data.hr[18] += 2;
  assert.equal(values(data)[0], '夜间更多');
  assert.equal(profile(data).night, true);
  assert.ok(kinds(profile(data)).includes('lamp'));
  for (const hr of [undefined, [], Array(24).fill(0)]) {
    assert.equal(profile({ ...data, hr }).night, false);
    assert.equal(values({ ...data, hr })[0], '时段未知');
    assert.ok(!kinds(profile({ ...data, hr })).includes('lamp'));
  }
});

test('profile prose never includes source labels, keywords, or stored memories', () => {
  const data = demo();
  data.agents[0].name = 'private-source';
  data.song = 'private-song';
  data.months[0].memory = { text: 'private-memory' };
  assert.doesNotMatch(JSON.stringify(profile(data)), /private-/);
});
