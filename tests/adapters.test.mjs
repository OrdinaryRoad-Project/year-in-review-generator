import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createAdapter, importRecords, createUsageNotices } from '../scripts/adapters.mjs';

const time = '2032-02-29T10:15:12.004Z';
const epoch = Date.parse(time);
const conversation = 'example-session';
const text = '今天把新画册校对了一遍。';
const row = (agent) => ({ time, text, conversation, agent });
const hidden = 'do-not-include-fixture';
function collect(input, format) {
  const rows = [];
  const raw = typeof input === 'string' ? input : JSON.stringify(input, null, 2);
  const count = importRecords(raw, (item) => rows.push(item), format);
  assert.equal(rows.length, count);
  return rows;
}
function lines(...rows) {
  return '\ufeff' + rows.map((r) => JSON.stringify(r)).join('\r\n');
}

test('documented JSONL examples work line by line with the CLI adapter', () => {
  for (const file of ['agent-guide.md', 'agent-guide.en.md', 'formats.md', 'usage.md']) {
    const doc = readFileSync(new URL('../docs/' + file, import.meta.url), 'utf8');
    const blocks = [...doc.matchAll(/^```jsonl\r?\n([\s\S]*?)^```/gm)];
    assert.ok(blocks.length, file);
    for (const [, example] of blocks) {
      const messages = [];
      const adapter = createAdapter((row) => messages.push(row));
      for (const line of example.trim().split(/\r?\n/)) adapter.addLine(line);
      adapter.finish();
      assert.ok(messages.length, file);
    }
  }
});

test('standard JSON and NDJSON preserve exact user text and no implicit ID', () => {
  const record = { time, text: ' ' + text + ' ', filename: hidden, cwd: hidden };
  const tagged = row('Cursor');
  assert.deepEqual(collect(lines(record, tagged)), [{ time, text: record.text }, tagged]);
  assert.deepEqual(collect([record, tagged], 'standard'), [{ time, text: record.text }, tagged]);
  assert.deepEqual(collect({ time, text: '   ' }), []);
});
test('WorkBuddy reads the final explicit query and excludes context, summaries and usage', () => {
  const query = (value) => ({ type: 'input_text', text: '<user_query>' + value + '</user_query>' });
  const message = {
    type: 'message',
    sessionId: conversation,
    timestamp: epoch,
    role: 'user',
    content: [
      query(hidden),
      { type: 'input_text', text: '<system-reminder>' + hidden + '</system-reminder>' },
      query('\n' + text + '\n'),
      { ...query(hidden), type: 'image_blob_ref' },
    ],
    usage: { total: 999 },
  };
  const data = lines(
    { type: 'ai-title', sessionId: conversation, aiTitle: hidden },
    message,
    {
      ...message,
      role: 'assistant',
      model: 'gpt-4',
      content: [{ type: 'output_text', text: hidden }],
    },
    { ...message, type: 'function_call' },
    { ...message, type: 'function_call_result' },
    { ...message, type: 'reasoning' },
    { ...message, isSidechain: true },
    { ...message, content: [{ type: 'input_text', text: ' <cb_summary>' }, query(hidden)] },
    { ...message, content: [{ type: 'input_text', text: hidden }] },
    { ...message, content: [query(hidden), { type: 'input_text', text: '<user_query>' }] },
  );
  for (const format of ['auto', 'workbuddy']) {
    const rows = [];
    const push = (event) => rows.push(event);
    assert.equal(importRecords(data, push, format, push, assert.fail, push), 1);
    assert.deepEqual(rows, [row('WorkBuddy')]);
  }
  const other = { ...message, agent: 'Cline', content: [{ type: 'input_text', text }] };
  assert.deepEqual(collect(other), [row('Cline')]);
  assert.throws(() => collect(other, 'workbuddy'), /格式不一致/);
  assert.deepEqual(collect({ ...other, agent: undefined }, 'generic'), [
    { time, text, conversation },
  ]);
});
test('Codex uses the user event only, skips mirrors, subagents and non-user entries', () => {
  const meta = { type: 'session_meta', payload: { id: conversation, cwd: hidden } };
  const event = {
    type: 'event_msg',
    timestamp: time,
    payload: { type: 'user_message', message: text },
  };
  const data = lines(
    meta,
    event,
    {
      type: 'response_item',
      timestamp: time,
      payload: { role: 'user', content: [{ type: 'input_text', text: hidden }] },
    },
    { type: 'event_msg', timestamp: time, payload: { type: 'agent_message', message: hidden } },
    { type: 'session_meta', payload: { id: 'child', source: { subagent: 'review' } } },
    event,
  );
  assert.deepEqual(collect(data), [row('Codex')]);
  const events = [];
  const adapter = createAdapter((r) => events.push(r), 'codex');
  adapter.addLine(JSON.stringify(event));
  assert.equal(adapter.finish(), 1);
  assert.deepEqual(events, [{ time, text, agent: 'Codex' }]);
});
test('Claude Code admits human text blocks and excludes summaries, sidechains and tool results', () => {
  const base = {
    type: 'user',
    timestamp: time,
    sessionId: conversation,
    message: { role: 'user', content: text },
  };
  const block = {
    ...base,
    message: {
      role: 'user',
      content: [
        { type: 'text', text },
        { type: 'image', data: hidden },
      ],
    },
  };
  assert.deepEqual(
    collect(
      lines(
        { type: 'file-history-snapshot', snapshot: hidden },
        block,
        { ...base, isMeta: true },
        { ...base, isCompactSummary: true },
        { ...base, isSidechain: true },
        { ...base, toolUseResult: hidden },
        {
          ...base,
          message: {
            role: 'user',
            content: [
              { type: 'tool_result', content: hidden },
              { type: 'text', text: hidden },
            ],
          },
        },
        { ...base, message: { role: 'user', content: '<system-reminder>' + hidden } },
        { type: 'assistant', message: { content: hidden } },
      ),
    ),
    [row('Claude Code')],
  );
  assert.deepEqual(collect(base, 'claude'), [row('Claude Code')]);
});
test('Gemini CLI accepts both message containers and JSONL event history', () => {
  const meta = { sessionId: conversation, projectHash: hidden };
  const user = {
    type: 'user',
    timestamp: time,
    content: [{ text }, { functionResponse: { text: hidden } }, { thought: true, text: hidden }],
  };
  const assistant = { type: 'gemini', content: hidden, timestamp: time };
  assert.deepEqual(collect({ ...meta, messages: [user, assistant] }), [row('Gemini CLI')]);
  assert.deepEqual(
    collect(lines(meta, user, assistant, { $patch: { content: [{ text: hidden }] } })),
    [row('Gemini CLI')],
  );
  assert.deepEqual(collect({ ...meta, kind: 'subagent', messages: [user] }), []);
});
test('OpenCode takes user-authored text parts and Unix milliseconds', () => {
  const parts = [
    { type: 'text', text },
    { type: 'text', text: hidden, synthetic: true },
    { type: 'text', text: hidden, ignored: true },
    { type: 'file', text: hidden },
  ];
  const doc = {
    info: { id: conversation },
    messages: [
      { info: { role: 'user', time: { created: epoch } }, parts },
      { info: { role: 'assistant', time: { created: epoch } }, parts },
    ],
  };
  assert.deepEqual(collect(doc), [row('OpenCode')]);
  assert.deepEqual(collect({ ...doc, info: { parentID: 'parent' } }), []);
});
test('Copilot CLI counts the user event without injected clock metadata', () => {
  const user = {
    type: 'user.message',
    timestamp: time,
    data: { content: '<current_datetime>demo</current_datetime>\n' + text },
  };
  assert.deepEqual(
    collect(
      lines(
        { type: 'session.start', data: { sessionId: conversation } },
        user,
        { ...user, agentId: 'child' },
        { ...user, type: 'assistant.message' },
        { ...user, type: 'tool.execution_complete' },
      ),
    ),
    [row('Copilot CLI')],
  );
});
test('ChatGPT follows the active branch, skips invisible and non-user nodes, and rejects cycles', () => {
  const message = {
    author: { role: 'user' },
    create_time: epoch / 1000,
    content: {
      content_type: 'multimodal_text',
      parts: [text, { content_type: 'image_asset_pointer', asset_pointer: hidden }],
    },
  };
  const doc = {
    conversation_id: conversation,
    current_node: 'reply',
    mapping: {
      start: { parent: null, message: null },
      first: { parent: 'start', message },
      alternate: { parent: 'start', message: { ...message, content: { parts: [hidden] } } },
      invisible: {
        parent: 'first',
        message: { ...message, metadata: { is_visually_hidden_from_conversation: true } },
      },
      reply: { parent: 'invisible', message: { ...message, author: { role: 'assistant' } } },
    },
  };
  assert.deepEqual(collect([doc]), [row('ChatGPT')]);
  assert.throws(() => collect({ ...doc, current_node: 'absent' }), /分支/);
  doc.mapping.start.parent = 'reply';
  assert.throws(() => collect(doc), /循环/);
});
test('generic user exports use explicit tool labels and optional ISO or numeric timestamps', () => {
  const user = {
    role: 'user',
    timestamp: time,
    content: [
      { type: 'input_text', text },
      { type: 'tool_result', text: hidden },
    ],
  };
  const doc = {
    id: conversation,
    agent: 'Cline',
    messages: [user, { role: 'assistant', text: hidden }, { role: 'system', text: hidden }],
  };
  assert.deepEqual(collect(doc, 'generic'), [row('Cline')]);
  assert.deepEqual(collect([{ role: 'user', time: epoch, content: text }]), [{ time, text }]);
});
test('invalid input reports its location without quoting source text', () => {
  assert.throws(() => collect({ type: 'user', timestamp: time, content: hidden }), /格式/);
  for (const bad of [
    '{"text":"' + hidden,
    JSON.stringify({ text: hidden, time: '2032-02-31T00:00:00Z' }),
    JSON.stringify({ unexpected: hidden }),
    JSON.stringify({ text: hidden, time: '2032-02-29T03:00:00' }),
  ]) {
    assert.throws(
      () => collect(lines({ time, text }) + '\n' + bad),
      (e) => /第 2 行/.test(e.message) && !e.message.includes(hidden),
    );
  }
  assert.throws(() => collect({ time, text }, 'codex'), /格式/);
  assert.throws(() => collect({ time, text }, 'invalid-format'), /格式/);
});

function usageEvents(raw) {
  const messages = [],
    events = [];
  const count = importRecords(
    typeof raw === 'string' ? raw : JSON.stringify(raw),
    (r) => messages.push(r),
    'auto',
    (e) => events.push(e),
  );
  assert.equal(count, messages.length);
  assert.ok(!JSON.stringify(events).includes(hidden));
  return { messages, events };
}

test('generic user messages accept standard usage without importing replies or guessing fields', () => {
  const notices = createUsageNotices();
  const events = [];
  const user = { role: 'user', timestamp: time, content: text, usage: { input: 100, output: 50 } };
  const raw = JSON.stringify({
    agent: 'Cursor',
    id: conversation,
    messages: [
      user,
      { ...user, role: 'assistant', content: hidden },
      { ...user, usage: { [hidden]: 22 } },
      { ...user, usage: { input: 30 } },
      { ...user, isSynthetic: true },
    ],
  });
  assert.equal(
    importRecords(
      raw,
      () => {},
      'generic',
      (e) => events.push(e),
      notices.add,
    ),
    3,
  );
  assert.equal(events.length, 1);
  assert.equal(events[0].agent, 'Cursor');
  assert.equal(events[0].conversation, conversation);
  assert.equal(events[0].total, 150);
  assert.match(notices.summary(), /2 条.*总量/);
  assert.match(notices.summary(), /角色/);
  assert.ok(!notices.summary().includes(hidden));
});

test('unknown counter keys stay private and never replace a measured total', () => {
  const notices = createUsageNotices();
  const totals = [];
  const input = lines(
    { time, text, token_usage: { [hidden]: 908 } },
    { time, text, role: 'user', tokens: 100 },
    { time, text, usage: { total: 18, [hidden]: 33 } },
  );
  importRecords(
    input,
    () => {},
    'auto',
    (e) => totals.push(e.total),
    notices.add,
  );
  assert.deepEqual(totals, [18]);
  assert.match(notices.summary(), /2 条.*不在标准/);
  assert.match(notices.summary(), /1 条.*额外字段/);
  assert.ok(!notices.summary().includes(hidden));
});

test('Codex uses a valid last request if a snapshot cannot be scoped or has no total', () => {
  const notices = createUsageNotices();
  const events = [];
  const event = (total, last) => ({
    type: 'event_msg',
    timestamp: time,
    payload: { type: 'token_count', info: { total_token_usage: total, last_token_usage: last } },
  });
  const snap = { total_tokens: 900 },
    request = { input_tokens: 11, output_tokens: 4 };
  const raw = lines(
    event(snap, request),
    event(snap),
    { type: 'session_meta', payload: { id: conversation } },
    event({}, request),
  );
  importRecords(
    raw,
    () => {},
    'auto',
    (e) => events.push(e),
    notices.add,
  );
  assert.deepEqual(
    events.map((e) => [e.total, e.cumulative]),
    [
      [15, false],
      [15, false],
    ],
  );
  assert.match(notices.summary(), /2 条.*单次/);
  assert.match(notices.summary(), /1 条.*会话/);
  assert.ok(!notices.summary().includes(conversation));
});

test('Codex emits one snapshot with a paired per-request breakdown when both exist', () => {
  const meta = { type: 'session_meta', payload: { id: conversation } };
  const token = {
    input_tokens: 41,
    cached_input_tokens: 30,
    cache_write_input_tokens: 5,
    output_tokens: 9,
    reasoning_output_tokens: 8,
    total_tokens: 50,
  };
  const last = { input_tokens: 3, output_tokens: 2 };
  const event = (info) => ({
    type: 'event_msg',
    timestamp: time,
    payload: { type: 'token_count', info },
  });
  const raw = lines(
    meta,
    event({ total_token_usage: token, last_token_usage: last }),
    event({ last_token_usage: last }),
    event(null),
    { type: 'session_meta', payload: { id: 'child', source: { subagent: 'review' } } },
    event({ last_token_usage: last }),
  );
  const { messages, events } = usageEvents(raw);
  assert.deepEqual(messages, []);
  assert.deepEqual(events, [
    {
      agent: 'Codex',
      time,
      conversation,
      cumulative: true,
      total: 50,
      last: { total: 5, input: 3, output: 2, cacheRead: null, cacheWrite: null, reasoning: null },
      input: 41,
      output: 9,
      cacheRead: 30,
      cacheWrite: 5,
      reasoning: 8,
    },
    {
      agent: 'Codex',
      time,
      conversation,
      cumulative: false,
      total: 5,
      input: 3,
      output: 2,
      cacheRead: null,
      cacheWrite: null,
      reasoning: null,
    },
  ]);
});

test('Claude gives the tracker stable message IDs and input inclusive of read/write cache', () => {
  const usage = {
    input_tokens: 4,
    cache_read_input_tokens: 11,
    cache_creation_input_tokens: 3,
    output_tokens: 6,
  };
  const reply = {
    type: 'assistant',
    timestamp: time,
    sessionId: conversation,
    message: { id: 'reply', role: 'assistant', usage, content: hidden },
  };
  const { messages, events } = usageEvents(
    lines(reply, { ...reply, isSidechain: true }, { ...reply, isMeta: true }),
  );
  assert.equal(messages.length, 0);
  assert.deepEqual(events, [
    {
      time,
      agent: 'Claude Code',
      conversation,
      id: 'reply',
      input: 18,
      output: 6,
      cacheRead: 11,
      cacheWrite: 3,
      reasoning: null,
      total: 24,
      cumulative: false,
    },
  ]);
});

test('Gemini counts tool prompts and thoughts, includes the cache only once and ignores child sessions', () => {
  const reply = {
    id: 'reply',
    type: 'gemini',
    timestamp: time,
    content: hidden,
    tokens: { input: 10, output: 5, cached: 3, thoughts: 7, tool: 4, total: 26 },
  };
  const meta = { sessionId: conversation, projectHash: hidden };
  const expected = [
    {
      agent: 'Gemini CLI',
      conversation,
      id: 'reply',
      time,
      input: 14,
      output: 12,
      cacheRead: 3,
      cacheWrite: null,
      reasoning: 7,
      total: 26,
      cumulative: false,
    },
  ];
  assert.deepEqual(usageEvents({ ...meta, messages: [reply] }).events, expected);
  assert.deepEqual(
    usageEvents(lines(meta, reply, { ...meta, kind: 'subagent' }, reply)).events,
    expected,
  );
});

test('OpenCode only reads assistant totals, including visible output, reasoning and cache tokens', () => {
  const tokens = { input: 3, cache: { read: 10, write: 2 }, output: 6, reasoning: 4 };
  const info = {
    role: 'assistant',
    id: 'reply',
    sessionID: conversation,
    time: { created: epoch },
    tokens,
  };
  const expected = {
    agent: 'OpenCode',
    conversation,
    id: 'reply',
    time,
    input: 15,
    output: 10,
    cacheRead: 10,
    cacheWrite: 2,
    reasoning: 4,
    total: 25,
    cumulative: false,
  };
  assert.deepEqual(
    usageEvents({ messages: [{ info, parts: [{ type: 'step-finish', tokens }] }] }).events,
    [expected],
  );
  assert.deepEqual(
    usageEvents({ info: { ...info, tokens: { ...tokens, output: 10, total: 25 } } }).events,
    [expected],
  );
});

test('Copilot CLI assistant.usage already contains cache and reasoning, other events do not imply cost', () => {
  const usage = {
    id: 'event',
    type: 'assistant.usage',
    timestamp: time,
    data: {
      inputTokens: 10,
      outputTokens: 6,
      cacheReadTokens: 7,
      cacheWriteTokens: 1,
      reasoningTokens: 3,
    },
  };
  const { events } = usageEvents(
    lines(
      { type: 'session.start', data: { sessionId: conversation } },
      usage,
      { ...usage, agentId: 'child' },
      { ...usage, type: 'assistant.message' },
    ),
  );
  assert.deepEqual(events, [
    {
      time,
      agent: 'Copilot CLI',
      conversation,
      id: 'event',
      input: 10,
      output: 6,
      cacheRead: 7,
      cacheWrite: 1,
      reasoning: 3,
      total: 16,
      cumulative: false,
    },
  ]);
});

test('separate and inline usage events never expose message content and preserve unknown fields', () => {
  const usage = { input: 30, output: 15, cacheRead: 0, reasoning: 1 };
  const record = { agent: 'Cursor', conversation, time, usage };
  const { messages, events } = usageEvents(
    lines(
      { ...record, text: hidden, id: 'first' },
      { ...record, type: 'usage', cumulative: true, usage: { total: 90 } },
      { ...record, type: 'usage', usage: { input: 30 } },
    ),
  );
  assert.deepEqual(messages, [{ time, text: hidden, agent: record.agent, conversation }]);
  assert.deepEqual(events, [
    {
      time,
      agent: 'Cursor',
      conversation,
      id: 'first',
      input: 30,
      output: 15,
      cacheRead: 0,
      cacheWrite: null,
      reasoning: 1,
      total: 45,
      cumulative: false,
    },
    {
      time,
      agent: 'Cursor',
      conversation,
      input: null,
      output: null,
      cacheRead: null,
      cacheWrite: null,
      reasoning: null,
      total: 90,
      cumulative: true,
    },
  ]);
});

test('bad token values do not disclose text and conflicting parts yield to provider totals', () => {
  const record = { agent: 'Cursor', conversation, time, type: 'usage' };
  for (const n of [-1, 0.5, Number.MAX_SAFE_INTEGER + 1, hidden]) {
    assert.throws(
      () => usageEvents({ ...record, usage: { input: n, output: 6 } }),
      (e) => /Token/.test(e.message) && !e.message.includes(hidden),
    );
  }
  assert.throws(
    () => usageEvents({ ...record, usage: { input: Number.MAX_SAFE_INTEGER, output: 1 } }),
    /Token/,
  );
  const {
    events: [e],
  } = usageEvents({ ...record, usage: { input: 8, output: 3, total: 9 } });
  assert.deepEqual([e.total, e.input, e.output], [9, null, null]);
});
