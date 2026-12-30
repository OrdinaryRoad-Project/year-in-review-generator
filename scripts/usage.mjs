// Adapters supply actual token counters only. Cached tokens are included in input,
// and reasoning tokens in output. They must never be added to the total again.
export function createUsageTracker({ year, offsetMinutes }, keyFor = JSON.stringify) {
  const parts = ['input', 'output', 'cacheRead', 'cacheWrite', 'reasoning'];
  const groups = new Map();
  const valid = (n) => Number.isSafeInteger(n) && n >= 0;
  const aliases = new Map(
    [
      'Codex',
      'WorkBuddy',
      'Claude Code',
      'Gemini CLI',
      'OpenCode',
      'ChatGPT',
      'GitHub Copilot',
      'Copilot CLI',
      'Claude',
      'Gemini',
      'Cursor',
      'Cline',
      'Roo Code',
      'Kilo Code',
      'Windsurf',
      'Qwen Code',
      'DeepSeek',
      'DeepSeek Harness',
      'Aider',
      'Kiro',
      'TRAE',
      'Goose',
    ].map((name) => [name.toLowerCase().replaceAll(' ', ''), name]),
  );
  function label(value) {
    const name = (typeof value === 'string' ? value.trim().replace(/ +/g, ' ') : '') || '未标注';
    if (!/^[\p{L}\p{N}][\p{L}\p{N} _+-]{0,19}$/u.test(name))
      throw new Error('请为 Token 来源使用公开的工具简称。');
    return aliases.get(name.toLowerCase().replace(/[ _-]+/g, '')) ?? name;
  }

  // Split the ISO instant at whole seconds to preserve sub-millisecond ordering.
  function instantOf(time) {
    const match =
      typeof time === 'string' &&
      /^(\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?)(?:\.(\d+))?(Z|[+-]\d\d:?\d\d)$/i.exec(time);
    if (!match) throw new Error('Token 记录需要带时区的时间。');
    const utc = Date.parse(match[1] + match[3]);
    if (!Number.isFinite(utc)) throw new Error('Token 时间无效。');
    const local = new Date(utc + offsetMinutes * 60000);
    return {
      utc,
      fraction: (match[2] ?? '').replace(/0+$/, ''),
      year: local.getUTCFullYear(),
      month: local.getUTCMonth(),
    };
  }
  const byTime = (a, b) => a.utc - b.utc || a.fraction.localeCompare(b.fraction);
  // At the same instant, collect requests before settling their snapshot.
  const compare = (a, b) => byTime(a, b) || a.cumulative - b.cumulative || a.total - b.total;
  const identifier = (value) =>
    Number.isSafeInteger(value) || (typeof value === 'string' && value.trim()) ? value : null;

  function collect(event, modelOnly) {
    if (!modelOnly && !valid(event?.total)) return;
    const stamp = instantOf(event.time);
    const cumulative = event.cumulative === true;
    const conversation = identifier(event.conversation);
    if (cumulative && conversation === null) return; // Never subtract unrelated sessions.
    if (stamp.year > year || (stamp.year < year && !cumulative)) return;
    const name = label(event.agent);
    const stream = keyFor([name.toLowerCase(), conversation]);
    if (!groups.has(stream)) groups.set(stream, { name, events: new Map(), responses: new Map() });
    const { events, responses } = groups.get(stream);
    const id = identifier(event.id);
    const responseKey = keyFor(id === null ? [stamp.utc, stamp.fraction] : [id]);
    if (modelOnly) {
      responses.set(responseKey, event.family);
      return;
    }
    const row = { ...stamp, cumulative, total: event.total, family: event.family, responseKey };
    if (name === 'Codex' && cumulative && valid(event.last?.total)) row.last = event.last;
    for (const field of parts) row[field] = valid(event[field]) ? event[field] : null;
    const key = keyFor(
      id === null
        ? [stamp.utc, stamp.fraction, cumulative, row.total, ...parts.map((field) => row[field])]
        : [id],
    );
    if (id !== null) row.eventKey = key;
    const old = events.get(key);
    // Streamed assistant messages can repeat one ID with progressively richer counters.
    if (!old || old.total < row.total) events.set(key, row);
    else if (old.total === row.total && row.cumulative !== old.cumulative) {
      if (row.cumulative) events.set(key, row);
    } else if (old.total === row.total) {
      const first = compare(row, old) < 0 ? row : old;
      const merged = { ...first };
      merged.last ??= old.last ?? row.last;
      for (const field of parts) merged[field] = first[field] ?? old[field] ?? row[field];
      events.set(key, merged);
    }
    events.get(key).family ??= old?.family ?? row.family;
  }

  function ordered(events) {
    const rows = [...events.values()].sort(compare);
    // Some exports include both forms of the same request at one instant.
    // Identical IDs already merged in add(); conflicting IDs mean separate calls.
    const requests = [];
    const mirrors = new Set();
    for (const row of rows) {
      if (requests.length && byTime(row, requests[0])) requests.length = 0;
      if (!row.cumulative) requests.push(row);
      else if (row.last && requests.length) {
        const index = requests.findIndex(
          (r) =>
            !(r.eventKey && row.eventKey) &&
            r.total === row.last.total &&
            parts.every((k) => r[k] == null || row.last[k] == null || r[k] === row.last[k]),
        );
        if (index >= 0) {
          const request = requests.splice(index, 1)[0];
          row.family ??= request.family;
          mirrors.add(request);
        }
      }
    }
    return mirrors.size ? rows.filter((row) => !mirrors.has(row)) : rows;
  }

  function increment(row, previous) {
    const total = row.total - (previous?.total ?? 0);
    const delta = { total };
    for (const field of parts) {
      const before = previous ? previous[field] : 0;
      const n = row[field] === null || before === null ? null : row[field] - before;
      delta[field] = valid(n) && n <= total ? n : null;
    }
    // Incomplete or contradictory breakdowns must not compromise a valid total.
    if (delta.input + delta.output > total) delta.input = delta.output = null;
    if (delta.cacheRead + delta.cacheWrite > (delta.input ?? total))
      delta.cacheRead = delta.cacheWrite = null;
    if (delta.reasoning > (delta.output ?? total)) delta.reasoning = null;
    return delta;
  }

  function summary(agents) {
    const totals = new Map();
    const models = new Map();
    function countModel(name, family, tokens) {
      if (!family) return;
      const key = name.toLowerCase() + ':' + family;
      if (!models.has(key)) models.set(key, { name, family, calls: 0, total: 0 });
      const model = models.get(key);
      model.calls++;
      if (tokens === undefined) delete model.total;
      else if (model.total !== undefined) model.total += tokens;
    }
    const openings = new Map();
    let overall = 0;
    function record(name, row, previous) {
      if (row.year !== year || !row.total || row.last?.total === 0) return;
      const delta = row.last ? increment(row.last, null) : increment(row, previous);
      countModel(name, row.family, delta.total);
      overall += delta.total;
      if (!valid(overall)) throw new Error('Token 总数超过安全整数范围。');
      const key = name.toLowerCase();
      if (!totals.has(key)) {
        if (totals.size >= 64) throw new Error('一份报告最多支持 64 个 Token 来源。');
        totals.set(key, {
          name,
          total: 0,
          input: 0,
          output: 0,
          cacheRead: 0,
          cacheWrite: 0,
          reasoning: 0,
          monthly: Array(12).fill(0),
          records: 0,
        });
      }
      const out = totals.get(key);
      out.total += delta.total;
      out.records++;
      out.monthly[row.month] += delta.total;
      for (const field of parts)
        out[field] =
          out[field] === null || delta[field] === null ? null : out[field] + delta[field];
    }

    for (const { name, events, responses } of groups.values()) {
      // A streamed assistant message may arrive before or after its token event.
      if (responses.size) {
        const unmatched = new Map(responses);
        for (const event of events.values()) {
          event.family ??= responses.get(event.responseKey);
          unmatched.delete(event.responseKey);
        }
        for (const family of unmatched.values()) countModel(name, family);
      }
      let baseline = null;
      const rows = ordered(events);
      const pending = [];
      let openingKey;
      for (const row of rows) {
        if (!row.cumulative) {
          pending.push(row);
          continue;
        }
        const reset = baseline && baseline.total > row.total;
        const previous = reset ? null : baseline;
        if (row.total === previous?.total) {
          // A repeated snapshot may omit a previously reported breakdown.
          baseline = { ...row };
          for (const field of parts) baseline[field] ??= previous[field];
          continue;
        }
        // Only a cumulative-only delta covers requests since the prior snapshot.
        // Paired snapshots contribute just one request. A reset starts a new series.
        if (row.last || reset) for (const request of pending) record(name, request);
        pending.length = 0;
        baseline = row.total ? row : null;

        // Only a Codex stream opening mid-history is a potential copy. Keep
        // independently observed progress even if all its counters coincide.
        if (
          row.last &&
          row.total > row.last.total &&
          [row, row.last].every((r) => valid(r.input) && valid(r.output))
        ) {
          const fingerprint = keyFor([
            row.eventKey,
            ...[row, row.last].map((r) => [r.total, ...parts.map((k) => r[k])]),
          ]);
          if (row === rows[0]) {
            openingKey = fingerprint;
            const old = openings.get(fingerprint);
            if (old === undefined || (old && byTime(row, old) < 0)) openings.set(fingerprint, row);
            continue;
          }
          // Prefer the request in its original sequence, regardless of import
          // order. A reset in this same stream cannot cancel its own opening.
          if (fingerprint !== openingKey) openings.set(fingerprint, null);
        }
        record(name, row, previous);
      }
      for (const request of pending) record(name, request);
    }
    for (const row of openings.values()) if (row) record('Codex', row);
    const usage = [...totals.values()].sort(
      (a, b) => b.total - a.total || a.name.localeCompare(b.name, 'en'),
    );
    const tools = new Set(agents?.map((agent) => agent.name.toLowerCase()));
    const rows = [...models.values()]
      .filter(
        ({ name }) => !agents || tools.has(name.toLowerCase()) || totals.has(name.toLowerCase()),
      )
      .sort(
        (a, b) =>
          b.calls - a.calls ||
          a.name.localeCompare(b.name, 'en') ||
          a.family.localeCompare(b.family, 'en'),
      );
    return { usage: usage.length ? usage : undefined, ...(rows.length ? { models: rows } : {}) };
  }
  function add(event) {
    collect(event, false);
  }
  function addModel(event) {
    collect(event, true);
  }
  return { add, addModel, summary, result: () => summary().usage };
}

export function finishStats(acc, tracker) {
  const stats = acc.result();
  return { ...stats, ...tracker.summary(stats.agents) };
}
