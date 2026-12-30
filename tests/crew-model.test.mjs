import assert from 'node:assert/strict';
import test from 'node:test';
import { createCrewModel } from '../src/components/crew-model.js';
const sample = () => {
  const hr = Array(24).fill(0);
  [0, 5, 6, 11, 12, 17, 18, 23].forEach((hour, i) => {
    hr[hour] = [1, 9, 3, 17, 23, 7, 5, 35][i];
  });
  const yearDays = [
    ['2024-01-01', 10],
    ['2024-04-07', 20],
    ['2024-07-03', 30],
    ['2024-10-01', 40],
  ];
  return { year: 2024, yearDays, daily: yearDays.slice(0, 1), hr, secret: '虚构内容' };
};

test('local six-hour buckets, Monday-first weekdays and quarters use message counts', () => {
  const data = sample();
  const before = structuredClone(data);
  const { me, examples } = createCrewModel(data);
  assert.deepEqual(structuredClone(me), {
    year: 2024,
    id: me.id,
    days: 4,
    streak: 1,
    hours: [10, 20, 30, 40],
    week: [10, 40, 30, 0, 0, 0, 20],
    season: [10, 20, 30, 40],
  });
  assert.equal(examples.length, 3);
  assert.equal(new Set([me, ...examples].map((p) => p.id)).size, 4);
  assert.notEqual(me.id, createCrewModel(data).me.id);
  assert.deepEqual(data, before);
});

test('apportionment always totals 100 and missing axes remain independent', () => {
  const hr = Array(24).fill(0);
  hr[0] = hr[6] = hr[18] = 1;
  const { me } = createCrewModel({ year: 2024, hr });
  assert.deepEqual(structuredClone(me), {
    year: 2024,
    id: me.id,
    days: null,
    streak: null,
    hours: [34, 33, 0, 33],
    week: null,
    season: null,
  });
  for (const invalid of [
    undefined,
    null,
    [],
    Array(24).fill(0),
    Array(23).fill(2),
    Array(24).fill(-1),
  ]) {
    const { me } = createCrewModel({ ...sample(), hr: invalid });
    assert.equal(me.hours, null);
    assert.equal(me.week[6], 20);
  }
});

test('only the seven aggregate fields are encoded, with nulls different from zeros', () => {
  for (const data of [sample(), { year: 2024 }, { year: 2024, yearDays: [], daily: [] }]) {
    const { me, examples, encode, decode } = createCrewModel(data);
    for (const person of [me, ...examples]) {
      const code = encode(person);
      assert.match(code, /^[a-zA-Z0-9.-]{1,62}$/);
      assert.equal(encode({ ...person, extra: '虚构内容', raw: data }), code);
      assert.deepEqual(decode(code), person);
    }
  }
});

test('reject malformed, noncanonical, impossible and different-year codes without echoing input', () => {
  const { me, encode, decode } = createCrewModel(sample());
  const code = encode(me);
  const patch = (i, value) =>
    code
      .split('.')
      .map((v, j) => (j === i ? value : v))
      .join('.');
  for (const bad of [
    null,
    [],
    {},
    '',
    code + '\n',
    ' ' + code,
    code + '.x',
    code.slice(0, -1),
    patch(0, 'YR2'),
    patch(2, '<html>'),
    patch(3, '04'),
    patch(3, '-1'),
    patch(4, '5'),
    patch(3, '367'),
    patch(5, 'ff000000'),
    patch(6, '0a281e000000'),
    patch(7, '0a141e2x'),
  ]) {
    assert.throws(() => decode(bad), /^Error: 好友码格式不正确/);
  }
  assert.throws(() => decode(patch(1, '2025')), /年份不同/);
  const leap = encode({ ...me, days: 366, streak: 366 });
  assert.equal(decode(leap).days, 366);
  assert.throws(() => createCrewModel({ year: 2100 }).decode(leap.replace('2024', '2100')), /格式/);
  for (const hours of [
    [99, 0, 0, 0],
    [100, 0, 0],
    [99.5, 0.5, 0, 0],
    [100, -1, 1, 0],
    [100, , 0, 0],
    ['100', 0, 0, 0],
  ]) {
    assert.throws(() => encode({ ...me, hours }), /格式/);
  }
});

test('two-person and group scores use the shared minimum for every bin, ignoring incomplete axes', () => {
  const { match, group } = createCrewModel(sample());
  const a = { hours: [50, 50, 0, 0], week: [100, 0, 0, 0, 0, 0, 0], season: null };
  const b = { hours: [0, 50, 50, 0], week: [51, 49, 0, 0, 0, 0, 0], season: [100, 0, 0, 0] };
  const c = { hours: [50, 0, 50, 0], week: null, season: null };
  const empty = { score: null, hours: null, week: null, season: null };
  assert.deepEqual(structuredClone(match(a, b)), { score: 51, hours: 50, week: 51, season: null });
  assert.deepEqual(match(a, b), group([a, b]));
  assert.deepEqual(structuredClone(group([a, b, c])), {
    score: 0,
    hours: 0,
    week: null,
    season: null,
  });
  assert.equal(match(a, a).score, 100);
  for (const profiles of [[], [a], [a, {}]])
    assert.deepEqual(structuredClone(group(profiles)), empty);
});

test('competition ranking skips tied positions, preserves order and puts missing values after zero', () => {
  const { rank } = createCrewModel(sample());
  const people = [
    { days: 5, streak: 1, hours: [100, 0, 0, 0] },
    { days: null, streak: null, hours: null },
    { days: 8, streak: 2, hours: [0, 0, 0, 100] },
    { days: 8, streak: 3, hours: [50, 0, 0, 50] },
  ];
  const before = structuredClone(people);
  assert.deepEqual(structuredClone(rank(people, 'days')), [
    { index: 2, rank: 1, value: 8 },
    { index: 3, rank: 1, value: 8 },
    { index: 0, rank: 3, value: 5 },
    { index: 1, rank: null, value: null },
  ]);
  assert.deepEqual(
    Array.from(rank(people, 'night'), (row) => row.value),
    [100, 50, 0, null],
  );
  assert.deepEqual(
    Array.from(rank(people, 'streak'), (row) => row.index),
    [3, 2, 0, 1],
  );
  assert.throws(() => rank(people, 'unknown'), /排行/);
  assert.deepEqual(people, before);
});
