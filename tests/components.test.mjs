import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { createAccumulator } from '../scripts/accumulate.mjs';
import { derive } from '../scripts/report.mjs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const select = runInNewContext(read('src/components/select.js') + '\nselectHighlights');
const highlights = (data) => structuredClone(select(data));
const report = JSON.parse(read('examples/report.json'));
const playlist = runInNewContext(read('src/components/playlist.js') + '\nselectPlaylist');

test('basic account stats still have a highlight without a detailed calendar', () => {
  assert.deepEqual(highlights({ days: 9, total: 72 }), [{ kind: 'overview', days: 9, total: 72 }]);
});

test('keep curated albums and include only matched tracks in statistical playlists', () => {
  const { data } = derive(report, JSON.parse(read('examples/stats.json')));
  data.activity = false;
  for (const key in data.terms) data.terms[key] = 0;
  const curated = playlist(data);
  assert.equal(curated[0].title, data.albums[0].title);
  assert.equal(curated[0].rows.length, 4);
  data.activity = true;
  assert.equal(playlist(data).length, 0);
  const term = data.albums[0].terms[0];
  data.terms[term] = 3;
  const mixed = playlist(data);
  assert.deepEqual(structuredClone(mixed[0].rows), [[term, 3]]);
  assert.equal(mixed.length, 1);
  const other = data.albums[2].terms[0];
  data.terms[other] = 2;
  assert.deepEqual(structuredClone(playlist(data).map((track) => track.rows)), [
    [[term, 3]],
    [[other, 2]],
  ]);
});

test('the demo selects all eight highlights using the full year, not just the longest streak', () => {
  const { data } = derive(report, JSON.parse(read('examples/stats.json')));
  const original = structuredClone(data);
  const cards = highlights(data);
  assert.deepEqual(
    cards.map((item) => item.kind),
    ['dates', 'week', 'season', 'peak', 'hours', 'writing', 'agents', 'tokens'],
  );
  assert.deepEqual(cards[0], { kind: 'dates', first: '2026-01-02', last: '2026-12-25', days: 89 });
  assert.deepEqual(cards[3], { kind: 'peak', date: '2026-08-19', count: 91, average: 2037 / 89 });
  assert.deepEqual(cards[5], { kind: 'writing', characters: 81264, questions: 367, total: 2037 });
  assert.deepEqual(cards[6].entries, [
    { name: 'Codex', total: 922 },
    { name: 'Claude Code', total: 539 },
    { name: 'OpenCode', total: 314 },
    { name: 'Gemini CLI', total: 262 },
  ]);
  assert.deepEqual(cards[7], {
    kind: 'tokens',
    total: 16508050,
    monthly: [
      1111200, 1082750, 1122585, 1090245, 1120280, 798885, 1093825, 4661425, 1042055, 1080555,
      1316000, 988245,
    ],
  });
  assert.deepEqual(data, original);
});

test('local year boundaries, leap day, Sunday, quarter changes and six-hour bins', () => {
  const config = { ...report, year: 2024, offsetMinutes: 480 };
  const stats = createAccumulator({
    ...config,
    word: config.song.word,
    terms: config.albums.flatMap((album) => album.terms),
  });
  for (const time of [
    '2023-12-31T15:59:59Z', // Outside the local report year.
    '2023-12-31T16:00:00Z', // Monday, January 1 at local midnight.
    '2024-02-29T05:59:00+08:00',
    '2024-02-29T06:00:00+08:00',
    '2024-03-31T11:59:00+08:00',
    '2024-04-01T12:00:00+08:00',
    '2024-07-01T17:59:00+08:00',
    '2024-12-31T18:00:00+08:00',
    '2024-12-31T15:59:59Z',
    '2024-12-31T16:00:00Z', // Next year.
  ])
    stats.addRecord({ time, text: '海风' });
  const { data } = derive(config, stats.result());
  assert.deepEqual(highlights(data), [
    { kind: 'dates', first: '2024-01-01', last: '2024-12-31', days: 6 },
    { kind: 'week', counts: [3, 2, 0, 2, 0, 0, 1] },
    { kind: 'season', counts: [4, 1, 1, 2] },
    { kind: 'peak', date: '2024-02-29', count: 2, average: 8 / 6 },
    { kind: 'hours', counts: [2, 2, 2, 2] },
  ]);
});

test('one day omits single-bin charts and empty question counts', () => {
  const hr = Array(24).fill(0);
  hr[18] = 1;
  const date = '2030-12-31';
  assert.deepEqual(
    highlights({
      total: 1,
      yearDays: [[date, 1]],
      hr,
      agents: [{ name: 'Codex', total: 1 }],
      writing: { characters: 5, questions: 0 },
      usage: [{ total: 3, monthly: [...Array(11).fill(0), 3] }],
    }),
    [{ kind: 'dates', first: date, last: date, days: 1 }],
  );
});

test('missing data and equal daily totals produce no artificial peak or optional cards', () => {
  assert.deepEqual(highlights({}), []);
  const cards = highlights({
    yearDays: [
      ['2032-01-01', 3],
      ['2032-01-02', 3],
    ],
    total: 6,
  });
  assert.deepEqual(
    cards.map((item) => item.kind),
    ['dates'],
  );
});
