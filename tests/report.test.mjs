import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { derive, render } from '../scripts/report.mjs';
import { template as reportTemplate } from '../scripts/assets.mjs';
import { compose } from '../scripts/engine.mjs';
import { suggestStory } from '../scripts/story.mjs';
const read = (file) => readFileSync(file, 'utf8');
const report = JSON.parse(read('examples/report.json'));
const stats = JSON.parse(read('examples/stats.json'));
const { agents, writing, usage, models, ...legacy } = stats;
test('demo covers twelve months and calculates daily and hourly records', () => {
  const { fields, data } = derive(report, stats);
  assert.equal(fields.days, 89);
  assert.equal(fields.total, '2,037');
  assert.equal(data.months.length, 12);
  assert.equal(data.daily.length, 22);
  assert.equal(fields.peakDate, '8 月 19 日');
  assert.equal(data.peak, 91);
  assert.equal(fields.zone, 'UTC+08:00');
  assert.equal(data.offsetMinutes, 480);
  assert.equal(data.songOnly, stats.songOnly);
  assert.deepEqual(data.models, models);
  assert.deepEqual(data.agents[0].daily, Object.entries(agents[0].daily));
  assert.deepEqual(data.agents[0].hours, agents[0].hours);
});
test('older tool summaries need no model or timeline estimates', () => {
  const older = agents.map(({ daily, hours, ...agent }) => agent);
  const { data } = derive(report, { ...legacy, agents: older });
  assert.equal(data.models, undefined);
  assert.deepEqual(data.agents, older);
});
test('a letter can place one escaped citation after the requested paragraph', () => {
  const letter = { ...report.letter, paragraphs: ['海风来了。', '明年再见。'] };
  const print = (value) =>
    render('{{@letter}}', derive({ ...report, letter: value }, stats).fields);
  const plain = '<p>海风来了。</p><p>明年再见。</p>';
  assert.equal(print(letter), plain);
  assert.equal(
    print({ ...letter, citation: { after: 1, text: '<灯塔> & @@DATA@@' } }),
    '<p>海风来了。</p><blockquote>&lt;灯塔&gt; &amp; &#64;&#64;DATA&#64;&#64;</blockquote><p>明年再见。</p>',
  );
  const text = '浪'.repeat(96);
  assert.equal(
    print({ ...letter, citation: { after: 2, text } }),
    plain + '<blockquote>' + text + '</blockquote>',
  );
});
test('letter citations require a valid paragraph number and 1–96 characters', () => {
  const preview = (citation) =>
    derive({ ...report, letter: { ...report.letter, paragraphs: ['启程。'], citation } }, stats);
  assert.throws(() => preview({ after: 2, text: '听海。' }), /回信正文只有 1 段.*不能超过 1/);
  for (const citation of [
    { text: '日落。' },
    { after: 1 },
    { after: 0, text: '潮起。' },
    { after: 1.5, text: '潮落。' },
    { after: 1, text: '' },
    { after: 1, text: '　' },
    { after: 1, text: '帆'.repeat(97) },
  ]) {
    assert.throws(() => preview(citation), /letter\/citation/);
  }
});
test('a short leap-year interval can cross months', () => {
  const { fields, data } = derive(
    { ...report, year: 2028 },
    {
      ...legacy,
      daily: { '2028-03-01': 32, '2028-02-29': 2005 },
      threads: null,
    },
  );
  assert.equal(fields.streak, 2);
  assert.deepEqual(
    data.months.map((m) => m.month),
    [2, 3],
  );
  assert.equal(data.daily[0][0], '2028-02-29');
  assert.ok(!fields.coverage.includes('null'));
});
test('bad year, impossible dates, invalid hours and totals fail before export', () => {
  for (const v of [
    { daily: { '2027-01-01': 2037 } },
    { daily: { '2026-02-31': 2037 } },
    { hours: [55] },
    { hours: Array(24).fill(5) },
    { songOnly: 2000 },
    { terms: {} },
  ]) {
    assert.throws(() => derive(report, { ...stats, ...v }));
  }
});
test('changing the year and the title needs no HTML edits', () => {
  const config = { ...report, year: 2031, source: '<img src=x>' };
  const { fields } = derive(config, { ...legacy, daily: { '2031-01-03': 2037 } });
  const doc = render(read('src/template.html'), fields);
  assert.ok(doc.includes('2031') && !doc.includes(String(report.year)));
  assert.ok(doc.includes('&lt;img src=x&gt;') && !doc.includes('<img src=x>'));
  assert.ok(!doc.includes('{{'));
  assert.equal((doc.match(/section class="slide /g) ?? []).length, 10);
});
test('reject inconsistent agent, length or token totals', () => {
  for (const change of [
    { agents: agents.slice(1) },
    { agents: agents.map((a, i) => (i ? a : { ...a, hours: stats.hours })) },
    { agents: agents.map((a, i) => (i ? a : { ...a, daily: stats.daily })) },
    { models: [...models, models[0]] },
    { models: [{ ...models[0], family: 'hidden-agent-123' }] },
    { models: [{ ...models[0], calls: 0 }] },
    { models: [{ ...models[0], total: usage[0].total + 1 }] },
    { models: [{ ...models[0], name: 'No such tool' }] },
    { writing: { ...writing, characters: 0 } },
    { usage: usage.map((u, i) => (i ? u : { ...u, total: u.total + 1 })) },
    { usage: usage.map((u, i) => (i ? u : { ...u, reasoning: u.total })) },
  ])
    assert.throws(() => derive(report, { ...stats, ...change }));
});

// Fictional observations in letter order, independent of the statistics.
const observations = {
  E: '几次共创都从讨论开始，样本有限，倾向暂不确定。',
  I: '几次先独自整理草稿再讨论，线索较少，暂时倾向这一侧。',
  S: '规划路线前，几次都先核对地图和班次。',
  N: '几次把分散的展览想法连成同一个故事。',
  T: '挑选方案时，多次先列出一致的比较标准。',
  F: '安排活动时，反复考虑不同参与者的感受。',
  J: '几次活动都先约定交付日期和检查顺序。',
  P: '几次都留出一段时间，到现场再决定去哪里。',
};
const suggestion = (type) => ({ type, reasons: [...type].map((letter) => observations[letter]) });
const withSuggestion = (mbti) => derive({ ...report, mbti }, stats).data;

test('all sixteen optional MBTI suggestions preserve the same independent statistics', () => {
  const original = derive(report, stats).data;
  assert.ok(!Object.hasOwn(original, 'mbti'));
  const choices = ['EI', 'SN', 'TF', 'JP'].reduce(
    (prefixes, pair) => prefixes.flatMap((prefix) => [...pair].map((letter) => prefix + letter)),
    [''],
  );
  assert.equal(choices.length, 16);
  for (const type of choices) {
    const item = suggestion(type);
    assert.deepEqual(withSuggestion(item), { ...original, mbti: item });
  }
});

test('reject invented letters, malformed codes and incomplete MBTI objects', () => {
  const { type, reasons } = suggestion('INTJ');
  for (const invalid of [
    'DNTJ',
    'IRTJ',
    'INLJ',
    'INTM',
    'ENFT',
    'intj',
    'INT',
    'INTJ\n',
    ' INTJ',
  ]) {
    assert.throws(() => withSuggestion({ type: invalid, reasons }), /mbti\/type/);
  }
  for (const invalid of [null, type, {}, { type }, { reasons }, { type, reasons, score: 79 }]) {
    assert.throws(() => withSuggestion(invalid), /mbti/);
  }
});

test('each reason must be a single nonblank plain-text line of up to 56 characters', () => {
  const { type, reasons } = suggestion('INTJ');
  const exact = '字'.repeat(55) + '🌙';
  const rest = reasons.slice(1);
  assert.equal(withSuggestion({ type, reasons: [exact, ...rest] }).mbti.reasons[0], exact);
  for (const invalid of [rest, [...reasons, '第五项'], '一段话']) {
    assert.throws(() => withSuggestion({ type, reasons: invalid }), /mbti\/reasons/);
  }
  for (const text of [null, 42, '', ' 　', '\u200B', '分\n行', '<b>标签</b>', exact + '字']) {
    assert.throws(() => withSuggestion({ type, reasons: [text, ...rest] }), /mbti\/reasons/);
  }
});

test('ordered collaboration roles are optional and independent of MBTI and statistics', () => {
  const { roles, ...withoutRoles } = report;
  const base = derive(withoutRoles, stats).data;
  assert.ok(!Object.hasOwn(base, 'roles'));
  assert.equal(roles.length, 4);
  assert.deepEqual(derive(report, stats).data, { ...base, roles });
  const mbti = suggestion('ENTP');
  const primary = [{ name: '电台年度总制作人', label: 'CEO', reason: '字'.repeat(55) + '🌙' }];
  assert.deepEqual(derive({ ...report, roles: primary, mbti }, stats).data, {
    ...base,
    roles: primary,
    mbti,
  });
});

test('roles require a Han or Latin name, a short label and one plain-text observation', () => {
  const role = { name: '总制作人', label: 'CPO', reason: '你选定了新片头要用的两秒录音。' };
  const readRoles = (roles) => derive({ ...report, roles }, stats).data.roles;
  for (const invalid of [
    null,
    role,
    [],
    Array(5).fill(role),
    [role, role],
    [{ ...role, score: 5 }],
  ])
    assert.throws(() => readRoles(invalid), /roles/);
  for (const key of Object.keys(role)) {
    const { [key]: _, ...rest } = role;
    assert.throws(() => readRoles([rest]), /roles\/0/);
    for (const invalid of [
      null,
      42,
      '',
      ' ',
      '\u200B',
      '断\n行',
      '<b>',
      '字'.repeat(key === 'reason' ? 57 : 9),
    ])
      assert.throws(() => readRoles([{ ...role, [key]: invalid }]), /roles\/0/);
  }
  assert.equal(readRoles([{ ...role, name: 'Producer' }])[0].name, 'Producer');
  assert.throws(() => readRoles([{ ...role, name: 'C-E-O' }]), /roles\/0\/name/);
  for (const label of ['CEO', 'CPO', '研究员', 'ABCDEFGH']) {
    assert.equal(readRoles([{ ...role, label }])[0].label, label);
  }
});

test('story cues accept only named chapters and unpadded months, with playlist for roles only', () => {
  const withCue = (field, cue) =>
    derive({ ...report, [field]: [{ ...report[field][0], cue }, ...report[field].slice(1)] }, stats)
      .data[field][0].cue;
  const shared = [
    ...Array.from({ length: 12 }, (_, i) => 'month:' + (i + 1)),
    'calendar',
    'song',
    'signal',
    'details',
    'tokens',
    'letter',
  ];
  for (const field of ['albums', 'roles']) {
    for (const cue of shared) assert.equal(withCue(field, cue), cue);
    const path = new RegExp(field + '/0/cue');
    for (const cue of [
      null,
      1,
      {},
      ['song'],
      '',
      'song ',
      'month:0',
      'month:01',
      'month:13',
      '#letter',
    ])
      assert.throws(() => withCue(field, cue), path);
  }
  assert.equal(withCue('roles', 'playlist'), 'playlist');
  assert.throws(() => withCue('albums', 'playlist'), /albums\/0\/cue/);
});

test('story cues survive export and playlist selection without changing other data', () => {
  const selectPlaylist = runInNewContext(read('src/components/playlist.js') + '\nselectPlaylist');
  const withoutCue = ({ cue, ...rest }) => rest;
  const roles = report.roles.map(withoutCue);
  const albums = report.albums.map(withoutCue);
  const base = derive({ ...report, roles, albums }, stats).data;
  const { data } = derive(report, stats);
  assert.deepEqual(data, { ...base, roles: report.roles, albums: report.albums });
  assert.ok(data.roles.every((role) => role.cue));
  assert.ok(selectPlaylist(base).every((track) => !Object.hasOwn(track, 'cue')));
  for (const track of selectPlaylist(data)) {
    const month = data.months.find((m) => track.cue === 'month:' + m.month);
    assert.deepEqual(month.memory, { date: track.date, text: track.quote });
  }

  const term = data.albums[0].terms[0];
  const terms = Object.fromEntries(
    Object.keys(data.terms).map((key) => [key, key === term ? 1 : 0]),
  );
  const tracks = selectPlaylist({ ...data, terms, activity: true });
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0].cue, data.albums[0].cue);
});

test('English reports carry the selected language without altering aggregate data', () => {
  const fixture = JSON.parse(read('examples/report.en.json'));
  const numbers = JSON.parse(read('examples/stats.en.json'));
  const { fields, data } = derive(fixture, numbers, 'en');
  assert.deepEqual(data, derive(fixture, numbers).data);
  assert.equal(fields.lang, 'en');
  assert.equal(fields.peakDate, 'Aug 19');
  assert.equal(fields.zone, 'UTC+08:00');
  assert.doesNotMatch(JSON.stringify(fields), /\p{Script=Han}/u);
  const template = reportTemplate();
  const html = compose({ render }, template, fields, data, () => ({
    FAVICON: 'data:image/svg+xml;base64,PHN2Zy8+',
    FONT: '',
    MUSIC: '',
    GRAIN: '',
    LIBS: '',
    TRAIN: '',
    NIGHT: '',
    RIDER: '',
    DESK: '',
  }));
  assert.match(html, /<html lang="en" data-language="en">/);
  assert.match(html, /Dear friend of the sea/);
  assert.ok(html.includes('href="data:image/svg+xml;base64,PHN2Zy8+"'));
  assert.equal(derive(report, stats).fields.lang, 'zh-CN');
});

test('automatic letters keep a single date in scope and leave personal letters intact', () => {
  for (const lang of ['zh-CN', 'en']) {
    const base = { lang, offsetMinutes: 480 };
    const single = {
      daily: { '2028-02-29': 1 },
      hours: [1, ...Array(23).fill(0)],
      threads: null,
      songHits: 0,
      songOnly: 0,
      terms: { ocean: 1 },
    };
    const story = suggestStory(base, single, 2028);
    const lines = derive(story, single, lang).fields.letter.paragraphs;
    assert.match(
      lines[1],
      lang === 'en' ? /one date.*Feb 29.*1 message / : /只有 2 月 29 日.*1 条消息/,
    );
    assert.match(lines[1], /00:00–00:59/);
    assert.match(lines.at(-1), lang === 'en' ? /Next year.*write a line back/ : /愿明年.*回封信/);
    assert.doesNotMatch(lines.join(' '), /ocean|全年|changed your mind|改变了你的决定/);
    const custom = ['给未来的你，', 'Keep this line.'];
    const supplied = suggestStory(base, single, 2028, '', '', custom);
    assert.deepEqual(supplied.letter.paragraphs, custom);
    assert.match(supplied.dataNote, lang === 'en' ? /author supplied/ : /作者提供/);
  }
});

test('letters count only recorded dates, distinguish ties and never assign a global hour to a day', () => {
  for (const lang of ['zh-CN', 'en']) {
    const en = lang === 'en';
    function paragraphs(a, b, c) {
      const numbers = {
        daily: { '2028-11-03': c, '2028-01-02': a, '2028-09-04': b },
        hours: [a + b + c, ...Array(23).fill(0)],
        threads: null,
        songHits: 0,
        songOnly: 0,
        terms: { ocean: 0 },
      };
      const story = suggestStory({ lang, offsetMinutes: 480 }, numbers, 2028);
      return derive(story, numbers, lang).fields.letter.paragraphs;
    }
    const lines = paragraphs(1, 4, 4);
    assert.match(
      lines[1],
      en ? /Jan 2.*Nov 3.*9 messages.*3 recorded days/ : /1 月 2 日.*11 月 3 日.*3 天.*9 条消息/,
    );
    assert.match(
      lines[2],
      en ? /Sep 4.*4 messages.*shared by 2 days/ : /9 月 4 日.*4 条消息.*2 天并列/,
    );
    assert.match(lines.at(-1), en ? /Next year.*save it with the date/ : /明年.*日期一起写下来/);
    assert.doesNotMatch(lines.join(' '), /00:00|连续|every day|全年/);
    assert.match(
      paragraphs(1, 1, 1)[2],
      en ? /Each of those days has 1 message\./ : /每天都恰好有 1 条/,
    );
    assert.match(
      paragraphs(1, 3, 2)[2],
      en ? /Sep 4.*3 messages that day, the most/ : /9 月 4 日.*3 条消息.*最多的一天/,
    );
  }
});

test('automatic English copy handles a single day, high counts, missing keywords and a personal letter', () => {
  const base = { lang: 'en', offsetMinutes: -300 };
  const numbers = JSON.parse(read('examples/stats.en.json'));
  const generated = suggestStory(base, numbers, report.year);
  assert.doesNotMatch(JSON.stringify(generated), /\p{Script=Han}/u);
  assert.equal(derive(generated, numbers, 'en').fields.zone, 'UTC-05:00');
  for (const n of [1, 999999]) {
    const single = {
      daily: { '2028-12-31': n },
      hours: [...Array(23).fill(0), n],
      threads: null,
      songHits: 0,
      songOnly: 0,
      terms: { ocean: 0 },
    };
    const story = suggestStory(base, single, 2028);
    assert.equal(derive(story, single, 'en').fields.period, 'Dec 31');
    assert.match(story.letter.paragraphs.join(' '), /23:00–23:59/);
    const custom = suggestStory(base, single, 2028, '海边', '继续', ['返回', '<script>']);
    assert.equal(custom.source, '海边');
    assert.equal(custom.song.word, '继续');
    assert.deepEqual(custom.letter.paragraphs, ['返回', '<script>']);
    assert.match(custom.dataNote, /author supplied/);
    assert.equal(
      render('{{@letter}}', derive(custom, single, 'en').fields),
      '<p>返回</p><p>&lt;script&gt;</p>',
    );
  }
});
