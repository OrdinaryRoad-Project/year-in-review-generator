import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createProfileSuggestions, suggestStory } from '../scripts/story.mjs';
import { createAccumulator } from '../scripts/accumulate.mjs';
import { derive } from '../scripts/report.mjs';

function infer(rows, lang = 'zh-CN', report = {}) {
  const local = createProfileSuggestions();
  rows.forEach((row, i) => {
    for (const text of row) local.observe(String(i), text);
  });
  local.apply(report, lang);
  return report;
}
const zh = ['我更喜欢独自思考', '我喜欢探索可能性', '我习惯按逻辑做决定', '我喜欢提前制定计划'];
const en = [
  'I prefer to brainstorm with others',
  'I prefer to start with concrete examples',
  "I prefer to consider people's feelings",
  'I prefer to keep plans flexible',
];

test('all four preference pairs require consistent evidence on different dates', () => {
  assert.equal(infer([zh, zh]).mbti.type, 'INTJ');
  const other = infer([en, en], 'en').mbti;
  assert.equal(other.type, 'ESFP');
  assert.ok(other.reasons.every((r) => r.length <= 56 && /^[A-Z]/.test(r)));
  for (const signal of en) assert.deepEqual(infer([zh, zh, [signal]]), {});
  assert.deepEqual(infer([[...zh, ...zh]]), {});
  assert.deepEqual(infer([zh, zh.slice(0, 3)]), {});
  assert.deepEqual(
    infer([
      [
        '“我是 INTJ”',
        '我的 MBTI 是 ENFP？',
        '我是 INTJ\n翻译一下',
        'Example: I am an INTJ',
        '她说我是INTJ',
      ],
    ]),
    {},
  );
  assert.deepEqual(infer([['我是INTJ'], ['My MBTI is ENFP']]), {});
  assert.deepEqual(infer([['我是INTJ'], [en[0]]]), {});
  assert.equal(infer([['My MBTI is ENFP']]).mbti.type, 'ENFP');
});

test('only distinct task categories on separate dates yield a role and supplied profiles win', () => {
  for (const [label, a, b] of [
    ['CEO', '制定战略', '分配预算'],
    ['CPO', '梳理需求', '制定产品路线'],
    ['CTO', '设计接口', '重构代码'],
    ['Design', '设计界面', '调整配色'],
    ['Research', '检索文献', '设计实验'],
    ['QA', '写单元测试', '复现问题'],
    ['Writer', '撰写文章', '润色段落'],
    ['Community', '组织社区活动', '回应用户反馈'],
  ]) {
    assert.equal(infer([[a], [b]]).roles[0].label, label);
    assert.deepEqual(infer([[a, b]]), {});
    assert.deepEqual(infer([[a], [a]]), {});
    assert.deepEqual(infer([['不要' + a], [b]]), {});
  }
  assert.deepEqual(
    infer([
      ['设计接口', '设计界面'],
      ['重构代码', '调整配色'],
    ]),
    {},
  );
  const original = infer([['设计界面', '我是ENTP'], ['调整配色']]);
  assert.deepEqual(
    infer([['设计接口', '我是INTJ'], ['重构代码']], 'en', structuredClone(original)),
    original,
  );
});

test('short requests can contain several actions without counting a negation or a quote', () => {
  const cases = [
    ['请先帮我设计一下数据库架构，然后实现接口。', '再帮我重构这个模块', 'CTO'],
    ['帮我优化一下首页布局', '请调整一下按钮间距', 'Design'],
    ['Please help me design the API, then refactor the module', 'Fix this bug', 'CTO'],
    ['先看一下，再帮我写单元测试', '请你做回归测试', 'QA'],
  ];
  for (const [a, b, role] of cases) {
    assert.equal(infer([[a], [b]]).roles?.[0].label, role);
    assert.equal(infer([[a, b]]).roles, undefined);
  }
  for (const a of [
    '不要调整布局',
    '假设我设计界面',
    '他说，设计界面',
    '例如，先调整布局',
    '帮我翻译「设计界面」',
  ]) {
    assert.equal(infer([[a], ['调整间距']]).roles, undefined);
  }
  assert.deepEqual(infer([['I did not design the API, then fix the bug'], ['design the API']]), {});
  assert.equal(infer([['我的 MBTI 是 INTP。请帮我设计接口。'], ['重构代码']]).mbti?.type, 'INTP');
  assert.equal(infer([['客户说，我是 INTP。']]).mbti, undefined);
});

test('only unique in-year user messages contribute, and stats remain unchanged', () => {
  const rows = ['请设计接口', '请重构代码', '我是 ENTP'].map((text, i) => ({
    text,
    time: ['2027-12-31T16:03:00Z', '2028-01-01T01:03:00Z', '2028-12-31T16:00:00Z'][i],
  }));
  const local = createProfileSuggestions();
  const options = { year: 2028, offsetMinutes: 480, terms: ['test'], word: 'go' };
  const stats = createAccumulator(options);
  const days = [];
  const observed = createAccumulator({
    ...options,
    observe: (day, text) => {
      days.push(day);
      local.observe(day, text);
    },
  });
  for (const row of [...rows, ...rows]) {
    stats.addRecord(row);
    observed.addRecord(row);
  }
  assert.deepEqual(days, ['2028-01-01', '2028-01-01']);
  assert.deepEqual(stats.result(), observed.result());
  const report = {};
  local.apply(report);
  assert.deepEqual(report, {});
});

test('non-Codex raw exports produce static HTML profiles, and --no-profiles leaves only measured style', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'year-profiles-'));
  t.after(() => rmSync(dir, { force: true, recursive: true, maxRetries: 4 }));
  const input = join(dir, 'fixture.json');
  const records = [
    'Please design the API secret-one',
    'Refactor the code secret-two',
    'I am an INTJ',
    'secret-three',
  ].map((text, i) => ({
    agent: 'WorkBuddy',
    conversation: 'secret-' + i,
    time: '2028-03-0' + (i + 1) + 'T03:00:00Z',
    text,
  }));
  writeFileSync(input, JSON.stringify(records));
  for (const disabled of [true, false]) {
    const out = join(dir, String(disabled) + '.html');
    const log = execFileSync(
      process.execPath,
      [
        'run.mjs',
        '--year',
        '2028',
        '--input',
        input,
        '--only-agent',
        'WorkBuddy',
        '--out',
        out,
        '--lang',
        'en',
        '--summary',
        ...(disabled ? ['--no-profiles'] : []),
      ],
      { encoding: 'utf8' },
    );
    const html = readFileSync(out, 'utf8');
    assert.doesNotMatch(html + log, /secret-/);
    assert.doesNotMatch(log, /INTJ|CTO|profiles/);
    const data = JSON.parse(html.match(/const DATA=(\{[^\n]*?\});/)[1]);
    assert.equal(data.workStyle, 'DRSF');
    assert.equal(data.roles?.[0].label, disabled ? undefined : 'CTO');
    assert.equal(data.mbti?.type, disabled ? undefined : 'INTJ');
    if (!disabled) assert.equal(data.mbti.reasons.length, 4);
  }
});

test('stats alone cannot populate a role or a personality', () => {
  const stats = JSON.parse(readFileSync('examples/stats.json', 'utf8'));
  const story = suggestStory({ offsetMinutes: 480 }, stats, 2026);
  const { data } = derive(story, stats);
  assert.equal(data.roles, undefined);
  assert.equal(data.mbti, undefined);
});
