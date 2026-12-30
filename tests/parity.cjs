'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const root = resolve(__dirname, '..');
const bundle = 'year-in-review-generator.html';
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const lines = (...rows) => rows.map((row) => JSON.stringify(row)).join('\n');
const timestamp = '2031-05-02T16:15:00Z';
const text = '继续整理旅行相册，写作练习。';
const sessionId = 'synthetic-session';
const role = 'user';
const source = '春日书店';

// The same user turn in each export format. Only the first pair supplies usage.
const fixtures = [
  [
    'standard.jsonl',
    'Codex',
    lines({
      time: timestamp,
      text,
      conversation: sessionId,
      agent: 'Codex',
      usage: { input: 45, output: 2 },
    }),
  ],
  [
    'codex.jsonl',
    'Codex',
    lines(
      { type: 'session_meta', payload: { id: sessionId } },
      { type: 'event_msg', timestamp, payload: { type: 'user_message', message: text } },
      {
        type: 'event_msg',
        timestamp,
        payload: {
          type: 'token_count',
          info: { total_token_usage: { input_tokens: 45, output_tokens: 2, total_tokens: 47 } },
        },
      },
    ),
  ],
  [
    'claude.jsonl',
    'Claude Code',
    lines({
      type: 'user',
      timestamp,
      sessionId,
      message: { role, content: text },
    }),
  ],
  [
    'gemini.json',
    'Gemini CLI',
    JSON.stringify({
      sessionId,
      messages: [{ type: 'user', timestamp, content: [{ text }] }],
    }),
  ],
  [
    'opencode.json',
    'OpenCode',
    JSON.stringify({
      info: { role, sessionID: sessionId, time: { created: Date.parse(timestamp) } },
      parts: [{ type: 'text', text }],
    }),
  ],
  [
    'copilot.jsonl',
    'Copilot CLI',
    lines({
      type: 'user.message',
      timestamp,
      data: { sessionId, content: text },
    }),
  ],
  [
    'chatgpt.json',
    'ChatGPT',
    JSON.stringify([
      {
        conversation_id: sessionId,
        current_node: 'one',
        mapping: {
          one: {
            parent: null,
            message: {
              author: { role },
              create_time: Date.parse(timestamp) / 1000,
              content: { content_type: 'text', parts: [text] },
            },
          },
        },
      },
    ]),
  ],
  [
    'generic.jsonl',
    'Example Agent',
    lines({
      role,
      timestamp,
      sessionId,
      content: text,
      agent: 'Example Agent',
    }),
  ],
];

// Check actual totals as well as identical output. Both entry points share the same tracker.
function usageCases() {
  const session = (day, mixed = false) => {
    const id = sessionId + day;
    const at = (n) => '2031-05-' + day + 'T09:00:0' + n + 'Z';
    const tokens = (n) => ({ total_tokens: n, input_tokens: n * 0.8, output_tokens: n * 0.2 });
    function sample(n, total, request) {
      const info = { last_token_usage: tokens(request) };
      if (total != null) info.total_token_usage = tokens(total);
      return {
        type: 'event_msg',
        id: id + '-' + n,
        timestamp: at(n),
        payload: { type: 'token_count', info },
      };
    }
    return [
      { type: 'session_meta', payload: { id } },
      { type: 'event_msg', timestamp: at(0), payload: { type: 'user_message', message: text } },
      sample(1, 100, 100),
      ...(mixed ? [sample(2, null, 50), sample(3, 170, 20)] : [sample(2, 150, 50)]),
    ];
  };
  return [
    ['mixed.jsonl', 'Codex', lines(...session(16, true)), 170],
    ['equal-counts.jsonl', 'Codex', lines(...session(16), ...session(17)), 300, 2],
    [
      'role.json',
      'Cursor',
      JSON.stringify({
        role,
        text,
        time: timestamp,
        conversation: sessionId,
        agent: 'Cursor',
        usage: { input: 100, output: 50 },
      }),
      150,
    ],
  ];
}

async function checkExport(
  ctx,
  dir,
  [name, agent, body, total = agent === 'Codex' ? 47 : undefined, messages = 1],
) {
  const input = join(dir, name);
  await fs.writeFile(input, body);
  execFileSync(
    process.execPath,
    [
      'run.mjs',
      '--input',
      name,
      '--year',
      '2031',
      '--source',
      source,
      '--word',
      '继续',
      '--out',
      'report.html',
      '--force',
    ],
    { cwd: dir, env: { ...process.env, NODE_PATH: '' } },
  );
  const cli = digest(await fs.readFile(join(dir, 'report.html')));

  const page = await ctx.newPage();
  await page.goto(pathToFileURL(join(root, 'dist', bundle)).href, { timeout: 30000 });
  await page.locator('#messages').setInputFiles(input);
  await page.fill('#year', '2031');
  await page.fill('#source', source);
  await page.fill('#word', '继续');
  await page.click('#generate');
  const preview = page.frameLocator('#preview');
  await preview.locator('.brand b').filter({ hasText: source }).waitFor({ state: 'attached' });
  const withUsage = total !== undefined;
  await preview.locator('#progress button').first().waitFor({ state: 'attached' });
  const slides = preview.locator('#book > section.slide');
  assert.equal(await slides.count(), await preview.locator('#progress button').count(), name);
  assert.equal(await preview.locator('.slide.channelPage, .slide.details').count(), 0, name);
  const tokens = preview.locator('#book > .slide.tokenPage');
  assert.equal(await tokens.count(), Number(withUsage), name);
  if (withUsage) {
    assert.equal(
      (await tokens.locator('#usageTotal').textContent()).trim(),
      total + ' Token',
      name,
    );
    assert.equal(await tokens.locator('#usageBars button').count(), 12, name);
  }
  for (const selector of [
    '#coast',
    '#thread',
    '#book > .slide.cover',
    '#book > .slide.monthsPage',
    '.slide.night #letter[aria-controls="post"]',
    '#mail #post',
    '.slide.end #printCard',
    '#save[download]',
    '#bg[src^="data:audio/"]',
  ]) {
    assert.equal(await preview.locator(selector).count(), 1, name + ' ' + selector);
  }
  assert.equal(await preview.locator('.slide.night .art img[src^="data:image/"]').count(), 1, name);

  const icon = await page.locator('head link[rel="icon"]').evaluate(async (link) => {
    const image = new Image();
    image.src = link.href;
    await image.decode();
    return link.href;
  });
  assert.match(icon, /^data:image\/svg\+xml;base64,/);
  assert.equal(await preview.locator('head link[rel="icon"]').getAttribute('href'), icon);

  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
  const bytes = await fs.readFile(await file.path());
  await page.close();
  assert.equal(digest(bytes), cli, name + ' CLI vs offline export');
  const html = bytes.toString('utf8');
  assert.ok(html.slice(0, html.indexOf('</head>')).includes(icon), name + ' embedded favicon');
  const payload = html.match(/const DATA=(\{[^\n]*?\});/)[1];
  const { agents, usage, ...common } = JSON.parse(payload);
  assert.deepEqual(
    agents.map((a) => a.name),
    [agent],
    name,
  );
  assert.equal(common.total, messages, name);
  assert.equal(common.threads, messages, name);
  assert.equal(usage?.[0].total, total, name);
  assert.ok(!html.includes(sessionId) && !html.includes(text), name + ' raw fixture in report');

  // Compare the entire document, including CSS, animation scripts, art, audio and fonts.
  // Only the data payload and the source name in the generated letter can vary.
  const shell = html
    .replace(payload, '{}')
    .replace('这份记录里，' + agent + ' 在 ', '这份记录里，');
  return { cli, common, shell: digest(shell) };
}

async function test() {
  const dir = await fs.mkdtemp(join(tmpdir(), 'review-parity-'));
  let browser;
  try {
    // Run the portable CLI away from the repository and its installed dependencies.
    await fs.mkdir(join(dir, 'scripts'));
    const modules = [
      'validators',
      'inputs',
      'errors',
      'prepare',
      'engine',
      'accumulate',
      'usage',
      'adapters',
      'story',
    ];
    for (const file of ['run.mjs', bundle, ...modules.map((m) => 'scripts/' + m + '.mjs')])
      await fs.copyFile(join(root, file), join(dir, file));
    browser = await chromium.launch({
      channel: process.env.BROWSER_CHANNEL || undefined,
      headless: true,
    });
    const ctx = await browser.newContext({ offline: true, acceptDownloads: true });
    ctx.setDefaultTimeout(15000);
    const errors = [];
    ctx.on('page', (page) =>
      page.on('pageerror', (error) => errors.push(error.message.slice(0, 180))),
    );
    await ctx.route(/^https?:/i, (route) => {
      errors.push('external ' + route.request().resourceType() + ' request');
      return route.abort('blockedbyclient');
    });
    await ctx.routeWebSocket(/^wss?:/i, (socket) => {
      errors.push('external WebSocket');
      return socket.close();
    });
    let baseline;
    for (const fixture of fixtures) {
      const result = await checkExport(ctx, dir, fixture);
      baseline ??= result;
      if (fixture[0] === 'codex.jsonl')
        assert.equal(result.cli, baseline.cli, 'native vs standard');
      assert.deepEqual(result.common, baseline.common, fixture[0] + ' activity');
      assert.equal(result.shell, baseline.shell, fixture[0] + ' report template');
    }
    for (const fixture of usageCases()) await checkExport(ctx, dir, fixture);
    console.log(
      'Verified Token totals for mixed snapshots, independent sessions and generic messages.',
    );
    assert.deepEqual(errors, []);
    console.log(
      'CLI and offline studio parity passed across ' +
        fixtures.length +
        ' formats, adaptive chapters and both usage modes.',
    );
  } finally {
    await browser?.close();
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

test().catch((error) => {
  console.error(error.stack.slice(0, 1000));
  process.exitCode = 1;
});
