import { classifyWorkStyle } from '../scripts/engine.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = (name) => readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
const { workStyle, travelProfile } = runInNewContext(
  [
    classifyWorkStyle.toString(),
    source('travel-profile'),
    source('work-style'),
    '({ workStyle, travelProfile })',
  ].join('\n'),
);

function sample(code = 'DPLF', counts = code[1] === 'R' ? [6, 6, 6, 6] : [18, 2, 2, 2]) {
  const total = counts.reduce((sum, n) => sum + n, 0);
  const hr = Array(24).fill(0);
  hr[code[0] === 'D' ? 6 : 18] = total;
  return {
    hr,
    total,
    yearDays: counts.map((n, i) => ['2028-01-0' + (i + 1), n]),
    threads: code[2] === 'S' ? 5 : 4,
    agents: code[3] === 'F' ? [{ total }] : [{ total: 12 }, { total: 12 }],
  };
}

test('all sixteen work styles give distinct names and explain each choice with the measured facts', () => {
  const names = new Set();
  for (const a of 'DN')
    for (const b of 'RP')
      for (const c of 'SL')
        for (const d of 'FM') {
          const code = a + b + c + d;
          const data = sample(code);
          const { axes: facts } = travelProfile(data);
          const result = workStyle(data);
          assert.equal(result.code, code);
          assert.ok(result.title && result.summary);
          names.add(result.title);
          assert.equal(result.axes.length, 4);
          result.axes.forEach(({ side, label, value, detail }, i) => {
            assert.equal(side, ['DN', 'RP', 'SL', 'FM'][i].indexOf(code[i]));
            assert.ok(label && value && detail.startsWith(facts[i].detail));
            assert.match(detail, [/过半/, /四分之一.*过半/, /6 条/, /2 个/][i]);
          });
        }
  assert.equal(names.size, 16);
});

test('the noon shipbuilder preserves the original name and stays independent of other annotations', () => {
  const data = sample();
  const original = structuredClone(data);
  const style = workStyle(data);
  assert.equal(style.title, '正午造船师');
  assert.deepEqual(
    Array.from(style.axes, (a) => a.value),
    ['日间', '集中', '长谈', '单来源'],
  );
  assert.deepEqual(workStyle({ ...data, mbti: { type: 'INTJ' } }), style);
  assert.deepEqual(data, original);
});

test('compare exact shares and averages before rounding the display', () => {
  assert.equal(workStyle(sample('DPLF', [12, 4, 4, 4])).code, 'DRLF');
  const data = sample('DPLF', [300, 100, 100, 99]);
  data.threads = 100;
  assert.equal(workStyle(data).code, 'DPSF');
  assert.equal(workStyle(sample('DPLF', [12, 4, 4, 3, 1])).code, 'DRLF');
});

test('short, incomplete, conflicting and tied samples keep only their four independent facts', () => {
  const data = sample();
  const tie = Array(24).fill(0);
  tie[5] = tie[17] = 12;
  for (const input of [
    {},
    sample('DPLF', [8, 8, 8]),
    { ...data, hr: tie },
    { ...data, hr: null },
    { ...data, total: 25 },
    { ...data, threads: null },
    { ...data, agents: null },
  ]) {
    const result = workStyle(input);
    assert.equal(result.title, '年度数据');
    assert.equal(result.code, '');
    assert.deepEqual(
      structuredClone(result.axes),
      Array.from(travelProfile(input).axes, (a) => ({ ...a, side: null })),
    );
  }
});
