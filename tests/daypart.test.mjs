import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../src/components/daypart.js', import.meta.url), 'utf8');
const { daypartFor, daypartSeries, daypartWindow } = runInNewContext(
  source + '\n({daypartFor,daypartSeries,daypartWindow})',
);

test('all 24 local clock hours map to the seven train windows at the exact boundaries', () => {
  const ranges = [
    [0, 4, '深夜'],
    [5, 7, '清晨'],
    [8, 11, '上午'],
    [12, 13, '中午'],
    [14, 16, '下午'],
    [17, 18, '傍晚'],
    [19, 21, '夜晚'],
    [22, 23, '深夜'],
  ];
  const windows = new Map();
  for (const [first, last, label] of ranges) {
    for (let h = first; h <= last; h++) {
      const scene = daypartFor(h);
      assert.equal(scene.label, label);
      assert.ok(scene.line && scene.object);
      const art = daypartWindow(scene);
      assert.match(art, /^<svg /);
      assert.doesNotMatch(art, /undefined|NaN|Infinity|<script|href="(?!#)/);
      const animation = art.match(/<style>(.*?)<\/style>/)?.[1];
      assert.ok(animation?.includes('@keyframes wind'));
      assert.doesNotMatch(animation, /opacity/i, 'no crossfade in the window artwork');
      if (windows.has(label)) assert.equal(windows.get(label), art);
      windows.set(label, art);
    }
  }
  assert.equal(new Set(windows.values()).size, 7);
  for (const value of [24, -1, 5.5, null, undefined, '12'])
    assert.equal(daypartFor(value).key, 'unknown');
});

test('the train starts at the first peak, reports ties, and preserves the original hours', () => {
  const input = Array(24).fill(0);
  input[19] = 32;
  const counts = daypartSeries(Object.freeze(input));
  assert.equal(counts.peak, 19);
  assert.equal(counts.count, 32);
  assert.equal(counts.ties, 1);
  const tied = input.slice();
  tied[0] = 32;
  assert.equal(daypartSeries(tied).peak, 0);
  assert.equal(daypartSeries(tied).ties, 2);
  assert.equal(daypartSeries(Array(24).fill(1)).ties, 24);
});

test('absent, empty and malformed hourly data never imply a peak at midnight', () => {
  for (const input of [
    null,
    [],
    Array(23).fill(3),
    Array(24).fill(0),
    Array(24).fill(-1),
    Array(24).fill(1.5),
  ]) {
    const { peak, count, ties } = daypartSeries(input);
    assert.equal(peak, -1);
    assert.equal(count, 0);
    assert.equal(ties, 0);
    assert.equal(daypartFor(peak).key, 'unknown');
  }
});
